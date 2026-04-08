import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { Link } from "wouter";
import { Crown, Lock, Sparkles, Loader2 } from "lucide-react";
import { Button } from "./ui/button";
import { useSubscriptionStatus } from "@/hooks/useSubscription";
import { useUser } from "@clerk/react";
import { motion } from "framer-motion";

const PLAN_LEVEL: Record<string, number> = { free: 0, starter: 1, pro: 2 };

function planLevel(planType?: string): number {
  return PLAN_LEVEL[planType ?? "free"] ?? 0;
}

interface TrialStatus {
  used: number;
  limit: number;
  isPaid: boolean;
}

interface TrialCtx {
  useOneTrial: () => void;
  trialsLeft: number;
}

const TrialContext = createContext<TrialCtx>({ useOneTrial: () => {}, trialsLeft: 0 });

export function useTrialAction() {
  return useContext(TrialContext);
}

interface PlanGateProps {
  requiredPlan: "starter" | "pro";
  featureName: string;
  description?: string;
  toolKey?: string;
  freeTrials?: number;
  children: React.ReactNode;
}

export function PlanGate({ requiredPlan, featureName, description, toolKey, freeTrials = 0, children }: PlanGateProps) {
  const { data: sub, isLoading: subLoading } = useSubscriptionStatus();
  const { user } = useUser();

  const [trialStatus, setTrialStatus] = useState<TrialStatus | null>(null);
  const [trialLoading, setTrialLoading] = useState(false);

  const fetchTrialStatus = useCallback(async () => {
    if (!toolKey || !user) return;
    setTrialLoading(true);
    try {
      const res = await fetch("/api/trial/status", { credentials: "include" });
      if (res.ok) {
        const data = await res.json();
        const used = data[toolKey] ?? 0;
        setTrialStatus({ used, limit: data.limit ?? 3, isPaid: data.isPaid ?? false });
      }
    } catch {
    } finally {
      setTrialLoading(false);
    }
  }, [toolKey, user]);

  useEffect(() => {
    fetchTrialStatus();
  }, [fetchTrialStatus]);

  const useOneTrial = useCallback(async () => {
    if (!toolKey) return;
    try {
      const res = await fetch("/api/trial/use", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ toolKey }),
      });
      if (res.ok) {
        await fetchTrialStatus();
      }
    } catch {
    }
  }, [toolKey, fetchTrialStatus]);

  if (subLoading || trialLoading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-violet-500/30 border-t-violet-500 animate-spin" />
      </div>
    );
  }

  const userLevel = planLevel(sub?.planType);
  const required = PLAN_LEVEL[requiredPlan] ?? 1;

  if (userLevel >= required || trialStatus?.isPaid) {
    return (
      <TrialContext.Provider value={{ useOneTrial, trialsLeft: freeTrials }}>
        {children}
      </TrialContext.Provider>
    );
  }

  const trialsUsed = trialStatus?.used ?? 0;
  const trialsLeft = Math.max(0, freeTrials - trialsUsed);
  const hasFreeAccess = freeTrials > 0 && trialsLeft > 0;

  if (hasFreeAccess) {
    return (
      <TrialContext.Provider value={{ useOneTrial, trialsLeft }}>
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-5 rounded-xl border border-violet-500/25 bg-violet-500/8 px-4 py-3 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Sparkles className="w-4 h-4 text-violet-400 shrink-0" />
            <p className="text-sm text-white/80 leading-tight">
              {trialsLeft === 1
                ? <><span className="text-violet-300 font-semibold">Last free use</span> — upgrade to keep going</>
                : <><span className="text-violet-300 font-semibold">{trialsLeft} free uses remaining</span> — explore before you decide</>
              }
            </p>
          </div>
          <Link href="/pricing">
            <Button
              size="sm"
              className="shrink-0 bg-violet-600 hover:bg-violet-500 text-white text-xs px-3 py-1.5 h-auto rounded-lg"
            >
              Upgrade
            </Button>
          </Link>
        </motion.div>
        {children}
      </TrialContext.Provider>
    );
  }

  const planLabel = requiredPlan === "pro" ? "Infinity" : "Creator";
  const price = requiredPlan === "pro" ? "₹399" : "₹249";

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
          {freeTrials > 0 && (
            <p className="text-white/30 text-xs">
              You've used all {freeTrials} free trials for this tool.
            </p>
          )}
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
