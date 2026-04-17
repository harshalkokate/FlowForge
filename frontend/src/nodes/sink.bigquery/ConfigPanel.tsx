import { SelectField, TextField } from "../../components/fields";
import type { ConfigPanelProps } from "../types";

const MODES = ["append", "overwrite"] as const;
type Mode = (typeof MODES)[number];
type Cfg = { project: string; dataset: string; table: string; write_mode: Mode };

export default function SinkBigQueryConfigPanel({ config, onChange }: ConfigPanelProps) {
  const c = config as Cfg;
  return (
    <div className="space-y-3">
      <TextField
        label="Project"
        value={c.project}
        onChange={(v) => onChange({ project: v })}
      />
      <TextField
        label="Dataset"
        value={c.dataset}
        onChange={(v) => onChange({ dataset: v })}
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
