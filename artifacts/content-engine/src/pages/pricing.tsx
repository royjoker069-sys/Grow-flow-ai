import { useState } from "react";
import { useSubscriptionStatus, useCreateSubscription, useVerifySubscription, useCancelSubscription } from "@/hooks/useSubscription";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { Check, Zap, Crown, Shield, RefreshCw, X, Loader2, AlertTriangle } from "lucide-react";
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

const FREE_FEATURES = [
  "1 content generation",
  "All 4 platforms",
  "Basic output format",
];

const PRO_FEATURES = [
  "Unlimited generations",
  "All 4 platforms",
  "Structured hooks, CTAs & hashtags",
  "Individual section copy",
  "Download as .txt",
  "Content history & stats",
  "Viral hooks generator",
  "Priority AI model",
];

function PlanBadge({ plan }: { plan: string }) {
  if (plan === "active") return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
      <Crown className="w-3 h-3" /> Pro Active
    </span>
  );
  if (plan === "trial") return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-violet-500/15 text-violet-400 border border-violet-500/25">
      <Zap className="w-3 h-3" /> Trial Active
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

export default function Pricing() {
  const { data: sub, isLoading } = useSubscriptionStatus();
  const createSub = useCreateSubscription();
  const verifySub = useVerifySubscription();
  const cancelSub = useCancelSubscription();
  const { toast } = useToast();
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  const handleStartTrial = async () => {
    setCheckoutLoading(true);
    try {
      const loaded = await loadRazorpay();
      if (!loaded) {
        toast({ variant: "destructive", title: "Could not load payment gateway" });
        setCheckoutLoading(false);
        return;
      }

      const data = await createSub.mutateAsync();

      const options = {
        key: data.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        subscription_id: data.subscriptionId,
        name: "Content Engine AI",
        description: "7-day free trial, then ₹299/month",
        image: "",
        theme: { color: "#7c3aed" },
        prefill: {},
        notes: {},
        handler: async (response: any) => {
          try {
            await verifySub.mutateAsync({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_subscription_id: response.razorpay_subscription_id,
              razorpay_signature: response.razorpay_signature,
            });
            toast({ title: "🎉 Trial started!", description: "You have 7 days free. Enjoy unlimited generation!" });
          } catch {
            toast({ variant: "destructive", title: "Payment verification failed. Contact support." });
          } finally {
            setCheckoutLoading(false);
          }
        },
        modal: {
          ondismiss: () => setCheckoutLoading(false),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err: any) {
      toast({ variant: "destructive", title: err.message || "Failed to start checkout" });
      setCheckoutLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!confirm("Are you sure you want to cancel your subscription? You'll lose access at the end of your current billing period.")) return;
    try {
      await cancelSub.mutateAsync();
      toast({ title: "Subscription cancelled", description: "You'll retain access until the period ends." });
    } catch {
      toast({ variant: "destructive", title: "Failed to cancel subscription" });
    }
  };

  const isSubscribed = sub?.plan === "active" || sub?.plan === "trial";

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-16">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white mb-1.5">
          Plans & Billing
        </h1>
        <p className="text-white/50 text-sm">
          {isLoading ? "Loading your plan..." : (
            sub ? (
              <span className="flex items-center gap-2">
                Current plan: <PlanBadge plan={sub.plan} />
                {sub.plan === "trial" && sub.trialDaysLeft !== null && (
                  <span className="text-violet-300">{sub.trialDaysLeft} days left in trial</span>
                )}
              </span>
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
          <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-red-300 font-semibold text-sm">Your access is blocked</p>
            <p className="text-red-400/80 text-xs mt-0.5">
              This may be due to a failed payment or expired trial. Subscribe below to restore access.
            </p>
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="rounded-2xl border border-white/8 p-6 flex flex-col"
          style={{ background: "rgba(255,255,255,0.025)", backdropFilter: "blur(16px)" }}
        >
          <div className="mb-5">
            <p className="text-xs font-bold uppercase tracking-widest text-white/40 mb-2">Free</p>
            <div className="flex items-end gap-1">
              <span className="text-4xl font-bold text-white">₹0</span>
              <span className="text-white/40 text-sm mb-1">forever</span>
            </div>
          </div>

          <ul className="space-y-2.5 flex-1 mb-6">
            {FREE_FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-2 text-sm text-white/60">
                <Check className="w-4 h-4 text-white/30 flex-shrink-0 mt-0.5" />
                {f}
              </li>
            ))}
          </ul>

          <Button disabled variant="outline"
            className="w-full border-white/10 text-white/40 bg-transparent cursor-not-allowed">
            {sub?.generationsUsed !== undefined && sub.generationsUsed >= 1 ? "Limit reached" : "Current plan"}
          </Button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-2xl border border-violet-500/30 p-6 flex flex-col relative overflow-hidden"
          style={{
            background: "linear-gradient(135deg, rgba(124,58,237,0.12) 0%, rgba(109,40,217,0.06) 100%)",
            backdropFilter: "blur(16px)",
            boxShadow: "0 0 60px -10px rgba(124,58,237,0.25)",
          }}
        >
          <div className="absolute top-4 right-4">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-violet-500/20 text-violet-300 border border-violet-500/30">
              <Zap className="w-2.5 h-2.5" /> 7-day free trial
            </span>
          </div>

          <div className="mb-5">
            <p className="text-xs font-bold uppercase tracking-widest text-violet-400/70 mb-2">Pro</p>
            <div className="flex items-end gap-1">
              <span className="text-4xl font-bold text-white">₹299</span>
              <span className="text-white/50 text-sm mb-1">/month</span>
            </div>
            <p className="text-xs text-violet-300/70 mt-1">Free for 7 days · Cancel anytime</p>
          </div>

          <ul className="space-y-2.5 flex-1 mb-6">
            {PRO_FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-2 text-sm text-white/80">
                <Check className="w-4 h-4 text-violet-400 flex-shrink-0 mt-0.5" />
                {f}
              </li>
            ))}
          </ul>

          {isSubscribed ? (
            <div className="space-y-3">
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-4 py-3 flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-400" />
                <span className="text-sm text-emerald-300 font-medium">
                  {sub?.plan === "trial"
                    ? `Trial active · ${sub.trialDaysLeft} day${sub.trialDaysLeft === 1 ? "" : "s"} left`
                    : "Subscription active"}
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="w-full border-red-500/20 text-red-400/70 hover:text-red-400 hover:border-red-500/40 hover:bg-red-500/5 bg-transparent text-xs"
                onClick={handleCancel}
                disabled={cancelSub.isPending}
              >
                {cancelSub.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin mr-1.5" /> : <X className="w-3.5 h-3.5 mr-1.5" />}
                Cancel subscription
              </Button>
            </div>
          ) : (
            <Button
              className="w-full bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-semibold shadow-lg shadow-violet-900/40"
              onClick={handleStartTrial}
              disabled={checkoutLoading || isLoading}
            >
              {checkoutLoading ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Opening checkout...</>
              ) : (
                <><Zap className="w-4 h-4 mr-2" /> Start 7-day free trial</>
              )}
            </Button>
          )}
        </motion.div>
      </div>

      <div className="rounded-xl border border-white/6 px-5 py-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center"
        style={{ background: "rgba(255,255,255,0.02)" }}>
        <div>
          <div className="text-white/70 font-semibold text-sm mb-0.5">7-day free trial</div>
          <div className="text-white/35 text-xs">No charge until trial ends</div>
        </div>
        <div>
          <div className="text-white/70 font-semibold text-sm mb-0.5">Cancel anytime</div>
          <div className="text-white/35 text-xs">No lock-in, no questions asked</div>
        </div>
        <div>
          <div className="text-white/70 font-semibold text-sm mb-0.5">Secure payments</div>
          <div className="text-white/35 text-xs">Powered by Razorpay</div>
        </div>
      </div>
    </div>
  );
}
