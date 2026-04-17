import { useEffect } from "react";
import { usePipelineStore } from "../store/pipelineStore";

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  // Monaco editor has role="code" on textarea-wrapping divs.
  if (target.closest(".monaco-editor")) return true;
  return false;
}

export function useShortcuts(opts: { openSearch: () => void }) {
  const undo = usePipelineStore((s) => s.undo);
  const redo = usePipelineStore((s) => s.redo);
  const deleteSelected = usePipelineStore((s) => s.deleteSelected);
  const setSelected = usePipelineStore((s) => s.setSelectedNode);
  const compile = usePipelineStore((s) => s.compile);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;

      // Global — these work even while typing.
      if (mod && e.key === "Enter") {
        e.preventDefault();
        compile();
        return;
      }
      if (mod && e.key.toLowerCase() === "k") {
        e.preventDefault();
        opts.openSearch();
        return;
      }

      // The rest must not fire while the user is typing.
      if (isTypingTarget(e.target)) {
        if (e.key === "Escape") {
          // Let typing contexts handle their own Escape (blur).
          return;
        }
        return;
      }

      if (mod && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if ((mod && e.key.toLowerCase() === "z" && e.shiftKey) || (mod && e.key.toLowerCase() === "y")) {
        e.preventDefault();
        redo();
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        deleteSelected();
      } else if (e.key === "Escape") {
        setSelected(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, deleteSelected, setSelected, compile, opts]);
}
