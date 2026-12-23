const BYTE_ORDER_MARK = "\uFEFF";

/** Offers a text file as download. The byte order mark lets Excel recognise UTF-8. */
export function downloadCsv(filename: string, content: string): void {
  const url = URL.createObjectURL(
    new Blob([BYTE_ORDER_MARK, content], { type: "text/csv;charset=utf-8" }),
  );
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
