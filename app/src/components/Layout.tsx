import { NavLink, Link } from "react-router-dom";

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
          <NavLink to="/about">About</NavLink>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="shell footer-grid">
        <div>
          <h3>Story Garden</h3>
          <p>Classic tales to read, hear, and discuss.</p>
          <p className="small">Development preview · draft media is labeled.</p>
        </div>
        <div>
          <h3>Explore</h3>
          <ul>
            <li><Link to="/stories">Story library</Link></li>
            <li><Link to="/stories?demo=1">Illustrated stories</Link></li>
            <li><Link to="/about">About</Link></li>
          </ul>
        </div>
        <div>
          <h3>The fine print</h3>
          <ul>
            <li><Link to="/about#notes">Sources &amp; rights</Link></li>
            <li><span className="small">No accounts, ads, or tracking</span></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
