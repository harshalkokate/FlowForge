import { Code } from "lucide-react";
import type { NodeConfigDef } from "../types";
import Component from "./index";
import ConfigPanel from "./ConfigPanel";

const config: NodeConfigDef = {
  nodeType: "transform.python",
  category: "Transform",
  label: "Python Transform",
  description: "Custom Python lambda with DataFrame in/out",
  icon: Code,
  Component,
  defaultConfig: { function_body: "def transform(df):\n    return df" },
  inputs: [{ id: "in", name: "input", dataType: "dataframe", required: true }],
  outputs: [{ id: "out", name: "output", dataType: "dataframe", required: false }],
  ConfigPanel,
};

export default config;
