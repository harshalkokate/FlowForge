import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import { CATEGORY_COLORS } from "../nodes/palette";
import { NODE_LIST } from "../nodes/registry";
import type { Category, NodeConfigDef } from "../nodes/types";

const DND_MIME = "application/flowforge-node";
const ORDER: Category[] = ["Ingestion", "Transform", "LLM", "Load", "Control"];

export default function NodePalette() {
  const [open, setOpen] = useState<Record<Category, boolean>>({
    Ingestion: true,
    Transform: true,
    LLM: true,
    Load: true,
    Control: true,
  });

  const grouped = ORDER.reduce<Record<Category, NodeConfigDef[]>>(
    (acc, c) => ({ ...acc, [c]: [] }),
    { Ingestion: [], Transform: [], LLM: [], Load: [], Control: [] }
  );
  for (const def of NODE_LIST) grouped[def.category].push(def);

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border px-4 py-3">
        <h2 className="font-mono text-xs uppercase tracking-wider text-white/50">Nodes</h2>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        {ORDER.map((cat) => {
          const items = grouped[cat];
          if (!items.length) return null;
          const color = CATEGORY_COLORS[cat];
          return (
            <div key={cat}>
              <button
                className="flex w-full items-center gap-1.5 text-[11px] uppercase tracking-wider text-white/60 hover:text-white"
                onClick={() => setOpen((o) => ({ ...o, [cat]: !o[cat] }))}
              >
                {open[cat] ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                <span style={{ color }}>{cat}</span>
                <span className="text-white/30">· {items.length}</span>
              </button>
              {open[cat] && (
                <div className="mt-2 space-y-1.5">
                  {items.map((def) => {
                    const Icon = def.icon;
                    return (
                      <div
                        key={def.nodeType}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData(DND_MIME, def.nodeType);
                          e.dataTransfer.effectAllowed = "move";
                        }}
                        className="cursor-grab rounded border border-border bg-bg p-2 transition hover:border-accent active:cursor-grabbing"
                        style={{ borderLeft: `3px solid ${color}` }}
                      >
                        <div className="flex items-center gap-2">
                          <Icon size={14} color={color} />
                          <span className="font-mono text-xs text-white">{def.label}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] leading-tight text-white/50">
                          {def.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
