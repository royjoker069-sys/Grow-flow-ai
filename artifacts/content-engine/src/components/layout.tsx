import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useClerk, useUser } from "@clerk/react";
import { 
  Wand2, 
  History, 
  MessageSquareQuote, 
  LogOut,
  Menu,
  Sparkles
} from "lucide-react";
import { Button } from "./ui/button";
import { Sheet, SheetContent, SheetTrigger } from "./ui/sheet";

const NAV_ITEMS = [
  { path: "/generate", label: "Generate", icon: Wand2 },
  { path: "/hooks", label: "Viral Hooks", icon: MessageSquareQuote },
  { path: "/history", label: "History", icon: History },
];

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { signOut } = useClerk();
  const { user } = useUser();

  const NavLinks = () => (
    <>
      {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
        const isActive = location === path;
        return (
          <Link key={path} href={path}>
            <span
              className={`flex items-center gap-3 px-3 py-2 rounded-md transition-all duration-200 cursor-pointer
                ${isActive 
                  ? "bg-primary/20 text-primary glow-primary font-medium" 
                  : "text-muted-foreground hover:bg-white/5 hover:text-foreground"
                }
              `}
            >
              <Icon className="w-5 h-5" />
              {label}
            </span>
          </Link>
        );
      })}
    </>
  );

  return (
    <div className="min-h-screen text-foreground flex flex-col md:flex-row"
      style={{ background: "radial-gradient(ellipse 100% 60% at 50% -10%, rgba(109,40,217,0.18) 0%, #06011a 55%, #020010 100%)" }}>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-white/[0.06] fixed inset-y-0 z-50"
        style={{ background: "rgba(10,4,28,0.85)", backdropFilter: "blur(24px)" }}>
        <div className="p-6 flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-purple-600 flex items-center justify-center glow-primary">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-white/70">
            Content Engine
          </span>
        </div>
        
        <nav className="flex-1 px-4 space-y-2">
          <NavLinks />
        </nav>

        <div className="p-4 border-t border-border/50">
          <div className="flex items-center gap-3 mb-4 px-2">
            <img 
              src={user?.imageUrl} 
              alt={user?.fullName || "User"} 
              className="w-8 h-8 rounded-full border border-white/10"
            />
            <div className="flex flex-col">
              <span className="text-sm font-medium leading-none">{user?.fullName}</span>
              <span className="text-xs text-muted-foreground truncate w-32">{user?.primaryEmailAddress?.emailAddress}</span>
            </div>
          </div>
          <Button 
            variant="ghost" 
            className="w-full justify-start text-muted-foreground hover:text-foreground hover:bg-white/5"
            onClick={() => signOut()}
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden flex items-center justify-between p-4 border-b border-white/[0.06] sticky top-0 z-50"
        style={{ background: "rgba(10,4,28,0.88)", backdropFilter: "blur(20px)" }}>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-gradient-to-br from-violet-600 to-purple-600 flex items-center justify-center">
            <Sparkles className="w-3 h-3 text-white" />
          </div>
          <span className="font-bold tracking-tight">Content Engine</span>
        </div>
        
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="w-5 h-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-64 glass-panel border-l-border/50 p-0 flex flex-col">
            <div className="p-6">
              <span className="font-bold text-lg">Menu</span>
            </div>
            <nav className="flex-1 px-4 space-y-2">
              <NavLinks />
            </nav>
            <div className="p-4 border-t border-border/50">
              <Button 
                variant="ghost" 
                className="w-full justify-start text-muted-foreground"
                onClick={() => signOut()}
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sign Out
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </header>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 p-4 md:p-8 max-w-7xl mx-auto w-full pb-24 md:pb-8">
        {children}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 border-t border-white/[0.06] flex justify-around p-2 z-50 pb-safe"
        style={{ background: "rgba(10,4,28,0.92)", backdropFilter: "blur(20px)" }}>
        {NAV_ITEMS.map(({ path, label, icon: Icon }) => {
          const isActive = location === path;
          return (
            <Link key={path} href={path}>
              <span className={`flex flex-col items-center gap-1 p-2 rounded-lg min-w-[4rem]
                ${isActive ? "text-primary" : "text-muted-foreground"}
              `}>
                <Icon className={`w-5 h-5 ${isActive ? "glow-primary" : ""}`} />
                <span className="text-[10px] font-medium">{label}</span>
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
