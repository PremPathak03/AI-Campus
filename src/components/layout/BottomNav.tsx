import { Home, Calendar, MessageSquare, Navigation } from "lucide-react";
import { NavLink } from "@/components/layout/NavLink";
export const campusNavItems = [
    { to: "/", icon: Home, label: "Home" },
    { to: "/schedule", icon: Calendar, label: "Schedule" },
    { to: "/chat", icon: MessageSquare, label: "Chat" },
    { to: "/navigate", icon: Navigation, label: "Map" },
];

const BottomNav = () => {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-50 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-around h-16">
          {campusNavItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className="flex flex-col items-center justify-center gap-1 px-3 py-2 text-muted-foreground transition-colors hover:text-foreground"
              activeClassName="rounded-lg bg-accent font-semibold text-accent-foreground"
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="text-xs">{label}</span>
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  );
};

export default BottomNav;
