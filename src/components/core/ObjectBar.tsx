import { FileTypeIcon } from "../shared/FileTypeIcon";
import { fileExtension } from "../../utils/fileTypes";
import { algorithmSpec } from "../../utils/discovery";
import type { PalObject } from "../../utils/objects";
import "./ObjectBar.css";

interface Props {
  objects:        PalObject[];
  /** The object the focused panel is on. */
  activeObjectId: string | null;
  onOpen:         (id: string) => void;
  onRemove:       (id: string) => void;
  onAddFiles:     () => void;
}

/** What a chip's tooltip says an object is. */
function describe(object: PalObject): string {
  if (object.source === "file") return object.path;
  const how = `Discovered in ${object.fromName} with ${algorithmSpec(object.algorithm).label}`;
  switch (object.result.status) {
    case "running": return `${how} — running`;
    case "error":   return `${how} — failed: ${object.result.message}`;
    case "done":    return `${how} — ${object.result.nets.length} nets`;
  }
}

/** Every object: imported files, then what actions created, in order of arrival. */
export function ObjectBar({ objects, activeObjectId, onOpen, onRemove, onAddFiles }: Props) {
  return (
    <div className="object-bar">
      <button className="object-bar-add" onClick={onAddFiles}>+ Add</button>

      {objects.map((object) => {
        const status = object.source === "discovery" ? object.result.status : "done";
        return (
          // The chip and its remove control are siblings: a button cannot be
          // nested inside another button, so the wrapper does the positioning.
          <div key={object.id} className="object-chip-wrap">
            <button
              type="button"
              title={describe(object)}
              className={`object-chip${activeObjectId === object.id ? " selected" : ""}${status === "error" ? " failed" : ""}`}
              aria-current={activeObjectId === object.id}
              onClick={() => onOpen(object.id)}
            >
              {/* A discovered set shows the badge a .zip of nets has: same kind, same badge. */}
              <FileTypeIcon extension={object.source === "file" ? fileExtension(object.path) : "zip"} />
              <span className="object-chip-name">{object.name}</span>
              {status === "running" && <span className="object-chip-spinner" aria-hidden="true" />}
              {status === "error" && <span className="object-chip-failed" aria-hidden="true">!</span>}
              {status !== "done" && <span className="visually-hidden">({status === "running" ? "running" : "failed"})</span>}
            </button>
            <button
              type="button"
              className="object-chip-remove"
              onClick={() => onRemove(object.id)}
              aria-label={`Remove ${object.name}`}
              title="Remove"
            >×</button>
          </div>
        );
      })}
    </div>
  );
}
