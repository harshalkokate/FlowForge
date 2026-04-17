import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { usePipelineStore } from "../store/pipelineStore";

export const AUTOSAVE_KEY = "flowforge.pipeline.last";
const DEBOUNCE_MS = 30_000;

/**
 * Debounced localStorage autosave.
 *
 * Writes the current pipeline to `AUTOSAVE_KEY` ~30s after the last change.
 * Returns the time-since-last-save label ("just saved", "3s ago", …) for
 * the TopBar indicator.
 */
export function useAutosave(): { savedLabel: string | null } {
  const nodes = usePipelineStore((s) => s.nodes);
  const edges = usePipelineStore((s) => s.edges);
  const name = usePipelineStore((s) => s.pipelineName);
  const target = usePipelineStore((s) => s.target);
  const serialize = usePipelineStore((s) => s.serializeGraph);

  const timerRef = useRef<number | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());

  // Schedule a debounced save on any relevant state change.
  useEffect(() => {
    if (nodes.length === 0 && edges.length === 0) return;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      try {
        const g = serialize();
        localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(g));
        setSavedAt(Date.now());
      } catch {
        // Quota or serialization failure — don't pester the user.
      }
    }, DEBOUNCE_MS);
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [nodes, edges, name, target, serialize]);

  // Tick for the "just saved / Ns ago" indicator.
  useEffect(() => {
    if (savedAt === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 5_000);
    return () => window.clearInterval(id);
  }, [savedAt]);

  const savedLabel = savedAt === null ? null : fmtAgo(now - savedAt);
  return { savedLabel };
}

function fmtAgo(ms: number): string {
  const s = Math.round(ms / 1000);
  if (s < 5) return "just saved";
  if (s < 60) return `saved ${s}s ago`;
  const m = Math.round(s / 60);
  return `saved ${m}m ago`;
}

/**
 * On app startup, if there's an autosave in localStorage, offer to restore it.
 */
export function useRestorePrompt(): void {
  const loadGraph = usePipelineStore((s) => s.loadGraph);
  const nodes = usePipelineStore((s) => s.nodes);

  useEffect(() => {
    // Don't prompt if the user has already started editing.
    if (nodes.length > 0) return;
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (!parsed?.nodes?.length) return;
      toast(
        (t) => (
          <span className="flex items-center gap-3 text-sm">
            <span>
              Restore last session?
              <span className="ml-1 text-white/50">({parsed.name})</span>
            </span>
            <button
              className="rounded bg-accent px-2 py-0.5 text-xs text-white hover:opacity-90"
              onClick={() => {
                loadGraph(parsed);
                toast.dismiss(t.id);
                toast.success("Restored");
              }}
            >
              Restore
            </button>
            <button
              className="rounded border border-border px-2 py-0.5 text-xs text-white/60 hover:text-white"
              onClick={() => toast.dismiss(t.id)}
            >
              Dismiss
            </button>
          </span>
        ),
        { duration: 10_000 }
      );
    } catch {
      // Malformed autosave — ignore.
    }
    // intentionally run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
