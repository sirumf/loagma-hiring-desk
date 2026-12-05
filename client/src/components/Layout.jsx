import { NavLink, Outlet } from "react-router-dom";
import { LayoutDashboard, Users, Briefcase } from "lucide-react";
import Brand from "./Brand.jsx";

const links = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/applications", label: "Applications", icon: Users },
  { to: "/admin/jobs", label: "Jobs", icon: Briefcase },
];

export default function Layout() {
  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-ink text-sand md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0">
        <div className="px-5 py-5 md:py-6">
          <Brand subtitle="Hiring Desk" />
        </div>
        <nav className="flex gap-1 px-3 pb-3 md:flex-col md:pb-0" aria-label="Main">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative flex h-10 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors ${
                  isActive ? "bg-white/10 text-white" : "text-sand/80 hover:bg-white/5 hover:text-white"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span className="absolute inset-y-2 left-0 w-[3px] rounded-r bg-amber" />}
                  <Icon size={18} />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1 px-5 py-6 md:px-10 md:py-8">
        <div className="mx-auto w-full max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
