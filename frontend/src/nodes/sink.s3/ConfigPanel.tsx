import { SelectField, TextField } from "../../components/fields";
import type { ConfigPanelProps } from "../types";

const FORMATS = ["parquet", "csv", "json"] as const;
const WRITE_MODES = ["append", "overwrite"] as const;
type Format = (typeof FORMATS)[number];
type WriteMode = (typeof WRITE_MODES)[number];
type Cfg = { bucket: string; key_prefix: string; format: Format; write_mode: WriteMode };

export default function S3SinkConfigPanel({ config, onChange }: ConfigPanelProps) {
  const c = config as Cfg;
  return (
    <div className="space-y-3">
      <TextField label="Bucket" value={c.bucket} onChange={(v) => onChange({ bucket: v })} />
      <TextField
        label="Key Prefix"
        value={c.key_prefix}
        onChange={(v) => onChange({ key_prefix: v })}
      />
      <SelectField
        label="Format"
        value={c.format}
        onChange={(v) => onChange({ format: v })}
        options={FORMATS}
      />
      <SelectField
        label="Write Mode"
        value={c.write_mode}
        onChange={(v) => onChange({ write_mode: v })}
        options={WRITE_MODES}
      />
    </div>
  );
}
