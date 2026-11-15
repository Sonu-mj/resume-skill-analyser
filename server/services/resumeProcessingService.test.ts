/**
 * @file server/services/resumeProcessingService.test.ts
 * Comprehensive unit tests for Phase 2 Resume Document Ingestion.
 * Tests valid PDF/DOCX files, spoofed MIME types, incorrect extensions,
 * oversized files, corrupt documents, empty documents, parser errors,
 * scanned image-only detection, and temporary-file cleanup.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import JSZip from 'jszip';
import { resumeProcessingService } from './resumeProcessingService.ts';
import { AppError } from '../utils/errorHandler.ts';

// Minimal valid PDF with text layer
const SAMPLE_VALID_PDF_BUFFER = Buffer.from(
`%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length 260 >> stream
BT
/F1 12 Tf
72 720 Td
(Jane Doe - Staff Cloud Architect) Tj
0 -20 Td
(Core Competencies: Kubernetes, Go, Distributed Systems, Terraform, AWS) Tj
0 -20 Td
(Led migration of 40 microservices reducing annual cloud spend by 32 percent) Tj
ET
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000244 00000 n 
0000000555 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
622
%%EOF`
);

// Scanned PDF with no text layer
const SAMPLE_SCANNED_EMPTY_PDF_BUFFER = Buffer.from(
`%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >> endobj
4 0 obj << /Length 12 >> stream
q
Q
endstream endobj
xref
0 5
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000204 00000 n 
trailer << /Size 5 /Root 1 0 R >>
startxref
266
%%EOF`
);

/**
 * Helper to generate a minimal valid DOCX buffer
 */
async function generateValidDocxBuffer(textContent: string): Promise<Buffer> {
  const zip = new JSZip();
  zip.file(
    '[Content_Types].xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'
  );
  zip.file(
    '_rels/.rels',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'
  );
  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${textContent}</w:t></w:r></w:p></w:body></w:document>`
  );
  return zip.generateAsync({ type: 'nodebuffer' });
}

test('detectDocumentFormat correctly identifies PDF magic bytes (%PDF)', () => {
  const format = resumeProcessingService.detectDocumentFormat(SAMPLE_VALID_PDF_BUFFER, 'resume.pdf');
  assert.equal(format, 'pdf');
});

test('detectDocumentFormat rejects spoofed MIME type (reported PDF but binary is executable)', () => {
  const fakePdfBuffer = Buffer.from('MZThisIsAnExecutableFileDisguisedAsPdf');
  assert.throws(
    () => resumeProcessingService.detectDocumentFormat(fakePdfBuffer, 'trojan.pdf', 'application/pdf'),
    (err: AppError) => {
      return err.code === 'SPOOFED_MIME_TYPE';
    }
  );
});

test('detectDocumentFormat rejects incorrect file extensions', () => {
  const textBuffer = Buffer.from('Plain text file content here');
  assert.throws(
    () => resumeProcessingService.detectDocumentFormat(textBuffer, 'resume.txt'),
    (err: AppError) => {
      return err.code === 'UNSUPPORTED_EXTENSION';
    }
  );
});

test('detectDocumentFormat rejects executable with .exe extension', () => {
  const exeBuffer = Buffer.from('MZExecutableCode');
  assert.throws(
    () => resumeProcessingService.detectDocumentFormat(exeBuffer, 'malware.exe'),
    (err: AppError) => {
      return err.code === 'UNSUPPORTED_EXTENSION';
    }
  );
});

test('assertMacroSafety rejects macro-enabled .docm files', () => {
  const dummyBuffer = Buffer.from('PK\x03\x04dummy-content');
  assert.throws(
    () => resumeProcessingService.inspectDocxArchiveSafety(dummyBuffer, 'resume.docm'),
    (err: AppError) => {
      return err.code === 'MACRO_DOCUMENT_PROHIBITED';
    }
  );
});

test('inspectDocxArchiveSafety rejects malicious archive with path traversal (../)', async () => {
  const zip = new JSZip();
  zip.file('../../etc/passwd', 'root:x:0:0');
  const buffer = await zip.generateAsync({ type: 'nodebuffer' });

  assert.throws(
    () => resumeProcessingService.inspectDocxArchiveSafety(buffer, 'attack.docx'),
    (err: AppError) => {
      return err.code === 'MALICIOUS_ARCHIVE_ENTRY';
    }
  );
});

test('parseResumeFile successfully extracts text from valid PDF', async () => {
  const result = await resumeProcessingService.parseResumeFile(
    SAMPLE_VALID_PDF_BUFFER,
    'jane_doe_resume.pdf',
    'application/pdf'
  );

  assert.equal(result.fileName, 'jane_doe_resume.pdf');
  assert.equal(result.detectedFormat, 'pdf');
  assert.ok(result.sanitizedText.includes('Jane Doe - Staff Cloud Architect'));
  assert.ok(result.wordCount > 10);
  assert.equal(result.pageCount, 1);
});

test('parseResumeFile successfully extracts text from valid DOCX', async () => {
  const docxBuffer = await generateValidDocxBuffer(
    'Alex Vance - Lead Systems Engineer with 8 years building distributed data pipelines in Node.js and TypeScript.'
  );

  const result = await resumeProcessingService.parseResumeFile(
    docxBuffer,
    'alex_vance.docx',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  );

  assert.equal(result.fileName, 'alex_vance.docx');
  assert.equal(result.detectedFormat, 'docx');
  assert.ok(result.sanitizedText.includes('Alex Vance - Lead Systems Engineer'));
  assert.ok(result.wordCount > 10);
});

test('parseResumeFile detects scanned image-only PDF and throws SCANNED_PDF_UNSUPPORTED', async () => {
  await assert.rejects(
    async () => {
      await resumeProcessingService.parseResumeFile(
        SAMPLE_SCANNED_EMPTY_PDF_BUFFER,
        'scanned_resume.pdf',
        'application/pdf'
      );
    },
    (err: AppError) => {
      return (
        err.code === 'SCANNED_PDF_UNSUPPORTED' &&
        err.message.includes('Scanned documents are currently unsupported until OCR capabilities are implemented')
      );
    }
  );
});

test('parseResumeFile rejects oversized files exceeding maximum size limit', async () => {
  const oversizedBuffer = Buffer.alloc(6 * 1024 * 1024); // 6MB > 5MB default
  await assert.rejects(
    async () => {
      await resumeProcessingService.parseResumeFile(oversizedBuffer, 'huge_resume.pdf', 'application/pdf');
    },
    (err: AppError) => {
      return err.code === 'FILE_TOO_LARGE';
    }
  );
});

test('parseResumeFile rejects empty 0-byte upload', async () => {
  await assert.rejects(
    async () => {
      await resumeProcessingService.parseResumeFile(Buffer.alloc(0), 'empty.pdf');
    },
    (err: AppError) => {
      return err.code === 'EMPTY_UPLOAD';
    }
  );
});

test('withTemporaryFile guarantees cleanup of temporary files on success and failure', async () => {
  let createdFilePath = '';

  // 1. Test success cleanup
  await resumeProcessingService.withTemporaryFile(Buffer.from('temp-data'), 'tmp', async (filePath) => {
    createdFilePath = filePath;
    assert.ok(fs.existsSync(filePath), 'Temp file should exist during execution');
    return 'ok';
  });
  assert.ok(!fs.existsSync(createdFilePath), 'Temp file should be deleted after successful execution');

  // 2. Test failure cleanup
  let failFilePath = '';
  await assert.rejects(
    async () => {
      await resumeProcessingService.withTemporaryFile(Buffer.from('temp-data-fail'), 'tmp', async (filePath) => {
        failFilePath = filePath;
        assert.ok(fs.existsSync(filePath), 'Temp file should exist during execution before throw');
        throw new Error('Simulated processing failure');
      });
    },
    /Simulated processing failure/
  );
  assert.ok(!fs.existsSync(failFilePath), 'Temp file should be deleted even after an exception occurs');
});

test('parseResumeFile successfully handles valid 274.3 KB PDF document', async () => {
  // Construct a realistic 274.3 KB PDF with valid PDF trailer and structure
  const paddingSize = 274.3 * 1024 - SAMPLE_VALID_PDF_BUFFER.length;
  const paddingStream = Buffer.alloc(Math.max(0, Math.floor(paddingSize)), ' % padding comment to simulate realistic 274kb document\n');
  const realistic274KbPdf = Buffer.concat([SAMPLE_VALID_PDF_BUFFER, paddingStream, Buffer.from('\n%%EOF')]);

  const result = await resumeProcessingService.parseResumeFile(
    realistic274KbPdf,
    'candidate_portfolio_274kb.pdf',
    'application/pdf; charset=binary'
  );

  assert.equal(result.detectedFormat, 'pdf');
  assert.equal(result.fileName, 'candidate_portfolio_274kb.pdf');
  assert.ok(result.fileSizeBytes >= 270 * 1024);
  assert.ok(result.sanitizedText.includes('Jane Doe - Staff Cloud Architect'));
  assert.ok(result.wordCount > 10);
});

test('detectDocumentFormat normalizes MIME types with parameters and accepts alternative valid types', () => {
  // Parameters like charset
  const fmt1 = resumeProcessingService.detectDocumentFormat(
    SAMPLE_VALID_PDF_BUFFER,
    'resume.pdf',
    'application/pdf; charset=UTF-8'
  );
  assert.equal(fmt1, 'pdf');

  // Alternative PDF MIME types
  const fmt2 = resumeProcessingService.detectDocumentFormat(
    SAMPLE_VALID_PDF_BUFFER,
    'resume.pdf',
    'application/x-pdf'
  );
  assert.equal(fmt2, 'pdf');
});

test('sanitizeFileName preserves extension on long and special-character filenames', () => {
  const longName = 'a'.repeat(120) + '.pdf';
  const sanitized = resumeProcessingService.sanitizeFileName(longName);
  assert.ok(sanitized.endsWith('.pdf'));
  assert.ok(sanitized.length <= 100);

  const specialChars = 'Alex Vance Resume (v2.1) [2026]!.docx';
  const sanitizedSpecial = resumeProcessingService.sanitizeFileName(specialChars);
  assert.ok(sanitizedSpecial.endsWith('.docx'));
  assert.ok(!sanitizedSpecial.includes('('));
});

test('detectDocumentFormat rejects buffers under 4 bytes with INVALID_FILE_BUFFER', () => {
  assert.throws(
    () => resumeProcessingService.detectDocumentFormat(Buffer.from('PDF'), 'short.pdf'),
    (err: AppError) => err.code === 'INVALID_FILE_BUFFER'
  );
});
