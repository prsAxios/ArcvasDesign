"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import CanvasEditor from "@/components/canvas/CanvasEditor";
import Toolbar from "@/components/panels/Toolbar";
import LayersPanel from "@/components/panels/LayersPanel";
import PropertiesPanel from "@/components/panels/PropertiesPanel";
import { EditorCanvas } from "@/lib/canvas/EditorCanvas";
import { EditorEngineContext } from "@/lib/canvas/EditorContext";
import { useEditorStore } from "@/store/useEditorStore";
import { loadPdf, renderPdfPageToImage } from "@/lib/pdf-utils";
import { SourceFileMeta } from "@/lib/types";
import { saveDraft, loadDraft, clearDraft } from "@/lib/draft-storage";
import { isAuthenticated, logout } from "@/lib/auth";
import LoginPage from "@/components/LoginPage";
import { X } from "lucide-react";

function readImageFile(file: File): Promise<{
  dataUrl: string;
  width: number;
  height: number;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onload = () =>
        resolve({ dataUrl, width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = reject;
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

// ─── Auth shell (handles the login gate) ──────────────────────────────────────
export default function HomeClient() {
  const [authed, setAuthed] = useState<boolean | null>(null); // null = hydrating
  const theme = useEditorStore((s) => s.theme);

  // Apply theme class
  useEffect(() => {
    document.documentElement.classList.toggle("light", theme === "light");
  }, [theme]);

  // Read sessionStorage only after hydration
  useEffect(() => {
    setAuthed(isAuthenticated());
  }, []);

  if (authed === null) return null; // avoid flash

  if (!authed) {
    return (
      <LoginPage theme={theme} onSuccess={() => setAuthed(true)} />
    );
  }

  return <EditorShell onLogout={() => setAuthed(false)} />;
}

// ─── Editor shell (only rendered when authenticated) ─────────────────────────
function EditorShell({ onLogout }: { onLogout: () => void }) {
  const engineRef = useRef<EditorCanvas | null>(null);
  const [engine, setEngine] = useState<EditorCanvas | null>(null);
  const [hasSource, setHasSource] = useState(false);
  const [fileBaseName, setFileBaseName] = useState("arcvas-design");
  const [layersOpen, setLayersOpen] = useState(false);
  const [propsOpen, setPropsOpen] = useState(false);
  const [restoreBanner, setRestoreBanner] = useState(false);

  const [pendingPdf, setPendingPdf] = useState<{
    file: File;
    pageCount: number;
  } | null>(null);

  const sourceMeta = useEditorStore((s) => s.sourceMeta);
  const setSourceMeta = useEditorStore((s) => s.setSourceMeta);
  const revision = useEditorStore((s) => s.revision);

  useEffect(() => {
    const id = setTimeout(() => {
      if (loadDraft()) setRestoreBanner(true);
    }, 0);
    return () => clearTimeout(id);
  }, []);

  // Debounced draft autosave whenever the canvas changes.
  useEffect(() => {
    if (!hasSource || !engineRef.current || !sourceMeta) return;
    const t = setTimeout(() => {
      saveDraft(engineRef.current!.serializeDraft(), sourceMeta);
    }, 800);
    return () => clearTimeout(t);
  }, [revision, hasSource, sourceMeta]);

  const loadImageSource = useCallback(
    async (file: File) => {
      const { dataUrl, width, height } = await readImageFile(file);
      const meta: SourceFileMeta = {
        name: file.name,
        type: "image",
        originalWidth: width,
        originalHeight: height,
      };
      await engineRef.current?.loadBackground(dataUrl, width, height);
      setSourceMeta(meta);
      setFileBaseName(file.name.replace(/\.[^.]+$/, "") || "arcvas-design");
      setHasSource(true);
    },
    [setSourceMeta]
  );

  const loadPdfPage = useCallback(
    async (file: File, pageNumber: number) => {
      const pdf = await loadPdf(file);
      const page = await renderPdfPageToImage(pdf, pageNumber);
      const meta: SourceFileMeta = {
        name: file.name,
        type: "pdf",
        originalWidth: page.pixelWidth,
        originalHeight: page.pixelHeight,
        pdf: {
          pageNumber,
          pageCount: pdf.numPages,
          pageWidthPt: page.pageWidthPt,
          pageHeightPt: page.pageHeightPt,
        },
      };
      await engineRef.current?.loadBackground(
        page.dataUrl,
        page.pixelWidth,
        page.pixelHeight
      );
      setSourceMeta(meta);
      setFileBaseName(file.name.replace(/\.[^.]+$/, "") || "arcvas-design");
      setHasSource(true);
    },
    [setSourceMeta]
  );

  const handleFile = useCallback(
    async (file: File) => {
      clearDraft();
      setRestoreBanner(false);
      if (file.type === "application/pdf") {
        const pdf = await loadPdf(file);
        if (pdf.numPages > 1) {
          setPendingPdf({ file, pageCount: pdf.numPages });
        } else {
          await loadPdfPage(file, 1);
        }
      } else {
        await loadImageSource(file);
      }
    },
    [loadImageSource, loadPdfPage]
  );

  function handleLogout() {
    logout();
    clearDraft();
    onLogout();
  }

  function restoreLastSession() {
    const draft = loadDraft();
    if (!draft || !engineRef.current) return;
    engineRef.current.loadDraft(draft.canvasJson).then(() => {
      setSourceMeta(draft.meta);
      setFileBaseName(draft.meta.name.replace(/\.[^.]+$/, "") || "arcvas-design");
      setHasSource(true);
      setRestoreBanner(false);
    });
  }

  return (
    <EditorEngineContext.Provider value={engine}>
      <div className="flex h-screen w-full flex-col overflow-hidden">
        <Toolbar
          hasSource={hasSource}
          fileBaseName={fileBaseName}
          onReplaceSource={handleFile}
          onToggleLayers={() => setLayersOpen((v) => !v)}
          onToggleProperties={() => setPropsOpen((v) => !v)}
          onLogout={handleLogout}
        />

        <div className="relative flex flex-1 overflow-hidden">
          {/* Desktop layers panel */}
          <div className="hidden lg:block">
            <LayersPanel />
          </div>
          {/* Mobile/tablet layers drawer */}
          {layersOpen && (
            <div className="absolute inset-0 z-30 flex lg:hidden">
              <LayersPanel onClose={() => setLayersOpen(false)} />
              <button
                className="flex-1 bg-black/40"
                onClick={() => setLayersOpen(false)}
                aria-label="Close layers panel"
              />
            </div>
          )}

          <CanvasEditor
            hasSource={hasSource}
            onFile={handleFile}
            onReady={(instance) => {
              engineRef.current = instance;
              setEngine(instance);
            }}
          >
            {restoreBanner && (
              <div className="absolute left-1/2 top-4 z-20 flex -translate-x-1/2 items-center gap-3 rounded-full border border-border bg-panel px-4 py-2 text-xs shadow-lg">
                <span>You have an unsaved draft from last time.</span>
                <button
                  onClick={restoreLastSession}
                  className="rounded-full bg-accent px-2.5 py-1 font-medium text-accent-fg"
                >
                  Restore
                </button>
                <button
                  onClick={() => {
                    clearDraft();
                    setRestoreBanner(false);
                  }}
                  className="text-muted hover:text-fg"
                  aria-label="Dismiss"
                >
                  <X size={14} />
                </button>
              </div>
            )}
          </CanvasEditor>

          {/* Desktop properties panel */}
          <div className="hidden xl:block">
            <PropertiesPanel />
          </div>
          {/* Mobile/tablet properties drawer */}
          {propsOpen && (
            <div className="absolute inset-0 z-30 flex justify-end xl:hidden">
              <button
                className="flex-1 bg-black/40"
                onClick={() => setPropsOpen(false)}
                aria-label="Close properties panel"
              />
              <PropertiesPanel />
            </div>
          )}
        </div>

        {pendingPdf && (
          <PdfPagePicker
            pageCount={pendingPdf.pageCount}
            onCancel={() => setPendingPdf(null)}
            onPick={async (pageNumber) => {
              const file = pendingPdf.file;
              setPendingPdf(null);
              await loadPdfPage(file, pageNumber);
            }}
          />
        )}
      </div>
    </EditorEngineContext.Provider>
  );
}

function PdfPagePicker({
  pageCount,
  onPick,
  onCancel,
}: {
  pageCount: number;
  onPick: (page: number) => void;
  onCancel: () => void;
}) {
  const [page, setPage] = useState(1);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="w-80 rounded-xl border border-border bg-panel p-5 shadow-2xl">
        <h3 className="mb-1 text-sm font-medium">Choose a page</h3>
        <p className="mb-4 text-xs text-muted">
          This PDF has {pageCount} pages. Pick the one to edit.
        </p>
        <input
          type="number"
          min={1}
          max={pageCount}
          value={page}
          onChange={(e) =>
            setPage(Math.min(pageCount, Math.max(1, Number(e.target.value) || 1)))
          }
          className="mb-4 w-full rounded-md border border-border bg-panel-2 px-3 py-2 text-sm"
        />
        <div className="flex justify-end gap-2">
          <button
            onClick={onCancel}
            className="rounded-md px-3 py-1.5 text-sm text-muted hover:bg-panel-2"
          >
            Cancel
          </button>
          <button
            onClick={() => onPick(page)}
            className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-accent-fg"
          >
            Use this page
          </button>
        </div>
      </div>
    </div>
  );
}
