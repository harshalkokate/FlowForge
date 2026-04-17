import { FileCode } from "lucide-react";
import type { NodeConfigDef } from "../types";
import Component from "./index";
import ConfigPanel from "./ConfigPanel";

const config: NodeConfigDef = {
  nodeType: "transform.sql",
  category: "Transform",
  label: "SQL Transform",
  description: "SQL transformation (inline SQL string)",
  icon: FileCode,
  Component,
  defaultConfig: { sql: "SELECT * FROM input" },
  inputs: [{ id: "in", name: "input", dataType: "dataframe", required: true }],
  outputs: [{ id: "out", name: "output", dataType: "dataframe", required: false }],
  ConfigPanel,
};

export default config;
