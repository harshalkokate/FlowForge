import {
  addEdge as rfAddEdge,
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type Edge,
  type EdgeChange,
  type NodeChange,
  type OnConnect,
  type OnEdgesChange,
  type OnNodesChange,
  type XYPosition,
} from "@xyflow/react";
import { create } from "zustand";
import { NODE_REGISTRY } from "../nodes/registry";
import type { AppNode, FlowNodeData, NodeType } from "../nodes/types";

export interface CompileResult {
  code: string;
  filename: string;
  warnings: string[];
  stats?: { nodes_compiled: number; llm_calls_made: number; estimated_lines: number };
}

export type Target = "airflow" | "spark" | "dbt";

interface PipelineStore {
  nodes: AppNode[];
  edges: Edge[];
  selectedNodeId: string | null;
  compileResult: CompileResult | null;
  isCompiling: boolean;
  pipelineName: string;
  target: Target;

  addNode: (type: NodeType, position: XYPosition) => void;
  updateNodeConfig: (nodeId: string, patch: Record<string, unknown>) => void;
  deleteNode: (nodeId: string) => void;
  setSelectedNode: (id: string | null) => void;
  setPipelineName: (name: string) => void;
  setTarget: (t: Target) => void;

  onNodesChange: OnNodesChange<AppNode>;
  onEdgesChange: OnEdgesChange;
  onConnect: OnConnect;
  addEdge: (edge: Edge) => void;
  isValidConnection: (c: Connection | Edge) => boolean;

  compile: () => Promise<void>;
}

function portsFor(nodeId: string, handleId: string | null | undefined, nodes: AppNode[], side: "input" | "output") {
  const node = nodes.find((n) => n.id === nodeId);
  if (!node || !handleId) return null;
  const list = side === "input" ? node.data.inputs : node.data.outputs;
  return list.find((p) => p.id === handleId) ?? null;
}

export const usePipelineStore = create<PipelineStore>((set, get) => ({
  nodes: [],
  edges: [],
  selectedNodeId: null,
  compileResult: null,
  isCompiling: false,
  pipelineName: "Untitled Pipeline",
  target: "airflow",

  addNode: (type, position) => {
    const def = NODE_REGISTRY[type];
    if (!def) return;
    const id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${type}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
    const data: FlowNodeData = {
      label: def.label,
      nodeType: type,
      config: structuredClone(def.defaultConfig),
      inputs: def.inputs,
      outputs: def.outputs,
    };
    const node: AppNode = { id, type, position, data };
    set((s) => ({ nodes: [...s.nodes, node], selectedNodeId: id }));
  },

  updateNodeConfig: (nodeId, patch) => {
    set((s) => ({
      nodes: s.nodes.map((n) =>
        n.id === nodeId
          ? { ...n, data: { ...n.data, config: { ...n.data.config, ...patch } } }
          : n
      ),
    }));
  },

  deleteNode: (nodeId) => {
    set((s) => ({
      nodes: s.nodes.filter((n) => n.id !== nodeId),
      edges: s.edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
      selectedNodeId: s.selectedNodeId === nodeId ? null : s.selectedNodeId,
    }));
  },

  setSelectedNode: (id) => set({ selectedNodeId: id }),
  setPipelineName: (name) => set({ pipelineName: name }),
  setTarget: (target) => set({ target }),

  onNodesChange: (changes: NodeChange<AppNode>[]) => {
    set((s) => ({ nodes: applyNodeChanges<AppNode>(changes, s.nodes) }));
  },
  onEdgesChange: (changes: EdgeChange[]) => {
    set((s) => ({ edges: applyEdgeChanges(changes, s.edges) }));
  },
  onConnect: (connection) => {
    if (!get().isValidConnection(connection)) return;
    set((s) => ({ edges: rfAddEdge(connection, s.edges) }));
  },
  addEdge: (edge) => set((s) => ({ edges: [...s.edges, edge] })),

  isValidConnection: (c) => {
    const source = "source" in c ? c.source : null;
    const target = "target" in c ? c.target : null;
    const sourceHandle = "sourceHandle" in c ? c.sourceHandle : null;
    const targetHandle = "targetHandle" in c ? c.targetHandle : null;
    if (!source || !target || source === target) return false;
    const nodes = get().nodes;
    const src = portsFor(source, sourceHandle, nodes, "output");
    const tgt = portsFor(target, targetHandle, nodes, "input");
    if (!src || !tgt) return false;
    return src.dataType === tgt.dataType || src.dataType === "any" || tgt.dataType === "any";
  },

  compile: async () => {
    const { nodes, edges, pipelineName, target } = get();
    set({ isCompiling: true });
    try {
      const graph = {
        id: "current",
        name: pipelineName,
        target,
        nodes: nodes.map((n) => ({
          id: n.id,
          type: n.data.nodeType,
          label: n.data.label,
          position: n.position,
          config: n.data.config,
          inputs: n.data.inputs,
          outputs: n.data.outputs,
        })),
        edges: edges.map((e) => ({
          id: e.id,
          source: e.source,
          sourceHandle: e.sourceHandle ?? "",
          target: e.target,
          targetHandle: e.targetHandle ?? "",
        })),
        metadata: { created: new Date().toISOString(), description: "" },
      };
      const res = await fetch("/api/compile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ graph, options: {} }),
      });
      const data = (await res.json()) as CompileResult;
      set({ compileResult: data });
    } finally {
      set({ isCompiling: false });
    }
  },
}));
