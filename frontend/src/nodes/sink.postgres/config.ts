import { Database } from "lucide-react";
import type { NodeConfigDef } from "../types";
import Component from "./index";
import ConfigPanel from "./ConfigPanel";

const config: NodeConfigDef = {
  nodeType: "sink.postgres",
  category: "Load",
  label: "Postgres Sink",
  description: "Write to Postgres (append/replace/upsert)",
  icon: Database,
  Component,
  defaultConfig: { host: "", database: "", table: "", write_mode: "append" },
  inputs: [{ id: "in", name: "input", dataType: "dataframe", required: true }],
  outputs: [],
  ConfigPanel,
};

export default config;
