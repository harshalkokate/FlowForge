import sourcePostgres from "./source.postgres/config";
import sourceS3 from "./source.s3/config";
import transformPython from "./transform.python/config";
import transformLlm from "./transform.llm/config";
import sinkS3 from "./sink.s3/config";
import type { NodeConfigDef } from "./types";

export const NODE_REGISTRY: Record<string, NodeConfigDef> = {
  "source.postgres": sourcePostgres,
  "source.s3": sourceS3,
  "transform.python": transformPython,
  "transform.llm": transformLlm,
  "sink.s3": sinkS3,
};

export const NODE_LIST: NodeConfigDef[] = Object.values(NODE_REGISTRY);
