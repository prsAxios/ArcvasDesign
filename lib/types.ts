export type ObjectKind = "background" | "logo" | "logo-tile" | "text";

export interface LayerInfo {
  id: string;
  kind: ObjectKind;
  name: string;
  visible: boolean;
  locked: boolean;
}

export interface SourceFileMeta {
  name: string;
  type: "image" | "pdf";
  /** Original pixel width/height of the source page/image (used for high-res export). */
  originalWidth: number;
  originalHeight: number;
  /** For PDFs: page dimensions in PDF points, and which page was chosen. */
  pdf?: {
    pageNumber: number;
    pageCount: number;
    pageWidthPt: number;
    pageHeightPt: number;
  };
}

export const FONT_OPTIONS = [
  { label: "Inter", value: "Inter, sans-serif" },
  { label: "Poppins", value: "Poppins, sans-serif" },
  { label: "Roboto", value: "Roboto, sans-serif" },
  { label: "Montserrat", value: "Montserrat, sans-serif" },
  { label: "Nunito Sans", value: "Nunito Sans, sans-serif" },
  { label: "Playfair Display", value: "Playfair Display, serif" },
  { label: "Lato", value: "Lato, sans-serif" },
] as const;

export type FontValue = (typeof FONT_OPTIONS)[number]["value"];

export const QUICK_POSITIONS = [
  "top-left",
  "top-right",
  "bottom-left",
  "bottom-right",
  "center",
] as const;

export type QuickPosition = (typeof QUICK_POSITIONS)[number];
