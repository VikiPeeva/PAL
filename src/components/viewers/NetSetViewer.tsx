import { useState, useMemo } from "react";
import { buildAnnotatedNet } from "../../utils/buildAnnotatedNet";
import { PetriNetViewer } from "./processModels/PetriNetViewer.tsx";
import { FileTypeIcon } from "../shared/FileTypeIcon";
import type { ZipPnmlFile, PnmlNet } from "../../types/pnml";
import type { AnnotatedPetriNet, PetriNetAnnotations } from "../../types/pnmlAnnotations.ts";
import "./NetSetViewer.css";

interface Props {
  nets:            ZipPnmlFile[];
  getAnnotations?: (net: PnmlNet) => PetriNetAnnotations | undefined;
}

export function NetSetViewer({ nets, getAnnotations }: Props) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  const annotatedNet = useMemo<AnnotatedPetriNet | null>(() => {
    const file = nets[selectedIndex];
    if (!file) return null;
    try {
      return buildAnnotatedNet(file.content, getAnnotations);
    } catch {
      return null;
    }
  }, [nets, selectedIndex, getAnnotations]);

  return (
    <div className="net-set-viewer">
      <div className="net-set-list">
        {nets.map((file, i) => (
          <button
            key={file.name}
            type="button"
            className={`net-set-item${i === selectedIndex ? " selected" : ""}`}
            aria-current={i === selectedIndex}
            onClick={() => setSelectedIndex(i)}
          >
            <FileTypeIcon extension="pnml" />
            <span className="net-set-item-name">{file.name}</span>
          </button>
        ))}
      </div>
      <div className="net-set-viewer-panel">
        {annotatedNet && <PetriNetViewer annotatedNet={annotatedNet} />}
      </div>
    </div>
  );
}
