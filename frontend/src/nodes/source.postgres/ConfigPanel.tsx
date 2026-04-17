import { NumberField, TextField } from "../../components/fields";
import type { ConfigPanelProps } from "../types";

type Cfg = { host: string; port: number; database: string; table: string; query: string };

export default function PostgresConfigPanel({ config, onChange }: ConfigPanelProps) {
  const c = config as Cfg;
  return (
    <div className="space-y-3">
      <TextField label="Host" value={c.host} onChange={(v) => onChange({ host: v })} />
      <NumberField label="Port" value={c.port} onChange={(v) => onChange({ port: v })} />
      <TextField
        label="Database"
        value={c.database}
        onChange={(v) => onChange({ database: v })}
      />
      <TextField label="Table" value={c.table} onChange={(v) => onChange({ table: v })} />
      <TextField
        label="Query"
        value={c.query}
        onChange={(v) => onChange({ query: v })}
        multiline
        rows={4}
        helper="Optional — overrides table when set"
      />
    </div>
  );
}
