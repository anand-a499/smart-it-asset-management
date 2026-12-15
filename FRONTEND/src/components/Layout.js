import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";

const links = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/employees", label: "Employees" },
  { to: "/assets", label: "IT Assets" },
  { to: "/subscriptions", label: "Subscriptions" },
];

export default function Layout() {
  const [open, setOpen] = useState(false);
  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">IT Asset Manager</div>
        <button className="menu-btn" onClick={() => setOpen(!open)} aria-label="Menu">
          ☰
        </button>
        <nav className={open ? "nav open" : "nav"}>
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}