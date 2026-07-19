import { create } from "zustand";
import { LayerInfo, SourceFileMeta } from "@/lib/types";

interface EditorState {
  theme: "light" | "dark";
  toggleTheme: () => void;

  sourceMeta: SourceFileMeta | null;
  setSourceMeta: (m: SourceFileMeta | null) => void;

  layers: LayerInfo[];
  setLayers: (layers: LayerInfo[]) => void;

  selectedId: string | null;
  setSelectedId: (id: string | null) => void;

  zoom: number;
  setZoom: (z: number) => void;

  canUndo: boolean;
  canRedo: boolean;
  setHistoryFlags: (canUndo: boolean, canRedo: boolean) => void;

  /** Bumped whenever the canvas mutates, so panels re-read live object props. */
  revision: number;
  bumpRevision: () => void;
}

export const useEditorStore = create<EditorState>((set) => ({
  theme: "dark",
  toggleTheme: () =>
    set((s) => ({ theme: s.theme === "dark" ? "light" : "dark" })),

  sourceMeta: null,
  setSourceMeta: (m) => set({ sourceMeta: m }),

  layers: [],
  setLayers: (layers) => set({ layers }),

  selectedId: null,
  setSelectedId: (id) => set({ selectedId: id }),

  zoom: 1,
  setZoom: (z) => set({ zoom: z }),

  canUndo: false,
  canRedo: false,
  setHistoryFlags: (canUndo, canRedo) => set({ canUndo, canRedo }),

  revision: 0,
  bumpRevision: () => set((s) => ({ revision: s.revision + 1 })),
}));
