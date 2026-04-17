import { Sparkles } from "lucide-react";
import type { NodeConfigDef } from "../types";
import Component from "./index";
import ConfigPanel from "./ConfigPanel";

const config: NodeConfigDef = {
  nodeType: "transform.llm",
  category: "LLM",
  label: "LLM Transform",
  description: "AI-powered: extract, classify, clean text with Claude",
  icon: Sparkles,
  Component,
  defaultConfig: {
    input_column: "",
    output_columns: [],
    output_types: {} as Record<string, string>,
    instruction: "",
    model: "claude-sonnet-4-20250514",
    sample_rows: 5,
    batch_size: 100,
    on_error: "null",
  },
  inputs: [{ id: "in", name: "input", dataType: "dataframe", required: true }],
  outputs: [{ id: "out", name: "output", dataType: "dataframe", required: false }],
  ConfigPanel,
};

export default config;
