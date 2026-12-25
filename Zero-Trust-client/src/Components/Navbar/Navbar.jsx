import React, { useEffect, useState } from "react";
import { Link, NavLink } from "react-router";
import { FaHome, FaChartBar, FaInfoCircle, FaShieldAlt, FaUserCircle } from "react-icons/fa";

const navItems = [
  { to: "/", label: "Home", icon: FaHome, end: true },
  { to: "/CalculatedData", label: "Calculated Data", icon: FaChartBar },
  { to: "/AboutProject", label: "About", icon: FaInfoCircle },
];

const linkClass = ({ isActive }) =>
  `group relative flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold tracking-wide transition-all duration-300 ${
    isActive
      ? "bg-gradient-to-r from-teal-600 to-emerald-500 text-white shadow-md shadow-teal-600/30"
      : "text-slate-600 hover:bg-teal-50 hover:text-teal-700"
  }`;

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const closeDropdown = () => {
    setMenuOpen(false);
    document.activeElement?.blur();
  };

  const links = navItems.map(({ to, label, icon: Icon, end }) => (
    <li key={to}>
      <NavLink to={to} end={end} className={linkClass} onClick={closeDropdown}>
        <Icon className="text-base" />
        {label}
      </NavLink>
    </li>
  ));

  return (
    <header
      className={`sticky top-0 z-[1000] w-full transition-all duration-300 ${
        scrolled
          ? "bg-white/85 shadow-[0_6px_24px_-12px_rgba(15,23,42,0.18)] backdrop-blur-lg border-b border-slate-200/70"
          : "bg-white border-b border-slate-100"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 lg:px-8">
        {/* Left: mobile menu + brand */}
        <div className="flex items-center gap-2">
          <div className="relative lg:hidden">
            <button
              type="button"
              aria-label="Open menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-teal-700 hover:bg-teal-50 transition"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                {menuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 6l12 12M18 6L6 18" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h10" />
                )}
              </svg>
            </button>

            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 -z-10 bg-slate-900/10 backdrop-blur-[2px]"
                  onClick={() => setMenuOpen(false)}
                />
                <ul className="absolute left-0 mt-2 w-64 space-y-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_12px_30px_-12px_rgba(15,23,42,0.25)]">
                  {links}
                </ul>
              </>
            )}
          </div>

          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-emerald-500 text-white shadow-lg shadow-teal-600/30">
              <FaShieldAlt className="text-lg" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="bg-gradient-to-r from-teal-700 to-emerald-600 bg-clip-text text-lg font-extrabold tracking-tight text-transparent">
                Zero-Trust
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                Threat Ranking
              </span>
            </span>
          </Link>
        </div>

        {/* Center: desktop links */}
        <nav className="hidden lg:flex" aria-label="Main navigation">
          <ul className="flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50/70 p-1.5">
            {links}
          </ul>
        </nav>

        {/* Right: profile */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            title="Profile"
            aria-label="Profile"
            className="group flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-teal-600 to-emerald-500 ring-2 ring-teal-500/25 ring-offset-2 transition-transform duration-300 hover:scale-105"
          >
            <FaUserCircle className="h-7 w-7 text-white transition group-hover:rotate-6" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;