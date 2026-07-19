import { SourceFileMeta } from "@/lib/types";

const KEY = "arcvas-design:draft:v1";

export interface Draft {
  canvasJson: string;
  meta: SourceFileMeta;
  savedAt: number;
}

export function saveDraft(canvasJson: string, meta: SourceFileMeta) {
  try {
    const draft: Draft = { canvasJson, meta, savedAt: Date.now() };
    window.localStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // localStorage may be unavailable (private browsing, quota) - ignore.
  }
}

export function loadDraft(): Draft | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

export function clearDraft() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
