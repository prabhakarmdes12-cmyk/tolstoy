import { usePlaybackQueue } from "../lib/playbackQueueContext";
import { SequentialIcon, ShuffleIcon } from "./ControlIcons";

/**
 * Sequential ⇄ shuffle selector for continuous collection playback. Lives in
 * the persistent player bar and the reader's listening settings so the order
 * is visible wherever playback is controlled.
 */
export function QueueOrderToggle({ className = "" }: { className?: string }) {
  const queue = usePlaybackQueue();
  if (!queue) return null;
  const sequential = queue.orderMode === "sequential";
  return (
    <div className={`mode-switch queue-order${className ? ` ${className}` : ""}`} role="group" aria-label="Collection order">
      <button
        type="button"
        className={sequential ? "active" : ""}
        aria-pressed={sequential}
        onClick={() => queue.setOrderMode("sequential")}
      >
        <SequentialIcon />
        Sequential
      </button>
      <button
        type="button"
        className={!sequential ? "active" : ""}
        aria-pressed={!sequential}
        onClick={() => queue.setOrderMode("shuffle")}
      >
        <ShuffleIcon />
        Shuffle
      </button>
    </div>
  );
}
