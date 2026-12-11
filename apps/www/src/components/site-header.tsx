import { Link } from "@tanstack/react-router";

import { LiveTime } from "./live-time.tsx";

const navLinks = [
  { to: "/", label: "Home" },
  { to: "/blog", label: "Blog" },
  { to: "/links", label: "Links" },
] as const;

export function SiteHeader() {
  return (
    <header className="masthead">
      <div className="column flex items-center">
        <Link to="/" className="text-xl font-extrabold tracking-tight">
          blankparticle
        </Link>
        <nav className="ml-auto flex items-center gap-4 font-semibold sm:gap-8">
          {navLinks.map(({ to, label }) => (
            <Link key={to} to={to} activeOptions={{ exact: to === "/" }}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-8 hidden items-center border-l border-current/20 pl-7 md:flex">
          <span className="w-[12ch] font-mono text-sm font-medium">
            <LiveTime />
          </span>
        </div>
      </div>
    </header>
  );
}
