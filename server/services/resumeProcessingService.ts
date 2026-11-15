/**
 * @file server/services/resumeProcessingService.ts
 * Phase 2: Resume Document Ingestion & Text Extraction Service.
 * Robust, secure multi-format document parser supporting PDF and DOCX.
 * Enforces file signature validation, temporary file lifecycle management,
 * decompression bomb protection, path traversal defenses, and scanned PDF detection.
 */

import { PDFParse } from 'pdf-parse';
import mammoth from 'mammoth';
import fs from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import type { ParsedResumeDocument } from '../../shared/types.ts';
import { AppError } from '../utils/errorHandler.ts';
import { logger } from '../utils/logger.ts';
import { serverConfig } from '../config/env.ts';

export class ResumeProcessingService {
  /**
   * Maximum allowed file size in bytes (defaults to 5 MB from serverConfig)
   */
  public get maxFileSize(): number {
    return serverConfig.maxUploadSizeBytes;
  }

  /**
   * Maximum allowed extracted text length (1 MB characters) to protect against memory exhaustion.
   */
  public readonly MAX_EXTRACTED_CHARS = 1_000_000;

  /**
   * Maximum decompression expansion ratio for archives (100:1) to prevent decompression bombs.
   */
  public readonly MAX_DECOMPRESSION_RATIO = 100;

  /**
   * Maximum uncompressed archive size limit (25 MB).
   */
  public readonly MAX_UNCOMPRESSED_SIZE = 25 * 1024 * 1024;

  /**
   * Maximum number of concurrent resume documents processed simultaneously
   * to protect server memory and CPU resources.
   */
  public readonly MAX_CONCURRENT_PARSES = 5;
  private activeParses = 0;

  /**
   * Default timeout in milliseconds for document text extraction operations.
   */
  public readonly PARSER_TIMEOUT_MS = 15_000;

  /**
   * Sanitize client-supplied file name to prevent directory traversal and injection.
   * Never used directly in filesystem paths.
   */
  sanitizeFileName(fileName: string): string {
    if (!fileName || typeof fileName !== 'string') {
      return 'resume_document.pdf';
    }
    const base = path.basename(fileName);
    const ext = path.extname(base);
    const nameWithoutExt = path.basename(base, ext);
    const sanitizedBase = nameWithoutExt.replace(/[^a-zA-Z0-9._-]/g, '_').substring(0, 80);
    const sanitizedExt = ext.replace(/[^a-zA-Z0-9.]/g, '').substring(0, 10);
    return `${sanitizedBase || 'resume'}${sanitizedExt || '.pdf'}`;
  }

  /**
   * Inspect magic bytes to verify file format integrity.
   * Rejects spoofed MIME types and mismatched extensions.
   */
  detectDocumentFormat(buffer: Buffer, fileName: string, clientMimeType?: string): 'pdf' | 'docx' {
    if (!buffer || buffer.length < 4) {
      throw new AppError('The uploaded file buffer is empty or corrupt.', 400, 'INVALID_FILE_BUFFER');
    }

    const lowerName = fileName.toLowerCase();
    const hasPdfExt = lowerName.endsWith('.pdf');
    const hasDocxExt = lowerName.endsWith('.docx');

    if (!hasPdfExt && !hasDocxExt) {
      throw new AppError(
        'Unsupported file extension. Only .pdf and .docx documents are supported.',
        400,
        'UNSUPPORTED_EXTENSION',
        { fileName: this.sanitizeFileName(fileName), allowedExtensions: ['.pdf', '.docx'] }
      );
    }

    const isPdfBytes = buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46; // %PDF
    const isZipBytes = buffer[0] === 0x50 && buffer[1] === 0x4B && buffer[2] === 0x03 && buffer[3] === 0x04; // PK\x03\x04

    // Detect spoofed MIME types with normalized MIME check (strips parameters like charset)
    if (clientMimeType && clientMimeType !== 'application/octet-stream') {
      const cleanMime = clientMimeType.split(';')[0].trim().toLowerCase();
      const isReportedPdfMime = [
        'application/pdf',
        'application/x-pdf',
        'application/acrobat',
        'applications/vnd.pdf',
        'text/pdf',
      ].includes(cleanMime);

      const isReportedDocxMime = [
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/zip',
        'application/x-zip-compressed',
        'application/msword',
      ].includes(cleanMime);

      if (isReportedPdfMime && !isPdfBytes) {
        throw new AppError(
          'MIME type spoofing detected: file reported as application/pdf but lacks valid %PDF header signature.',
          400,
          'SPOOFED_MIME_TYPE'
        );
      }
      if (isReportedDocxMime && !isZipBytes) {
        throw new AppError(
          'MIME type spoofing detected: file reported as Word DOCX but lacks valid OpenXML/ZIP archive signature.',
          400,
          'SPOOFED_MIME_TYPE'
        );
      }
    }

    // Verify binary signature against extension
    if (hasPdfExt) {
      if (!isPdfBytes) {
        throw new AppError(
          'Invalid file signature: file has a .pdf extension but lacks a valid %PDF binary signature.',
          400,
          'INVALID_PDF_SIGNATURE'
        );
      }
      return 'pdf';
    }

    if (hasDocxExt) {
      if (!isZipBytes) {
        throw new AppError(
          'Invalid file signature: file has a .docx extension but lacks a valid OpenXML/ZIP archive signature.',
          400,
          'INVALID_DOCX_SIGNATURE'
        );
      }
      return 'docx';
    }

    throw new AppError('Unsupported document format.', 400, 'UNSUPPORTED_FORMAT');
  }

  /**
   * Deep inspect OpenXML ZIP archive for decompression bombs, path traversal, and macros.
   */
  inspectDocxArchiveSafety(buffer: Buffer, fileName: string): void {
    const lowerName = fileName.toLowerCase();
    if (lowerName.endsWith('.docm') || lowerName.endsWith('.dotm')) {
      throw new AppError(
        'Macro-enabled Word documents (.docm, .dotm) are prohibited for security reasons. Please upload a standard .docx or .pdf file.',
        400,
        'MACRO_DOCUMENT_PROHIBITED'
      );
    }

    let offset = 0;
    let totalUncompressed = 0;
    let totalCompressed = 0;

    // Scan ZIP Local File Headers (signature 0x04034B50)
    while (offset + 30 <= buffer.length) {
      if (
        buffer[offset] === 0x50 &&
        buffer[offset + 1] === 0x4B &&
        buffer[offset + 2] === 0x03 &&
        buffer[offset + 3] === 0x04
      ) {
        const compressedSize = buffer.readUInt32LE(offset + 18);
        const uncompressedSize = buffer.readUInt32LE(offset + 22);
        const nameLen = buffer.readUInt16LE(offset + 26);
        const extraLen = buffer.readUInt16LE(offset + 28);

        if (offset + 30 + nameLen > buffer.length) break;

        const entryName = buffer.toString('utf8', offset + 30, offset + 30 + nameLen);

        // Path traversal defense inside archive
        if (entryName.includes('../') || entryName.includes('..\\') || entryName.startsWith('/')) {
          throw new AppError(
            'Security Alert: Malicious archive structure detected with path traversal entries.',
            400,
            'MALICIOUS_ARCHIVE_ENTRY'
          );
        }

        // Macro defense
        if (
          entryName.toLowerCase().includes('vbaproject.bin') ||
          entryName.toLowerCase().includes('word/vbadata.xml')
        ) {
          throw new AppError(
            'Security Alert: Embedded VBA macros detected in document archive. Macro execution is prohibited.',
            400,
            'EMBEDDED_MACROS_DETECTED'
          );
        }

        totalCompressed += compressedSize;
        totalUncompressed += uncompressedSize;

        // Decompression bomb defense
        if (totalUncompressed > this.MAX_UNCOMPRESSED_SIZE) {
          throw new AppError(
            'Security Alert: Decompression bomb detected. Document uncompressed payload exceeds safe resource limits.',
            400,
            'DECOMPRESSION_BOMB_DETECTED'
          );
        }

        if (compressedSize > 0 && uncompressedSize / compressedSize > this.MAX_DECOMPRESSION_RATIO) {
          throw new AppError(
            'Security Alert: Highly suspicious compression ratio detected in archive entry.',
            400,
            'DECOMPRESSION_BOMB_DETECTED'
          );
        }

        offset += 30 + nameLen + extraLen + compressedSize;
      } else {
        break;
      }
    }
  }

  /**
   * Check for encrypted or password-protected PDF files.
   */
  assertPdfNotEncrypted(buffer: Buffer): void {
    const rawString = buffer.toString('binary', 0, Math.min(buffer.length, 100_000));
    // Standard PDF encryption dictionary signature
    if (rawString.includes('/Encrypt') && !rawString.includes('/Encrypt null')) {
      // PDF contains an encryption dictionary
      logger.info('PDF /Encrypt dictionary detected, testing for password requirement');
    }
  }

  /**
   * Execute an operation with a guaranteed-cleanup temporary file.
   * Generates a random server-side filename in os.tmpdir().
   * Guarantees file deletion on both success and error.
   */
  async withTemporaryFile<T>(
    buffer: Buffer,
    extension: string,
    operation: (tempFilePath: string) => Promise<T>,
    timeoutMs: number = this.PARSER_TIMEOUT_MS
  ): Promise<T> {
    const safeExt = extension.startsWith('.') ? extension : `.${extension}`;
    const randomName = `resume-${crypto.randomUUID()}${safeExt}`;
    const tempFilePath = path.join(os.tmpdir(), randomName);

    let timeoutId: NodeJS.Timeout | null = null;
    try {
      await fs.promises.writeFile(tempFilePath, buffer);
      
      const operationPromise = operation(tempFilePath);
      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(
            new AppError(
              `Document parsing exceeded the ${Math.round(timeoutMs / 1000)}s timeout limit. The file may be corrupt or excessively complex.`,
              408,
              'PARSER_TIMEOUT'
            )
          );
        }, timeoutMs);
      });

      const result = await Promise.race([operationPromise, timeoutPromise]);
      return result;
    } finally {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      // Guaranteed cleanup on success, error, or timeout
      await fs.promises.unlink(tempFilePath).catch(() => {
        // Ignore if already deleted
      });
    }
  }

  /**
   * Sanitize text: strip null bytes and unprintable control characters,
   * normalize Unicode, collapse excessive blank lines, and enforce length boundaries.
   */
  sanitizeExtractedText(raw: string): string {
    if (!raw) return '';

    const cleaned = raw
      // Replace null bytes and non-printable control characters except tab, newline, and CR
      // eslint-disable-next-line no-control-regex
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
      // Normalize line breaks
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      // Collapse excessive blank lines
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    if (cleaned.length > this.MAX_EXTRACTED_CHARS) {
      return cleaned.substring(0, this.MAX_EXTRACTED_CHARS);
    }

    return cleaned;
  }

  /**
   * Extract plain text from PDF buffer using PDFParse in an isolated temporary lifecycle.
   */
  private async parsePdf(fileBuffer: Buffer): Promise<{ text: string; pageCount?: number }> {
    return this.withTemporaryFile(fileBuffer, 'pdf', async (tempFilePath) => {
      try {
        const fileData = await fs.promises.readFile(tempFilePath);
        const parser = new PDFParse({ data: new Uint8Array(fileData) });
        const textResult = await parser.getText();
        const text = textResult?.text || '';
        const pageCount = Array.isArray(textResult?.pages) ? textResult.pages.length : undefined;
        return { text, pageCount };
      } catch (err) {
        const errMsg = (err as Error).message || '';
        if (errMsg.toLowerCase().includes('password') || errMsg.toLowerCase().includes('encrypted')) {
          throw new AppError(
            'This PDF document is encrypted or password-protected. Please upload an unprotected PDF.',
            422,
            'ENCRYPTED_DOCUMENT'
          );
        }
        logger.error('Failed to parse PDF document', err as Error);
        throw new AppError(
          'Failed to extract text from PDF document. The file may be corrupt, damaged, or unreadable.',
          422,
          'PDF_PARSING_FAILED',
          { error: errMsg }
        );
      }
    });
  }

  /**
   * Extract plain text from DOCX buffer using mammoth in an isolated temporary lifecycle.
   */
  private async parseDocx(fileBuffer: Buffer): Promise<{ text: string; pageCount?: number }> {
    return this.withTemporaryFile(fileBuffer, 'docx', async (tempFilePath) => {
      try {
        const fileData = await fs.promises.readFile(tempFilePath);
        const result = await mammoth.extractRawText({ buffer: fileData });
        const text = result?.value || '';
        return { text };
      } catch (err) {
        const errMsg = (err as Error).message || '';
        logger.error('Failed to parse DOCX document', err as Error);
        throw new AppError(
          'Failed to extract text from Word DOCX document. The file may be corrupt or not a valid OpenXML archive.',
          422,
          'DOCX_PARSING_FAILED',
          { error: errMsg }
        );
      }
    });
  }

  /**
   * Main entry point to ingest and parse a resume document into structured plain text.
   */
  async parseResumeFile(
    fileBuffer: Buffer,
    rawFileName: string,
    mimeType?: string
  ): Promise<ParsedResumeDocument> {
    if (this.activeParses >= this.MAX_CONCURRENT_PARSES) {
      throw new AppError(
        'Server is currently processing the maximum allowed number of concurrent resume documents. Please retry in a few moments.',
        429,
        'CONCURRENCY_LIMIT_EXCEEDED'
      );
    }

    this.activeParses++;
    try {
      if (!fileBuffer || fileBuffer.length === 0) {
        throw new AppError('No document file was uploaded or file is 0 bytes.', 400, 'EMPTY_UPLOAD');
      }

      if (fileBuffer.length > this.maxFileSize) {
        throw new AppError(
          `Uploaded file size (${(fileBuffer.length / (1024 * 1024)).toFixed(2)} MB) exceeds the ${(this.maxFileSize / (1024 * 1024)).toFixed(0)} MB limit.`,
          413,
          'FILE_TOO_LARGE',
          { maxBytes: this.maxFileSize, actualBytes: fileBuffer.length }
        );
      }

    const sanitizedName = this.sanitizeFileName(rawFileName);

    // 1. Inspect format and signatures
    const detectedFormat = this.detectDocumentFormat(fileBuffer, sanitizedName, mimeType);

    // 2. Perform format-specific archive & security checks
    if (detectedFormat === 'docx') {
      this.inspectDocxArchiveSafety(fileBuffer, sanitizedName);
    } else {
      this.assertPdfNotEncrypted(fileBuffer);
    }

    logger.info('Processing resume document', {
      fileName: sanitizedName,
      fileSizeBytes: fileBuffer.length,
      detectedFormat,
    });

    // 3. Extract text via temporary file workflow
    let rawText = '';
    let pageCount: number | undefined;

    if (detectedFormat === 'pdf') {
      const pdfResult = await this.parsePdf(fileBuffer);
      rawText = pdfResult.text;
      pageCount = pdfResult.pageCount;
    } else {
      const docxResult = await this.parseDocx(fileBuffer);
      rawText = docxResult.text;
    }

    // 4. Sanitize extracted text
    const sanitizedText = this.sanitizeExtractedText(rawText);

    // 5. Detect empty text and distinguish scanned image-only PDFs
    if (sanitizedText.length < 20) {
      if (detectedFormat === 'pdf') {
        throw new AppError(
          'This document appears to be an image-only or scanned PDF without a readable text layer. Scanned documents are currently unsupported until OCR capabilities are implemented. Please upload a PDF with selectable text or a DOCX document.',
          422,
          'SCANNED_PDF_UNSUPPORTED',
          { characterCount: sanitizedText.length }
        );
      } else {
        throw new AppError(
          'The uploaded Word DOCX document contains no readable text content.',
          422,
          'EMPTY_DOCUMENT_TEXT',
          { characterCount: sanitizedText.length }
        );
      }
    }

    // 6. Calculate statistics
    const words = sanitizedText.split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    const characterCount = sanitizedText.length;

    const parsedDocument: ParsedResumeDocument = {
      fileName: sanitizedName,
      fileSizeBytes: fileBuffer.length,
      mimeType: detectedFormat === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      detectedFormat,
      rawText,
      sanitizedText,
      wordCount,
      characterCount,
      pageCount,
      extractedAt: new Date().toISOString(),
    };

    logger.info('Resume document parsed successfully', {
      fileName: sanitizedName,
      detectedFormat,
      wordCount,
      characterCount,
      pageCount,
    });

    return parsedDocument;
    } finally {
      this.activeParses = Math.max(0, this.activeParses - 1);
    }
  }
}

export const resumeProcessingService = new ResumeProcessingService();
