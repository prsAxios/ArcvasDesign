import { jsPDF } from "jspdf";

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/**
 * Wraps a rendered PNG/JPEG data URL into a single-page PDF matching the
 * original PDF page's point dimensions, so the exported file keeps the
 * same physical page size as the source document.
 */
export function exportImageAsPdf(
  dataUrl: string,
  pageWidthPt: number,
  pageHeightPt: number,
  filename: string
) {
  const orientation = pageWidthPt >= pageHeightPt ? "l" : "p";
  const pdf = new jsPDF({
    orientation,
    unit: "pt",
    format: [pageWidthPt, pageHeightPt],
  });
  pdf.addImage(dataUrl, "PNG", 0, 0, pageWidthPt, pageHeightPt, undefined, "FAST");
  pdf.save(filename);
}
