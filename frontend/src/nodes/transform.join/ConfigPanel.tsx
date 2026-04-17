import { SelectField, TextField } from "../../components/fields";
import type { ConfigPanelProps } from "../types";

const HOW = ["inner", "left", "right", "outer"] as const;
type How = (typeof HOW)[number];
type Cfg = { left_key: string; right_key: string; how: How };

export default function JoinConfigPanel({ config, onChange }: ConfigPanelProps) {
  const c = config as Cfg;
  return (
    <div className="space-y-3">
      <TextField
        label="Left Key"
        value={c.left_key}
        onChange={(v) => onChange({ left_key: v })}
      />
      <TextField
        label="Right Key"
        value={c.right_key}
        onChange={(v) => onChange({ right_key: v })}
      />
      <SelectField
        label="How"
        value={c.how}
        onChange={(v) => onChange({ how: v })}
        options={HOW}
      />
    </div>
  );
}
