import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Suspense, lazy } from "react";
import { Header, Footer } from "./components/Layout";
import { PlayerProvider } from "./lib/player";
import { NowPlayingBar } from "./components/NowPlayingBar";
import { StoryIntroProvider } from "./components/StoryIntroProvider";
import "./styles/app.css";

const Home = lazy(() => import("./pages/Home").then(m => ({ default: m.Home })));
const Stories = lazy(() => import("./pages/Stories").then(m => ({ default: m.Stories })));
const StoryPage = lazy(() => import("./pages/Story").then(m => ({ default: m.StoryPage })));
const About = lazy(() => import("./pages/About").then(m => ({ default: m.About })));

export default function App() {
  return (
    <BrowserRouter>
      <StoryIntroProvider>
        <PlayerProvider>
          <Header />
          <main id="main" tabIndex={-1}>
            <Suspense fallback={<section className="section"><div className="shell">Loading…</div></section>}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/stories" element={<Stories />} />
                <Route path="/stories/:id" element={<StoryPage />} />
                <Route path="/about" element={<About />} />
                <Route path="*" element={<Home />} />
              </Routes>
            </Suspense>
          </main>
          <NowPlayingBar />
          <Footer />
        </PlayerProvider>
      </StoryIntroProvider>
    </BrowserRouter>
  );
}
