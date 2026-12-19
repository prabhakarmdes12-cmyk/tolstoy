import { NavLink, Link } from "react-router-dom";
import { stats } from "../lib/content";

export function Header() {
  return (
    <header className="site-header">
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="shell header-inner">
        <Link className="brand" to="/" aria-label="Story Garden home">
          <span className="brand-mark">Story Garden</span>
          <span className="brand-sub">stories worth passing on</span>
        </Link>
        <nav className="nav" aria-label="Primary">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/stories">Stories</NavLink>
          <NavLink to="/about">About &amp; Rights</NavLink>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  const current = stats();
  return (
    <footer className="footer">
      <div className="shell footer-grid">
        <div>
          <h3>Story Garden</h3>
          <p>Classic fables to read, hear, and discuss. Source and review status stay attached to every record.</p>
          <p className="small">Development preview · {current.approved} approved · {current.rightsCleared} rights-cleared · {current.published} published</p>
        </div>
        <div>
          <h3>Explore</h3>
          <ul>
            <li><Link to="/stories">Story library</Link></li>
            <li><Link to="/stories?demo=1">Illustrated pilots</Link></li>
            <li><Link to="/about">About &amp; rights</Link></li>
          </ul>
        </div>
        <div>
          <h3>For families</h3>
          <ul>
            <li><span className="small">Hindi and English</span></li>
            <li><span className="small">No accounts required</span></li>
            <li><span className="small">No ads or tracking</span></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
