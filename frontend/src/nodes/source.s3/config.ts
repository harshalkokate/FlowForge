import { Cloud } from "lucide-react";
import type { NodeConfigDef } from "../types";
import Component from "./index";
import ConfigPanel from "./ConfigPanel";

const config: NodeConfigDef = {
  nodeType: "source.s3",
  category: "Ingestion",
  label: "S3 Source",
  description: "Read Parquet/CSV/JSON from S3 path",
  icon: Cloud,
  Component,
  defaultConfig: { bucket: "", key_prefix: "", format: "parquet" },
  inputs: [],
  outputs: [{ id: "out", name: "output", dataType: "dataframe", required: false }],
  ConfigPanel,
};

export default config;
