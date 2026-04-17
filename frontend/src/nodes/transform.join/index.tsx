import { GitMerge } from "lucide-react";
import type { NodeProps } from "@xyflow/react";
import BaseNode from "../BaseNode";
import type { AppNode } from "../types";

export default function TransformJoinNode(props: NodeProps<AppNode>) {
  return <BaseNode data={props.data} selected={props.selected} icon={GitMerge} />;
}
