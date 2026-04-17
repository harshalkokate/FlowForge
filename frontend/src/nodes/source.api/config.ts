import { Globe } from "lucide-react";
import type { NodeConfigDef } from "../types";
import Component from "./index";
import ConfigPanel from "./ConfigPanel";

const config: NodeConfigDef = {
  nodeType: "source.api",
  category: "Ingestion",
  label: "API Source",
  description: "HTTP REST API call → DataFrame",
  icon: Globe,
  Component,
  defaultConfig: { url: "", method: "GET", headers: {}, params: {} },
  inputs: [],
  outputs: [{ id: "out", name: "output", dataType: "dataframe", required: false }],
  ConfigPanel,
};

export default config;
