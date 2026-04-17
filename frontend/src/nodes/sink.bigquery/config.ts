import { Database } from "lucide-react";
import type { NodeConfigDef } from "../types";
import Component from "./index";
import ConfigPanel from "./ConfigPanel";

const config: NodeConfigDef = {
  nodeType: "sink.bigquery",
  category: "Load",
  label: "BigQuery Sink",
  description: "Write to BigQuery table",
  icon: Database,
  Component,
  defaultConfig: { project: "", dataset: "", table: "", write_mode: "append" },
  inputs: [{ id: "in", name: "input", dataType: "dataframe", required: true }],
  outputs: [],
  ConfigPanel,
};

export default config;
