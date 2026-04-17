import { TextField } from "../../components/fields";
import type { ConfigPanelProps } from "../types";

type Cfg = { function_body: string };

export default function PythonTransformConfigPanel({ config, onChange }: ConfigPanelProps) {
  const c = config as Cfg;
  return (
    <div className="space-y-3">
      <TextField
        label="Function Body"
        value={c.function_body}
        onChange={(v) => onChange({ function_body: v })}
        multiline
        rows={10}
        helper="A callable named transform(df) -> df"
        placeholder="def transform(df):\n    return df"
      />
    </div>
  );
}
