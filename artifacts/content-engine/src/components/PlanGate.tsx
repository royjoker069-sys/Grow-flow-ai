import { Link } from "wouter";
import { Crown, Lock } from "lucide-react";
import { Button } from "./ui/button";
import { useSubscriptionStatus } from "@/hooks/useSubscription";

const PLAN_LEVEL: Record<string, number> = { free: 0, starter: 1, pro: 2 };

export function planLevel(planType?: string): number {
  return PLAN_LEVEL[planType ?? "free"] ?? 0;
}

interface PlanGateProps {
  requiredPlan: "starter" | "pro";
  featureName: string;
  description?: string;
  children: React.ReactNode;
}

export function PlanGate({ requiredPlan, featureName, description, children }: PlanGateProps) {
  const { data: sub, isLoading } = useSubscriptionStatus();

  if (isLoading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-violet-500/30 border-t-violet-500 animate-spin" />
      </div>
    );
  }

  const userLevel = planLevel(sub?.planType);
  const required = PLAN_LEVEL[requiredPlan] ?? 1;

  if (userLevel >= required) {
    return <>{children}</>;
  }

  const planLabel = requiredPlan === "pro" ? "Pro" : "Starter";
  const price = requiredPlan === "pro" ? "₹499" : "₹299";

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="text-center space-y-6 max-w-xs">
        <div
          className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto border border-violet-500/20"
          style={{ background: "linear-gradient(135deg, rgba(124,58,237,0.15), rgba(109,40,217,0.06))" }}
        >
          <Lock className="w-8 h-8 text-violet-400/70" />
        </div>

        <div className="space-y-2">
          <h3 className="text-white font-bold text-xl">{featureName}</h3>
          <p className="text-white/45 text-sm leading-relaxed">
            {description || `This feature is available on the ${planLabel} plan (${price}/month) and above.`}
          </p>
        </div>

        <div className="space-y-3">
          <Link href="/pricing">
            <Button className="w-full bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-semibold rounded-xl shadow-lg shadow-violet-900/40">
              <Crown className="w-4 h-4 mr-2" />
              Upgrade to {planLabel}
            </Button>
          </Link>
          <p className="text-white/20 text-xs">7-day free trial · Cancel anytime</p>
        </div>
      </div>
    </div>
  );
}
