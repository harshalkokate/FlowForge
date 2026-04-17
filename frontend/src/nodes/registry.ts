import sinkBigQuery from "./sink.bigquery/config";
import sinkPostgres from "./sink.postgres/config";
import sinkS3 from "./sink.s3/config";
import sourceApi from "./source.api/config";
import sourcePostgres from "./source.postgres/config";
import sourceS3 from "./source.s3/config";
import transformJoin from "./transform.join/config";
import transformLlm from "./transform.llm/config";
import transformPython from "./transform.python/config";
import transformSql from "./transform.sql/config";
import type { NodeConfigDef } from "./types";

export const NODE_REGISTRY: Record<string, NodeConfigDef> = {
  "source.postgres": sourcePostgres,
  "source.s3": sourceS3,
  "source.api": sourceApi,
  "transform.sql": transformSql,
  "transform.python": transformPython,
  "transform.llm": transformLlm,
  "transform.join": transformJoin,
  "sink.postgres": sinkPostgres,
  "sink.s3": sinkS3,
  "sink.bigquery": sinkBigQuery,
};

export const NODE_LIST: NodeConfigDef[] = Object.values(NODE_REGISTRY);
