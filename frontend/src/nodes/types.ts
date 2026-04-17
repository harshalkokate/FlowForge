import type { Node, NodeProps } from "@xyflow/react";
import type { LucideIcon } from "lucide-react";
import type { ComponentType } from "react";

export type NodeType =
  | "source.postgres"
  | "source.s3"
  | "source.api"
  | "source.bigquery"
  | "transform.sql"
  | "transform.python"
  | "transform.llm"
  | "transform.join"
  | "transform.filter"
  | "transform.schema"
  | "sink.postgres"
  | "sink.s3"
  | "sink.bigquery"
  | "sink.webhook"
  | "control.branch"
  | "control.merge"
  | "control.checkpoint";

export type DataType = "dataframe" | "string" | "integer" | "boolean" | "any";

export type Category = "Ingestion" | "Transform" | "Load" | "Control" | "LLM";

export interface PortDefinition {
  id: string;
  name: string;
  dataType: DataType;
  required: boolean;
}

export interface FlowNodeData extends Record<string, unknown> {
  label: string;
  nodeType: NodeType;
  config: Record<string, unknown>;
  inputs: PortDefinition[];
  outputs: PortDefinition[];
}

export type AppNode = Node<FlowNodeData>;

export interface ConfigPanelProps {
  config: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}

export interface NodeConfigDef {
  nodeType: NodeType;
  category: Category;
  label: string;
  description: string;
  icon: LucideIcon;
  Component: ComponentType<NodeProps<AppNode>>;
  defaultConfig: Record<string, unknown>;
  inputs: PortDefinition[];
  outputs: PortDefinition[];
  ConfigPanel: ComponentType<ConfigPanelProps>;
}
