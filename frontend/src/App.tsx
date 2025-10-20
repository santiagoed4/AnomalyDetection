import { NavLink, Outlet } from "react-router-dom";
import { usePlannerStore } from "./state/store";
import { useEffect } from "react";

const navItems = [
  { to: "/", label: "Dashboard" },
  { to: "/timeline", label: "Timeline" },
  { to: "/scenarios", label: "Scenarios" },
  { to: "/settings", label: "Settings" }
];

export default function App() {
  const initialize = usePlannerStore((state) => state.initialize);

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <div className="flex h-full bg-slate-950 text-slate-50">
      <aside className="w-60 bg-slate-900 border-r border-slate-800 p-4">
        <h1 className="text-lg font-semibold mb-6">Portfolio Planner</h1>
        <nav className="space-y-2">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `block rounded px-3 py-2 text-sm font-medium transition-colors ${
                  isActive ? "bg-slate-800 text-white" : "text-slate-300 hover:bg-slate-800"
                }`
              }
              end
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="flex-1 overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
}
