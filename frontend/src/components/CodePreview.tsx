import Editor from "@monaco-editor/react";

export default function CodePreview() {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-2">
        <span className="font-mono text-xs uppercase tracking-wider text-white/50">
          Generated Code
        </span>
      </div>
      <div className="min-h-0 flex-1">
        <Editor
          theme="vs-dark"
          defaultLanguage="python"
          value="# Generated code will appear here after compile."
          options={{
            readOnly: true,
            minimap: { enabled: false },
            fontFamily: "JetBrains Mono, ui-monospace, monospace",
            fontSize: 13,
          }}
        />
      </div>
    </div>
  );
}
