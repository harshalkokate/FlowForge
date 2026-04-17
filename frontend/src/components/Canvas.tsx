import {
  Background,
  Controls,
  ReactFlow,
  type NodeTypes,
  type ReactFlowInstance,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useCallback, useMemo, useRef, type DragEvent } from "react";
import { NODE_REGISTRY } from "../nodes/registry";
import type { AppNode, NodeType } from "../nodes/types";
import { usePipelineStore } from "../store/pipelineStore";

const DND_MIME = "application/flowforge-node";

export default function Canvas() {
  const nodes = usePipelineStore((s) => s.nodes);
  const edges = usePipelineStore((s) => s.edges);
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
        <Background color="#1a1a2e" gap={20} size={1} />
        <Controls className="!border-border !bg-bg-panel" />
      </ReactFlow>
      {empty && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="rounded-lg border border-dashed border-border px-6 py-4 text-center text-sm text-white/40">
            Drag nodes from the left panel to begin
          </div>
        </div>
      )}
    </div>
  );
}
