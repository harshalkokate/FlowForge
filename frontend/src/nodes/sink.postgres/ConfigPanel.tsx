import { SelectField, TextField } from "../../components/fields";
import type { ConfigPanelProps } from "../types";

const MODES = ["append", "replace", "upsert"] as const;
type Mode = (typeof MODES)[number];
type Cfg = { host: string; database: string; table: string; write_mode: Mode };

export default function SinkPostgresConfigPanel({ config, onChange }: ConfigPanelProps) {
  const c = config as Cfg;
  return (
    <div className="space-y-3">
      <TextField label="Host" value={c.host} onChange={(v) => onChange({ host: v })} />
      <TextField
        label="Database"
        value={c.database}
        onChange={(v) => onChange({ database: v })}
      />
      <TextField label="Table" value={c.table} onChange={(v) => onChange({ table: v })} />
      <SelectField
        label="Write Mode"
        value={c.write_mode}
        onChange={(v) => onChange({ write_mode: v })}
        options={MODES}
      />
    </div>
  );
}
