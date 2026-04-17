import { Code } from "lucide-react";
import type { NodeProps } from "@xyflow/react";
import BaseNode from "../BaseNode";
import type { AppNode } from "../types";

export default function TransformPythonNode(props: NodeProps<AppNode>) {
  return <BaseNode data={props.data} selected={props.selected} icon={Code} />;
}
