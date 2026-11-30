import { useMemo } from "react";

export type Parsed<T> = { ok: true; value: T } | { ok: false; message: string };

/** Parses `text` with `parse` (a stable function), keeping the error message on failure. */
export function useParsed<T>(text: string | null, parse: (text: string) => T): Parsed<T> | null {
  return useMemo(() => {
    if (text === null) return null;
    try {
      return { ok: true as const, value: parse(text) };
    } catch (e) {
      return { ok: false as const, message: e instanceof Error ? e.message : String(e) };
    }
  }, [text, parse]);
}
