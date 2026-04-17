import apiToWarehouse from "./api_to_warehouse.json";
import customerDataCleanup from "./customer_data_cleanup.json";
import salesReporting from "./sales_reporting.json";

export interface ExampleEntry {
  id: string;
  name: string;
  description: string;
  graph: unknown;
}

export const EXAMPLES: ExampleEntry[] = [
  {
    id: customerDataCleanup.id,
    name: customerDataCleanup.name,
    description: customerDataCleanup.metadata.description,
    graph: customerDataCleanup,
  },
  {
    id: salesReporting.id,
    name: salesReporting.name,
    description: salesReporting.metadata.description,
    graph: salesReporting,
  },
  {
    id: apiToWarehouse.id,
    name: apiToWarehouse.name,
    description: apiToWarehouse.metadata.description,
    graph: apiToWarehouse,
  },
];
