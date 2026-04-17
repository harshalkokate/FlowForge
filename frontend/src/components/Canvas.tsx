import { Background, Controls, ReactFlow } from "@xyflow/react";
import "@xyflow/react/dist/style.css";

export default function Canvas() {
  return (
    <div className="h-full w-full bg-bg">
      <ReactFlow
        nodes={[]}
        edges={[]}
        fitView
        proOptions={{ hideAttribution: true }}
      >
        <Background color="#1a1a2e" gap={20} size={1} />
        <Controls className="!bg-bg-panel !border-border" />
      </ReactFlow>
    </div>
  );
}
