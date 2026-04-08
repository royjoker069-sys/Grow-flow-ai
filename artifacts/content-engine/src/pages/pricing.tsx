import { useState } from "react";
import { useSubscriptionStatus, useCreateSubscription, useVerifySubscription, useCancelSubscription } from "@/hooks/useSubscription";
import { BuyMeCoffeeModal } from "@/components/BuyMeCoffeeModal";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import {
  Check, X, Zap, Crown, Shield, Loader2, AlertTriangle, Sparkles, ArrowLeft
} from "lucide-react";
import { Button } from "@/components/ui/button";

declare global {
  interface Window { Razorpay: any; }
}

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) { resolve(true); return; }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

const PLANS = [
  {
    id: "free",
    name: "Free",
    price: "₹0",
    period: "forever",
    tagline: "Try it once",
    features: [
      { label: "1 content generation total", included: true },
      { label: "All 4 platforms", included: true },
      { label: "Basic output format", included: true },
      { label: "Idea Generator", included: false },
      { label: "Strategy Planner", included: false },
      { label: "Viral Hooks", included: false },
      { label: "Saved Favorites", included: false },
      { label: "Content History", included: false },
      { label: "Download .txt", included: false },
      { label: "Priority AI", included: false },
    ],
    highlight: false,
    badge: null,
    cta: "Current plan",
    planType: null,
  },
  {
    id: "starter",
    name: "Starter",
    price: "₹299",
    period: "/month",
    tagline: "For growing creators",
    features: [
      { label: "50 generations / month", included: true },
      { label: "All 4 platforms", included: true },
      { label: "Structured hooks, CTAs & hashtags", included: true },
      { label: "Idea Generator", included: true },
      { label: "7-Day Strategy Planner", included: true },
      { label: "Viral Hooks Generator", included: true },
      { label: "Saved Favorites", included: true },
      { label: "Content History", included: true },
      { label: "Download as .txt", included: true },
      { label: "Priority AI", included: false },
    ],
    highlight: false,
    badge: null,
    cta: "Start free trial",
    planType: "starter" as const,
  },
  {
    id: "pro",
    name: "Pro",
    price: "₹499",
    period: "/month",
    tagline: "For serious creators",
    features: [
      { label: "Unlimited generations", included: true },
      { label: "All 4 platforms", included: true },
      { label: "Structured hooks, CTAs & hashtags", included: true },
      { label: "Idea Generator", included: true },
      { label: "7-Day Strategy Planner", included: true },
      { label: "Viral Hooks Generator", included: true },
      { label: "Saved Favorites", included: true },
      { label: "Content History", included: true },
      { label: "Download as .txt", included: true },
      { label: "Priority AI (faster responses)", included: true },
    ],
    highlight: true,
    badge: "Most Popular",
    cta: "Start free trial",
    planType: "pro" as const,
  },
] as const;

const COMPARISON_ROWS = [
  { feature: "Generations", free: "1 total", starter: "50/month", pro: "Unlimited" },
  { feature: "All 4 Platforms", free: true, starter: true, pro: true },
  { feature: "Idea Generator", free: false, starter: true, pro: true },
  { feature: "Strategy Planner", free: false, starter: true, pro: true },
  { feature: "Viral Hooks", free: false, starter: true, pro: true },
  { feature: "Saved Favorites", free: false, starter: true, pro: true },
  { feature: "Content History", free: false, starter: true, pro: true },
  { feature: "Download .txt", free: false, starter: true, pro: true },
  { feature: "Priority AI", free: false, starter: false, pro: true },
  { feature: "Priority Support", free: false, starter: false, pro: true },
];

function PlanBadge({ planType, plan }: { planType?: string; plan?: string }) {
  if (plan === "trial") return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-violet-500/15 text-violet-400 border border-violet-500/25">
      <Zap className="w-3 h-3" /> Trial Active
    </span>
  );
  if (plan === "active" && planType === "pro") return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
      <Crown className="w-3 h-3" /> Pro Active
    </span>
  );
  if (plan === "active" && planType === "starter") return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
      <Zap className="w-3 h-3" /> Starter Active
    </span>
  );
  if (plan === "blocked") return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-500/15 text-red-400 border border-red-500/25">
      <AlertTriangle className="w-3 h-3" /> Access Blocked
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/8 text-white/50 border border-white/10">
      Free Plan
    </span>
  );
}

function CompareCell({ value }: { value: boolean | string }) {
  if (value === true) return <Check className="w-4 h-4 text-emerald-400 mx-auto" />;
  if (value === false) return <X className="w-4 h-4 text-white/15 mx-auto" />;
  return <span className="text-xs text-white/60 font-medium">{value}</span>;
}

export default function Pricing() {
  const { data: sub, isLoading } = useSubscriptionStatus();
  const createSub = useCreateSubscription();
  const verifySub = useVerifySubscription();
  const cancelSub = useCancelSubscription();
  const { toast } = useToast();
  const [checkoutLoading, setCheckoutLoading] = useState<"starter" | "pro" | null>(null);
  const [showCoffeeModal, setShowCoffeeModal] = useState(false);

  const handleSubscribe = async (planType: "starter" | "pro") => {
    setCheckoutLoading(planType);
    try {
      const loaded = await loadRazorpay();
      if (!loaded) {
        toast({ variant: "destructive", title: "Could not load payment gateway" });
        setCheckoutLoading(null);
        return;
      }

      const data = await createSub.mutateAsync({ planType });

      const planLabel = planType === "pro" ? "Pro (₹499/month)" : "Starter (₹299/month)";
      const options = {
        key: data.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        subscription_id: data.subscriptionId,
        name: "GrowFlow AI",
        description: `${planLabel} — 7-day free trial`,
        theme: { color: "#7c3aed" },
        handler: async (response: any) => {
          try {
            await verifySub.mutateAsync({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_subscription_id: response.razorpay_subscription_id,
              razorpay_signature: response.razorpay_signature,
              planType,
            });
            toast({
              title: `🎉 ${planType === "pro" ? "Pro" : "Starter"} plan activated!`,
              description: "Your 7-day free trial has started. Start creating!",
            });
          } catch {
            toast({ variant: "destructive", title: "Payment verification failed. Please contact support." });
          } finally {
            setCheckoutLoading(null);
          }
        },
        modal: {
          ondismiss: () => {
            setCheckoutLoading(null);
            toast({ title: "Payment incomplete", description: "No charge was made. You can try again anytime." });
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err: any) {
      toast({ variant: "destructive", title: err.message || "Failed to start checkout" });
      setCheckoutLoading(null);
    }
  };

  const handleCancel = async () => {
    if (!confirm("Are you sure? You'll retain access until the period ends.")) return;
    try {
      await cancelSub.mutateAsync();
      toast({ title: "Subscription cancelled", description: "Access until billing period ends." });
    } catch {
      toast({ variant: "destructive", title: "Failed to cancel subscription" });
    }
  };

  const isSubscribed = sub?.plan === "active" || sub?.plan === "trial";
  const userPlanType = sub?.planType ?? "free";
  const [, navigate] = useLocation();

  return (
    <div className="max-w-5xl mx-auto space-y-10 pb-16">
      <div>
        <button
          onClick={() => window.history.back()}
          className="inline-flex items-center gap-1.5 text-white/40 hover:text-white/70 transition-colors text-sm mb-4 group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          Back
        </button>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white mb-1.5">Plans & Pricing</h1>
        <p className="text-white/50 text-sm flex items-center gap-2">
          {isLoading ? "Loading your plan..." : (
            sub ? (
              <>Current plan: <PlanBadge planType={sub.planType} plan={sub.plan} />
                {sub.plan === "trial" && sub.trialDaysLeft !== null && (
                  <span className="text-violet-300 text-xs">{sub.trialDaysLeft} days left in trial</span>
                )}
                {sub.planType === "starter" && sub.plan === "active" && sub.generationLimit !== null && (
                  <span className="text-white/40 text-xs">{sub.monthlyGenerationsUsed}/{sub.generationLimit} this month</span>
                )}
              </>
            ) : "Choose a plan to get started"
          )}
        </p>
      </div>

      {sub?.plan === "blocked" && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-red-500/30 bg-red-500/8 px-5 py-4 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-red-300 font-semibold text-sm">Your access is blocked</p>
            <p className="text-red-400/80 text-xs mt-0.5">Failed payment or expired trial. Subscribe below to restore access.</p>
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {PLANS.map((plan, i) => {
          const isCurrentPlan = (
            (plan.id === "free" && (sub?.plan === "free" || !sub)) ||
            (plan.id === "starter" && userPlanType === "starter" && isSubscribed) ||
            (plan.id === "pro" && userPlanType === "pro" && isSubscribed)
          );

          return (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
              className={`rounded-2xl border flex flex-col relative overflow-hidden ${
                plan.highlight
                  ? "border-violet-500/40"
                  : "border-white/8"
              }`}
              style={plan.highlight ? {
                background: "linear-gradient(145deg, rgba(124,58,237,0.13) 0%, rgba(109,40,217,0.06) 100%)",
                backdropFilter: "blur(16px)",
                boxShadow: "0 0 60px -10px rgba(124,58,237,0.3), inset 0 1px 0 rgba(255,255,255,0.06)",
              } : {
                background: "rgba(255,255,255,0.025)",
                backdropFilter: "blur(12px)",
              }}
            >
              {plan.highlight && (
                <div className="h-0.5 bg-gradient-to-r from-violet-600 via-purple-500 to-violet-600 absolute top-0 inset-x-0" />
              )}

              <div className="p-6 flex flex-col flex-1">
                {plan.badge && (
                  <div className="mb-3">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-violet-500/20 text-violet-300 border border-violet-500/30">
                      <Sparkles className="w-2.5 h-2.5" /> {plan.badge}
                    </span>
                  </div>
                )}

                <div className="mb-5">
                  <p className={`text-xs font-bold uppercase tracking-widest mb-2 ${plan.highlight ? "text-violet-400/80" : "text-white/40"}`}>
                    {plan.name}
                  </p>
                  <div className="flex items-end gap-1 mb-1">
                    <span className="text-4xl font-bold text-white">{plan.price}</span>
                    <span className="text-white/45 text-sm mb-1.5">{plan.period}</span>
                  </div>
                  <p className="text-xs text-white/35">{plan.tagline}</p>
                </div>

                <ul className="space-y-2.5 flex-1 mb-6">
                  {plan.features.map((f) => (
                    <li key={f.label} className="flex items-start gap-2 text-sm">
                      {f.included
                        ? <Check className={`w-4 h-4 flex-shrink-0 mt-0.5 ${plan.highlight ? "text-violet-400" : "text-white/40"}`} />
                        : <X className="w-4 h-4 text-white/15 flex-shrink-0 mt-0.5" />
                      }
                      <span className={f.included ? "text-white/75" : "text-white/30"}>{f.label}</span>
                    </li>
                  ))}
                </ul>

                {plan.id === "free" ? (
                  <Button disabled variant="outline"
                    className="w-full border-white/10 text-white/35 bg-transparent cursor-not-allowed text-sm">
                    {sub?.generationsUsed !== undefined && sub.generationsUsed >= 1 ? "Limit reached" : "Current plan"}
                  </Button>
                ) : isCurrentPlan && isSubscribed ? (
                  <div className="space-y-2.5">
                    <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-4 py-2.5 flex items-center gap-2">
                      <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="text-sm text-emerald-300 font-medium">
                        {sub?.plan === "trial"
                          ? `Trial · ${sub.trialDaysLeft} day${sub.trialDaysLeft === 1 ? "" : "s"} left`
                          : "Active"}
                      </span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full border-red-500/20 text-red-400/60 hover:text-red-400 hover:border-red-500/40 hover:bg-red-500/5 bg-transparent text-xs"
                      onClick={handleCancel}
                      disabled={cancelSub.isPending}
                    >
                      {cancelSub.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : null}
                      Cancel subscription
                    </Button>
                  </div>
                ) : (
                  <Button
                    className={`w-full font-semibold text-sm ${
                      plan.highlight
                        ? "bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white shadow-lg shadow-violet-900/40"
                        : "bg-white/8 hover:bg-white/12 text-white border border-white/10"
                    }`}
                    onClick={() => plan.planType && handleSubscribe(plan.planType)}
                    disabled={!!checkoutLoading || isLoading || isSubscribed}
                  >
                    {checkoutLoading === plan.planType
                      ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Opening checkout...</>
                      : <><Zap className="w-4 h-4 mr-2" /> {plan.cta}</>
                    }
                  </Button>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-white/6 overflow-hidden"
        style={{ background: "rgba(255,255,255,0.015)" }}>
        <div className="px-5 py-4 border-b border-white/5">
          <h3 className="text-white/80 font-semibold text-sm">Full Feature Comparison</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5">
                <th className="text-left py-3 px-5 text-white/35 font-medium text-xs uppercase tracking-wide w-1/2">Feature</th>
                <th className="text-center py-3 px-4 text-white/35 font-medium text-xs uppercase tracking-wide">Free</th>
                <th className="text-center py-3 px-4 text-white/35 font-medium text-xs uppercase tracking-wide">Starter</th>
                <th className="text-center py-3 px-4 text-violet-400/70 font-bold text-xs uppercase tracking-wide">Pro</th>
              </tr>
            </thead>
            <tbody>
              {COMPARISON_ROWS.map((row, i) => (
                <tr key={row.feature} className={`border-b border-white/[0.03] ${i % 2 === 0 ? "" : "bg-white/[0.01]"}`}>
                  <td className="py-3 px-5 text-white/60 text-xs font-medium">{row.feature}</td>
                  <td className="py-3 px-4 text-center"><CompareCell value={row.free} /></td>
                  <td className="py-3 px-4 text-center"><CompareCell value={row.starter} /></td>
                  <td className="py-3 px-4 text-center"><CompareCell value={row.pro} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { title: "7-day free trial", desc: "No charge until trial ends" },
          { title: "Cancel anytime", desc: "No lock-in, no questions asked" },
          { title: "Secure payments", desc: "Powered by Razorpay" },
        ].map(({ title, desc }) => (
          <div key={title} className="rounded-xl border border-white/5 px-4 py-3.5 text-center"
            style={{ background: "rgba(255,255,255,0.02)" }}>
            <div className="text-white/65 font-semibold text-sm mb-0.5">{title}</div>
            <div className="text-white/30 text-xs">{desc}</div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-amber-500/15 overflow-hidden" style={{ background: "linear-gradient(135deg, rgba(245,158,11,0.04) 0%, rgba(10,4,28,0.95) 100%)" }}>
        <div className="p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6">
          <div className="flex flex-col items-center sm:items-start flex-1 text-center sm:text-left">
            <div className="text-3xl mb-3">☕</div>
            <h3 className="text-white font-bold text-lg mb-1">Support GrowFlow AI</h3>
            <p className="text-white/45 text-sm leading-relaxed max-w-sm">
              Not ready for a plan? Buy us a coffee and help keep GrowFlow alive, growing, and always improving.
            </p>
          </div>
          <div className="flex gap-3 shrink-0">
            <button
              onClick={() => setShowCoffeeModal(true)}
              className="flex flex-col items-center gap-1 px-5 py-3.5 rounded-xl border border-amber-500/25 hover:border-amber-500/50 hover:bg-amber-500/5 transition-all duration-200 text-center group"
            >
              <span className="text-xl">☕</span>
              <span className="text-white/70 font-semibold text-sm group-hover:text-white transition-colors">₹49</span>
              <span className="text-white/30 text-[10px]">Quick coffee</span>
            </button>
            <button
              onClick={() => setShowCoffeeModal(true)}
              className="flex flex-col items-center gap-1 px-5 py-3.5 rounded-xl border border-violet-500/25 hover:border-violet-500/50 hover:bg-violet-500/5 transition-all duration-200 text-center group"
            >
              <span className="text-xl">☕☕</span>
              <span className="text-white/70 font-semibold text-sm group-hover:text-white transition-colors">₹99</span>
              <span className="text-white/30 text-[10px]">Big coffee</span>
            </button>
          </div>
        </div>
      </div>

      <BuyMeCoffeeModal open={showCoffeeModal} onClose={() => setShowCoffeeModal(false)} />
    </div>
  );
}
