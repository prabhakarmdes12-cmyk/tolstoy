import type { MouseEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import type { LinkProps } from "react-router-dom";
import { useIntroMusic } from "../lib/introMusicContext";
import { usePlaybackQueue } from "../lib/playbackQueueContext";

type Props = Omit<LinkProps, "to"> & { storyId: string };

/** A story navigation action, not a route-load autoplay trigger. */
export function StoryLink({ storyId, onClick, ...props }: Props) {
  const location = useLocation();
  const music = useIntroMusic();
  const queue = usePlaybackQueue();
  // The generic link deliberately does not clear a manual mini-player position.
  const href = `/stories/${encodeURIComponent(storyId)}`;
  const currentPath = location.pathname.replace(/\/$/, "") || "/";
  const targetPath = href.replace(/\/$/, "");

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey || event.currentTarget.target === "_blank" ||
      event.currentTarget.hasAttribute("download") || currentPath === targetPath
    ) return;
    // An active queue is manually canceled before the new explicit transition.
    // An idle manual mini-player keeps its position, as before.
    if (queue && queue.status !== "idle") queue.stop();
    else music?.stopMusic();
    music?.playTransition(storyId, undefined, true);
  };

  return <Link {...props} to={href} onClick={handleClick} />;
}
