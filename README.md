# ArcvasDesign

A lightweight, self-hosted, Canva-style editor for adding logos and text
overlays to images and PDFs. Everything runs client-side in the browser —
there's no backend, no accounts, and no file ever leaves your machine.

## Stack

- **Next.js 16 (App Router) + TypeScript**
- **Tailwind CSS v4** for styling
- **Fabric.js v6** as the canvas engine (drag/resize/rotate handles, object
  model, high-res export)
- **pdf.js** to rasterize PDF pages onto the canvas as a background layer
- **react-dropzone** for uploads
- **zustand** for lightweight UI state
- **jsPDF** to wrap an edited PDF page back into a `.pdf` on export

## Getting started

```bash
npm install
npm run dev
```

Then open http://localhost:3000. `npm install` also copies the pdf.js
worker file into `/public` via a `postinstall` script — if PDFs stop
rendering after an update, re-run `npm install`.

```bash
npm run build   # production build
npm run start   # run the production build
npm run lint     # eslint
```

## Using it

1. Drop an image (JPG/PNG/WEBP/SVG) or a PDF onto the canvas. Multi-page
   PDFs prompt you to pick a page; that page is rasterized and becomes the
   base layer.
2. **Logo** in the toolbar adds a logo/watermark image you can drag, resize
   (corner handles), and rotate. The right-hand panel gives you an opacity
   slider, quick-position presets (corners/center), a lock-aspect-ratio
   toggle, and a "tile as repeated watermark" option that replaces the
   single logo with a repeating pattern across the canvas.
3. **Text** adds an editable text box. The properties panel gives you font
   family (Inter, Poppins, Roboto, Montserrat, Nunito Sans, Playfair
   Display, Lato), size, color, bold/italic/underline, alignment, letter
   spacing, and line height.
4. The **left panel** lists every layer — reorder with the up/down arrows,
   toggle visibility, click to select, or delete. The background image is
   always locked at the bottom.
5. **Ctrl+Z / Ctrl+Shift+Z** undo/redo, **Delete** removes the selected
   element, and the **arrow keys** nudge it (hold Shift to nudge by 10px).
   Zoom controls and "fit to screen" sit in a floating pill under the
   canvas — zoom is just a view scale, so it never affects your export
   resolution.
6. **Export** (top right) gives you a high-resolution PNG or JPG rendered
   at the original source image's pixel dimensions, regardless of how big
   the on-screen canvas is. If you started from a PDF, you also get a
   "PDF" option that wraps the edited page back into a PDF at the source
   page's exact point dimensions.

Your work is auto-saved to `localStorage` as you go (debounced), so a
reload or accidental tab close offers a "Restore" banner. There's no
cloud storage — clearing your browser storage clears the draft too.

## How the canvas/layer system works

- `lib/canvas/EditorCanvas.ts` is a thin class that owns a single Fabric
  `Canvas` instance and is the only place that talks to Fabric directly.
  React components never touch Fabric objects themselves — they call
  methods on this class (`addLogo`, `addText`, `setOpacity`,
  `bringForward`, `undo`, `exportDataUrl`, ...) and receive updates through
  three callbacks (`onLayersChange`, `onSelectionChange`,
  `onHistoryChange`) that feed into a small zustand store
  (`store/useEditorStore.ts`).
- Every non-background object gets a `data: { id, kind, name, lockAspect? }`
  field. `kind` (`logo` / `logo-tile` / `text` / `background`) is what the
  properties panel uses to decide which controls to show, and `id` is a
  stable UUID used to look objects up by id instead of relying on Fabric's
  internal object references.
- **Layers** are just `canvas.getObjects()` reversed (top of the stack
  shown first) and reordered with Fabric's native
  `bringObjectForward` / `sendObjectBackwards` / `bringObjectToFront` /
  `sendObjectToBack`.
- **Undo/redo** is a simple JSON snapshot stack: `canvas.toObject(['data'])`
  is serialized on every `object:added` / `object:removed` /
  `object:modified` event (and once explicitly, via `commitPendingChange()`,
  after a slider/color-picker drag ends so continuous input only creates
  one history entry). Undo/redo just replays `canvas.loadFromJSON(...)`
  against the stack.
- **Background layer**: the source image (or rasterized PDF page) is added
  as a locked (`selectable: false`), non-deletable Fabric image scaled to
  fill the on-screen canvas. The canvas's logical pixel dimensions are the
  *display* size; the original full-resolution pixel dimensions are kept
  separately so export can scale back up (`canvas.toDataURL({ multiplier })`)
  without any manual re-implementation of high-res rendering.
- **Zoom** is a pure CSS `transform: scale()` on the canvas wrapper — it
  never touches Fabric's coordinate system, so object positions and export
  resolution stay independent of how zoomed-in you are.

## Project structure

```
app/
  layout.tsx        Root layout, loads Google Fonts by real family name
                     (Fabric renders canvas text via the browser's font
                     stack, so fonts must be loaded under their real name,
                     not next/font's scoped class names)
  page.tsx           Thin ssr:false dynamic wrapper (Fabric/pdf.js touch
                     browser-only globals at import time and crash Next's
                     server prerender otherwise)
  globals.css        Design tokens (dark by default, .light overrides)
components/
  HomeClient.tsx     Page composition, file intake (image/PDF), draft
                     autosave/restore
  canvas/
    CanvasEditor.tsx Mounts the <canvas>, zoom, keyboard shortcuts
    EditorContext.tsx React context exposing the EditorCanvas instance
  panels/
    Toolbar.tsx
    LayersPanel.tsx
    PropertiesPanel.tsx  Context-sensitive: text controls vs. logo controls
  upload/
    UploadZone.tsx   react-dropzone drag-and-drop / click-to-upload
lib/
  canvas/EditorCanvas.ts  The Fabric engine wrapper described above
  pdf-utils.ts       pdf.js: load a PDF, rasterize a page to an image
  export-utils.ts     Trigger downloads, wrap an image into a PDF
  draft-storage.ts   localStorage draft persistence
  fonts.ts           Google Fonts stylesheet URL
  types.ts           Shared types + the font/quick-position option lists
store/
  useEditorStore.ts  zustand store for theme, layers, selection, zoom, etc.
scripts/
  copy-pdf-worker.mjs  postinstall: copies pdf.js's worker into /public
```

## Notes & v1 scope

- No accounts, no cloud storage, no collaboration — this is a personal,
  single-user tool, by design.
- SVG uploads are supported as a background image but are rasterized (not
  kept as vector) once placed on the canvas.
- Mobile (below the `lg` breakpoint) collapses the layers/properties
  panels into slide-in drawers opened from the toolbar rather than showing
  three columns at once; editing still works, it's just optimized for
  larger screens.
