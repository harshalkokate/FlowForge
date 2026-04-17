import { useCallback, useState } from "react";
import Canvas from "./components/Canvas";
import CodePreview from "./components/CodePreview";
import ConfigPanel from "./components/ConfigPanel";
import NodePalette from "./components/NodePalette";
import NodeSearch from "./components/NodeSearch";
import TopBar from "./components/TopBar";
import { useShortcuts } from "./hooks/useShortcuts";

export default function App() {
  const [searchOpen, setSearchOpen] = useState(false);
  const openSearch = useCallback(() => setSearchOpen(true), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  useShortcuts({ openSearch });

  return (
    <div className="flex h-screen flex-col bg-bg text-white">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        <aside className="w-64 shrink-0 border-r border-border bg-bg-panel">
          <NodePalette />
        </aside>
        <main className="flex min-w-0 flex-1 flex-col">
          <div className="min-h-0 flex-1">
            <Canvas />
          </div>
          <div className="h-64 shrink-0 border-t border-border bg-bg-panel">
            <CodePreview />
          </div>
        </main>
        <aside className="w-80 shrink-0 border-l border-border bg-bg-panel">
          <ConfigPanel />
        </aside>
      </div>
      <NodeSearch open={searchOpen} onClose={closeSearch} />
    </div>
  );
}
