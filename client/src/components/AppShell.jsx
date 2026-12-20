import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AppShell({ children }) {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-inner">
          <Link className="brand" to="/tickets" aria-label="Helpdesk home">
            <span className="brand-mark">H</span>
            <span>Helpdesk</span>
          </Link>

          <nav className="app-nav" aria-label="Main navigation">
            <NavLink to="/tickets" end>Tickets</NavLink>
            <NavLink to="/tickets/create">New ticket</NavLink>
          </nav>

          <div className="user-menu">
            <div className="user-copy">
              <strong>{user?.name}</strong>
              <span>{user?.role}</span>
            </div>
            <button className="button-secondary" onClick={logout}>Logout</button>
          </div>
        </div>
      </header>

      <main className="app-content">{children}</main>
    </div>
  );
}
