import { Upload } from "lucide-react";
import type { NodeConfigDef } from "../types";
import Component from "./index";
import ConfigPanel from "./ConfigPanel";

const config: NodeConfigDef = {
  nodeType: "sink.s3",
  category: "Load",
  label: "S3 Sink",
  description: "Write Parquet/CSV/JSON to S3",
  icon: Upload,
  Component,
  defaultConfig: {
    bucket: "",
    key_prefix: "",
    format: "parquet",
    write_mode: "append",
  },
  inputs: [{ id: "in", name: "input", dataType: "dataframe", required: true }],
  outputs: [],
  ConfigPanel,
};

export default config;
