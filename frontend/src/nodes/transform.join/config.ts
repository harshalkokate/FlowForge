import { GitMerge } from "lucide-react";
import type { NodeConfigDef } from "../types";
import Component from "./index";
import ConfigPanel from "./ConfigPanel";

const config: NodeConfigDef = {
  nodeType: "transform.join",
  category: "Transform",
  label: "Join",
  description: "Join two DataFrames on configurable keys",
  icon: GitMerge,
  Component,
  defaultConfig: { left_key: "", right_key: "", how: "inner" },
  inputs: [
    { id: "left", name: "left", dataType: "dataframe", required: true },
    { id: "right", name: "right", dataType: "dataframe", required: true },
  ],
  outputs: [{ id: "out", name: "output", dataType: "dataframe", required: false }],
  ConfigPanel,
};

export default config;
