import type { DiscoveryAlgorithm } from "./discovery";
import type { ZipPnmlFile } from "../types/pnml";

/*
 * What an object is: something the user has, imported as a file or created by
 * an action. Panels view or act on objects; the workspace (`workspace.ts`)
 * keeps them.
 */

/** What an object is, whichever way it came to be. */
export type ObjectKind = "eventLog" | "petriNet" | "netSet";

/** What every object has, wherever it came from. Each source fixes `source` to its own tag. */
interface ObjectBase {
  source: string;
  id:     string;
  name:   string;
  kind:   ObjectKind;
}

export interface FileObject extends ObjectBase {
  source: "file";
  path:   string;  // also the id: adding the same file twice adds it once
}

export type DiscoveryResult =
  | { status: "running" }
  | { status: "done";  nets: ZipPnmlFile[] }
  | { status: "error"; message: string };

/** A net set created by running discovery on an event log. */
export interface DiscoveredObject extends ObjectBase {
  source:    "discovery";
  kind:      "netSet";  // discovery only makes net sets
  fromId:    string;
  fromName:  string;  // kept, so the provenance survives removing the log
  algorithm: DiscoveryAlgorithm;
  result:    DiscoveryResult;
}

export type PalObject = FileObject | DiscoveredObject;

/** The file an object is read from; null for one that lives in memory. */
export const filePathOf = (object: PalObject | null): string | null =>
  object?.source === "file" ? object.path : null;
