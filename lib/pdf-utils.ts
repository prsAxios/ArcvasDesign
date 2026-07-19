import * as pdfjsLib from "pdfjs-dist";
import type { PDFDocumentProxy } from "pdfjs-dist";

let workerConfigured = false;

function ensureWorker() {
  if (workerConfigured) return;
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  workerConfigured = true;
}

export async function loadPdf(file: File): Promise<PDFDocumentProxy> {
  ensureWorker();
  const buffer = await file.arrayBuffer();
  const task = pdfjsLib.getDocument({ data: buffer });
  return task.promise;
}

export interface RenderedPdfPage {
  dataUrl: string;
  pixelWidth: number;
  pixelHeight: number;
  pageWidthPt: number;
  pageHeightPt: number;
}

/**
 * Renders one PDF page to a PNG data URL at a resolution high enough for
 * crisp on-canvas editing and export. `targetLongEdge` caps the raster size.
 */
export async function renderPdfPageToImage(
  pdf: PDFDocumentProxy,
  pageNumber: number,
  targetLongEdge = 2200
): Promise<RenderedPdfPage> {
  const page = await pdf.getPage(pageNumber);
  const baseViewport = page.getViewport({ scale: 1 });
  const longEdge = Math.max(baseViewport.width, baseViewport.height);
  const scale = Math.min(4, targetLongEdge / longEdge);
  const viewport = page.getViewport({ scale: Math.max(scale, 1) });

  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create 2D context for PDF render");

  await page.render({ canvas, canvasContext: ctx, viewport }).promise;

  return {
    dataUrl: canvas.toDataURL("image/png"),
    pixelWidth: canvas.width,
    pixelHeight: canvas.height,
    pageWidthPt: baseViewport.width,
    pageHeightPt: baseViewport.height,
  };
}
