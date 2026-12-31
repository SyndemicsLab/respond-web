// Per RFC 4180 we use CRLF format: https://www.rfc-editor.org/info/rfc4180/#section-2
export function csvValue(value: string | number): string {
    const text = String(value);
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}
