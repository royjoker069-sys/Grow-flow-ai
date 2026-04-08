import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { eq, count, gte, and } from "drizzle-orm";
import { db, usersTable, contentGenerationsTable } from "@workspace/db";
import crypto from "crypto";
import { FREE_TRIALS_PER_TOOL, isPaidOrTrial, consumeToolTrial } from "../../middlewares/planMiddleware";
import { ensureReferralCode, grantReferralReward } from "../referral";

const router: IRouter = Router();

function getRazorpay() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;
  const Razorpay = require("razorpay");
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

const requireAuth = (req: any, res: any, next: any) => {
  const auth = getAuth(req);
  const userId = auth?.sessionClaims?.userId || auth?.userId;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  req.userId = userId;
  next();
};

async function getOrCreateUser(userId: string, email?: string) {
  let [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    [user] = await db.insert(usersTable).values({ id: userId, email: email ?? null }).returning();
  }
  if (!user.referralCode) {
    await ensureReferralCode(userId);
    [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  }
  return user;
}

function computePlan(user: any, totalGenerations: number, monthlyGenerations: number) {
  const now = new Date();
  const planType = (user.planType || "free") as "free" | "spark" | "starter" | "pro";

  if (user.subscriptionStatus === "active") {
    if (planType === "spark") {
      const canGen = monthlyGenerations < 15;
      return {
        plan: "active" as const,
        planType: "spark" as const,
        canGenerate: canGen,
        trialDaysLeft: null,
        generationLimit: 15,
        monthlyGenerationsUsed: monthlyGenerations,
      };
    }
    if (planType === "starter") {
      const canGen = monthlyGenerations < 50;
      return {
        plan: "active" as const,
        planType: "starter" as const,
        canGenerate: canGen,
        trialDaysLeft: null,
        generationLimit: 50,
        monthlyGenerationsUsed: monthlyGenerations,
      };
    }
    return {
      plan: "active" as const,
      planType: "pro" as const,
      canGenerate: true,
      trialDaysLeft: null,
      generationLimit: null,
      monthlyGenerationsUsed: monthlyGenerations,
    };
  }

  if (user.subscriptionStatus === "trial" && user.trialEndsAt) {
    if (new Date(user.trialEndsAt) > now) {
      const msLeft = new Date(user.trialEndsAt).getTime() - now.getTime();
      const daysLeft = Math.ceil(msLeft / (1000 * 60 * 60 * 24));
      const trialPlan = planType === "pro" ? "pro" : "starter";
      return {
        plan: "trial" as const,
        planType: trialPlan as "starter" | "pro",
        canGenerate: trialPlan === "starter" ? monthlyGenerations < 50 : true,
        trialDaysLeft: daysLeft,
        generationLimit: trialPlan === "starter" ? 50 : null,
        monthlyGenerationsUsed: monthlyGenerations,
      };
    }
    return {
      plan: "blocked" as const,
      planType: "free" as const,
      canGenerate: false,
      trialDaysLeft: 0,
      generationLimit: 1,
      monthlyGenerationsUsed: totalGenerations,
    };
  }

  if (["past_due", "canceled", "halted"].includes(user.subscriptionStatus)) {
    return {
      plan: "blocked" as const,
      planType: "free" as const,
      canGenerate: false,
      trialDaysLeft: null,
      generationLimit: 1,
      monthlyGenerationsUsed: totalGenerations,
    };
  }

  return {
    plan: "free" as const,
    planType: "free" as const,
    canGenerate: totalGenerations < 3,
    trialDaysLeft: null,
    generationLimit: 3,
    monthlyGenerationsUsed: totalGenerations,
  };
}

function getMonthlyWindowStart(user: any): Date {
  const now = new Date();
  if ((user.subscriptionStatus === "active" || user.subscriptionStatus === "trial") && user.trialStartDate) {
    const subStart = new Date(user.trialStartDate);
    const msIn30Days = 30 * 24 * 60 * 60 * 1000;
    const msSinceStart = now.getTime() - subStart.getTime();
    const cycleNumber = Math.floor(msSinceStart / msIn30Days);
    return new Date(subStart.getTime() + cycleNumber * msIn30Days);
  }
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

router.get("/subscription/status", requireAuth, async (req: any, res): Promise<void> => {
  const user = await getOrCreateUser(req.userId);

  const [genCount] = await db
    .select({ count: count() })
    .from(contentGenerationsTable)
    .where(eq(contentGenerationsTable.userId, req.userId));

  const now = new Date();
  const monthStart = getMonthlyWindowStart(user);
  const [monthlyCount] = await db
    .select({ count: count() })
    .from(contentGenerationsTable)
    .where(
      and(
        eq(contentGenerationsTable.userId, req.userId),
        gte(contentGenerationsTable.createdAt, monthStart)
      )
    );

  const totalGenerations = Number(genCount?.count ?? 0);
  const monthlyGenerations = Number(monthlyCount?.count ?? 0);
  const result = computePlan(user, totalGenerations, monthlyGenerations);

  res.json({
    ...result,
    generationsUsed: totalGenerations,
    trialEndsAt: user.trialEndsAt?.toISOString() ?? null,
    subscriptionStatus: user.subscriptionStatus,
    razorpaySubscriptionId: user.razorpaySubscriptionId,
  });
});

const PLAN_CONFIG = {
  starter: {
    displayName: "Creator",
    monthly: { amount: 24900, period: "monthly" as const, interval: 1, totalCount: 12 },
    quarterly: { amount: 67200, period: "monthly" as const, interval: 3, totalCount: 4 },
    biannual: { amount: 119400, period: "monthly" as const, interval: 6, totalCount: 2 },
    yearly: { amount: 199200, period: "yearly" as const, interval: 1, totalCount: 1 },
  },
  pro: {
    displayName: "Infinity",
    monthly: { amount: 39900, period: "monthly" as const, interval: 1, totalCount: 12 },
    quarterly: { amount: 107700, period: "monthly" as const, interval: 3, totalCount: 4 },
    biannual: { amount: 191400, period: "monthly" as const, interval: 6, totalCount: 2 },
    yearly: { amount: 319200, period: "yearly" as const, interval: 1, totalCount: 1 },
  },
};

router.post("/subscription/create", requireAuth, async (req: any, res): Promise<void> => {
  const razorpay = getRazorpay();
  if (!razorpay) {
    res.status(503).json({ error: "Payment gateway not configured. Please contact support to enable subscriptions." });
    return;
  }

  const { planType, billingPeriod = "monthly" } = req.body as {
    planType?: "starter" | "pro";
    billingPeriod?: "monthly" | "quarterly" | "biannual" | "yearly";
  };
  const effectivePlan: "starter" | "pro" = planType === "pro" ? "pro" : "starter";
  const config = PLAN_CONFIG[effectivePlan];
  const periodConfig = config[billingPeriod] ?? config.monthly;

  try {
    const plan = await razorpay.plans.create({
      period: periodConfig.period,
      interval: periodConfig.interval,
      item: {
        name: `GrowFlow AI ${config.displayName} (${billingPeriod})`,
        amount: periodConfig.amount,
        currency: "INR",
        description: effectivePlan === "pro" ? "Unlimited generations + Infinity features" : "50 generations/month",
      },
    });

    const user = await getOrCreateUser(req.userId);
    const auth = getAuth(req);

    let customerId = user.razorpayCustomerId;
    if (!customerId) {
      const customer = await razorpay.customers.create({
        name: (auth?.sessionClaims?.name as string) || "GrowFlow AI User",
        email: user.email || "",
      });
      customerId = customer.id;
      await db.update(usersTable)
        .set({ razorpayCustomerId: customerId })
        .where(eq(usersTable.id, req.userId));
    }

    const trialEndsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const subscription = await razorpay.subscriptions.create({
      plan_id: plan.id,
      customer_notify: 1,
      quantity: 1,
      total_count: periodConfig.totalCount,
      customer_id: customerId,
    });

    await db.update(usersTable)
      .set({
        razorpaySubscriptionId: subscription.id,
        subscriptionStatus: "trial",
        planType: effectivePlan,
        trialStartDate: new Date(),
        trialEndsAt,
      })
      .where(eq(usersTable.id, req.userId));

    res.json({
      subscriptionId: subscription.id,
      keyId: process.env.RAZORPAY_KEY_ID,
      planName: `GrowFlow AI ${config.displayName}`,
      planType: effectivePlan,
      billingPeriod,
      amount: periodConfig.amount,
      currency: "INR",
      trialEndsAt: trialEndsAt.toISOString(),
    });
  } catch (err: any) {
    console.error("Subscription create error:", err);
    res.status(500).json({ error: err?.message || "Failed to create subscription" });
  }
});

router.post("/subscription/verify", requireAuth, async (req: any, res): Promise<void> => {
  const { razorpay_payment_id, razorpay_subscription_id, razorpay_signature, planType } = req.body;

  if (!razorpay_payment_id || !razorpay_subscription_id || !razorpay_signature) {
    res.status(400).json({ error: "Missing payment verification data" });
    return;
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    res.status(503).json({ error: "Payment gateway not configured" });
    return;
  }

  const expectedSig = crypto
    .createHmac("sha256", keySecret)
    .update(`${razorpay_payment_id}|${razorpay_subscription_id}`)
    .digest("hex");

  if (expectedSig !== razorpay_signature) {
    res.status(400).json({ error: "Invalid payment signature" });
    return;
  }

  const effectivePlan: "starter" | "pro" = planType === "pro" ? "pro" : "starter";

  await db.update(usersTable)
    .set({ subscriptionStatus: "trial", planType: effectivePlan })
    .where(eq(usersTable.id, req.userId));

  grantReferralReward(req.userId).catch(err => console.error("grantReferralReward error:", err));

  res.json({
    success: true,
    planType: effectivePlan,
    message: `${effectivePlan === "pro" ? "Pro" : "Starter"} subscription activated. 7-day free trial started!`,
  });
});

router.post("/subscription/cancel", requireAuth, async (req: any, res): Promise<void> => {
  const razorpay = getRazorpay();
  const user = await getOrCreateUser(req.userId);

  if (razorpay && user.razorpaySubscriptionId) {
    try {
      await razorpay.subscriptions.cancel(user.razorpaySubscriptionId, { cancel_at_cycle_end: 1 });
    } catch (e) {
      console.error("Razorpay cancel error:", e);
    }
  }

  await db.update(usersTable)
    .set({ subscriptionStatus: "canceled", planType: "free" })
    .where(eq(usersTable.id, req.userId));

  res.json({ success: true, message: "Subscription cancelled" });
});

router.post("/subscription/retry", requireAuth, async (req: any, res): Promise<void> => {
  const razorpay = getRazorpay();
  const user = await getOrCreateUser(req.userId);

  if (razorpay && user.razorpaySubscriptionId) {
    try {
      await razorpay.subscriptions.cancel(user.razorpaySubscriptionId, false);
    } catch (e) {
      console.error("Razorpay cancel (retry) error:", e);
    }
  }

  const previousPlan = (user.planType === "pro" ? "pro" : "starter") as "starter" | "pro";

  await db.update(usersTable)
    .set({
      subscriptionStatus: "free",
      razorpaySubscriptionId: null,
    })
    .where(eq(usersTable.id, req.userId));

  res.json({ success: true, planType: previousPlan });
});

router.get("/trial/status", requireAuth, async (req: any, res): Promise<void> => {
  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId));
    if (!user) {
      res.json({ ideas: 0, strategy: 0, hooks: 0, limit: FREE_TRIALS_PER_TOOL, isPaid: false });
      return;
    }
    const toolTrials = (user.toolTrials as Record<string, number>) ?? {};
    res.json({
      ideas: toolTrials["ideas"] ?? 0,
      strategy: toolTrials["strategy"] ?? 0,
      hooks: toolTrials["hooks"] ?? 0,
      limit: FREE_TRIALS_PER_TOOL,
      isPaid: isPaidOrTrial(user),
    });
  } catch {
    res.status(500).json({ error: "Failed to fetch trial status." });
  }
});

router.post("/trial/use", requireAuth, async (req: any, res): Promise<void> => {
  const { toolKey } = req.body as { toolKey?: string };
  if (!toolKey || !["ideas", "strategy", "hooks"].includes(toolKey)) {
    res.status(400).json({ error: "Invalid tool key." });
    return;
  }
  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId));
    if (!user) { res.status(404).json({ error: "User not found." }); return; }

    if (isPaidOrTrial(user)) {
      res.json({ used: FREE_TRIALS_PER_TOOL, limit: FREE_TRIALS_PER_TOOL, isPaid: true });
      return;
    }

    const newCount = await consumeToolTrial(req.userId, toolKey);
    res.json({ used: newCount, limit: FREE_TRIALS_PER_TOOL, isPaid: false });
  } catch {
    res.status(500).json({ error: "Failed to record trial usage." });
  }
});

router.post("/subscription/beta-activate", requireAuth, async (req: any, res): Promise<void> => {
  const { planType } = req.body as { planType?: string };
  const allowed = ["spark", "starter", "pro"];
  if (!planType || !allowed.includes(planType)) {
    res.status(400).json({ error: "Invalid plan type" });
    return;
  }
  try {
    await db.update(usersTable)
      .set({
        subscriptionStatus: "active",
        planType,
        trialStartDate: new Date(),
        trialEndsAt: null,
      })
      .where(eq(usersTable.id, req.userId));
    res.json({ success: true, planType });
  } catch {
    res.status(500).json({ error: "Failed to activate beta plan" });
  }
});

router.post("/user/login", requireAuth, async (req: any, res): Promise<void> => {
  try {
    const { deviceId, email } = req.body as { deviceId?: string; email?: string };
    const updates: any = { lastLoginAt: new Date() };
    if (deviceId) updates.deviceId = deviceId;
    if (email) updates.email = email;

    await db.update(usersTable).set(updates).where(eq(usersTable.id, req.userId));
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "Failed to update login info." });
  }
});

router.post("/subscription/activate-beta", requireAuth, async (req: any, res): Promise<void> => {
  const { planType } = req.body as { planType?: "starter" | "pro" };
  const effectivePlan: "starter" | "pro" = planType === "pro" ? "pro" : "starter";

  const farFuture = new Date(Date.now() + 10 * 365 * 24 * 60 * 60 * 1000);

  await getOrCreateUser(req.userId);

  await db.update(usersTable)
    .set({
      subscriptionStatus: "active",
      planType: effectivePlan,
      trialStartDate: new Date(),
      trialEndsAt: farFuture,
      razorpaySubscriptionId: null,
    })
    .where(eq(usersTable.id, req.userId));

  const planLabel = effectivePlan === "pro" ? "Infinity" : "Creator";
  res.json({
    success: true,
    planType: effectivePlan,
    message: `${planLabel} plan activated — enjoy beta access!`,
  });
});

router.post("/subscription/webhook", async (req: any, res): Promise<void> => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (webhookSecret) {
    const signature = req.headers["x-razorpay-signature"];
    const expectedSig = crypto
      .createHmac("sha256", webhookSecret)
      .update(JSON.stringify(req.body))
      .digest("hex");
    if (signature !== expectedSig) {
      res.status(400).json({ error: "Invalid webhook signature" });
      return;
    }
  }

  const event = req.body;
  const subscriptionId = event?.payload?.subscription?.entity?.id;

  if (!subscriptionId) { res.json({ received: true }); return; }

  const statusMap: Record<string, string> = {
    "subscription.activated": "active",
    "subscription.charged": "active",
    "subscription.halted": "past_due",
    "subscription.cancelled": "canceled",
    "subscription.expired": "canceled",
  };

  const newStatus = statusMap[event.event];
  if (newStatus) {
    const updates: any = { subscriptionStatus: newStatus };
    if (newStatus === "canceled") updates.planType = "free";
    const updatedUsers = await db.update(usersTable)
      .set(updates)
      .where(eq(usersTable.razorpaySubscriptionId, subscriptionId))
      .returning({ id: usersTable.id });

    if (event.event === "subscription.charged" && updatedUsers.length > 0) {
      for (const u of updatedUsers) {
        grantReferralReward(u.id).catch(err => console.error("grantReferralReward webhook error:", err));
      }
    }
  }

  res.json({ received: true });
});

export default router;
