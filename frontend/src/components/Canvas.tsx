import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  ReactFlow,
  type Edge,
  type EdgeTypes,
  type NodeTypes,
  type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { ArrowLeft } from "lucide-react";
import { useCallback, useMemo, useRef, type DragEvent } from "react";
import { CATEGORY_COLORS, categoryFor } from "../nodes/palette";
import { NODE_REGISTRY } from "../nodes/registry";
import type { AppNode, NodeType } from "../nodes/types";
import { usePipelineStore } from "../store/pipelineStore";
import GradientEdge from "./GradientEdge";

const DND_MIME = "application/flowforge-node";

const edgeTypes: EdgeTypes = { gradient: GradientEdge };

export default function Canvas() {
  const nodes = usePipelineStore((s) => s.nodes);
  const rawEdges = usePipelineStore((s) => s.edges);
  const onNodesChange = usePipelineStore((s) => s.onNodesChange);
  const onEdgesChange = usePipelineStore((s) => s.onEdgesChange);
  const onConnect = usePipelineStore((s) => s.onConnect);
  const isValidConnection = usePipelineStore((s) => s.isValidConnection);
  const addNode = usePipelineStore((s) => s.addNode);
  const setSelectedNode = usePipelineStore((s) => s.setSelectedNode);

  const rfRef = useRef<ReactFlowInstance<AppNode> | null>(null);

  const nodeTypes = useMemo<NodeTypes>(() => {
    const out: NodeTypes = {};
    for (const [type, def] of Object.entries(NODE_REGISTRY)) {
      out[type] = def.Component;
    }
    return out;
  }, []);

  // Attach per-edge color metadata so the GradientEdge can paint source→target.
  const edges: Edge[] = useMemo(() => {
    const byId = new Map(nodes.map((n) => [n.id, n]));
    return rawEdges.map((e) => {
      const src = byId.get(e.source);
      const tgt = byId.get(e.target);
      const srcColor = src ? CATEGORY_COLORS[categoryFor(src.data.nodeType)] : "#4F8EF7";
      const tgtColor = tgt ? CATEGORY_COLORS[categoryFor(tgt.data.nodeType)] : "#4F8EF7";
      return {
        ...e,
        type: "gradient",
        animated: true,
        data: { ...(e.data ?? {}), srcColor, tgtColor },
      };
    });
  }, [rawEdges, nodes]);

  const onDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }, []);

  const onDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      const type = e.dataTransfer.getData(DND_MIME) as NodeType;
      if (!type || !rfRef.current) return;
      const position = rfRef.current.screenToFlowPosition({
        x: e.clientX,
        y: e.clientY,
      });
      addNode(type, position);
    },
    [addNode]
  );

  const empty = nodes.length === 0;

  return (
    <div className="relative h-full w-full bg-bg" onDragOver={onDragOver} onDrop={onDrop}>
      <ReactFlow<AppNode>
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        onInit={(inst) => (rfRef.current = inst)}
        onNodeClick={(_, n) => setSelectedNode(n.id)}
        onPaneClick={() => setSelectedNode(null)}
        snapToGrid
        snapGrid={[20, 20]}
        fitView
        proOptions={{ hideAttribution: true }}
      >
        <Background variant={BackgroundVariant.Dots} color="#1a1a2e" gap={20} size={1.2} />
        <Controls className="!border-border !bg-bg-panel" />
        <MiniMap
          pannable
          zoomable
          maskColor="rgba(10,10,15,0.6)"
          style={{ background: "#0A0A0F", border: "1px solid #2a2a3e" }}
          nodeColor={(n) => {
            const type = (n.data as { nodeType?: NodeType })?.nodeType;
            return type ? CATEGORY_COLORS[categoryFor(type)] : "#4F8EF7";
          }}
          nodeStrokeWidth={0}
        />
      </ReactFlow>

      {empty && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="flex items-center gap-3 rounded-lg border border-dashed border-border px-6 py-4 text-sm text-white/40">
            <ArrowLeft size={16} className="animate-pulse text-accent" />
            <span>Drag nodes from the left panel to begin</span>
          </div>
        </div>
      )}
    </div>
  );
}
