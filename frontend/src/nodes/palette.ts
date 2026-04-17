import type { Category, NodeType } from "./types";

export const CATEGORY_COLORS: Record<Category, string> = {
  Ingestion: "#3B82F6",
  Transform: "#8B5CF6",
  Load: "#10B981",
  Control: "#F59E0B",
  LLM: "#EC4899",
};

export function categoryFor(nodeType: NodeType): Category {
  if (nodeType === "transform.llm") return "LLM";
  if (nodeType.startsWith("source.")) return "Ingestion";
  if (nodeType.startsWith("transform.")) return "Transform";
  if (nodeType.startsWith("sink.")) return "Load";
  return "Control";
}
