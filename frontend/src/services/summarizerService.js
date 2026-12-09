import { apiUploadWithProgress } from '../lib/apiClient';

export const MAX_PDF_BYTES = 25 * 1024 * 1024;

export function validateLocalPdfFile(file) {
  if (!file) {
    return 'Please select a PDF file to summarize.';
  }
  const isPdfType =
    file.type === 'application/pdf' ||
    file.type === 'application/x-pdf' ||
    file.name.toLowerCase().endsWith('.pdf');
  if (!isPdfType) {
    return 'Invalid file type. Only PDF (.pdf) documents are supported.';
  }
  if (file.size === 0) {
    return 'The selected PDF file is empty.';
  }
  if (file.size > MAX_PDF_BYTES) {
    return 'This PDF exceeds the 25 MB file size limit.';
  }
  return null;
}

export async function summarizeUploadedPdf(file, onProgress) {
  const formData = new FormData();
  formData.append('file', file);
  return apiUploadWithProgress('/api/summarize', formData, {
    method: 'POST',
    onProgress,
  });
}

export async function summarizeLibraryResource(resourceId) {
  const formData = new FormData();
  formData.append('resource_id', resourceId);
  return apiUploadWithProgress('/api/summarize', formData, {
    method: 'POST',
  });
}

export function formatSummaryAsText(result) {
  if (!result || !result.summary) return '';
  const { document_title, page_count, summary } = result;
  const lines = [
    `ScholarSync AI Summary: ${document_title}`,
    `Pages analyzed: ${page_count}`,
    '',
    '1. OVERVIEW',
    summary.overview,
    '',
    '2. IMPORTANT TOPICS',
    ...(summary.important_topics || []).map((t) => `- ${t}`),
    '',
    '3. KEY POINTS',
    ...(summary.key_points || []).map((p) => `- ${p}`),
    '',
    '4. IMPORTANT DEFINITIONS',
    ...(summary.important_definitions || []).map((d) => `- ${d.term}: ${d.definition}`),
    '',
  ];
  return lines.join('\n');
}
