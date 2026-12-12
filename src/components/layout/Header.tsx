import { User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { NavLink } from "@/components/layout/NavLink";
import { campusNavItems } from "@/components/layout/BottomNav";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

const Header = () => {
  const [userName, setUserName] = useState<string>("");

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        // Try to get display name from user metadata or email
        const displayName = user.user_metadata?.full_name || 
                           user.user_metadata?.name || 
                           user.email?.split('@')[0] || 
                           'User';
        setUserName(displayName);
      }
    };
    getUser();
  }, []);

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-card">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" className="flex min-w-0 items-center gap-2.5 font-semibold tracking-tight text-foreground focus-visible:outline focus-visible:outline-ring">
          <img src="/logo.jpg" alt="" className="size-8 shrink-0 rounded-md object-cover" />
          <span className="truncate">AI Campus</span>
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {campusNavItems.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline focus-visible:outline-ring"
              activeClassName="bg-accent text-accent-foreground"
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
          {userName && (
            <span className="hidden sm:inline text-sm text-muted-foreground truncate max-w-[120px]">
              {userName}
            </span>
          )}
          <Button asChild variant="outline" size="icon" className="h-10 w-10">
            <Link to="/profile" aria-label="Profile">
              <User className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </header>
  );
};

export default Header;
