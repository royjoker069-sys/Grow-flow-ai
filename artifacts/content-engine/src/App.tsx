import React, { useEffect, useRef } from "react";
import { useLoginTracking } from "./hooks/useLoginTracking";
import { ClerkProvider, SignIn, SignUp, Show, useClerk, useUser } from '@clerk/react';
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from 'wouter';
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import Home from "./pages/home";
import Generate from "./pages/generate";
import History from "./pages/history";
import HooksGenerator from "./pages/hooks";
import Pricing from "./pages/pricing";
import IdeasGenerator from "./pages/ideas";
import StrategyPlanner from "./pages/strategy";
import Support from "./pages/support";
import SettingsPage from "./pages/settings";
import Saved from "./pages/saved";
import ContentCalendar from "./pages/calendar";
import Insights from "./pages/insights";
import TrendEngine from "./pages/trends";
import Privacy from "./pages/privacy";
import Terms from "./pages/terms";
import NotFound from "./pages/not-found";
import ImproveCompetitorContent from "./pages/improve";
import BioGenerator from "./pages/bio";
import CaptionEnhancer from "./pages/caption";
import DailyActionMode from "./pages/daily";
import ContentPack from "./pages/pack";
import { Layout } from "./components/layout";

const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in .env file');
}

function AuthBackground({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
      style={{ background: 'radial-gradient(ellipse 90% 80% at 50% -10%, rgba(124,58,237,0.5) 0%, rgba(15,5,40,1) 55%, #080015 100%)' }}>
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-700/30 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-violet-600/25 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-violet-900/20 rounded-full blur-[120px]" />
      </div>
      <div className="relative z-10 w-full max-w-md">{children}</div>
    </div>
  );
}

function PasswordRequirements() {
  return (
    <div className="mt-3 rounded-xl border border-violet-500/20 bg-violet-950/60 backdrop-blur-sm px-4 py-3">
      <p className="text-xs font-semibold text-violet-300 mb-2">Password must include:</p>
      <ul className="space-y-1">
        {[
          "At least 8 characters",
          "One uppercase letter (A–Z)",
          "One lowercase letter (a–z)",
          "One number (0–9)",
          "One special character (e.g. @, #, $, !)",
        ].map((rule) => (
          <li key={rule} className="flex items-center gap-2 text-[11px] text-white/60">
            <span className="w-1 h-1 rounded-full bg-violet-400 shrink-0" />
            {rule}
          </li>
        ))}
      </ul>
      <p className="text-[10px] text-white/35 mt-2">Example: <span className="text-violet-300 font-mono">MyPass@2025</span></p>
    </div>
  );
}

function SignInPage() {
  return (
    <AuthBackground>
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </AuthBackground>
  );
}

function SignUpPage() {
  return (
    <AuthBackground>
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
      <PasswordRequirements />
    </AuthBackground>
  );
}

function LoginTracker() {
  useLoginTracking();
  return null;
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

function ReferralCodeCapture() {
  const { user } = useUser();
  const appliedRef = useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const refCode = params.get("ref");
    if (refCode) {
      localStorage.setItem("pendingReferralCode", refCode.trim().toUpperCase());
    }
  }, []);

  useEffect(() => {
    if (!user || appliedRef.current) return;
    const code = localStorage.getItem("pendingReferralCode");
    if (!code) return;
    appliedRef.current = true;
    localStorage.removeItem("pendingReferralCode");
    fetch("/api/referral/apply", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    }).catch(() => {});
  }, [user]);

  return null;
}

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in">
        <Redirect to="/generate" />
      </Show>
      <Show when="signed-out">
        <Home />
      </Show>
    </>
  );
}

function ProtectedRoute({ component: Component }: { component: any }) {
  return (
    <>
      <Show when="signed-in">
        <Layout>
          <Component />
        </Layout>
      </Show>
      <Show when="signed-out">
        <Redirect to="/" />
      </Show>
    </>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
      afterSignInUrl={`${basePath}/generate`}
      afterSignUpUrl={`${basePath}/generate`}
      appearance={{
        layout: {
          unsafe_disableDevelopmentModeWarnings: true,
        },
        variables: {
          colorPrimary: '#8b5cf6',
          colorBackground: 'rgba(18, 8, 45, 0.97)',
          colorInputBackground: 'rgba(255, 255, 255, 0.1)',
          colorInputText: '#ffffff',
          colorText: '#ffffff',
          colorTextSecondary: '#e9d5ff',
          colorTextOnPrimaryBackground: '#ffffff',
          colorNeutral: '#ffffff',
          borderRadius: '12px',
        },
        elements: {
          card: 'backdrop-blur-xl border border-violet-500/30 shadow-2xl shadow-violet-950/60',
          headerTitle: '!text-white font-bold',
          headerSubtitle: '!text-purple-100',
          formButtonPrimary: '!bg-violet-600 hover:!bg-violet-500 !text-white font-semibold shadow-lg shadow-violet-900/40',
          formFieldInput: '!bg-white/10 !border !border-white/25 !text-white focus:!border-violet-500 rounded-xl',
          formFieldLabel: '!text-purple-100 font-medium',
          dividerLine: '!bg-white/15',
          dividerText: '!text-white/50',
          socialButtonsBlockButton: '!bg-white/8 !border !border-white/20 !text-white hover:!bg-white/15',
          socialButtonsBlockButtonText: '!text-white',
          footerActionText: '!text-white/70',
          footerActionLink: '!text-violet-400 hover:!text-violet-300',
          identityPreviewText: '!text-white',
          identityPreviewEditButton: '!text-violet-400',
          formFieldErrorText: '!text-red-300',
          alertText: '!text-red-200',
          otpCodeFieldInput: '!bg-violet-900/40 !border-2 !border-violet-500/50 !text-white !text-2xl !font-bold !rounded-xl focus:!border-violet-400 focus:!shadow-[0_0_0_3px_rgba(139,92,246,0.25)] !w-11 !h-12',
          otpCodeField: '!gap-2',
          formResendCodeLink: '!text-violet-400 hover:!text-violet-300',
        }
      }}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <LoginTracker />
        <ReferralCodeCapture />
        <Switch>
          <Route path="/" component={HomeRedirect} />
          <Route path="/sign-in/*?" component={SignInPage} />
          <Route path="/sign-up/*?" component={SignUpPage} />
          
          <Route path="/generate"><ProtectedRoute component={Generate} /></Route>
          <Route path="/ideas"><ProtectedRoute component={IdeasGenerator} /></Route>
          <Route path="/trends"><ProtectedRoute component={TrendEngine} /></Route>
          <Route path="/strategy"><ProtectedRoute component={StrategyPlanner} /></Route>
          <Route path="/history"><ProtectedRoute component={History} /></Route>
          <Route path="/hooks"><ProtectedRoute component={HooksGenerator} /></Route>
          <Route path="/improve"><ProtectedRoute component={ImproveCompetitorContent} /></Route>
          <Route path="/bio"><ProtectedRoute component={BioGenerator} /></Route>
          <Route path="/caption"><ProtectedRoute component={CaptionEnhancer} /></Route>
          <Route path="/daily"><ProtectedRoute component={DailyActionMode} /></Route>
          <Route path="/pack"><ProtectedRoute component={ContentPack} /></Route>
          <Route path="/calendar"><ProtectedRoute component={ContentCalendar} /></Route>
          <Route path="/insights"><ProtectedRoute component={Insights} /></Route>
          <Route path="/pricing"><Pricing /></Route>
          <Route path="/support"><ProtectedRoute component={Support} /></Route>
          <Route path="/settings"><ProtectedRoute component={SettingsPage} /></Route>
          <Route path="/saved"><ProtectedRoute component={Saved} /></Route>
          <Route path="/privacy"><Privacy /></Route>
          <Route path="/terms"><Terms /></Route>
          
          <Route component={NotFound} />
        </Switch>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <TooltipProvider>
      <WouterRouter base={basePath}>
        <ClerkProviderWithRoutes />
      </WouterRouter>
      <Toaster />
    </TooltipProvider>
  );
}

export default App;
