import React, { useState } from 'react';
import { formatSummaryAsText } from '../../services/summarizerService';

export default function AiSummaryResult({ result, onReset }) {
  const [copied, setCopied] = useState(false);

  if (!result || !result.summary) return null;

  const { document_title, page_count, chunked, summary } = result;

  const handleCopy = async () => {
    const text = formatSummaryAsText(result);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback copy method
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownload = () => {
    const text = formatSummaryAsText(result);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const safeTitle = (document_title || 'ScholarSync_Summary')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .slice(0, 60);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeTitle}_Summary.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="flex flex-col gap-gutter-md" aria-label="AI Summary Results">
      {/* Header Toolbar */}
      <div className="bg-light-surface-container-low border border-primary-lavender/40 rounded-lg p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm min-w-0">
          <div className="w-9 h-9 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              auto_awesome
            </span>
          </div>
          <div className="min-w-0">
            <h2 className="font-title text-title-md text-light-on-surface truncate">
              AI Summary: {document_title}
            </h2>
            <p className="text-body-sm text-light-on-surface-variant">
              Generated from {page_count} {page_count === 1 ? 'page' : 'pages'}
              {chunked ? ' · Multi-section synthesis' : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-md hover:border-primary-lavender transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {copied ? 'check' : 'content_copy'}
            </span>
            <span>{copied ? 'Copied!' : 'Copy Summary'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-md hover:border-primary-lavender transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              download
            </span>
            <span>Download Summary</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-primary-lavender transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              refresh
            </span>
            <span>Summarize Another Document</span>
          </button>
        </div>
      </div>

      {/* 4 Structured Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
        {/* 1. Overview */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
          <header className="flex items-center gap-gutter-sm pb-gutter-xs border-b border-light-outline-variant">
            <span className="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">
              article
            </span>
            <h3 className="font-title text-title-md text-light-on-surface">1. Overview</h3>
          </header>
          <p className="text-body-md text-light-on-surface leading-relaxed">{summary.overview}</p>
        </article>

        {/* 2. Important Topics */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
          <header className="flex items-center gap-gutter-sm pb-gutter-xs border-b border-light-outline-variant">
            <span className="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">
              topic
            </span>
            <h3 className="font-title text-title-md text-light-on-surface">2. Important Topics</h3>
          </header>
          {summary.important_topics?.length > 0 ? (
            <ul className="flex flex-col gap-gutter-xs text-body-md text-light-on-surface list-disc pl-5">
              {summary.important_topics.map((topic, idx) => (
                <li key={idx}>{topic}</li>
              ))}
            </ul>
          ) : (
            <p className="text-body-sm text-light-on-surface-variant">No separate topics listed.</p>
          )}
        </article>

        {/* 3. Key Points */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
          <header className="flex items-center gap-gutter-sm pb-gutter-xs border-b border-light-outline-variant">
            <span className="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">
              checklist
            </span>
            <h3 className="font-title text-title-md text-light-on-surface">3. Key Points</h3>
          </header>
          {summary.key_points?.length > 0 ? (
            <ul className="flex flex-col gap-gutter-xs text-body-md text-light-on-surface list-disc pl-5">
              {summary.key_points.map((point, idx) => (
                <li key={idx}>{point}</li>
              ))}
            </ul>
          ) : (
            <p className="text-body-sm text-light-on-surface-variant">No key points extracted.</p>
          )}
        </article>

        {/* 4. Important Definitions */}
        <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
          <header className="flex items-center gap-gutter-sm pb-gutter-xs border-b border-light-outline-variant">
            <span className="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">
              menu_book
            </span>
            <h3 className="font-title text-title-md text-light-on-surface">4. Important Definitions</h3>
          </header>
          {summary.important_definitions?.length > 0 ? (
            <dl className="flex flex-col gap-gutter-sm text-body-md">
              {summary.important_definitions.map((item, idx) => (
                <div key={idx} className="p-2.5 rounded bg-light-surface-container-low/70">
                  <dt className="font-label text-label-md text-light-primary">{item.term}</dt>
                  <dd className="text-body-sm text-light-on-surface mt-0.5">{item.definition}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-body-sm text-light-on-surface-variant">
              No explicit definitions were present in this document.
            </p>
          )}
        </article>
      </div>
    </section>
  );
}
