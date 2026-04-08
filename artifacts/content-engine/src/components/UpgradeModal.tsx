import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Zap, Check, Loader2, Crown, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCreateSubscription, useVerifySubscription } from "@/hooks/useSubscription";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";

declare global { interface Window { Razorpay: any; } }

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

interface UpgradeModalProps {
  open: boolean;
  onClose: () => void;
  reason?: "limit" | "expired" | "blocked" | "pro_feature";
  featureName?: string;
  targetPlan?: "starter" | "pro";
}

const REASONS = {
  limit: { title: "Free limit reached", subtitle: "You've used your 1 free generation. Upgrade to keep creating." },
  expired: { title: "Trial expired", subtitle: "Your trial has ended. Subscribe to continue." },
  blocked: { title: "Access blocked", subtitle: "Your account access is restricted. Please resubscribe." },
  pro_feature: { title: "Pro feature", subtitle: "This feature is exclusive to the Pro plan." },
};

const STARTER_HIGHLIGHTS = [
  "50 content generations per month",
  "Instagram, YouTube, Twitter, LinkedIn",
  "Hooks, CTAs, hashtags — all structured",
  "Idea Generator + 7-Day Strategy Planner",
  "Full content history & saved posts",
  "Cancel anytime",
];

const PRO_HIGHLIGHTS = [
  "Unlimited content generations",
  "Content Calendar — plan your whole week",
  "Performance Insights dashboard",
  "Style Modes: Bold, Storytelling, Viral",
  "Multi-variation outputs",
  "Priority support",
];

export function UpgradeModal({ open, onClose, reason = "limit", featureName, targetPlan = "starter" }: UpgradeModalProps) {
  const [loading, setLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<"starter" | "pro">(
    reason === "pro_feature" ? "pro" : targetPlan
  );
  const createSub = useCreateSubscription();
  const verifySub = useVerifySubscription();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const { title, subtitle } = REASONS[reason];
  const effectiveTitle = reason === "pro_feature" && featureName ? `Unlock ${featureName}` : title;
  const effectiveSubtitle = reason === "pro_feature" && featureName
    ? `${featureName} is a Pro-exclusive feature. Upgrade to unlock it and more.`
    : subtitle;

  const highlights = selectedPlan === "pro" ? PRO_HIGHLIGHTS : STARTER_HIGHLIGHTS;
  const price = selectedPlan === "pro" ? "₹499" : "₹299";
  const planLabel = selectedPlan === "pro" ? "Pro" : "Starter";

  const handleCheckout = async () => {
    setLoading(true);
    try {
      const loaded = await loadRazorpay();
      if (!loaded) {
        toast({ variant: "destructive", title: "Could not load Razorpay. Check your connection." });
        setLoading(false);
        return;
      }

      const data = await createSub.mutateAsync({ planType: selectedPlan });

      const options = {
        key: data.keyId || import.meta.env.VITE_RAZORPAY_KEY_ID,
        subscription_id: data.subscriptionId,
        name: "GrowFlow AI",
        description: `${planLabel} plan · ${price}/month`,
        theme: { color: "#7c3aed" },
        handler: async (response: any) => {
          try {
            await verifySub.mutateAsync({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_subscription_id: response.razorpay_subscription_id,
              razorpay_signature: response.razorpay_signature,
              planType: selectedPlan,
            });
            queryClient.invalidateQueries({ queryKey: ["subscription-status"] });
            toast({ title: `🎉 ${planLabel} activated!`, description: "Enjoy your new plan!" });
            onClose();
          } catch {
            toast({ variant: "destructive", title: "Payment verification failed" });
          } finally {
            setLoading(false);
          }
        },
        modal: { ondismiss: () => setLoading(false) },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err: any) {
      toast({ variant: "destructive", title: err.message || "Failed to start checkout" });
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="relative w-full max-w-md rounded-2xl border border-violet-500/25 overflow-hidden"
            style={{
              background: "linear-gradient(135deg, rgba(15,8,35,0.97) 0%, rgba(20,10,45,0.97) 100%)",
              backdropFilter: "blur(24px)",
              boxShadow: "0 0 80px -10px rgba(124,58,237,0.4)",
            }}
          >
            <div className="h-0.5 w-full bg-gradient-to-r from-violet-600 via-purple-500 to-violet-600" />

            <div className="p-6">
              <div className="flex items-start justify-between mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/25 flex items-center justify-center">
                    {reason === "pro_feature" ? <Lock className="w-4 h-4 text-violet-400" /> : <Crown className="w-4 h-4 text-violet-400" />}
                  </div>
                  <div>
                    <h2 className="font-bold text-white text-base leading-tight">{effectiveTitle}</h2>
                    <p className="text-white/50 text-xs mt-0.5">{effectiveSubtitle}</p>
                  </div>
                </div>
                <button onClick={onClose} className="text-white/30 hover:text-white/60 transition-colors p-1">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex gap-2 mb-4">
                {(["starter", "pro"] as const).map(p => (
                  <button
                    key={p}
                    onClick={() => setSelectedPlan(p)}
                    className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-all duration-200 ${
                      selectedPlan === p
                        ? "bg-violet-600/25 border-violet-500/50 text-violet-200"
                        : "border-white/8 text-white/40 hover:text-white/60 hover:border-white/15"
                    }`}
                  >
                    {p === "pro" ? "Pro · ₹499/mo" : "Starter · ₹299/mo"}
                    {p === "pro" && <span className="ml-1 text-[9px] text-violet-400">★ Best</span>}
                  </button>
                ))}
              </div>

              <div className="rounded-xl border border-white/6 bg-white/[0.02] p-4 mb-5">
                <div className="flex items-end gap-1 mb-3">
                  <span className="text-3xl font-bold text-white">{price}</span>
                  <span className="text-white/40 text-sm mb-0.5">/month</span>
                  <span className="ml-auto inline-flex items-center gap-1 text-xs text-violet-300 bg-violet-500/10 border border-violet-500/20 rounded-full px-2.5 py-0.5 font-medium">
                    <Zap className="w-2.5 h-2.5" /> {planLabel} plan
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {highlights.map((h) => (
                    <li key={h} className="flex items-center gap-2 text-xs text-white/70">
                      <Check className="w-3.5 h-3.5 text-violet-400 flex-shrink-0" />
                      {h}
                    </li>
                  ))}
                </ul>
              </div>

              <Button
                className="w-full bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-semibold shadow-lg shadow-violet-900/40 mb-2"
                onClick={handleCheckout}
                disabled={loading}
              >
                {loading ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Opening checkout...</>
                ) : (
                  <><Zap className="w-4 h-4 mr-2" /> Get {planLabel}</>
                )}
              </Button>

              <button
                onClick={() => { onClose(); setLocation("/pricing"); }}
                className="w-full text-center text-xs text-white/30 hover:text-white/50 transition-colors py-1"
              >
                Compare all plans
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
