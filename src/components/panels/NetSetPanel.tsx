import { useBackend } from "../../hooks/useBackend";
import { filePathOf, type DiscoveredObject } from "../../utils/objects";
import { algorithmSpec } from "../../utils/discovery";
import { annotationsProvider } from "../../services/annotationsProvider";
import type { ZipPnmlFile } from "../../types/pnml";
import { NetSetViewer } from "../viewers/NetSetViewer";
import { LoadingState } from "../shared/LoadingState";
import { Loaded, ObjectPicker, PanelHeader, Unbound, type PanelProps } from "./PanelParts";

/** A set of nets: a .zip of PNML files, or the result of a discovery run. */
export function NetSetPanel({ panel, object, candidates, bind }: PanelProps) {
  // A file is read from disk; a discovered set is already in memory (no path, so no read).
  const read = useBackend<ZipPnmlFile[]>("read_zip_pnmls", filePathOf(object));

  return (
    <>
      <PanelHeader>
        <ObjectPicker panel={panel} candidates={candidates} onPick={bind} />
      </PanelHeader>
      <div className="panel-canvas">
        {object === null ? <Unbound />
          : object.source === "discovery" ? <DiscoveredNets object={object} />
          : (
            <Loaded load={read} what={object.name}>
              {(nets) => <Nets key={object.id} nets={nets} empty={`${object.name} contains no PNML files.`} />}
            </Loaded>
          )}
      </div>
    </>
  );
}

/** A discovered net set, in whatever state its run is in. Also shown by the discovery panel. */
export function DiscoveredNets({ object }: { object: DiscoveredObject }) {
  const algorithm = algorithmSpec(object.algorithm).label;
  switch (object.result.status) {
    case "running":
      return <LoadingState message={`Discovering patterns in ${object.fromName} with ${algorithm}…`} />;
    case "error":
      return <p className="parse-error">Discovery with {algorithm} failed: {object.result.message}</p>;
    case "done":
      return (
        <Nets key={object.id} nets={object.result.nets} empty={`${algorithm} found no patterns in ${object.fromName}.`} />
      );
  }
}

function Nets({ nets, empty }: { nets: ZipPnmlFile[]; empty: string }) {
  return nets.length === 0
    ? <p className="panel-hint">{empty}</p>
    : <NetSetViewer nets={nets} getAnnotations={annotationsProvider} />;
}
