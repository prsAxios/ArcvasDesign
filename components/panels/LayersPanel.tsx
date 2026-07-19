"use client";

import {
  Eye,
  EyeOff,
  Trash2,
  ChevronUp,
  ChevronDown,
  Image as ImageIcon,
  Type as TypeIcon,
  Grid3x3,
  Layers as LayersIcon,
} from "lucide-react";
import { useEditorEngine } from "@/lib/canvas/EditorContext";
import { useEditorStore } from "@/store/useEditorStore";
import { LayerInfo } from "@/lib/types";

function iconFor(kind: LayerInfo["kind"]) {
  if (kind === "text") return <TypeIcon size={14} />;
  if (kind === "logo-tile") return <Grid3x3 size={14} />;
  if (kind === "logo") return <ImageIcon size={14} />;
  return <ImageIcon size={14} />;
}

export default function LayersPanel({ onClose }: { onClose?: () => void }) {
  const engine = useEditorEngine();
  const layers = useEditorStore((s) => s.layers);
  const selectedId = useEditorStore((s) => s.selectedId);

  return (
    <div className="flex h-full w-64 shrink-0 flex-col border-r border-border bg-panel">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <LayersIcon size={15} className="text-muted" />
        <h2 className="text-sm font-medium">Layers</h2>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {layers.length === 0 && (
          <p className="px-2 py-4 text-xs text-muted">
            Elements you add will show up here.
          </p>
        )}
        <ul className="flex flex-col gap-1">
          {layers.map((layer) => {
            const isBg = layer.kind === "background";
            const active = layer.id === selectedId;
            return (
              <li
                key={layer.id}
                onClick={() => {
                  if (!isBg) {
                    engine?.selectById(layer.id);
                    onClose?.();
                  }
                }}
                className={`group flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors ${
                  active ? "bg-accent/15 text-fg" : "hover:bg-panel-2"
                } ${isBg ? "cursor-default" : "cursor-pointer"}`}
              >
                <span className="text-muted">{iconFor(layer.kind)}</span>
                <span className="flex-1 truncate">{layer.name}</span>

                {!isBg && (
                  <>
                    <button
                      title="Send backward"
                      onClick={(e) => {
                        e.stopPropagation();
                        engine?.sendBackward(layer.id);
                      }}
                      className="rounded p-1 text-muted opacity-0 hover:bg-panel-2 hover:text-fg group-hover:opacity-100"
                    >
                      <ChevronDown size={13} />
                    </button>
                    <button
                      title="Bring forward"
                      onClick={(e) => {
                        e.stopPropagation();
                        engine?.bringForward(layer.id);
                      }}
                      className="rounded p-1 text-muted opacity-0 hover:bg-panel-2 hover:text-fg group-hover:opacity-100"
                    >
                      <ChevronUp size={13} />
                    </button>
                  </>
                )}

                <button
                  title={layer.visible ? "Hide" : "Show"}
                  onClick={(e) => {
                    e.stopPropagation();
                    engine?.setVisible(layer.id, !layer.visible);
                  }}
                  className="rounded p-1 text-muted hover:bg-panel-2 hover:text-fg"
                >
                  {layer.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                </button>

                {!isBg && (
                  <button
                    title="Delete"
                    onClick={(e) => {
                      e.stopPropagation();
                      engine?.deleteById(layer.id);
                    }}
                    className="rounded p-1 text-muted opacity-0 hover:bg-danger/10 hover:text-danger group-hover:opacity-100"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
