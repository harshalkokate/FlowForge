import { SelectField, TextField } from "../../components/fields";
import type { ConfigPanelProps } from "../types";

const METHODS = ["GET", "POST", "PUT", "DELETE"] as const;
type Method = (typeof METHODS)[number];
type Cfg = { url: string; method: Method; headers: Record<string, string>; params: Record<string, string> };

export default function ApiConfigPanel({ config, onChange }: ConfigPanelProps) {
  const c = config as Cfg;
  const headersJson = JSON.stringify(c.headers ?? {}, null, 2);
  const paramsJson = JSON.stringify(c.params ?? {}, null, 2);
  const parse = (s: string) => {
    try {
      return JSON.parse(s);
    } catch {
      return undefined;
    }
  };
  return (
    <div className="space-y-3">
      <TextField label="URL" value={c.url} onChange={(v) => onChange({ url: v })} />
      <SelectField
        label="Method"
        value={c.method}
        onChange={(v) => onChange({ method: v })}
        options={METHODS}
      />
      <TextField
        label="Headers (JSON)"
        value={headersJson}
        onChange={(v) => {
          const parsed = parse(v);
          if (parsed !== undefined) onChange({ headers: parsed });
        }}
        multiline
        rows={3}
      />
      <TextField
        label="Query Params (JSON)"
        value={paramsJson}
        onChange={(v) => {
          const parsed = parse(v);
          if (parsed !== undefined) onChange({ params: parsed });
        }}
        multiline
        rows={3}
      />
    </div>
  );
}
