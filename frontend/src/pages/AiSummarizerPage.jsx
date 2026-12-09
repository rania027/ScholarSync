import React, { useEffect, useMemo, useRef, useState } from 'react';
import AppShell from '../components/layout/AppShell';
import AiSummaryResult from '../components/summarizer/AiSummaryResult';
import { formatFileSize } from '../lib/formatters';
import { fetchResources } from '../services/resourcesService';
import {
  summarizeLibraryResource,
  summarizeUploadedPdf,
  validateLocalPdfFile,
} from '../services/summarizerService';

export default function AiSummarizerPage() {
  const fileInputRef = useRef(null);

  const [libraryResources, setLibraryResources] = useState([]);
  const [libraryLoading, setLibraryLoading] = useState(true);
  const [libraryError, setLibraryError] = useState('');
  const [existingSearch, setExistingSearch] = useState('');

  // Selected source: either { type: 'upload', file } or { type: 'library', resource }
  const [selectedSource, setSelectedSource] = useState(null);
  const [dragActive, setDragActive] = useState(false);

  // Workflow states: 'idle' | 'processing' | 'results' | 'error'
  const [status, setStatus] = useState('idle');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorInfo, setErrorInfo] = useState({ title: '', message: '' });
  const [summaryResult, setSummaryResult] = useState(null);

  useEffect(() => {
    let active = true;
    async function loadLibraryResources() {
      setLibraryLoading(true);
      setLibraryError('');
      try {
        const { items } = await fetchResources({ page: 1, pageSize: 50 });
        if (active) setLibraryResources(items);
      } catch (err) {
        if (active) setLibraryError(err.message || 'Unable to load ScholarSync library resources.');
      } finally {
        if (active) setLibraryLoading(false);
      }
    }
    loadLibraryResources();
    return () => {
      active = false;
    };
  }, []);

  const filteredResources = useMemo(() => {
    const q = existingSearch.trim().toLowerCase();
    if (!q) return libraryResources;
    return libraryResources.filter(
      (r) =>
        (r.title || '').toLowerCase().includes(q) ||
        (r.subject || '').toLowerCase().includes(q) ||
        (r.category || '').toLowerCase().includes(q)
    );
  }, [libraryResources, existingSearch]);

  const handleFileSelection = (file) => {
    if (!file) return;
    const validationErr = validateLocalPdfFile(file);
    if (validationErr) {
      setSelectedSource(null);
      setStatus('error');
      setErrorInfo({
        title: 'Invalid PDF file',
        message: validationErr,
      });
      return;
    }

    setSelectedSource({ type: 'upload', file });
    setSummaryResult(null);
    setErrorInfo({ title: '', message: '' });
    setStatus('idle');
  };

  const handleSelectLibraryResource = (resource) => {
    setSelectedSource({ type: 'library', resource });
    setSummaryResult(null);
    setErrorInfo({ title: '', message: '' });
    setStatus('idle');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer?.files?.[0]) {
      handleFileSelection(e.dataTransfer.files[0]);
    }
  };

  const handleReset = () => {
    setSelectedSource(null);
    setSummaryResult(null);
    setErrorInfo({ title: '', message: '' });
    setUploadProgress(0);
    setStatus('idle');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleRunSummarization = async () => {
    if (!selectedSource) return;
    setStatus('processing');
    setUploadProgress(0);
    setErrorInfo({ title: '', message: '' });
    setSummaryResult(null);

    try {
      let response;
      if (selectedSource.type === 'upload') {
        response = await summarizeUploadedPdf(selectedSource.file, (pct) => {
          setUploadProgress(pct);
        });
      } else {
        response = await summarizeLibraryResource(selectedSource.resource.id);
      }

      setSummaryResult(response);
      setStatus('results');
    } catch (err) {
      const code = err?.code || '';
      let title = 'Summarization failed';
      if (code === 'SCANNED_PDF_NO_TEXT' || code === 'UNREADABLE_PDF' || code === 'INVALID_PDF') {
        title = 'Unsupported or unreadable PDF';
      } else if (code === 'GEMINI_NOT_CONFIGURED') {
        title = 'AI service not configured';
      } else if (code === 'GEMINI_QUOTA_EXCEEDED') {
        title = 'AI quota limit reached';
      } else if (code === 'NETWORK_ERROR') {
        title = 'Backend connection unavailable';
      }

      setErrorInfo({
        title,
        message:
          err.message || 'We encountered an unexpected error while generating your summary. Please try again.',
      });
      setStatus('error');
    }
  };

  const selectedName =
    selectedSource?.type === 'upload'
      ? selectedSource.file.name
      : selectedSource?.type === 'library'
        ? selectedSource.resource.title
        : '';

  const selectedInfo =
    selectedSource?.type === 'upload'
      ? `${formatFileSize(selectedSource.file.size)} · Uploaded PDF`
      : selectedSource?.type === 'library'
        ? `${formatFileSize(selectedSource.resource.file_size)} · ${selectedSource.resource.subject}`
        : '';

  const isLargeFile =
    selectedSource?.type === 'upload'
      ? selectedSource.file.size > 5 * 1024 * 1024
      : (selectedSource?.resource?.file_size || 0) > 5 * 1024 * 1024;

  return (
    <AppShell title="AI Notes Summarizer" maxWidthClass="max-w-5xl">
      {/* Page Heading */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-light-primary-container text-light-primary font-label text-label-md mb-gutter-xs">
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              auto_awesome
            </span>
            <span>AI Study Assistant</span>
          </div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">AI Notes Summarizer</h1>
          <p className="text-body-md text-light-on-surface-variant mt-gutter-xs">
            Turn lengthy academic notes into clear, concise study material.
          </p>
        </div>
      </div>

      {/* Source Selection Area */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md items-stretch">
        {/* Option A: Upload PDF */}
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface">Option A: Upload PDF</h2>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">Max 25 MB</span>
          </div>

          <div
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            role="button"
            tabIndex={0}
            className={`flex-1 min-h-[180px] border-2 border-dashed border-primary-lavender rounded-md p-gutter-lg flex flex-col items-center justify-center text-center gap-gutter-sm cursor-pointer transition-colors duration-state-change ${
              dragActive
                ? 'bg-light-surface-container-low'
                : 'bg-light-surface-container-low/50 hover:bg-light-surface-container-low'
            }`}
          >
            <div className="w-11 h-11 rounded-full bg-light-primary-container text-light-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                upload_file
              </span>
            </div>
            <div>
              <p className="font-title text-title-md text-light-on-surface">
                Drag &amp; drop your PDF notes here
              </p>
              <p className="text-body-sm text-light-on-surface-variant mt-1">
                Accepted file type: PDF · Maximum file size: 25 MB
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              onChange={(e) => handleFileSelection(e.target.files?.[0])}
            />
            <span className="mt-1 inline-flex items-center gap-1.5 px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                attach_file
              </span>
              <span>Upload PDF</span>
            </span>
          </div>
        </div>

        {/* Option B: Select Existing Resource */}
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-md text-light-on-surface">
            Option B: Select Existing Resource
          </h2>
          <div className="relative flex items-center">
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 pointer-events-none"
            >
              search
            </span>
            <input
              type="search"
              value={existingSearch}
              onChange={(e) => setExistingSearch(e.target.value)}
              placeholder="Search ScholarSync PDFs..."
              aria-label="Search existing resources"
              className="w-full pl-9 pr-3.5 py-2 rounded bg-light-surface border border-light-outline-variant text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-primary-lavender"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs max-h-48 overflow-y-auto pr-1">
            {libraryLoading && (
              <p className="text-body-sm text-light-on-surface-variant py-4 text-center">
                Loading library resources...
              </p>
            )}

            {!libraryLoading && libraryError && (
              <p className="text-body-sm text-light-error py-2">{libraryError}</p>
            )}

            {!libraryLoading && !libraryError && filteredResources.length === 0 && (
              <p className="text-body-sm text-light-on-surface-variant py-4 text-center">
                {libraryResources.length === 0
                  ? 'No resources available in the library yet. Upload a PDF in Option A.'
                  : 'No library resources match your search.'}
              </p>
            )}

            {!libraryLoading &&
              !libraryError &&
              filteredResources.map((res) => {
                const isSelected =
                  selectedSource?.type === 'library' && selectedSource.resource.id === res.id;
                return (
                  <button
                    key={res.id}
                    type="button"
                    onClick={() => handleSelectLibraryResource(res)}
                    className={`w-full text-left p-2.5 rounded border flex items-center justify-between gap-2 transition-colors duration-state-change ${
                      isSelected
                        ? 'border-primary-lavender bg-light-primary-container/60'
                        : 'border-light-outline-variant hover:border-primary-lavender hover:bg-light-surface-container-low'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-label text-label-md text-light-on-surface truncate">
                        {res.title}
                      </p>
                      <p className="text-body-sm text-light-on-surface-variant truncate">
                        {res.subject}
                        {res.category ? ` · ${res.category}` : ''}
                      </p>
                    </div>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant shrink-0">
                      {formatFileSize(res.file_size)}
                    </span>
                  </button>
                );
              })}
          </div>
        </div>
      </section>

      {/* Selected Document Bar */}
      {selectedSource && status === 'idle' && (
        <section className="bg-light-surface-container-lowest border border-primary-lavender rounded-md p-gutter-md shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md min-w-0">
            <div className="w-10 h-10 rounded bg-light-primary-container text-light-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                picture_as_pdf
              </span>
            </div>
            <div className="min-w-0">
              <p className="font-title text-title-md text-light-on-surface truncate">{selectedName}</p>
              <p className="font-mono text-mono-sm text-light-on-surface-variant">{selectedInfo}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3 py-2 rounded border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low transition-colors duration-state-change"
            >
              Replace file
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-2 rounded text-light-error hover:bg-light-error-container/40 font-label text-label-md transition-colors duration-state-change"
            >
              Remove file
            </button>
            <button
              type="button"
              onClick={handleRunSummarization}
              className="inline-flex items-center gap-gutter-sm px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-primary-lavender transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                auto_awesome
              </span>
              <span>Summarize with AI</span>
            </button>
          </div>
        </section>
      )}

      {/* AI Processing State */}
      {status === 'processing' && (
        <section
          role="status"
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-xl shadow-sm text-center flex flex-col items-center gap-gutter-md"
        >
          <div className="w-14 h-14 rounded-full bg-light-primary-container text-light-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[28px] animate-spin" aria-hidden="true">
              progress_activity
            </span>
          </div>
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              {isLargeFile
                ? 'Processing large academic document...'
                : 'Analyzing your notes...'}
            </h2>
            <p className="text-body-md text-light-on-surface-variant mt-gutter-xs">
              {selectedSource?.type === 'upload' && uploadProgress < 100
                ? `Uploading PDF (${uploadProgress}%) and preparing text extraction.`
                : 'Extracting selectable text and generating your structured academic summary with Gemini.'}
            </p>
          </div>
        </section>
      )}

      {/* Error / Unsupported PDF State */}
      {status === 'error' && (
        <section
          role="alert"
          className="bg-light-surface-container-lowest border border-light-error/30 rounded-lg p-gutter-xl shadow-sm text-center flex flex-col items-center gap-gutter-md"
        >
          <div className="w-12 h-12 rounded-full bg-light-error-container text-light-error flex items-center justify-center">
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
              error_outline
            </span>
          </div>
          <div className="max-w-lg">
            <h2 className="font-headline text-title-lg text-light-on-surface">{errorInfo.title}</h2>
            <p className="text-body-md text-light-on-surface-variant mt-gutter-xs">
              {errorInfo.message}
            </p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="px-gutter-lg py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-primary-lavender"
          >
            Try Another Document
          </button>
        </section>
      )}

      {/* AI Summary Results */}
      {status === 'results' && summaryResult && (
        <AiSummaryResult result={summaryResult} onReset={handleReset} />
      )}
    </AppShell>
  );
}
