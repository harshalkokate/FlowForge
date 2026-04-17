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
import toast from "react-hot-toast";
import { create } from "zustand";
import { NODE_REGISTRY } from "../nodes/registry";
import type { AppNode, FlowNodeData, NodeType } from "../nodes/types";

export interface CompileResult {
  code: string;
  filename: string;
  warnings: string[];
  stats?: { nodes_compiled: number; llm_calls_made: number; estimated_lines: number };
  elapsedMs?: number;
}

export type Target = "airflow" | "spark" | "dbt";

interface Snapshot {
  nodes: AppNode[];
  edges: Edge[];
}

export interface SerializedGraph {
  id: string;
  name: string;
  target: Target;
  nodes: Array<{
    id: string;
    type: NodeType;
    label: string;
    position: XYPosition;
    config: Record<string, unknown>;
    inputs: { id: string; name: string; dataType: string; required: boolean }[];
    outputs: { id: string; name: string; dataType: string; required: boolean }[];
  }>;
  edges: Array<{
    id: string;
    source: string;
    sourceHandle: string;
    target: string;
    targetHandle: string;
  }>;
  metadata: { created: string; description: string; schedule?: string | null };
}

interface PipelineStore {
  nodes: AppNode[];
  edges: Edge[];
  selectedNodeId: string | null;
  compileResult: CompileResult | null;
  isCompiling: boolean;
  pipelineName: string;
  target: Target;
  past: Snapshot[];
  future: Snapshot[];

  addNode: (type: NodeType, position: XYPosition) => void;
  addNodeAtCenter: (type: NodeType) => void;
  loadGraph: (graph: SerializedGraph) => void;
  serializeGraph: () => SerializedGraph;
  updateNodeConfig: (nodeId: string, patch: Record<string, unknown>) => void;
  deleteNode: (nodeId: string) => void;
  deleteSelected: () => void;
  setSelectedNode: (id: string | null) => void;
  setPipelineName: (name: string) => void;
  setTarget: (t: Target) => void;

  onNodesChange: OnNodesChange<AppNode>;
  onEdgesChange: OnEdgesChange;
  onConnect: OnConnect;
  addEdge: (edge: Edge) => void;
  isValidConnection: (c: Connection | Edge) => boolean;

  undo: () => void;
  redo: () => void;

  compile: () => Promise<void>;
}

const HISTORY_LIMIT = 50;

function portsFor(
  nodeId: string,
  handleId: string | null | undefined,
  nodes: AppNode[],
  side: "input" | "output"
) {
  const node = nodes.find((n) => n.id === nodeId);
  if (!node || !handleId) return null;
  const list = side === "input" ? node.data.inputs : node.data.outputs;
  return list.find((p) => p.id === handleId) ?? null;
}

function snap(nodes: AppNode[], edges: Edge[]): Snapshot {
  return {
    nodes: nodes.map((n) => ({ ...n, data: { ...n.data } })),
    edges: edges.map((e) => ({ ...e })),
  };
}

function makeNode(type: NodeType, position: XYPosition): AppNode | null {
  const def = NODE_REGISTRY[type];
  if (!def) return null;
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
  return { id, type, position, data };
}

export const usePipelineStore = create<PipelineStore>((set, get) => {
  const pushHistory = () => {
    const { nodes, edges, past } = get();
    const next = [...past, snap(nodes, edges)];
    if (next.length > HISTORY_LIMIT) next.shift();
    set({ past: next, future: [] });
  };

  return {
    nodes: [],
    edges: [],
    selectedNodeId: null,
    compileResult: null,
    isCompiling: false,
    pipelineName: "Untitled Pipeline",
    target: "airflow",
    past: [],
    future: [],

    addNode: (type, position) => {
      const node = makeNode(type, position);
      if (!node) return;
      pushHistory();
      set((s) => ({ nodes: [...s.nodes, node], selectedNodeId: node.id }));
    },

    addNodeAtCenter: (type) => {
      // Drop roughly in the middle of a reasonable flow coordinate space.
      // Canvas will fitView so nodes are visible regardless.
      const node = makeNode(type, { x: 240, y: 160 });
      if (!node) return;
      pushHistory();
      set((s) => ({ nodes: [...s.nodes, node], selectedNodeId: node.id }));
    },

    loadGraph: (g) => {
      const nodes: AppNode[] = g.nodes.map((n) => ({
        id: n.id,
        type: n.type,
        position: n.position,
        data: {
          label: n.label,
          nodeType: n.type,
          config: { ...n.config },
          inputs: n.inputs.map((p) => ({ ...p })) as AppNode["data"]["inputs"],
          outputs: n.outputs.map((p) => ({ ...p })) as AppNode["data"]["outputs"],
        },
      }));
      const edges: Edge[] = g.edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle || undefined,
        targetHandle: e.targetHandle || undefined,
      }));
      set({
        nodes,
        edges,
        pipelineName: g.name,
        target: g.target,
        selectedNodeId: null,
        compileResult: null,
        past: [],
        future: [],
      });
    },

    serializeGraph: () => {
      const { nodes, edges, pipelineName, target } = get();
      return {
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
      pushHistory();
      set((s) => ({
        nodes: s.nodes.filter((n) => n.id !== nodeId),
        edges: s.edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
        selectedNodeId: s.selectedNodeId === nodeId ? null : s.selectedNodeId,
      }));
    },

    deleteSelected: () => {
      const { nodes, edges, selectedNodeId } = get();
      const selectedNodes = nodes.filter((n) => n.selected || n.id === selectedNodeId);
      const selectedEdges = edges.filter((e) => e.selected);
      if (selectedNodes.length === 0 && selectedEdges.length === 0) return;
      pushHistory();
      const killIds = new Set(selectedNodes.map((n) => n.id));
      const killEdgeIds = new Set(selectedEdges.map((e) => e.id));
      set({
        nodes: nodes.filter((n) => !killIds.has(n.id)),
        edges: edges.filter(
          (e) => !killEdgeIds.has(e.id) && !killIds.has(e.source) && !killIds.has(e.target)
        ),
        selectedNodeId: null,
      });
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
      pushHistory();
      set((s) => ({ edges: rfAddEdge(connection, s.edges) }));
    },
    addEdge: (edge) => {
      pushHistory();
      set((s) => ({ edges: [...s.edges, edge] }));
    },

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

    undo: () => {
      const { past, nodes, edges, future } = get();
      if (past.length === 0) return;
      const prev = past[past.length - 1];
      set({
        past: past.slice(0, -1),
        future: [...future, snap(nodes, edges)],
        nodes: prev.nodes,
        edges: prev.edges,
      });
    },
    redo: () => {
      const { future, nodes, edges, past } = get();
      if (future.length === 0) return;
      const next = future[future.length - 1];
      set({
        future: future.slice(0, -1),
        past: [...past, snap(nodes, edges)],
        nodes: next.nodes,
        edges: next.edges,
      });
    },

    compile: async () => {
      const { nodes, edges, pipelineName, target } = get();
      if (nodes.length === 0) {
        toast.error("Add at least one node before compiling");
        return;
      }
      set({ isCompiling: true });
      const started = performance.now();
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
        if (!res.ok) {
          const err = await res.json().catch(() => ({ detail: res.statusText }));
          const detail = err.detail;
          let msg: string;
          if (detail && typeof detail === "object" && Array.isArray(detail.errors)) {
            msg = (detail.errors as string[]).join("; ");
          } else {
            msg = typeof detail === "string" ? detail : String(res.statusText);
          }
          toast.error(`Compile failed: ${msg}`);
          return;
        }
        const data = (await res.json()) as CompileResult;
        data.elapsedMs = Math.round(performance.now() - started);
        set({ compileResult: data });
        for (const w of data.warnings ?? []) toast(`⚠ ${w}`, { icon: "⚠️" });
        toast.success(
          `Compiled in ${(data.elapsedMs / 1000).toFixed(2)}s · ${
            data.stats?.nodes_compiled ?? nodes.length
          } nodes`
        );
      } catch (e) {
        toast.error(`Compile failed: ${(e as Error).message}`);
      } finally {
        set({ isCompiling: false });
      }
    },
  };
});
