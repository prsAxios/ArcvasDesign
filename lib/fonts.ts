/**
 * Fabric.js draws text directly onto a <canvas> using `ctx.font`, so the
 * font family name used in fabric objects must match a real, already-loaded
 * @font-face on the page (next/font's scoped class names won't do). We load
 * the families below via the Google Fonts CSS API in the document <head>.
 */
export const GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?" +
  [
    "family=Inter:ital,wght@0,400;0,500;0,600;0,700;1,400",
    "family=Poppins:ital,wght@0,400;0,500;0,600;0,700;1,400",
    "family=Roboto:ital,wght@0,400;0,500;0,700;1,400",
    "family=Montserrat:ital,wght@0,400;0,500;0,600;0,700;1,400",
    "family=Nunito+Sans:ital,wght@0,400;0,600;0,700;1,400",
    "family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400",
    "family=Lato:ital,wght@0,400;0,700;1,400",
  ].join("&") +
  "&display=swap";

/** Waits for the document's fonts to finish loading (best-effort). */
export async function waitForFonts(): Promise<void> {
  if (typeof document === "undefined" || !("fonts" in document)) return;
  try {
    await (document as Document & { fonts: FontFaceSet }).fonts.ready;
  } catch {
    // ignore
  }
}
