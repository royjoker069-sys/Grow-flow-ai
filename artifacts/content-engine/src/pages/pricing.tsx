import { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { useSubscriptionStatus } from "@/hooks/useSubscription";
import { UpgradeModal } from "@/components/UpgradeModal";
import { BuyMeCoffeeModal } from "@/components/BuyMeCoffeeModal";
import { FoundersBanner } from "@/components/FoundersBanner";
import { BetaEnrollModal, type BetaEnrollPlan } from "@/components/BetaEnrollModal";
import { useToast } from "@/hooks/use-toast";
import { IS_BETA } from "@/config/appMode";
import {
  Check, X, Zap, Infinity as InfinityIcon, Star, ArrowLeft,
  Sparkles, TrendingUp, BarChart3, CalendarDays, Flame, Wand2,
  Coffee, Shield, Clock, ChevronRight, Crown, Lock, AlertTriangle,
  DollarSign
} from "lucide-react";

type BillingPeriod = "monthly" | "quarterly" | "biannual" | "yearly";

const BILLING_OPTIONS: { key: BillingPeriod; label: string; badge?: string }[] = [
  { key: "monthly", label: "Monthly" },
  { key: "quarterly", label: "3-Month", badge: "Save 10%" },
  { key: "biannual", label: "6-Month", badge: "Save 20%" },
  { key: "yearly", label: "Yearly", badge: "Best Deal" },
];

const BASE_PRICES: Record<string, Record<BillingPeriod, number>> = {
  creator: { monthly: 249, quarterly: 224, biannual: 199, yearly: 166 },
  infinity: { monthly: 399, quarterly: 359, biannual: 319, yearly: 266 },
};

const BILLING_TOTALS: Record<string, Record<BillingPeriod, number>> = {
  creator: { monthly: 249, quarterly: 672, biannual: 1194, yearly: 1992 },
  infinity: { monthly: 399, quarterly: 1077, biannual: 1914, yearly: 3192 },
};

const BILLING_SAVINGS: Record<string, Record<string, number>> = {
  creator: { quarterly: 75, biannual: 300, yearly: 996 },
  infinity: { quarterly: 120, biannual: 480, yearly: 1596 },
};

interface Feature {
  key: string;
  label: string;
  free: boolean | string;
  spark: boolean | string;
  creator: boolean | string;
  infinity: boolean | string;
  section: "core" | "tools" | "infinity";
  infinityLabel?: string;
}

const FEATURES: Feature[] = [
  { key: "generations", label: "Content Generations", free: "3 total", spark: "15 / month", creator: "50 / month", infinity: "Unlimited", section: "core" },
  { key: "regen", label: "Regenerations per Topic", free: false, spark: "2 free tries", creator: "Unlimited", infinity: "Unlimited", section: "core" },
  { key: "platforms", label: "All 4 Platforms", free: true, spark: true, creator: true, infinity: true, section: "core" },
  { key: "hooks", label: "Hooks, CTAs & Hashtags", free: true, spark: true, creator: true, infinity: true, section: "core" },
  { key: "formats", label: "Captions, Scripts & Threads", free: true, spark: true, creator: true, infinity: true, section: "core" },
  { key: "ideas", label: "Idea Generator", free: true, spark: true, creator: true, infinity: true, section: "tools" },
  { key: "strategy", label: "7-Day Strategy Planner", free: true, spark: true, creator: true, infinity: true, section: "tools" },
  { key: "viralhooks", label: "Viral Hooks Generator", free: true, spark: true, creator: true, infinity: true, section: "tools" },
  { key: "saved", label: "Saved Favorites & History", free: true, spark: true, creator: true, infinity: true, section: "tools" },
  { key: "download", label: "Download as .txt", free: true, spark: true, creator: true, infinity: true, section: "tools" },
  { key: "improve", label: "Improve Competitor Content", free: false, spark: true, creator: true, infinity: true, section: "tools" },
  { key: "styles", label: "AI Writing Styles", free: false, spark: false, creator: false, infinity: true, section: "infinity", infinityLabel: "Bold · Viral · Story · Pro" },
  { key: "viralscore", label: "Viral Score™", free: false, spark: false, creator: false, infinity: true, section: "infinity", infinityLabel: "AI rates 0–100" },
  { key: "trending", label: "Trending Topics Feed", free: false, spark: false, creator: false, infinity: true, section: "infinity", infinityLabel: "Fresh daily ideas" },
  { key: "multivar", label: "Multi-Variation Output", free: false, spark: false, creator: false, infinity: true, section: "infinity", infinityLabel: "3 versions per gen" },
  { key: "calendar", label: "Content Calendar", free: false, spark: false, creator: false, infinity: true, section: "infinity" },
  { key: "insights", label: "Performance Insights", free: false, spark: false, creator: false, infinity: true, section: "infinity" },
  { key: "priority", label: "Priority AI (2× faster)", free: false, spark: false, creator: false, infinity: true, section: "infinity" },
  { key: "support", label: "Priority Support", free: false, spark: false, creator: false, infinity: true, section: "infinity" },
];

const INFINITY_EXCLUSIVES = [
  { icon: Wand2, color: "text-violet-400", label: "AI Writing Styles", desc: "Switch between Bold, Viral, Storytelling, and Professional tones — AI matches your unique voice." },
  { icon: Flame, color: "text-orange-400", label: "Viral Score™", desc: "Every piece gets rated 0–100 for virality potential before you even post it." },
  { icon: TrendingUp, color: "text-emerald-400", label: "Trending Topics Feed", desc: "Fresh content ideas pulled from what's trending daily — never run out of inspiration." },
  { icon: Sparkles, color: "text-pink-400", label: "Multi-Variation Output", desc: "Get 3 completely different versions of each post and pick the one that hits hardest." },
  { icon: CalendarDays, color: "text-blue-400", label: "Content Calendar", desc: "Plan your entire week of content in one place — stay consistent and see the big picture." },
  { icon: BarChart3, color: "text-yellow-400", label: "Performance Insights", desc: "See which topics and formats perform best so you double down on what works." },
];

function CellContent({ value, infinityLabel }: { value: boolean | string; infinityLabel?: string }) {
  if (typeof value === "string") {
    return <span className="text-xs sm:text-sm text-white/70 text-center leading-tight">{value}</span>;
  }
  if (value) {
    return (
      <span className="flex flex-col items-center gap-0.5">
        <Check className="w-4 h-4 text-emerald-400" />
        {infinityLabel && <span className="text-[10px] text-white/45 text-center leading-tight hidden sm:block">{infinityLabel}</span>}
      </span>
    );
  }
  return <X className="w-4 h-4 text-white/20 mx-auto" />;
}

export default function PricingPage() {
  const [billing, setBilling] = useState<BillingPeriod>("monthly");
  const [upgradeModal, setUpgradeModal] = useState<{ open: boolean; plan: "starter" | "pro" }>({ open: false, plan: "starter" });
  const [coffeeModal, setCoffeeModal] = useState(false);
  const [betaEnrollPlan, setBetaEnrollPlan] = useState<BetaEnrollPlan | null>(null);
  const { data: sub } = useSubscriptionStatus();
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const currentPlan = sub?.planType ?? "free";
  const creatorPrice = BASE_PRICES.creator[billing];
  const infinityPrice = BASE_PRICES.infinity[billing];

  const BETA_PLANS: Record<"spark" | "starter" | "pro", BetaEnrollPlan> = {
    spark: {
      name: "Spark",
      planType: "spark",
      color: "emerald",
      price: "₹99",
      highlights: [
        "15 content generations / month",
        "2 regenerations per topic",
        "All 4 platforms unlocked",
        "Idea Generator + Strategy Planner",
        "Viral Hooks Generator",
        "Improve Competitor Content",
      ],
    },
    starter: {
      name: "Creator",
      planType: "starter",
      color: "violet",
      price: `₹${creatorPrice}`,
      highlights: [
        "50 content generations / month",
        "All 4 platforms",
        "Hooks, CTAs & hashtags",
        "Idea Generator + 7-Day Strategy",
        "Viral Hooks Generator",
        "Improve Competitor Content",
        "Download as .txt",
      ],
    },
    pro: {
      name: "Infinity",
      planType: "pro",
      color: "purple",
      price: `₹${infinityPrice}`,
      highlights: [
        "Unlimited content generations",
        "AI Writing Styles (Bold · Viral · Story)",
        "Viral Score™ — rate content 0–100",
        "Trending Topics Feed (daily)",
        "Multi-Variation Output (3× per gen)",
        "Content Calendar + Performance Insights",
        "Priority AI (2× faster) + Priority Support",
      ],
    },
  };

  const handlePlanClick = (plan: "spark" | "starter" | "pro") => {
    if (IS_BETA) {
      setBetaEnrollPlan(BETA_PLANS[plan]);
      return;
    }
    if (!sub) {
      navigate("/sign-in");
      return;
    }
    if (
      (plan === "spark" && currentPlan === "spark" && sub.plan === "active") ||
      (plan === "starter" && currentPlan === "starter" && sub.plan === "active") ||
      (plan === "pro" && currentPlan === "pro" && sub.plan === "active")
    ) {
      toast({ title: "Already on this plan", description: "You're already subscribed to this plan." });
      return;
    }
    if (plan !== "spark") setUpgradeModal({ open: true, plan });
  };

  const billingLabel = (period: BillingPeriod) => {
    if (period === "quarterly") return "every 3 months";
    if (period === "biannual") return "every 6 months";
    if (period === "yearly") return "yearly";
    return "monthly";
  };

  return (
    <div className="min-h-screen bg-[#050210] text-white overflow-x-hidden">
      {/* Background orbs */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[15%] w-[600px] h-[500px] rounded-full bg-violet-700/20 blur-[140px]" />
        <div className="absolute bottom-[10%] right-[5%] w-[500px] h-[400px] rounded-full bg-purple-800/15 blur-[140px]" />
        <div className="absolute top-[40%] left-[50%] w-[400px] h-[400px] rounded-full bg-pink-800/10 blur-[140px]" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-4 py-10 pb-24">
        <FoundersBanner />

        {/* Back + Header */}
        <div className="mb-10">
          <button
            onClick={() => window.history.back()}
            className="flex items-center gap-1.5 text-white/50 hover:text-white transition-colors text-sm mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>

          <div className="text-center">
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
              <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest uppercase text-violet-400 bg-violet-500/10 border border-violet-500/20 rounded-full px-4 py-1.5 mb-5">
                <Zap className="w-3.5 h-3.5" />
                Simple, Transparent Pricing
              </span>
              <h1 className="text-4xl sm:text-5xl font-black mb-4 tracking-tight">
                Pick your{" "}
                <span className="bg-gradient-to-r from-violet-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                  growth plan
                </span>
              </h1>
              <p className="text-white/60 text-lg max-w-xl mx-auto">
                Start free with 3 full-featured generations. Upgrade when you're ready to scale.
              </p>
            </motion.div>
          </div>
        </div>

        {/* Billing Toggle */}
        <div className="flex justify-center mb-10">
          <div className="relative bg-white/5 border border-white/10 rounded-xl p-1 flex gap-1 flex-wrap justify-center">
            {BILLING_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                onClick={() => setBilling(opt.key)}
                className={`relative px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-all duration-200 ${
                  billing === opt.key ? "text-white" : "text-white/50 hover:text-white/70"
                }`}
              >
                {billing === opt.key && (
                  <motion.div
                    layoutId="billingPill"
                    className="absolute inset-0 bg-violet-600 rounded-lg"
                    transition={{ type: "spring", bounce: 0.2, duration: 0.4 }}
                  />
                )}
                <span className="relative z-10">{opt.label}</span>
                {opt.badge && (
                  <span className="relative z-10 ml-1 sm:ml-1.5 text-[9px] sm:text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full px-1 sm:px-1.5 py-0.5 font-semibold">
                    {opt.badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Plan Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-16">

          {/* Free / Explorer */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 flex flex-col"
          >
            <div className="mb-6">
              <p className="text-xs font-semibold tracking-widest uppercase text-white/40 mb-2">Explorer</p>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-black">₹0</span>
                <span className="text-white/40 text-sm">/ forever</span>
              </div>
              <p className="text-white/50 text-sm mt-1">Try it all before you commit</p>
            </div>

            <div className="space-y-2.5 flex-1 mb-6">
              {[
                "3 complete content generations",
                "All 4 platforms unlocked",
                "Every tool accessible",
                "Ideas, strategy & hooks",
                "Full content history",
              ].map((f) => (
                <div key={f} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                  <span className="text-white/70 text-sm">{f}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-white/10 mt-1">
                <p className="text-white/30 text-xs italic">No credit card required</p>
              </div>
            </div>

            <Button
              variant="outline"
              className="w-full border-white/20 text-white/60 hover:bg-white/5"
              onClick={() => navigate(sub ? "/generate" : "/sign-in")}
            >
              {sub ? "Start Exploring" : "Start Exploring Free"}
            </Button>
          </motion.div>

          {/* Spark — ₹99 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="rounded-2xl border border-emerald-500/25 bg-gradient-to-b from-emerald-950/30 to-teal-950/20 p-6 flex flex-col"
          >
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-2">
                <p className="text-xs font-semibold tracking-widest uppercase text-emerald-400">Spark</p>
                <span className="text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/20 rounded-full px-2 py-0.5">
                  New
                </span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-black text-emerald-100">₹99</span>
                <span className="text-white/40 text-sm">/ mo</span>
              </div>
              <p className="text-emerald-400/70 text-[11px] mt-1 font-medium">= ₹6.6 per post</p>
              <p className="text-white/40 text-[11px] mt-0.5">Monthly only · No lock-in</p>
              <p className="text-white/55 text-sm mt-1">For creators just getting started</p>
            </div>

            <div className="space-y-2.5 flex-1 mb-6">
              {[
                "15 content generations / month",
                "2 regenerations per topic",
                "All 4 platforms unlocked",
                "Idea Generator + Strategy Planner",
                "Viral Hooks Generator",
                "Improve Competitor Content",
                "Saved Favorites & History",
              ].map((f) => (
                <div key={f} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                  <span className="text-white/70 text-sm">{f}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-emerald-500/10 mt-1">
                <p className="text-emerald-400/60 text-xs">✦ Perfect to try before upgrading</p>
              </div>
              <div className="rounded-lg border border-amber-500/25 bg-amber-500/8 px-3 py-2 flex items-start gap-2 mt-2">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <p className="text-amber-300/80 text-[11px] leading-relaxed">
                  At 3 posts/week, 15 generations lasts just 5 days.
                </p>
              </div>
            </div>

            <Button
              className="w-full bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-200 hover:text-white"
              onClick={() => handlePlanClick("spark")}
            >
              {IS_BETA ? "Activate Free During Beta" : currentPlan === "spark" && sub?.plan === "active" ? "Current Plan" : "Get Spark →"}
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
            {IS_BETA && (
              <p className="text-center text-emerald-400/40 text-xs mt-2">
                ✨ Free during beta · No payment needed
              </p>
            )}
          </motion.div>

          {/* Creator */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="relative rounded-2xl border border-blue-500/30 bg-gradient-to-b from-blue-950/20 to-violet-950/20 p-6 flex flex-col"
          >
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap">
              <span className="inline-flex items-center gap-1.5 bg-gradient-to-r from-blue-600 to-violet-600 text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-lg">
                <Star className="w-3.5 h-3.5" />
                BEST VALUE
              </span>
            </div>

            <div className="mb-6 mt-2">
              <p className="text-xs font-semibold tracking-widest uppercase text-violet-400 mb-2">Creator</p>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-black">₹{creatorPrice}</span>
                <span className="text-white/40 text-sm">/ mo</span>
              </div>
              <p className="text-blue-400/80 text-[11px] mt-1 font-medium">= ₹5 per post · 24% cheaper than Spark</p>
              {billing !== "monthly" && (
                <p className="text-white/40 text-xs mt-1">
                  ₹{BILLING_TOTALS.creator[billing]} billed {billingLabel(billing)}
                  {" "}·{" "}
                  <span className="text-emerald-400">Save ₹{BILLING_SAVINGS.creator[billing]}</span>
                </p>
              )}
              <p className="text-white/50 text-sm mt-1">For growing creators</p>
            </div>

            <div className="space-y-2.5 flex-1 mb-4">
              {[
                "50 content generations / month",
                "All 4 platforms",
                "Hooks, CTAs & hashtags",
                "Idea Generator + 7-Day Strategy",
                "Viral Hooks Generator",
                "Improve Competitor Content",
                "Saved Favorites & History",
                "Download as .txt",
              ].map((f) => (
                <div key={f} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-violet-400 mt-0.5 shrink-0" />
                  <span className="text-white/75 text-sm">{f}</span>
                </div>
              ))}

              <div className="pt-3 border-t border-white/8 mt-1 space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-widest text-white/25 mb-2">Unlock more with Infinity</p>
                {[
                  { icon: Flame, label: "Viral Score™", color: "text-orange-400/60" },
                  { icon: Wand2, label: "AI Writing Styles", color: "text-violet-400/60" },
                  { icon: Sparkles, label: "Multi-Variation Output", color: "text-pink-400/60" },
                ].map(({ icon: Icon, label, color }) => (
                  <div key={label} className="flex items-center gap-2 opacity-60">
                    <Lock className="w-3 h-3 text-white/20 shrink-0" />
                    <Icon className={`w-3 h-3 ${color} shrink-0`} />
                    <span className="text-white/35 text-xs line-through">{label}</span>
                  </div>
                ))}
                <button
                  onClick={() => handlePlanClick("pro")}
                  className="mt-1 text-[11px] text-violet-400 hover:text-violet-300 transition-colors flex items-center gap-1 font-medium"
                >
                  Unlock with Infinity →
                </button>
              </div>
            </div>

            <Button
              className="w-full bg-gradient-to-r from-blue-600/70 to-violet-600/70 hover:from-blue-500/80 hover:to-violet-500/80 border border-violet-500/30 text-white"
              onClick={() => handlePlanClick("starter")}
            >
              {IS_BETA ? "Activate Free During Beta" : currentPlan === "starter" && sub?.plan === "active" ? "Current Plan" : "Go Unlimited →"}
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
            {IS_BETA && (
              <p className="text-center text-white/35 text-xs mt-2">
                ✨ Free during beta · No payment needed
              </p>
            )}
          </motion.div>

          {/* Infinity — Most Popular */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="relative rounded-2xl border border-violet-500/40 bg-gradient-to-b from-violet-950/60 to-purple-950/40 p-6 flex flex-col ring-1 ring-violet-500/20 shadow-[0_0_60px_rgba(139,92,246,0.18)]"
          >
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap">
              <span className="inline-flex items-center gap-1.5 bg-gradient-to-r from-violet-600 to-purple-600 text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-lg">
                <Crown className="w-3.5 h-3.5" />
                MOST POPULAR
              </span>
            </div>

            <div className="mb-6 mt-2">
              <div className="flex items-center gap-2 mb-2">
                <p className="text-xs font-semibold tracking-widest uppercase text-purple-300">Infinity</p>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 rounded-full px-2 py-0.5">
                  <Sparkles className="w-2.5 h-2.5" />
                  Early Access
                </span>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-black bg-gradient-to-r from-violet-300 to-pink-300 bg-clip-text text-transparent">
                  ₹{infinityPrice}
                </span>
                <span className="text-white/40 text-sm">/ mo</span>
              </div>
              {billing !== "monthly" && (
                <p className="text-white/40 text-xs mt-1">
                  ₹{BILLING_TOTALS.infinity[billing]} billed {billingLabel(billing)}
                  {" "}·{" "}
                  <span className="text-emerald-400">Save ₹{BILLING_SAVINGS.infinity[billing]}</span>
                </p>
              )}
              <p className="text-white/60 text-sm mt-1">For creators who want results</p>
            </div>

            <div className="space-y-2.5 flex-1 mb-6">
              <p className="text-[11px] text-violet-400 font-semibold uppercase tracking-wider mb-1.5">
                Everything in Creator, plus:
              </p>
              {[
                { label: "Unlimited generations", icon: InfinityIcon },
                { label: "AI Writing Styles (Bold · Viral · Story)", icon: Wand2 },
                { label: "Viral Score™ — rate content 0–100", icon: Flame },
                { label: "Trending Topics Feed (daily)", icon: TrendingUp },
                { label: "Multi-Variation Output (3× per gen)", icon: Sparkles },
                { label: "Content Calendar", icon: CalendarDays },
                { label: "Performance Insights", icon: BarChart3 },
                { label: "Priority AI (2× faster)", icon: Zap },
                { label: "Priority Support", icon: Shield },
              ].map(({ label, icon: Icon }) => (
                <div key={label} className="flex items-start gap-2.5">
                  <Icon className="w-4 h-4 text-violet-400 mt-0.5 shrink-0" />
                  <span className="text-white/85 text-sm">{label}</span>
                </div>
              ))}
            </div>

            <Button
              className="w-full bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-semibold shadow-lg shadow-violet-500/30"
              onClick={() => handlePlanClick("pro")}
            >
              {IS_BETA ? "Activate Free During Beta" : currentPlan === "pro" && sub?.plan === "active" ? "Current Plan" : "Unlock Everything →"}
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
            {IS_BETA ? (
              <p className="text-center text-violet-400/60 text-xs mt-2.5">✨ Free during beta · No payment needed</p>
            ) : (
              <>
                <p className="text-center text-white/35 text-xs mt-2.5">7-day free trial · Cancel anytime</p>
                <p className="text-center text-violet-400/60 text-[11px] mt-1">Limited early access pricing</p>
              </>
            )}
          </motion.div>
        </div>

        {/* ROI Anchor Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-16 rounded-2xl border border-violet-500/20 bg-gradient-to-br from-violet-950/30 to-purple-950/20 p-6 md:p-8"
        >
          <div className="flex items-center gap-2 mb-2">
            <DollarSign className="w-4 h-4 text-violet-400" />
            <p className="text-xs font-bold uppercase tracking-widest text-violet-400">What ₹249 actually gets you</p>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold mb-6 text-white">
            Creator pays for itself in one post.
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-red-400/70 mb-2">The old way</p>
              <p className="text-3xl font-black text-red-300 mb-1">₹5,000–₹15,000</p>
              <p className="text-white/50 text-sm">A freelance content writer for 50 pieces. Slow turnaround, inconsistent quality, and it's still just one platform.</p>
            </div>
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-400/70 mb-2">With Creator</p>
              <p className="text-3xl font-black text-emerald-300 mb-1">₹249</p>
              <p className="text-white/50 text-sm">50 pieces of content across Instagram, YouTube, Twitter & LinkedIn. Instant. Optimized. Ready to post.</p>
            </div>
          </div>
          <p className="text-center text-white/35 text-xs mt-5">
            That's <span className="text-emerald-400 font-semibold">20–60× cheaper</span> than outsourcing — with better consistency.
          </p>
        </motion.div>

        {/* Why Infinity Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="mb-16"
        >
          <div className="text-center mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold mb-2">
              Why creators choose{" "}
              <span className="bg-gradient-to-r from-violet-400 to-pink-400 bg-clip-text text-transparent">
                Infinity
              </span>
            </h2>
            <p className="text-white/50 text-sm max-w-md mx-auto">
              Creator gives you volume.{" "}
              <strong className="text-white/75">Infinity gives you volume that performs.</strong>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {INFINITY_EXCLUSIVES.map(({ icon: Icon, color, label, desc }) => (
              <div
                key={label}
                className="rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/20 p-5 transition-all duration-200"
              >
                <div className="flex items-center gap-3 mb-2.5">
                  <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center">
                    <Icon className={`w-4 h-4 ${color}`} />
                  </div>
                  <h3 className="font-semibold text-sm text-white">{label}</h3>
                </div>
                <p className="text-white/50 text-sm leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Feature Comparison Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="mb-16"
        >
          <h2 className="text-2xl font-bold text-center mb-8">Full feature comparison</h2>

          <div className="rounded-2xl border border-white/10 overflow-hidden overflow-x-auto">
            {/* Table Header */}
            <div className="grid grid-cols-5 bg-white/[0.04] border-b border-white/10 min-w-[560px]">
              <div className="p-3 text-xs text-white/40 font-medium">Feature</div>
              <div className="p-3 text-center">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-white/40">Explorer</p>
                <p className="text-white font-bold mt-0.5 text-xs">Free</p>
              </div>
              <div className="p-3 text-center bg-emerald-950/20">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-emerald-400">Spark</p>
                <p className="text-emerald-100 font-bold mt-0.5 text-xs">₹99<span className="text-white/40 text-[10px] font-normal">/mo</span></p>
              </div>
              <div className="p-3 text-center">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-violet-400">Creator</p>
                <p className="text-white font-bold mt-0.5 text-xs">
                  ₹{creatorPrice}<span className="text-white/40 text-[10px] font-normal">/mo</span>
                </p>
              </div>
              <div className="p-3 text-center bg-violet-950/30">
                <div className="flex justify-center mb-0.5">
                  <span className="text-[8px] bg-violet-500/20 text-violet-300 border border-violet-500/30 rounded-full px-1.5 py-0.5 font-semibold">
                    POPULAR
                  </span>
                </div>
                <p className="text-[9px] font-semibold uppercase tracking-wider text-purple-300">Infinity</p>
                <p className="text-white font-bold mt-0.5 text-xs">
                  ₹{infinityPrice}<span className="text-white/40 text-[10px] font-normal">/mo</span>
                </p>
              </div>
            </div>

            {(["core", "tools", "infinity"] as const).map((section) => (
              <div key={section} className="min-w-[560px]">
                <div className={`px-4 py-2 border-b border-white/5 ${section === "infinity" ? "bg-violet-950/20" : "bg-white/[0.01]"}`}>
                  <p className={`text-xs font-semibold uppercase tracking-wider ${section === "infinity" ? "text-violet-400" : "text-white/30"}`}>
                    {section === "core" ? "Core" : section === "tools" ? "Tools" : "Infinity Exclusives ✦"}
                  </p>
                </div>
                {FEATURES.filter((f) => f.section === section).map((feature, i) => (
                  <div
                    key={feature.key}
                    className={`grid grid-cols-5 border-b border-white/[0.04] ${i % 2 === 0 ? "" : "bg-white/[0.01]"}`}
                  >
                    <div className="p-3 text-xs text-white/70">{feature.label}</div>
                    <div className="p-3 flex items-center justify-center">
                      <CellContent value={feature.free} />
                    </div>
                    <div className="p-3 flex items-center justify-center bg-emerald-950/10">
                      <CellContent value={feature.spark} />
                    </div>
                    <div className="p-3 flex items-center justify-center">
                      <CellContent value={feature.creator} />
                    </div>
                    <div className={`p-3 flex items-center justify-center ${section === "infinity" ? "bg-violet-950/20" : "bg-violet-950/10"}`}>
                      <CellContent value={feature.infinity} infinityLabel={feature.infinityLabel} />
                    </div>
                  </div>
                ))}
              </div>
            ))}

            {/* CTA Row */}
            <div className="grid grid-cols-5 bg-white/[0.03] p-3 gap-2 min-w-[560px]">
              <div />
              <div>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full border-white/20 text-white/60 hover:bg-white/5 text-xs"
                  onClick={() => navigate(sub ? "/generate" : "/sign-in")}
                >
                  Try Free
                </Button>
              </div>
              <div>
                <Button
                  size="sm"
                  className="w-full bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-200 text-xs"
                  onClick={() => handlePlanClick("spark")}
                >
                  {IS_BETA ? "Get Notified" : "Get Spark"}
                </Button>
              </div>
              <div>
                <Button
                  size="sm"
                  className="w-full bg-white/10 hover:bg-white/15 border border-white/20 text-white text-xs"
                  onClick={() => handlePlanClick("starter")}
                >
                  {IS_BETA ? "Get Notified" : "Get Creator"}
                </Button>
              </div>
              <div>
                <Button
                  size="sm"
                  className="w-full bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white text-xs shadow-lg shadow-violet-500/20"
                  onClick={() => handlePlanClick("pro")}
                >
                  {IS_BETA ? "Get Notified" : "Get Infinity"}
                </Button>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Trust + FAQ */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.45 }}
            className="rounded-2xl border border-white/10 bg-white/[0.03] p-6"
          >
            <h3 className="font-bold mb-4 flex items-center gap-2 text-lg">
              <Shield className="w-4 h-4 text-violet-400" />
              You're always protected
            </h3>
            <div className="space-y-3.5">
              {[
                { icon: Clock, label: "7-day free trial", desc: "No charge until your trial ends" },
                { icon: X, label: "Cancel anytime", desc: "No lock-in — cancel in one click" },
                { icon: Shield, label: "Secure payments", desc: "Powered by Razorpay, India's #1 gateway" },
                { icon: Star, label: "4.8/5 rating", desc: "2,400+ creators love GrowFlow AI" },
              ].map(({ icon: Icon, label, desc }) => (
                <div key={label} className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-violet-500/10 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-3.5 h-3.5 text-violet-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{label}</p>
                    <p className="text-white/50 text-xs">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="rounded-2xl border border-white/10 bg-white/[0.03] p-6"
          >
            <h3 className="font-bold mb-4 text-lg">Common questions</h3>
            <div className="space-y-4">
              {[
                { q: "What happens after my 3 free generations?", a: "You'll be prompted to upgrade. No features are removed until you hit the limit." },
                { q: "Can I switch between Creator and Infinity?", a: "Yes — upgrade or downgrade anytime from your settings. Changes take effect immediately." },
                { q: "Is there really a 7-day free trial?", a: "Absolutely. You won't be charged until 7 days after subscribing. Cancel before then and pay nothing." },
                { q: "What is Viral Score™?", a: "An AI score (0–100) predicting how likely your content is to go viral, based on hook strength, platform patterns, and engagement signals." },
              ].map(({ q, a }) => (
                <div key={q}>
                  <p className="text-sm font-semibold text-white mb-1">{q}</p>
                  <p className="text-white/50 text-sm leading-relaxed">{a}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Buy Me a Coffee */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
          className="rounded-2xl border border-amber-500/20 bg-gradient-to-br from-amber-500/5 to-orange-500/5 p-6 text-center"
        >
          <Coffee className="w-8 h-8 text-amber-400 mx-auto mb-3" />
          <h3 className="font-bold text-lg mb-1">Love GrowFlow AI?</h3>
          <p className="text-white/50 text-sm mb-4 max-w-sm mx-auto">
            Not ready to subscribe? Buy us a coffee and help us keep building.
          </p>
          <Button
            variant="outline"
            className="border-amber-500/30 text-amber-400 hover:bg-amber-500/10 hover:border-amber-500/50"
            onClick={() => setCoffeeModal(true)}
          >
            <Coffee className="w-4 h-4 mr-2" />
            Buy Me a Coffee ☕
          </Button>
        </motion.div>
      </div>

      <UpgradeModal
        open={upgradeModal.open}
        onClose={() => setUpgradeModal((p) => ({ ...p, open: false }))}
        reason="limit"
        targetPlan={upgradeModal.plan}
      />
      <BuyMeCoffeeModal open={coffeeModal} onClose={() => setCoffeeModal(false)} />
      <BetaEnrollModal
        open={betaEnrollPlan !== null}
        onClose={() => setBetaEnrollPlan(null)}
        plan={betaEnrollPlan}
      />
    </div>
  );
}
