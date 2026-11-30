import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";

export type Load<T> =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; value: T };

/**
 * Calls a backend command that reads the file at `path`; null means nothing
 * to read. A result that arrives after `path` changed is dropped. Every panel
 * reads for itself, so two panels on one file read it twice (no cache yet).
 */
export function useBackend<T>(command: string, path: string | null): Load<T> | null {
  // Keyed by what was asked, so a stale answer is never shown for a new path.
  const [answer, setAnswer] = useState<{ key: string; load: Load<T> } | null>(null);
  const key = path === null ? null : `${command}\n${path}`;

  useEffect(() => {
    if (key === null || path === null) return;
    let current = true;
    invoke<T>(command, { path }).then(
      (value) => current && setAnswer({ key, load: { status: "ready", value } }),
      (e) => current && setAnswer({ key, load: { status: "error", message: String(e) } }),
    );
    return () => { current = false; };
  }, [command, path, key]);

  if (key === null) return null;
  return answer?.key === key ? answer.load : { status: "loading" };
}
