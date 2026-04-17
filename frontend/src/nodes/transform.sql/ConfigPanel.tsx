import { TextField } from "../../components/fields";
import type { ConfigPanelProps } from "../types";

type Cfg = { sql: string };

export default function SqlConfigPanel({ config, onChange }: ConfigPanelProps) {
  const c = config as Cfg;
  return (
    <div className="space-y-3">
      <TextField
        label="SQL"
        value={c.sql}
        onChange={(v) => onChange({ sql: v })}
        multiline
        rows={8}
        helper="Runs against the upstream DataFrame (as `input`)"
      />
    </div>
  );
}
