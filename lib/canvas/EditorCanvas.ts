import * as fabric from "fabric";
import { v4 as uuid } from "uuid";
import { LayerInfo, ObjectKind, QuickPosition } from "@/lib/types";

export interface ObjectData {
  id: string;
  kind: ObjectKind;
  name: string;
  lockAspect?: boolean;
}

type EditorObject = fabric.FabricObject & { data?: ObjectData };

const HISTORY_LIMIT = 60;
const MAX_CANVAS_WIDTH = 940;
const MAX_CANVAS_HEIGHT = 680;

export interface EditorCallbacks {
  onLayersChange: (layers: LayerInfo[]) => void;
  onSelectionChange: (id: string | null) => void;
  onHistoryChange: (canUndo: boolean, canRedo: boolean) => void;
  onChanged: () => void;
}

export class EditorCanvas {
  canvas: fabric.Canvas;
  private history: string[] = [];
  private historyIndex = -1;
  private restoring = false;
  private cb: EditorCallbacks;
  /** Ratio of original source pixels to on-canvas display pixels, used for high-res export. */
  originalWidth = 0;
  originalHeight = 0;

  constructor(el: HTMLCanvasElement, cb: EditorCallbacks) {
    this.cb = cb;
    this.canvas = new fabric.Canvas(el, {
      backgroundColor: "transparent",
      preserveObjectStacking: true,
      selectionColor: "rgba(99,102,241,0.15)",
      selectionBorderColor: "#6366f1",
      selectionLineWidth: 1,
    });

    this.canvas.on("selection:created", () => this.handleSelection());
    this.canvas.on("selection:updated", () => this.handleSelection());
    this.canvas.on("selection:cleared", () => this.cb.onSelectionChange(null));

    this.canvas.on("object:added", () => this.afterChange());
    this.canvas.on("object:removed", () => this.afterChange());
    this.canvas.on("object:modified", () => this.afterChange());

    this.canvas.on("object:scaling", (e) => this.handleLockedScaling(e));
  }

  // ---------- selection helpers ----------

  private handleSelection() {
    const obj = this.canvas.getActiveObject() as EditorObject | undefined;
    this.cb.onSelectionChange(obj?.data?.id ?? null);
  }

  private handleLockedScaling(e: { target?: fabric.FabricObject }) {
    const obj = e.target as EditorObject | undefined;
    if (!obj?.data?.lockAspect) return;
    const scale = Math.max(obj.scaleX ?? 1, obj.scaleY ?? 1);
    obj.set({ scaleX: scale, scaleY: scale });
  }

  private afterChange() {
    if (this.restoring) return;
    this.pushHistory();
    this.refreshLayers();
    this.cb.onChanged();
  }

  // ---------- layers ----------

  refreshLayers() {
    const objs = this.canvas.getObjects() as EditorObject[];
    const layers: LayerInfo[] = objs
      .filter((o) => !!o.data)
      .map((o) => ({
        id: o.data!.id,
        kind: o.data!.kind,
        name: o.data!.name,
        visible: o.visible !== false,
        locked: !o.selectable,
      }))
      .reverse(); // top-of-stack first in the panel
    this.cb.onLayersChange(layers);
  }

  private findById(id: string): EditorObject | undefined {
    return (this.canvas.getObjects() as EditorObject[]).find(
      (o) => o.data?.id === id
    );
  }

  selectById(id: string) {
    const obj = this.findById(id);
    if (!obj || obj.selectable === false) return;
    this.canvas.setActiveObject(obj);
    this.canvas.requestRenderAll();
  }

  setVisible(id: string, visible: boolean) {
    const obj = this.findById(id);
    if (!obj) return;
    obj.set({ visible });
    this.canvas.requestRenderAll();
    this.afterChange();
  }

  deleteById(id: string) {
    const obj = this.findById(id);
    if (!obj) return;
    this.canvas.remove(obj);
  }

  bringForward(id: string) {
    const obj = this.findById(id);
    if (obj) this.canvas.bringObjectForward(obj);
    this.afterChange();
  }

  sendBackward(id: string) {
    const obj = this.findById(id);
    if (obj) this.canvas.sendObjectBackwards(obj);
    this.afterChange();
  }

  bringToFront(id: string) {
    const obj = this.findById(id);
    if (obj) this.canvas.bringObjectToFront(obj);
    this.afterChange();
  }

  sendToBack(id: string) {
    const obj = this.findById(id);
    if (obj) {
      this.canvas.sendObjectToBack(obj);
      // Keep the locked background image beneath everything.
      const bg = this.findById("background");
      if (bg) this.canvas.sendObjectToBack(bg);
    }
    this.afterChange();
  }

  // ---------- background ----------

  async loadBackground(
    dataUrl: string,
    naturalWidth: number,
    naturalHeight: number
  ) {
    const existing = this.findById("background");
    if (existing) this.canvas.remove(existing);

    this.originalWidth = naturalWidth;
    this.originalHeight = naturalHeight;

    const scale = Math.min(
      MAX_CANVAS_WIDTH / naturalWidth,
      MAX_CANVAS_HEIGHT / naturalHeight,
      1
    );
    const displayWidth = Math.round(naturalWidth * scale);
    const displayHeight = Math.round(naturalHeight * scale);

    this.canvas.setDimensions({ width: displayWidth, height: displayHeight });

    const img = await fabric.FabricImage.fromURL(dataUrl, {
      crossOrigin: "anonymous",
    });
    img.set({
      left: 0,
      top: 0,
      scaleX: displayWidth / (img.width || naturalWidth),
      scaleY: displayHeight / (img.height || naturalHeight),
      selectable: false,
      evented: false,
      hoverCursor: "default",
    });
    (img as EditorObject).data = {
      id: "background",
      kind: "background",
      name: "Background",
    };
    this.canvas.add(img);
    this.canvas.sendObjectToBack(img);
    this.resetHistory();
    this.refreshLayers();
    this.cb.onChanged();
  }

  // ---------- logo ----------

  async addLogo(dataUrl: string, name = "Logo"): Promise<string> {
    const img = await fabric.FabricImage.fromURL(dataUrl, {
      crossOrigin: "anonymous",
    });
    const id = uuid();
    const canvasW = this.canvas.getWidth();
    const canvasH = this.canvas.getHeight();
    const maxDim = Math.min(canvasW, canvasH) * 0.3;
    const scale = Math.min(
      maxDim / (img.width || 1),
      maxDim / (img.height || 1),
      1
    );
    img.set({
      left: canvasW * 0.05,
      top: canvasH * 0.05,
      scaleX: scale,
      scaleY: scale,
      opacity: 0.85,
      transparentCorners: false,
      cornerColor: "#6366f1",
      cornerStrokeColor: "#ffffff",
      borderColor: "#6366f1",
      cornerStyle: "circle",
      cornerSize: 10,
    });
    (img as EditorObject).data = { id, kind: "logo", name, lockAspect: true };
    this.canvas.add(img);
    this.canvas.setActiveObject(img);
    this.canvas.requestRenderAll();
    return id;
  }

  /** Replaces a single logo with a repeated tiled watermark pattern (as a group). */
  async toggleTile(id: string, dataUrl: string) {
    const obj = this.findById(id);
    if (!obj) return;

    if (obj.data?.kind === "logo-tile") {
      // Un-tile: collapse back to a single logo instance.
      const group = obj as unknown as fabric.Group;
      const first = group.getObjects?.()[0];
      this.canvas.remove(obj);
      const restored = await fabric.FabricImage.fromURL(dataUrl, {
        crossOrigin: "anonymous",
      });
      restored.set({
        left: group.left,
        top: group.top,
        scaleX: first?.scaleX ?? 0.3,
        scaleY: first?.scaleY ?? 0.3,
        opacity: group.opacity,
      });
      (restored as EditorObject).data = {
        id,
        kind: "logo",
        name: obj.data.name,
        lockAspect: true,
      };
      this.canvas.add(restored);
      this.canvas.setActiveObject(restored);
      this.canvas.requestRenderAll();
      return;
    }

    const name = obj.data?.name ?? "Logo";
    const opacity = obj.opacity ?? 0.85;
    const canvasW = this.canvas.getWidth();
    const canvasH = this.canvas.getHeight();
    const cell = Math.min(canvasW, canvasH) * 0.22;
    const tiles: fabric.FabricImage[] = [];
    const cols = Math.ceil(canvasW / cell) + 1;
    const rows = Math.ceil(canvasH / cell) + 1;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const tile = await fabric.FabricImage.fromURL(dataUrl, {
          crossOrigin: "anonymous",
        });
        const scale = (cell * 0.6) / (tile.width || 1);
        tile.set({
          left: c * cell,
          top: r * cell,
          scaleX: scale,
          scaleY: (cell * 0.6) / (tile.height || 1) || scale,
          angle: -20,
        });
        tiles.push(tile);
      }
    }

    this.canvas.remove(obj);
    const group = new fabric.Group(tiles, {
      opacity,
      cornerColor: "#6366f1",
      cornerStrokeColor: "#ffffff",
      borderColor: "#6366f1",
      cornerStyle: "circle",
      cornerSize: 10,
      transparentCorners: false,
    });
    (group as EditorObject).data = { id, kind: "logo-tile", name };
    this.canvas.add(group);
    this.canvas.setActiveObject(group);
    this.canvas.requestRenderAll();
  }

  applyQuickPosition(id: string, position: QuickPosition) {
    const obj = this.findById(id);
    if (!obj) return;
    const cw = this.canvas.getWidth();
    const ch = this.canvas.getHeight();
    const w = obj.getScaledWidth();
    const h = obj.getScaledHeight();
    const pad = Math.min(cw, ch) * 0.03;
    const positions: Record<QuickPosition, { left: number; top: number }> = {
      "top-left": { left: pad, top: pad },
      "top-right": { left: cw - w - pad, top: pad },
      "bottom-left": { left: pad, top: ch - h - pad },
      "bottom-right": { left: cw - w - pad, top: ch - h - pad },
      center: { left: (cw - w) / 2, top: (ch - h) / 2 },
    };
    obj.set(positions[position]);
    obj.setCoords();
    this.canvas.requestRenderAll();
    this.afterChange();
  }

  setOpacity(id: string, opacity: number) {
    const obj = this.findById(id);
    if (!obj) return;
    obj.set({ opacity });
    this.canvas.requestRenderAll();
  }

  commitPendingChange() {
    // Called after a slider/input drag ends, so continuous input changes
    // (opacity, font size, etc.) only create one history entry each.
    this.afterChange();
  }

  toggleLockAspect(id: string) {
    const obj = this.findById(id);
    if (!obj) return;
    obj.data = { ...obj.data!, lockAspect: !obj.data!.lockAspect };
    this.cb.onChanged();
  }

  // ---------- text ----------

  addText(text = "Add your text"): string {
    const id = uuid();
    const canvasW = this.canvas.getWidth();
    const canvasH = this.canvas.getHeight();
    const box = new fabric.Textbox(text, {
      left: canvasW * 0.15,
      top: canvasH * 0.4,
      width: Math.max(180, canvasW * 0.5),
      fontSize: 32,
      fontFamily: "Inter, sans-serif",
      fill: "#ffffff",
      textAlign: "left",
      cornerColor: "#6366f1",
      cornerStrokeColor: "#ffffff",
      borderColor: "#6366f1",
      cornerStyle: "circle",
      cornerSize: 10,
      transparentCorners: false,
    });
    (box as EditorObject).data = { id, kind: "text", name: "Text" };
    this.canvas.add(box);
    this.canvas.setActiveObject(box);
    this.canvas.requestRenderAll();
    return id;
  }

  updateTextProps(id: string, props: Partial<fabric.TOptions<fabric.TextboxProps>>) {
    const obj = this.findById(id) as fabric.Textbox | undefined;
    if (!obj) return;
    obj.set(props);
    this.canvas.requestRenderAll();
  }

  // ---------- zoom (view-only; does not affect coordinates or export) ----------

  getBaseSize() {
    return { width: this.canvas.getWidth(), height: this.canvas.getHeight() };
  }

  // ---------- history ----------

  private resetHistory() {
    this.history = [JSON.stringify(this.canvas.toObject(["data"]))];
    this.historyIndex = 0;
    this.cb.onHistoryChange(false, false);
  }

  private pushHistory() {
    const snapshot = JSON.stringify(this.canvas.toObject(["data"]));
    if (snapshot === this.history[this.historyIndex]) return;
    this.history = this.history.slice(0, this.historyIndex + 1);
    this.history.push(snapshot);
    if (this.history.length > HISTORY_LIMIT) this.history.shift();
    this.historyIndex = this.history.length - 1;
    this.cb.onHistoryChange(this.historyIndex > 0, false);
  }

  async undo() {
    if (this.historyIndex <= 0) return;
    this.historyIndex -= 1;
    await this.restoreSnapshot(this.history[this.historyIndex]);
    this.cb.onHistoryChange(
      this.historyIndex > 0,
      this.historyIndex < this.history.length - 1
    );
  }

  async redo() {
    if (this.historyIndex >= this.history.length - 1) return;
    this.historyIndex += 1;
    await this.restoreSnapshot(this.history[this.historyIndex]);
    this.cb.onHistoryChange(
      this.historyIndex > 0,
      this.historyIndex < this.history.length - 1
    );
  }

  private async restoreSnapshot(json: string) {
    this.restoring = true;
    await this.canvas.loadFromJSON(JSON.parse(json));
    this.canvas.requestRenderAll();
    this.restoring = false;
    this.refreshLayers();
    this.cb.onChanged();
  }

  // ---------- persistence (localStorage draft) ----------

  serializeDraft() {
    return JSON.stringify(this.canvas.toObject(["data"]));
  }

  async loadDraft(json: string) {
    this.restoring = true;
    await this.canvas.loadFromJSON(JSON.parse(json));
    this.canvas.requestRenderAll();
    this.restoring = false;
    this.resetHistory();
    this.refreshLayers();
  }

  // ---------- export ----------

  exportDataUrl(format: "png" | "jpeg"): string {
    const displayWidth = this.canvas.getWidth();
    const multiplier =
      this.originalWidth && displayWidth
        ? this.originalWidth / displayWidth
        : 2;
    return this.canvas.toDataURL({
      format,
      quality: 0.92,
      multiplier,
    });
  }

  dispose() {
    this.canvas.dispose();
  }
}
