import { Handle, Position } from "@xyflow/react";
import type { LucideIcon } from "lucide-react";
import { CATEGORY_COLORS, categoryFor } from "./palette";
import type { FlowNodeData } from "./types";

type Props = {
  data: FlowNodeData;
  selected?: boolean;
  icon: LucideIcon;
};

export default function BaseNode({ data, selected, icon: Icon }: Props) {
  const category = categoryFor(data.nodeType);
  const color = CATEGORY_COLORS[category];

  const handleTopFor = (idx: number) => 44 + idx * 16;

  return (
    <div
      className="rounded-node bg-bg-panel font-mono text-xs"
      style={{
        minWidth: 200,
        border: "1px solid #2a2a3e",
        borderLeft: `3px solid ${color}`,
        boxShadow: selected
          ? `0 0 0 1px ${color}, 0 0 20px ${color}55`
          : "0 1px 2px rgba(0,0,0,0.5)",
      }}
    >
      <div className="flex items-center gap-2 px-3 pt-2">
        <Icon size={14} color={color} />
        <span className="flex-1 truncate text-sm text-white">{data.label}</span>
      </div>
      <div className="flex items-center gap-1.5 px-3 pt-1 pb-2">
        <span
          className="rounded px-1.5 py-0.5 text-[10px] uppercase tracking-wider"
          style={{ background: `${color}22`, color }}
        >
          {category}
        </span>
        <span className="text-[10px] text-white/40">{data.nodeType}</span>
      </div>

      {data.inputs.map((p, i) => (
        <Handle
          key={`in-${p.id}`}
          id={p.id}
          type="target"
          position={Position.Left}
          style={{
            top: handleTopFor(i),
            width: 10,
            height: 10,
            background: color,
            border: "2px solid #0A0A0F",
          }}
        />
      ))}

      {data.outputs.map((p, i) => (
        <Handle
          key={`out-${p.id}`}
          id={p.id}
          type="source"
          position={Position.Right}
          style={{
            top: handleTopFor(i),
            width: 10,
            height: 10,
            background: color,
            border: "2px solid #0A0A0F",
          }}
        />
      ))}
    </div>
  );
}
