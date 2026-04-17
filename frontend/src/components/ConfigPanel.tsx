export default function ConfigPanel() {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-border px-4 py-3">
        <h2 className="font-mono text-xs uppercase tracking-wider text-white/50">Config</h2>
      </div>
      <div className="flex-1 overflow-y-auto p-4 text-sm text-white/50">
        Select a node to configure.
      </div>
    </div>
  );
}
