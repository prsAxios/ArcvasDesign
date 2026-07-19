"use client";

import { useEffect, useRef, useState } from "react";
import { EditorCanvas } from "@/lib/canvas/EditorCanvas";

import { useEditorStore } from "@/store/useEditorStore";
import UploadZone from "@/components/upload/UploadZone";
import { ZoomIn, ZoomOut, Maximize2 } from "lucide-react";

interface Props {
  hasSource: boolean;
  onFile: (file: File) => void;
  onReady: (engine: EditorCanvas) => void;
  children?: React.ReactNode;
}

export default function CanvasEditor({
  hasSource,
  onFile,
  onReady,
  children,
}: Props) {
  const canvasElRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<EditorCanvas | null>(null);
  const [engine, setEngine] = useState<EditorCanvas | null>(null);

  const setLayers = useEditorStore((s) => s.setLayers);
  const setSelectedId = useEditorStore((s) => s.setSelectedId);
  const setHistoryFlags = useEditorStore((s) => s.setHistoryFlags);
  const bumpRevision = useEditorStore((s) => s.bumpRevision);
  const zoom = useEditorStore((s) => s.zoom);
  const setZoom = useEditorStore((s) => s.setZoom);

  // Create the fabric engine exactly once.
  useEffect(() => {
    if (!canvasElRef.current || engineRef.current) return;
    const instance = new EditorCanvas(canvasElRef.current, {
      onLayersChange: setLayers,
      onSelectionChange: setSelectedId,
      onHistoryChange: setHistoryFlags,
      onChanged: bumpRevision,
    });
    engineRef.current = instance;
    setEngine(instance);
    onReady(instance);
    return () => {
      instance.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keyboard shortcuts.
  useEffect(() => {
    function isTypingTarget(el: EventTarget | null) {
      const node = el as HTMLElement | null;
      return !!node && ["INPUT", "TEXTAREA"].includes(node.tagName);
    }

    function onKeyDown(e: KeyboardEvent) {
      const eng = engineRef.current;
      if (!eng) return;
      const active = eng.canvas.getActiveObject() as
        | (import("fabric").FabricObject & { isEditing?: boolean })
        | undefined;
      const editingText = !!active?.isEditing;

      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        eng.undo();
        return;
      }
      if (
        (mod && e.shiftKey && e.key.toLowerCase() === "z") ||
        (mod && e.key.toLowerCase() === "y")
      ) {
        e.preventDefault();
        eng.redo();
        return;
      }

      if (editingText || isTypingTarget(e.target)) return;

      if ((e.key === "Delete" || e.key === "Backspace") && active) {
        e.preventDefault();
        const data = (active as unknown as { data?: { id: string; kind: string } })
          .data;
        if (data && data.kind !== "background") {
          eng.deleteById(data.id);
        }
        return;
      }

      const step = e.shiftKey ? 10 : 1;
      if (active && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        if (e.key === "ArrowUp") active.set({ top: (active.top ?? 0) - step });
        if (e.key === "ArrowDown") active.set({ top: (active.top ?? 0) + step });
        if (e.key === "ArrowLeft") active.set({ left: (active.left ?? 0) - step });
        if (e.key === "ArrowRight") active.set({ left: (active.left ?? 0) + step });
        active.setCoords();
        eng.canvas.requestRenderAll();
        eng.commitPendingChange();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function fitToScreen() {
    setZoom(1);
  }

  const size = engine?.getBaseSize() ?? { width: 0, height: 0 };

  return (
    <div className="relative flex h-full flex-1 flex-col overflow-hidden bg-bg">
      <div className="flex-1 overflow-auto">
        <div className="flex min-h-full items-center justify-center p-8">
          <div
            className="editor-canvas-wrap relative shadow-2xl shadow-black/30"
            style={{
              width: size.width || 640,
              height: size.height || 420,
              transform: `scale(${zoom})`,
              transformOrigin: "center center",
            }}
          >
            <canvas ref={canvasElRef} />
          </div>
        </div>
      </div>

      {!hasSource && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-bg/95">
          <div className="pointer-events-auto">
            <UploadZone onFile={onFile} />
          </div>
        </div>
      )}

      {hasSource && (
        <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-border bg-panel/95 px-2 py-1.5 shadow-lg backdrop-blur">
          <button
            onClick={() => setZoom(Math.max(0.25, zoom - 0.1))}
            className="rounded-full p-1.5 text-muted hover:bg-panel-2 hover:text-fg"
            aria-label="Zoom out"
          >
            <ZoomOut size={16} />
          </button>
          <span className="min-w-[3.5rem] text-center text-xs text-muted">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom(Math.min(3, zoom + 0.1))}
            className="rounded-full p-1.5 text-muted hover:bg-panel-2 hover:text-fg"
            aria-label="Zoom in"
          >
            <ZoomIn size={16} />
          </button>
          <div className="mx-1 h-4 w-px bg-border" />
          <button
            onClick={fitToScreen}
            className="rounded-full p-1.5 text-muted hover:bg-panel-2 hover:text-fg"
            aria-label="Fit to screen"
          >
            <Maximize2 size={16} />
          </button>
        </div>
      )}

      {children}
    </div>
  );
}
