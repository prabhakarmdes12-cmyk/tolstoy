import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Suspense, lazy, useEffect } from "react";
import { Header, Footer } from "./components/Layout";
import { PlayerProvider } from "./lib/player";
import { NowPlayingBar } from "./components/NowPlayingBar";
import { StoryIntroProvider } from "./components/StoryIntroProvider";
import { PlaybackQueueProvider } from "./components/PlaybackQueueProvider";
import "./styles/app.css";
import "./styles/cinematic.css";

const Home = lazy(() => import("./pages/Home").then(m => ({ default: m.Home })));
const Stories = lazy(() => import("./pages/Stories").then(m => ({ default: m.Stories })));
const StoryPage = lazy(() => import("./pages/Story").then(m => ({ default: m.StoryPage })));
const About = lazy(() => import("./pages/About").then(m => ({ default: m.About })));
const EditorApp = lazy(() => import("./editor/EditorApp").then(m => ({ default: m.EditorApp })));

export default function App() {
  useEffect(() => {
    const updateVisibility = () => {
      document.documentElement.dataset.pageHidden = String(document.hidden);
    };
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      document.removeEventListener("visibilitychange", updateVisibility);
      delete document.documentElement.dataset.pageHidden;
    };
  }, []);

  return (
    <BrowserRouter>
      <StoryIntroProvider>
        <PlayerProvider>
          <PlaybackQueueProvider>
            <Header />
            <main id="main" tabIndex={-1}>
              <Suspense fallback={<section className="section"><div className="shell">Loading…</div></section>}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/stories" element={<Stories />} />
                  <Route path="/stories/:id" element={<StoryPage />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/editor/*" element={<EditorApp />} />
                  <Route path="*" element={<Home />} />
                </Routes>
              </Suspense>
            </main>
            <NowPlayingBar />
            <Footer />
          </PlaybackQueueProvider>
        </PlayerProvider>
      </StoryIntroProvider>
    </BrowserRouter>
  );
}
