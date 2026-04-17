import { Trash2 } from "lucide-react";
import { CATEGORY_COLORS } from "../nodes/palette";
import { NODE_REGISTRY } from "../nodes/registry";
import { usePipelineStore } from "../store/pipelineStore";

export default function ConfigPanel() {
  const selectedId = usePipelineStore((s) => s.selectedNodeId);
  const node = usePipelineStore((s) => s.nodes.find((n) => n.id === selectedId) ?? null);
  const updateNodeConfig = usePipelineStore((s) => s.updateNodeConfig);
  const deleteNode = usePipelineStore((s) => s.deleteNode);

  if (!node) {
    return (
      <div className="flex h-full flex-col animate-fade-in">
        <div className="border-b border-border px-4 py-3">
          <h2 className="font-mono text-xs uppercase tracking-wider text-white/50">Config</h2>
        </div>
        <div className="flex-1 p-4 text-sm text-white/40">Select a node to configure.</div>
      </div>
    );
  }

  const def = NODE_REGISTRY[node.data.nodeType];
  if (!def) {
    return (
      <div className="flex h-full flex-col">
        <div className="border-b border-border px-4 py-3 text-sm text-white/50">
          Unknown node type: {node.data.nodeType}
        </div>
      </div>
    );
  }
  const color = CATEGORY_COLORS[def.category];
  const Panel = def.ConfigPanel;

  return (
    <div className="flex h-full flex-col animate-fade-in" key={node.id}>
      <div className="border-b border-border px-4 py-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-mono text-xs uppercase tracking-wider text-white/50">Config</h2>
            <div className="mt-1 font-mono text-sm text-white">{def.label}</div>
            <div className="text-[11px]" style={{ color }}>
              {def.category}
            </div>
          </div>
          <button
            onClick={() => deleteNode(node.id)}
            className="rounded border border-border p-1.5 text-white/50 hover:border-state-error hover:text-state-error"
            title="Delete node"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <Panel
          config={node.data.config}
          onChange={(patch) => updateNodeConfig(node.id, patch)}
        />
        <div className="border-t border-border pt-3">
          <div className="mb-1 text-[11px] uppercase tracking-wider text-white/40">Inputs</div>
          {node.data.inputs.length === 0 ? (
            <div className="font-mono text-[11px] text-white/30">(none)</div>
          ) : (
            node.data.inputs.map((p) => (
              <div key={p.id} className="font-mono text-xs text-white/70">
                {p.name}
                <span className="text-white/40"> : {p.dataType}</span>
                {p.required && <span className="ml-1 text-state-error">*</span>}
              </div>
            ))
          )}
          <div className="mb-1 mt-3 text-[11px] uppercase tracking-wider text-white/40">
            Outputs
          </div>
          {node.data.outputs.length === 0 ? (
            <div className="font-mono text-[11px] text-white/30">(none)</div>
          ) : (
            node.data.outputs.map((p) => (
              <div key={p.id} className="font-mono text-xs text-white/70">
                {p.name}
                <span className="text-white/40"> : {p.dataType}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
