/**
 * One field of a semicolon-separated sheet. Text a spreadsheet would run as a formula (it may come from an
 * imported file or an online product name) gets a leading apostrophe; numbers stay numbers. Quoted when it
 * holds the separator, a quote or a line break.
 */
export function csvField(value: string | number): string {
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text) && !/^-?\d+(,\d+)?$/.test(text)) text = `'${text}`;
  return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}
