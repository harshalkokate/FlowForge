import { SelectField, TextField } from "../../components/fields";
import type { ConfigPanelProps } from "../types";

const FORMATS = ["parquet", "csv", "json"] as const;
type Format = (typeof FORMATS)[number];
type Cfg = { bucket: string; key_prefix: string; format: Format };

export default function S3SourceConfigPanel({ config, onChange }: ConfigPanelProps) {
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
    </div>
  );
}
