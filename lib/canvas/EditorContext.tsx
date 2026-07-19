"use client";

import { createContext, useContext } from "react";
import { EditorCanvas } from "@/lib/canvas/EditorCanvas";

export const EditorEngineContext = createContext<EditorCanvas | null>(null);

export function useEditorEngine(): EditorCanvas | null {
  return useContext(EditorEngineContext);
}
