import { ReactNode } from "react";
import { NotificationBanner } from "./NotificationBanner";
import { NotificationPermissionModal } from "./NotificationPermissionModal";
import { Link, useLocation } from "wouter";
import { useClerk, useUser } from "@clerk/react";
import { 
  Wand2, 
  History, 
  MessageSquareQuote, 
  LogOut,
  Menu,
  Sparkles,
  Crown,
  Zap,
  CreditCard,
  Lightbulb,
  CalendarDays,
  HelpCircle,
  Settings,
  Heart,
  Globe2,
} from "lucide-react";
import { Button } from "./ui/button";
import { Sheet, SheetContent, SheetTrigger } from "./ui/sheet";
import { useSubscriptionStatus } from "@/hooks/useSubscription";

const SIDEBAR_NAV = [
  { path: "/generate", label: "Generate", icon: Wand2 },
  { path: "/ideas", label: "Idea Generator", icon: Lightbulb },
  { path: "/strategy", label: "7-Day Strategy", icon: CalendarDays },
  { path: "/hooks", label: "Viral Hooks", icon: MessageSquareQuote },
  { path: "/saved", label: "Saved", icon: Heart },
  { path: "/history", label: "History", icon: History },
  { path: "/pricing", label: "Plans", icon: CreditCard },
  { path: "/support", label: "Support", icon: HelpCircle },
  { path: "/settings", label: "Settings", icon: Settings },
];

const BOTTOM_NAV = [
  { path: "/generate", label: "Generate", icon: Wand2 },
  { path: "/ideas", label: "Ideas", icon: Lightbulb },
  { path: "/saved", label: "Saved", icon: Heart },
  { path: "/history", label: "History", icon: History },
];

function PlanPill({ plan }: { plan?: string }) {
  if (!plan || plan === "free") return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/6 text-white/40 border border-white/8">
      Free
    </span>
  );
  if (plan === "trial") return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-violet-500/15 text-violet-300 border border-violet-500/20">
      <Zap className="w-2.5 h-2.5" /> Trial
    </span>
  );
  if (plan === "active") return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/20">
      <Crown className="w-2.5 h-2.5" /> Pro
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-red-500/15 text-red-300 border border-red-500/20">
      Blocked
    </span>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { signOut } = useClerk();
  const { user } = useUser();
  const { data: sub } = useSubscriptionStatus();

  const NavLinks = ({ onClick }: { onClick?: () => void }) => (
    <>
      {SIDEBAR_NAV.map(({ path, label, icon: Icon }) => {
        const isActive = location === path;
        return (
          <Link key={path} href={path}>
            <span
              onClick={onClick}
              className={`flex items-center gap-3 px-3 py-2 rounded-md transition-all duration-200 cursor-pointer
                ${isActive 
                  ? "bg-primary/20 text-primary font-medium" 
                  : "text-white/50 hover:bg-white/5 hover:text-white/90"
                }
              `}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="text-sm">{label}</span>
              {path === "/pricing" && sub?.plan === "free" && sub.generationsUsed >= 1 && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
              )}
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
      <aside className="hidden md:flex flex-col w-60 border-r border-white/[0.06] fixed inset-y-0 z-50"
        style={{ background: "rgba(10,4,28,0.85)", backdropFilter: "blur(24px)" }}>

        <div className="p-5 flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-violet-600 to-purple-600 flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="font-bold text-sm tracking-tight text-white">Content Engine</span>
        </div>

        <nav className="flex-1 px-3 space-y-0.5">
          <NavLinks />
        </nav>

        <div className="p-4 border-t border-white/[0.06]">
          {sub && (
            <Link href="/pricing">
              <div className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-white/[0.03] border border-white/[0.06] mb-3 cursor-pointer hover:bg-white/[0.05] transition-colors">
                <div>
                  <p className="text-[10px] text-white/35 font-medium uppercase tracking-wider mb-0.5">Current Plan</p>
                  <PlanPill plan={sub.plan} />
                </div>
                {(sub.plan === "free" || sub.plan === "blocked") && (
                  <span className="text-[10px] text-violet-400 font-semibold">Upgrade →</span>
                )}
                {sub.plan === "trial" && sub.trialDaysLeft !== null && (
                  <span className="text-[10px] text-violet-300">{sub.trialDaysLeft}d left</span>
                )}
              </div>
            </Link>
          )}

          <div className="flex items-center gap-2.5 mb-3 px-1">
            {user?.imageUrl && (
              <img
                src={user.imageUrl}
                alt={user.fullName || "User"}
                className="w-7 h-7 rounded-full border border-white/10 flex-shrink-0"
              />
            )}
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-medium text-white/80 leading-none truncate">{user?.fullName || "User"}</span>
              <span className="text-[10px] text-white/35 truncate">{user?.primaryEmailAddress?.emailAddress}</span>
            </div>
          </div>

          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-white/40 hover:text-white/70 hover:bg-white/5 text-xs px-2"
            onClick={() => signOut()}
          >
            <LogOut className="w-3.5 h-3.5 mr-2" />
            Sign Out
          </Button>
        </div>
      </aside>

      {/* Mobile Header */}
      <header className="md:hidden flex items-center justify-between px-4 py-3 border-b border-white/[0.06] sticky top-0 z-50"
        style={{ background: "rgba(10,4,28,0.88)", backdropFilter: "blur(20px)" }}>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-gradient-to-br from-violet-600 to-purple-600 flex items-center justify-center">
            <Sparkles className="w-3 h-3 text-white" />
          </div>
          <span className="font-bold text-sm tracking-tight text-white">Content Engine</span>
        </div>
        <div className="flex items-center gap-2">
          {sub && <PlanPill plan={sub.plan} />}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-white/60">
                <Menu className="w-4 h-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-60 p-0 flex flex-col border-l-white/[0.06]"
              style={{ background: "rgba(10,4,28,0.96)", backdropFilter: "blur(24px)" }}>
              <div className="p-5 border-b border-white/[0.06]">
                <span className="font-bold text-sm text-white">Menu</span>
              </div>
              <nav className="flex-1 px-3 py-3 space-y-0.5">
                <NavLinks />
              </nav>
              <div className="p-4 border-t border-white/[0.06]">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start text-white/40 hover:text-white/70 text-xs px-2"
                  onClick={() => signOut()}
                >
                  <LogOut className="w-3.5 h-3.5 mr-2" />
                  Sign Out
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 md:ml-60 p-4 md:p-8 max-w-6xl mx-auto w-full pb-24 md:pb-8">
        <NotificationBanner />
        {children}
        <footer className="mt-16 pt-6 border-t border-white/[0.04] flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-white/20 text-xs">
            <Globe2 className="w-3.5 h-3.5 text-violet-500/50" />
            <span>Built for creators worldwide</span>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-white/15">
            <span>Content Engine AI</span>
            <span>·</span>
            <span>Turn ideas into impact</span>
          </div>
        </footer>
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 border-t border-white/[0.06] flex justify-around p-2 z-50"
        style={{ background: "rgba(10,4,28,0.92)", backdropFilter: "blur(20px)" }}>
        {BOTTOM_NAV.map(({ path, label, icon: Icon }) => {
          const isActive = location === path;
          return (
            <Link key={path} href={path}>
              <span className={`flex flex-col items-center gap-0.5 p-2 rounded-lg min-w-[3.5rem] relative
                ${isActive ? "text-primary" : "text-white/35"}
              `}>
                <Icon className="w-4.5 h-4.5" />
                <span className="text-[9px] font-medium">{label}</span>
              </span>
            </Link>
          );
        })}
      </nav>
      <NotificationPermissionModal />
    </div>
  );
}
