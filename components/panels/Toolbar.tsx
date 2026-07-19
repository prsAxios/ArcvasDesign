"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import {
  Type,
  ImagePlus,
  Undo2,
  Redo2,
  Sun,
  Moon,
  Download,
  Layers as LayersIcon,
  SlidersHorizontal,
  UploadCloud,
  LogOut,
} from "lucide-react";
import { useEditorEngine } from "@/lib/canvas/EditorContext";
import { useEditorStore } from "@/store/useEditorStore";
import { downloadDataUrl, exportImageAsPdf } from "@/lib/export-utils";

interface Props {
  hasSource: boolean;
  fileBaseName: string;
  onReplaceSource: (file: File) => void;
  onToggleLayers: () => void;
  onToggleProperties: () => void;
  onLogout: () => void;
}

export default function Toolbar({
  hasSource,
  fileBaseName,
  onReplaceSource,
  onToggleLayers,
  onToggleProperties,
  onLogout,
}: Props) {
  const engine = useEditorEngine();
  const theme = useEditorStore((s) => s.theme);
  const toggleTheme = useEditorStore((s) => s.toggleTheme);
  const canUndo = useEditorStore((s) => s.canUndo);
  const canRedo = useEditorStore((s) => s.canRedo);
  const sourceMeta = useEditorStore((s) => s.sourceMeta);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const [exportOpen, setExportOpen] = useState(false);

  function handleAddLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !engine) return;
    const reader = new FileReader();
    reader.onload = () => {
      engine.addLogo(reader.result as string).then(() => engine.commitPendingChange());
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  function handleExport(format: "png" | "jpeg" | "pdf") {
    if (!engine) return;
    setExportOpen(false);
    if (format === "pdf" && sourceMeta?.pdf) {
      const dataUrl = engine.exportDataUrl("png");
      exportImageAsPdf(
        dataUrl,
        sourceMeta.pdf.pageWidthPt,
        sourceMeta.pdf.pageHeightPt,
        `${fileBaseName}.pdf`
      );
      return;
    }
    const dataUrl = engine.exportDataUrl(format === "jpeg" ? "jpeg" : "png");
    downloadDataUrl(dataUrl, `${fileBaseName}.${format === "jpeg" ? "jpg" : "png"}`);
  }

  return (
    <div className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-panel px-3">
      <button
        onClick={onToggleLayers}
        className="rounded-md p-2 text-muted hover:bg-panel-2 hover:text-fg lg:hidden"
        aria-label="Toggle layers panel"
      >
        <LayersIcon size={18} />
      </button>

      <div className="mr-2 flex items-center gap-2 pl-1">
        <Image
          src="/logo.png"
          alt="ArcvasDesign logo"
          width={28}
          height={28}
          className="rounded-sm object-contain"
          style={{ filter: theme === "dark" ? "invert(1)" : "none" }}
          priority
        />
        <span className="hidden text-sm font-semibold tracking-tight sm:inline">
          ArcvasDesign
        </span>
      </div>

      <div className="h-6 w-px bg-border" />

      <button
        disabled={!hasSource}
        onClick={() => engine?.addText()}
        className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm text-fg hover:bg-panel-2 disabled:opacity-40"
      >
        <Type size={16} />
        <span className="hidden sm:inline">Text</span>
      </button>

      <button
        disabled={!hasSource}
        onClick={() => logoInputRef.current?.click()}
        className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm text-fg hover:bg-panel-2 disabled:opacity-40"
      >
        <ImagePlus size={16} />
        <span className="hidden sm:inline">Logo</span>
      </button>
      <input
        ref={logoInputRef}
        type="file"
        accept="image/png,image/webp,image/jpeg,image/svg+xml"
        className="hidden"
        onChange={handleAddLogo}
      />

      <button
        disabled={!hasSource}
        onClick={() => replaceInputRef.current?.click()}
        className="hidden items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm text-fg hover:bg-panel-2 disabled:opacity-40 md:flex"
        title="Replace the base image or PDF"
      >
        <UploadCloud size={16} />
        <span className="hidden lg:inline">Replace file</span>
      </button>
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/svg+xml,application/pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onReplaceSource(f);
          e.target.value = "";
        }}
      />

      <div className="h-6 w-px bg-border" />

      <button
        disabled={!canUndo}
        onClick={() => engine?.undo()}
        className="rounded-md p-2 text-muted hover:bg-panel-2 hover:text-fg disabled:opacity-30"
        aria-label="Undo"
        title="Undo (Ctrl+Z)"
      >
        <Undo2 size={17} />
      </button>
      <button
        disabled={!canRedo}
        onClick={() => engine?.redo()}
        className="rounded-md p-2 text-muted hover:bg-panel-2 hover:text-fg disabled:opacity-30"
        aria-label="Redo"
        title="Redo (Ctrl+Shift+Z)"
      >
        <Redo2 size={17} />
      </button>

      <div className="flex-1" />

      <button
        onClick={toggleTheme}
        className="rounded-md p-2 text-muted hover:bg-panel-2 hover:text-fg"
        aria-label="Toggle theme"
      >
        {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
      </button>

      <button
        onClick={onLogout}
        className="rounded-md p-2 text-muted hover:bg-panel-2 hover:text-fg"
        aria-label="Sign out"
        title="Sign out"
      >
        <LogOut size={17} />
      </button>

      <button
        onClick={onToggleProperties}
        className="rounded-md p-2 text-muted hover:bg-panel-2 hover:text-fg xl:hidden"
        aria-label="Toggle properties panel"
      >
        <SlidersHorizontal size={18} />
      </button>

      <div className="relative">
        <button
          disabled={!hasSource}
          onClick={() => setExportOpen((v) => !v)}
          className="flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-accent-fg hover:opacity-90 disabled:opacity-40"
        >
          <Download size={16} />
          Export
        </button>
        {exportOpen && (
          <>
            <div
              className="fixed inset-0 z-10"
              onClick={() => setExportOpen(false)}
            />
            <div className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-md border border-border bg-panel shadow-xl">
              <button
                onClick={() => handleExport("png")}
                className="block w-full px-3 py-2 text-left text-sm hover:bg-panel-2"
              >
                PNG (high-res)
              </button>
              <button
                onClick={() => handleExport("jpeg")}
                className="block w-full px-3 py-2 text-left text-sm hover:bg-panel-2"
              >
                JPG (high-res)
              </button>
              {sourceMeta?.type === "pdf" && (
                <button
                  onClick={() => handleExport("pdf")}
                  className="block w-full px-3 py-2 text-left text-sm hover:bg-panel-2"
                >
                  PDF
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
