import "./LoadingState.css";

interface Props {
  /** What is happening, e.g. "Reading order.xes…". */
  message: string;
}

export function LoadingState({ message }: Props) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <div className="loading-spinner" aria-hidden="true" />
      <p className="loading-state-text">{message}</p>
    </div>
  );
}
