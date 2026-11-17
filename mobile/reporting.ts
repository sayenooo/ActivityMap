/** Fixed reasons; free-form text is never required. */
export const REPORT_REASONS = [
  {value: 'harassment', label: 'Harassment'},
  {value: 'spam', label: 'Spam'},
  {value: 'unsafe', label: 'Unsafe behavior'},
  {value: 'other', label: 'Other'},
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]['value'];

export function cleanReportDetails(value: string): string {
  const trimmed = value.trim();
  if (trimmed.length > 500 || /[\u0000-\u001f\u007f]/.test(trimmed))
    throw new Error('Details must be 500 characters or fewer and contain no control characters.');
  return trimmed;
}
