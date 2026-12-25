
import { NavLink, Routes, Route, Link, useLocation } from "react-router-dom";
import {
  Activity,
  LogOut,
  LayoutDashboard,
  Trophy,
  Sparkles,
  Menu,
  X,
  Radio
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "./context/AuthContext";

import Home from "./pages/Home";
import Auth from "./pages/Auth";
import AskMatch from "./pages/AskMatch";
import Admin from "./pages/Admin";
import Scorecard from "./pages/Scorecard";
import MatchList from "./pages/MatchList";

function Shell() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const closeMenu = () => setMenuOpen(false);

  const nav = [
    { to: "/", label: "Match centre", icon: LayoutDashboard, end: true },
    { to: "/scorecard", label: "Scorecard", icon: Trophy },
    { to: "/ask", label: "Ask AI", icon: Sparkles },
    ...(user?.role === "admin"
      ? [{ to: "/admin", label: "Control room", icon: Radio }]
      : [])
  ];

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link
          to="/"
          className="brand"
          onClick={closeMenu}
          aria-label="Krikbuzz home"
        >
          <span className="brand-mark">
            <Activity size={20} strokeWidth={2.6} />
          </span>
          <span className="brand-word">
            KRIK<span>BUZZ</span>
          </span>
          <span className="brand-live">LIVE</span>
        </Link>

        <button
          className="mobile-menu"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(value => !value)}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>

        <nav
          className={menuOpen ? "main-nav open" : "main-nav"}
          aria-label="Main navigation"
        >
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={closeMenu}
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="account-area">
          {user ? (
            <>
              <span className="user-greeting">
                Hi, {user.name?.split(" ")[0]}
              </span>
              <button
                onClick={logout}
                className="account-button"
                title="Sign out"
              >
                <LogOut size={16} />
                <span>Sign out</span>
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="signin-link">
                Sign in
              </Link>
              <Link to="/signup" className="join-button">
                Join free <span>↗</span>
              </Link>
            </>
          )}
        </div>
      </header>

      <div key={location.pathname} className="route-content">
        <Routes>
          <Route path="/" element={<Home />} />

          <Route path="/matches/live" element={<MatchList type="live" />} />
          <Route path="/matches/upcoming" element={<MatchList type="upcoming" />} />
          <Route path="/matches/recent" element={<MatchList type="completed" />} />

          <Route path="/login" element={<Auth />} />
          <Route path="/signup" element={<Auth mode="signup" />} />
          <Route path="/ask" element={<AskMatch />} />
          <Route path="/scorecard" element={<Scorecard />} />
          <Route path="/admin" element={<Admin />} />

          <Route path="*" element={<Home />} />
        </Routes>
      </div>

      <footer className="site-footer">
        <span>© 2026 KRIKBUZZ LIVE</span>
        <span>Built for fans who follow every ball.</span>
        <span className="footer-demo">
          <i /> Demo match uses simulated data
        </span>
      </footer>
    </div>
  );
}

export default function App() {
  return <Shell />;
}
