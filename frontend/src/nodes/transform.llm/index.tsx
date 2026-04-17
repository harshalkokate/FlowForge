import { Sparkles } from "lucide-react";
import type { NodeProps } from "@xyflow/react";
import BaseNode from "../BaseNode";
import type { AppNode } from "../types";

export default function TransformLlmNode(props: NodeProps<AppNode>) {
  return <BaseNode data={props.data} selected={props.selected} icon={Sparkles} />;
}
