/**
 * @file src/components/dashboard/ResumeUploadPlaceholder.tsx
 * Phase 2 Active: Resume Document Ingestion & Text Extraction.
 * Handles PDF and DOCX file uploads, drag-and-drop, and preview of sanitized extracted text.
 */

import React, { useState, useRef } from 'react';
import { uploadResume, ApiClientError } from '../../api/client.ts';
import { ParsedResumeDocument } from '../../../shared/types.ts';

interface ResumeUploadProps {
  onDocumentParsed?: (doc: ParsedResumeDocument | null) => void;
  parsedDocument?: ParsedResumeDocument | null;
  onAnalyzeDocument?: (doc: ParsedResumeDocument) => void;
  onLoadSampleCandidate?: () => void;
  onLoadIncompleteProfile?: () => void;
  isAnalyzing?: boolean;
}

// Built-in sample valid PDF buffer for instant testing
const SAMPLE_RESUME_PDF_BASE64 = 
  'JVBERi0xLjQKMSAwIG9iaiA8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4gZW5kb2JqCjIgMCBvYmogPDwgL1R5cGUgL1BhZ2VzIC9LaWRzIFszIDAgUl0gL0NvdW50IDEgPj4gZW5kb2JqCjMgMCBvYmogPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAgUiAvTWVkaWFCb3ggWzAgMCA2MTIgNzkyXSAvQ29udGVudHMgNCAwIFIgL1Jlc291cmNlcyA8PCAvRm9udCA8PCAvRjEgNSAwIFIgPj4gPj4gPj4gZW5kb2JqCjQgMCBvYmogPDwgL0xlbmd0aCAzMTAgPj4gc3RyZWFtCkJUCi9GMTIgMTIgVGYKNzIgNzIwIFRkCihBbGV4IFZhbmNlIC0gU2VuaW9yIFNvZnR3YXJlIEVuZ2luZWVyKSBUagowIC0yMCBUZAooU3VtbWFyeTogRnVsbC1zdGFjayBlbmdpbmVlciB3aXRoIDcrIHllYXJzIGJ1aWxkaW5nIHNjYWxhYmxlIGRpc3RyaWJ1dGVkIHdlYiBhcHBzLikgVGoKMCAtMjAgVGQKKFNraWxsczogVHlwZVNjcmlwdCwgUmVhY3QsIE5vZGUuanMsIEV4cHJlc3MsIFBvc3RncmVTUUwsIFB5dGhvbiwgRG9ja2VyLCBHQ1AsIFJlc3QgQVBJcykgVGoKMCAtMjAgVGQKKEV4cGVyaWVuY2U6IFN0YWZmIEVuZ2luZWVyIGF0IENsb3VkVGVjaCBTb2x1dGlvbnMgMjAyMSAtIFByZXNlbnQpIFRqCjAgLTIwIFRkCigtIEFyY2hpdGVjdGVkIGhpZ2gtdGhyb3VnaHB1dCBwYXJzaW5nIHBpcGVsaW5lIHJlZHVjaW5nIHNlcnZlciBsYXRlbmN5IGJ5IDQyIHBlcmNlbnQpIFRqCkVUCmVuZHN0cmVhbSBlbmRvYmoKNSAwIG9iaiA8PCAvVHlwZSAvRm9udCAvU3VidHlwZSAvVHlwZTEgL0Jhc2VGb250IC9IZWx2ZXRpY2EgPj4gZW5kb2JqCnhyZWYKMCA2CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDAwOSAwMDAwMCBuIAowMDAwMDAwMDU4IDAwMDAwIG4gCjAwMDAwMDAxMTUgMDAwMDAgbiAKMDAwMDAwMDI0NCAwMDAwMCBuIAowMDAwMDAwNjA1IDAwMDAwIG4gCnRyYWlsZXIgPDwgL1NpemUgNiAvUm9vdCAxIDAgUiA+PgpzdGFydHhyZWYKNjcyCiUlRU9G';

export const ResumeUploadPlaceholder: React.FC<ResumeUploadProps> = ({
  onDocumentParsed,
  parsedDocument: externalParsedDocument,
  onAnalyzeDocument,
  onLoadSampleCandidate,
  onLoadIncompleteProfile,
  isAnalyzing,
}) => {
  const [internalParsedDoc, setInternalParsedDoc] = useState<ParsedResumeDocument | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<{ code: string; message: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeDoc = externalParsedDocument !== undefined ? externalParsedDocument : internalParsedDoc;

  const validateAndSetFile = (file: File) => {
    setErrorMessage(null);
    if (!file) return false;

    const lowerName = file.name.toLowerCase();
    const isSupported = lowerName.endsWith('.pdf') || lowerName.endsWith('.docx');

    if (!isSupported) {
      setErrorMessage({
        code: 'UNSUPPORTED_FORMAT',
        message: 'Only PDF (.pdf) and Microsoft Word (.docx) files are supported.',
      });
      return false;
    }

    if (file.size === 0) {
      setErrorMessage({
        code: 'EMPTY_FILE',
        message: 'The selected file is empty (0 bytes). Please select a valid resume document.',
      });
      return false;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage({
        code: 'FILE_TOO_LARGE',
        message: `File size (${(file.size / (1024 * 1024)).toFixed(2)} MB) exceeds the 5MB limit.`,
      });
      return false;
    }

    setSelectedFile(file);
    return true;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleUpload = async (fileToUpload = selectedFile) => {
    if (!fileToUpload) return;
    setIsUploading(true);
    setErrorMessage(null);

    try {
      const parsed = await uploadResume(fileToUpload);
      setInternalParsedDoc(parsed);
      onDocumentParsed?.(parsed);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErrorMessage({
          code: err.code,
          message: err.message,
        });
      } else {
        const rawMsg = (err as Error)?.message || '';
        const userMsg =
          rawMsg.includes('match the expected pattern') || rawMsg.includes('SyntaxError')
            ? 'Failed to parse resume document: invalid document format or interrupted upload. Please ensure your PDF or DOCX file is under 5MB and try again.'
            : rawMsg || 'An unexpected error occurred during document parsing.';
        setErrorMessage({
          code: 'UPLOAD_FAILED',
          message: userMsg,
        });
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleLoadSamplePdf = () => {
    try {
      const byteCharacters = atob(SAMPLE_RESUME_PDF_BASE64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const sampleBlob = new Blob([byteArray], { type: 'application/pdf' });
      const sampleFile = new File([sampleBlob], 'sample_alex_vance_resume.pdf', { type: 'application/pdf' });

      setSelectedFile(sampleFile);
      handleUpload(sampleFile);
    } catch (err) {
      setErrorMessage({
        code: 'SAMPLE_ERROR',
        message: 'Could not initialize sample resume: ' + (err as Error).message,
      });
    }
  };

  const handleClear = () => {
    setSelectedFile(null);
    setInternalParsedDoc(null);
    setErrorMessage(null);
    onDocumentParsed?.(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleCopyText = () => {
    if (!activeDoc) return;
    navigator.clipboard.writeText(activeDoc.sanitizedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section aria-labelledby="resume-upload-heading" className="bg-white border border-slate-200 rounded-xl p-6">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div>
          <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">
            Phase 2 Milestone · Operational
          </span>
          <h2 id="resume-upload-heading" className="text-lg font-bold text-slate-900">
            Resume Document Ingestion
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
            PDF & DOCX
          </span>
        </div>
      </div>

      {/* State 1: A document has been parsed */}
      {activeDoc ? (
        <div className="mt-6 space-y-4">
          {/* Document metadata summary */}
          <div className="p-4 bg-emerald-50/50 border border-emerald-200 rounded-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-emerald-200/60">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-emerald-800 uppercase px-2 py-0.5 bg-emerald-100 rounded">
                  {activeDoc.detectedFormat.toUpperCase()}
                </span>
                <span className="text-sm font-bold text-slate-900 font-mono truncate max-w-xs">
                  {activeDoc.fileName}
                </span>
              </div>
              <button
                onClick={handleClear}
                className="text-xs text-slate-600 hover:text-slate-900 underline whitespace-nowrap self-start sm:self-auto"
              >
                Upload Different Resume
              </button>
            </div>

            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-slate-500 block text-[11px]">File Size</span>
                <span className="font-mono tabular-nums font-semibold text-slate-800">
                  {(activeDoc.fileSizeBytes / 1024).toFixed(1)} KB
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Word Count</span>
                <span className="font-mono tabular-nums font-semibold text-slate-800">
                  {activeDoc.wordCount} words
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Characters</span>
                <span className="font-mono tabular-nums font-semibold text-slate-800">
                  {activeDoc.characterCount}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px]">Pages</span>
                <span className="font-mono tabular-nums font-semibold text-slate-800">
                  {activeDoc.pageCount ?? 1}
                </span>
              </div>
            </div>
          </div>

          {/* Extracted text preview */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <div className="flex items-center justify-between px-3.5 py-2 bg-slate-50 border-b border-slate-200 text-xs">
              <span className="font-semibold text-slate-700">Sanitized Text Stream Preview</span>
              <button
                onClick={handleCopyText}
                className="text-xs text-slate-600 hover:text-slate-900 font-medium px-2 py-1 rounded hover:bg-slate-200/60 transition-colors"
              >
                {copied ? 'Copied!' : 'Copy Text'}
              </button>
            </div>
            <div className="p-3.5 bg-white text-xs font-mono text-slate-700 max-h-48 overflow-y-auto leading-relaxed whitespace-pre-wrap">
              {activeDoc.sanitizedText}
            </div>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 flex items-start gap-2">
            <svg
              className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <div>
              <strong className="text-slate-800">Document Ingested: </strong>
              Text stream extracted and ready for skill extraction, scoring, and job matching.
            </div>
          </div>

          {/* Action to trigger analysis pipeline */}
          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              Ready to evaluate profile against 52 technical roles & 10.0 rubric.
            </span>
            <button
              onClick={() => onAnalyzeDocument?.(activeDoc)}
              disabled={isAnalyzing}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition-colors disabled:opacity-60 flex items-center justify-center gap-2 shadow-xs shrink-0"
            >
              {isAnalyzing ? (
                <>
                  <svg className="w-3.5 h-3.5 animate-spin text-white" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Running Analysis Pipeline...</span>
                </>
              ) : (
                <>
                  <span>Run Career Intelligence Analysis</span>
                  <span aria-hidden="true">→</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        /* State 2: Upload dropzone */
        <div className="mt-6">
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-lg p-6 sm:p-8 text-center transition-colors cursor-pointer ${
              isDragging
                ? 'border-emerald-500 bg-emerald-50/40'
                : 'border-slate-200 hover:border-slate-300 bg-slate-50/50 hover:bg-slate-50'
            }`}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-slate-100 flex items-center justify-center text-slate-600">
              <svg
                className="w-6 h-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
                />
              </svg>
            </div>

            <span className="text-sm font-semibold text-slate-900 block">
              {selectedFile ? selectedFile.name : 'Choose a resume file or drag and drop'}
            </span>
            <span className="mt-1 text-xs text-slate-500 block">
              PDF (.pdf) or Word (.docx) up to 5MB · In-memory secure parsing
            </span>

            <input
              ref={fileInputRef}
              id="resume-file-input"
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleFileChange}
              className="sr-only"
            />
          </div>

          {/* File selected actions */}
          {selectedFile && !activeDoc && (
            <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-slate-500">Ready to parse: </span>
                  <strong className="text-slate-900 font-mono">{selectedFile.name}</strong>
                  <span className="text-slate-400"> ({(selectedFile.size / 1024).toFixed(1)} KB)</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedFile(null)}
                    disabled={isUploading}
                    className="px-3 py-1.5 text-slate-600 hover:text-slate-900 rounded font-medium transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleUpload()}
                    disabled={isUploading}
                    className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded font-medium transition-colors whitespace-nowrap disabled:opacity-60"
                  >
                    {isUploading ? 'Extracting Text...' : 'Parse Resume'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Quick sample and testing options */}
          <div className="mt-4 pt-3 border-t border-slate-100 space-y-2">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 text-xs">
              <span className="text-slate-500">Need instant testing data?</span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleLoadSamplePdf}
                  disabled={isUploading || isAnalyzing}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-medium transition-colors whitespace-nowrap disabled:opacity-60 text-xs"
                >
                  Load Sample Resume (.pdf)
                </button>
                {onLoadSampleCandidate && (
                  <button
                    type="button"
                    onClick={onLoadSampleCandidate}
                    disabled={isUploading || isAnalyzing}
                    className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg font-medium transition-colors whitespace-nowrap disabled:opacity-60 text-xs"
                  >
                    Load Sample Candidate Profile
                  </button>
                )}
                {onLoadIncompleteProfile && (
                  <button
                    type="button"
                    onClick={onLoadIncompleteProfile}
                    disabled={isUploading || isAnalyzing}
                    className="px-2.5 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-lg font-medium transition-colors whitespace-nowrap disabled:opacity-60 text-xs"
                    title="Tests insufficient evidence handling"
                  >
                    Test Incomplete Profile
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Error notification */}
      {errorMessage && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
          <div className="font-semibold">{errorMessage.code}</div>
          <div className="mt-0.5">{errorMessage.message}</div>
        </div>
      )}
    </section>
  );
};
