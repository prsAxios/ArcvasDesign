"use client";

import * as fabric from "fabric";
import { useEditorEngine } from "@/lib/canvas/EditorContext";
import { useEditorStore } from "@/store/useEditorStore";
import { FONT_OPTIONS, QUICK_POSITIONS, QuickPosition } from "@/lib/types";
import {
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Lock,
  Unlock,
  Grid3x3,
} from "lucide-react";

type EditorObject = fabric.FabricObject & {
  data?: { id: string; kind: string; name: string; lockAspect?: boolean };
};

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border-b border-border px-4 py-4">
      <h3 className="mb-3 text-xs font-medium uppercase tracking-wide text-muted">
        {title}
      </h3>
      {children}
    </div>
  );
}

export default function PropertiesPanel() {
  const engine = useEditorEngine();
  const selectedId = useEditorStore((s) => s.selectedId);
  // revision forces a re-read of live fabric object props after any change
  useEditorStore((s) => s.revision);

  const obj = (engine?.canvas.getObjects() as EditorObject[] | undefined)?.find(
    (o) => o.data?.id === selectedId
  );

  if (!engine || !obj || !obj.data) {
    return (
      <div className="flex h-full w-72 shrink-0 flex-col border-l border-border bg-panel">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-sm font-medium">Properties</h2>
        </div>
        <div className="p-4 text-xs text-muted">
          Select an element on the canvas to edit its properties.
        </div>
      </div>
    );
  }

  const commit = () => engine.commitPendingChange();

  return (
    <div className="flex h-full w-72 shrink-0 flex-col overflow-y-auto border-l border-border bg-panel">
      <div className="border-b border-border px-4 py-3">
        <h2 className="text-sm font-medium">Properties</h2>
        <p className="mt-0.5 truncate text-xs text-muted">{obj.data.name}</p>
      </div>

      {obj.data.kind === "text" && (
        <TextProperties obj={obj as fabric.Textbox} commit={commit} />
      )}

      {(obj.data.kind === "logo" || obj.data.kind === "logo-tile") && (
        <LogoProperties obj={obj} commit={commit} />
      )}

      <Section title="Transform">
        <label className="mb-1 block text-xs text-muted">Rotation</label>
        <input
          type="range"
          min={-180}
          max={180}
          value={Math.round(obj.angle ?? 0)}
          onChange={(e) => {
            obj.set({ angle: Number(e.target.value) });
            engine.canvas.requestRenderAll();
          }}
          onMouseUp={commit}
          onTouchEnd={commit}
          className="w-full"
        />
      </Section>
    </div>
  );
}

function TextProperties({
  obj,
  commit,
}: {
  obj: fabric.Textbox;
  commit: () => void;
}) {
  const engine = useEditorEngine();
  if (!engine) return null;

  function apply(props: Partial<fabric.TOptions<fabric.TextboxProps>>) {
    obj.set(props);
    engine!.canvas.requestRenderAll();
  }

  return (
    <>
      <Section title="Text">
        <textarea
          value={obj.text}
          onChange={(e) => {
            apply({ text: e.target.value } as Partial<
              fabric.TOptions<fabric.TextboxProps>
            >);
            commit();
          }}
          rows={2}
          className="w-full resize-none rounded-md border border-border bg-panel-2 px-2 py-1.5 text-sm text-fg"
        />
      </Section>

      <Section title="Font">
        <select
          value={obj.fontFamily}
          onChange={(e) => {
            apply({ fontFamily: e.target.value });
            commit();
          }}
          className="mb-3 w-full rounded-md border border-border bg-panel-2 px-2 py-1.5 text-sm text-fg"
        >
          {FONT_OPTIONS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>

        <label className="mb-1 block text-xs text-muted">
          Size — {obj.fontSize}px
        </label>
        <input
          type="range"
          min={8}
          max={160}
          value={obj.fontSize}
          onChange={(e) => apply({ fontSize: Number(e.target.value) })}
          onMouseUp={commit}
          onTouchEnd={commit}
          className="mb-3 w-full"
        />

        <label className="mb-1 block text-xs text-muted">Color</label>
        <input
          type="color"
          value={(obj.fill as string) ?? "#ffffff"}
          onChange={(e) => {
            apply({ fill: e.target.value });
            commit();
          }}
          className="mb-3 h-8 w-full cursor-pointer rounded-md border border-border bg-panel-2"
        />

        <div className="mb-3 flex gap-1">
          <button
            onClick={() => {
              apply({ fontWeight: obj.fontWeight === "bold" ? "normal" : "bold" });
              commit();
            }}
            className={`flex-1 rounded-md border border-border py-1.5 ${
              obj.fontWeight === "bold" ? "bg-accent/20 text-accent" : "hover:bg-panel-2"
            }`}
          >
            <Bold size={14} className="mx-auto" />
          </button>
          <button
            onClick={() => {
              apply({ fontStyle: obj.fontStyle === "italic" ? "normal" : "italic" });
              commit();
            }}
            className={`flex-1 rounded-md border border-border py-1.5 ${
              obj.fontStyle === "italic" ? "bg-accent/20 text-accent" : "hover:bg-panel-2"
            }`}
          >
            <Italic size={14} className="mx-auto" />
          </button>
          <button
            onClick={() => {
              apply({ underline: !obj.underline });
              commit();
            }}
            className={`flex-1 rounded-md border border-border py-1.5 ${
              obj.underline ? "bg-accent/20 text-accent" : "hover:bg-panel-2"
            }`}
          >
            <Underline size={14} className="mx-auto" />
          </button>
        </div>

        <div className="mb-3 flex gap-1">
          {(
            [
              ["left", AlignLeft],
              ["center", AlignCenter],
              ["right", AlignRight],
              ["justify", AlignJustify],
            ] as const
          ).map(([align, Icon]) => (
            <button
              key={align}
              onClick={() => {
                apply({ textAlign: align });
                commit();
              }}
              className={`flex-1 rounded-md border border-border py-1.5 ${
                obj.textAlign === align ? "bg-accent/20 text-accent" : "hover:bg-panel-2"
              }`}
            >
              <Icon size={14} className="mx-auto" />
            </button>
          ))}
        </div>

        <label className="mb-1 block text-xs text-muted">
          Letter spacing — {obj.charSpacing ?? 0}
        </label>
        <input
          type="range"
          min={-100}
          max={800}
          value={obj.charSpacing ?? 0}
          onChange={(e) => apply({ charSpacing: Number(e.target.value) })}
          onMouseUp={commit}
          onTouchEnd={commit}
          className="mb-3 w-full"
        />

        <label className="mb-1 block text-xs text-muted">
          Line height — {(obj.lineHeight ?? 1.16).toFixed(2)}
        </label>
        <input
          type="range"
          min={0.8}
          max={2.5}
          step={0.05}
          value={obj.lineHeight ?? 1.16}
          onChange={(e) => apply({ lineHeight: Number(e.target.value) })}
          onMouseUp={commit}
          onTouchEnd={commit}
          className="w-full"
        />
      </Section>
    </>
  );
}

function LogoProperties({
  obj,
  commit,
}: {
  obj: EditorObject;
  commit: () => void;
}) {
  const engine = useEditorEngine();
  if (!engine || !obj.data) return null;
  const id = obj.data.id;
  const isTiled = obj.data.kind === "logo-tile";

  return (
    <>
      <Section title="Watermark">
        <label className="mb-1 block text-xs text-muted">
          Opacity — {Math.round((obj.opacity ?? 1) * 100)}%
        </label>
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round((obj.opacity ?? 1) * 100)}
          onChange={(e) => engine.setOpacity(id, Number(e.target.value) / 100)}
          onMouseUp={commit}
          onTouchEnd={commit}
          className="mb-4 w-full"
        />

        <label className="mb-1.5 block text-xs text-muted">
          Quick position
        </label>
        <div className="mb-4 grid grid-cols-3 gap-1.5">
          {(QUICK_POSITIONS as readonly QuickPosition[]).map((pos) => (
            <button
              key={pos}
              disabled={isTiled}
              onClick={() => engine.applyQuickPosition(id, pos)}
              className="rounded-md border border-border py-2 text-[10px] capitalize text-muted hover:bg-panel-2 hover:text-fg disabled:opacity-30"
            >
              {pos.replace("-", " ")}
            </button>
          ))}
        </div>

        <button
          onClick={() => engine.toggleLockAspect(id)}
          className="mb-2 flex w-full items-center justify-center gap-1.5 rounded-md border border-border py-1.5 text-xs hover:bg-panel-2"
        >
          {obj.data.lockAspect ? <Lock size={13} /> : <Unlock size={13} />}
          {obj.data.lockAspect ? "Aspect ratio locked" : "Aspect ratio free"}
        </button>

        <button
          onClick={() => {
            const src = isTiled
              ? ((obj as unknown as fabric.Group).getObjects()[0] as
                  | fabric.FabricImage
                  | undefined
                )?.getSrc()
              : (obj as unknown as fabric.FabricImage).getSrc?.();
            if (src) engine.toggleTile(id, src);
          }}
          className={`flex w-full items-center justify-center gap-1.5 rounded-md border border-border py-1.5 text-xs hover:bg-panel-2 ${
            isTiled ? "bg-accent/20 text-accent" : ""
          }`}
        >
          <Grid3x3 size={13} />
          {isTiled ? "Tiled watermark on" : "Tile as repeated watermark"}
        </button>
      </Section>
    </>
  );
}
