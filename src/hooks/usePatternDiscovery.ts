import { useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import type { ZipPnmlFile } from "../types/pnml";

/**
 * The discovery algorithms the backend offers, by the short name the
 * `discover_patterns` command takes (that of lpmkit / prom-lpm-rs).
 */
export const DISCOVERY_ALGORITHMS = [
  { id: "lpmd",    label: "Local Process Model Discovery (Tax)" },
  { id: "bpm",     label: "Behavioral Pattern Mining (Acheli)" },
  { id: "lpmdbcp", label: "LPM Discovery by Combining Places (Peeva)" },
  { id: "lsw",     label: "LPM Supported Words (Brunings)" },
] as const;

export type DiscoveryAlgorithm = (typeof DISCOVERY_ALGORITHMS)[number]["id"];

export type DiscoveryState =
  | { status: "idle" }
  | { status: "running"; algorithm: DiscoveryAlgorithm }
  | { status: "done";    algorithm: DiscoveryAlgorithm; patterns: ZipPnmlFile[] }
  | { status: "error";   algorithm: DiscoveryAlgorithm; message: string };

/**
 * Runs pattern discovery on the event log at `path`. The backend reads the
 * file itself, so the log's text is not sent back over IPC.
 *
 * Mount the caller per file (e.g. `key={path}`): the state belongs to one log.
 * A run cannot be cancelled; `discover` is a no-op while one is running.
 */
export function usePatternDiscovery(path: string) {
  const [state, setState] = useState<DiscoveryState>({ status: "idle" });

  const discover = async (algorithm: DiscoveryAlgorithm) => {
    if (state.status === "running") return;
    setState({ status: "running", algorithm });
    try {
      const patterns = await invoke<ZipPnmlFile[]>("discover_patterns", { path, algorithm });
      setState({ status: "done", algorithm, patterns });
    } catch (e) {
      setState({ status: "error", algorithm, message: String(e) });
    }
  };

  return { state, discover };
}
