import { NavLink, Link } from "react-router-dom";

export function Header() {
  return (
    <header className="site-header">
      <a className="skip-link" href="#main">Skip to content</a>
      <div className="shell header-inner">
        <Link className="brand" to="/" aria-label="Tolstoy's Story Garden home">
          <span className="brand-mark">Story Garden</span>
          <span className="brand-sub">from the tales of Leo Tolstoy</span>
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
  return (
    <footer className="footer">
      <div className="shell footer-grid">
        <div>
          <h3>Story Garden</h3>
          <p>A children’s digital reading project built from a catalog of Tolstoy-collection tales. Content is being prepared with editorial care; no story is published without rights and review clearance.</p>
          <p className="small">© Project materials prepared for editorial review. Original texts by Leo Tolstoy are public domain; this edition’s translation/illustrations are not rights-cleared here.</p>
        </div>
        <div>
          <h3>Explore</h3>
          <ul>
            <li><Link to="/stories">Story library</Link></li>
            <li><Link to="/stories?demo=1">Demo experiences</Link></li>
            <li><Link to="/about">About the project</Link></li>
          </ul>
        </div>
        <div>
          <h3>For families</h3>
          <ul>
            <li><span className="small">Ages 5–10 (guidance; review recommended)</span></li>
            <li><span className="small">No accounts required</span></li>
            <li><span className="small">No ads / no tracking in this build</span></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
