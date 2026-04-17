import { Database } from "lucide-react";
import type { NodeConfigDef } from "../types";
import Component from "./index";
import ConfigPanel from "./ConfigPanel";

const config: NodeConfigDef = {
  nodeType: "source.postgres",
  category: "Ingestion",
  label: "Postgres Source",
  description: "Read from Postgres table or custom query",
  icon: Database,
  Component,
  defaultConfig: { host: "", port: 5432, database: "", table: "", query: "" },
  inputs: [],
  outputs: [{ id: "out", name: "output", dataType: "dataframe", required: false }],
  ConfigPanel,
};

export default config;
