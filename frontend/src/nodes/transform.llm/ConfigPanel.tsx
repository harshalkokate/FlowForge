import { StringListField, TextField } from "../../components/fields";
import type { ConfigPanelProps } from "../types";

type Cfg = {
  input_column: string;
  output_columns: string[];
  instruction: string;
  model: string;
  sample_rows: number;
  batch_size: number;
  on_error: string;
};

const PLACEHOLDER =
  "Extract the customer's name, email address, and order total from this raw support ticket text. Return null for any field not found.";

export default function LlmTransformConfigPanel({ config, onChange }: ConfigPanelProps) {
  const c = config as Cfg;
  return (
    <div className="space-y-3">
      <TextField
        label="Input Column"
        value={c.input_column}
        onChange={(v) => onChange({ input_column: v })}
        helper="Column on the upstream DataFrame to feed into the LLM"
      />
      <StringListField
        label="Output Columns"
        value={c.output_columns}
        onChange={(v) => onChange({ output_columns: v })}
        placeholder="e.g. email"
      />
      <TextField
        label="Instruction"
        value={c.instruction}
        onChange={(v) => onChange({ instruction: v })}
        multiline
        rows={6}
        placeholder={PLACEHOLDER}
        helper="Plain-English. Claude generates a Python function from this."
      />
    </div>
  );
}
