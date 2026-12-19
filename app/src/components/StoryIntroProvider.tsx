import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { IntroMusicProvider } from "./IntroMusicProvider";

/** Supply one intro provider to the route, player, and mini-player together. */
export function StoryIntroProvider({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const match = pathname.match(/^\/stories\/([^/]+)\/?$/);
  let storyId: string | null = null;
  if (match) {
    try {
      storyId = decodeURIComponent(match[1]);
    } catch {
      storyId = match[1];
    }
  }
  return (
    <IntroMusicProvider storyId={storyId}>
      {children}
    </IntroMusicProvider>
  );
}
