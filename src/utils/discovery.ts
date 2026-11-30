/**
 * The discovery algorithms the backend offers, by the short name the
 * `discover_patterns` command takes (that of lpmkit / prom-lpm-rs). `tag`
 * names the net set a run produces, e.g. "log.xes · LPMD".
 */
export const DISCOVERY_ALGORITHMS = [
  { id: "lpmd",    tag: "LPMD",    label: "Local Process Model Discovery (Tax)" },
  { id: "bpm",     tag: "BPM",     label: "Behavioral Pattern Mining (Acheli)" },
  { id: "lpmdbcp", tag: "LPMDBCP", label: "LPM Discovery by Combining Places (Peeva)" },
  { id: "lsw",     tag: "LSW",     label: "LPM Supported Words (Brunings)" },
] as const;

export type DiscoveryAlgorithm = (typeof DISCOVERY_ALGORITHMS)[number]["id"];

export const algorithmSpec = (id: DiscoveryAlgorithm) =>
  DISCOVERY_ALGORITHMS.find((a) => a.id === id)!;
