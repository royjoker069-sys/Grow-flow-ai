import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { eq, count } from "drizzle-orm";
import { db, usersTable, contentGenerationsTable } from "@workspace/db";
import crypto from "crypto";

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
  return user;
}

function computePlan(user: any, generationsUsed: number): {
  plan: string; canGenerate: boolean; trialDaysLeft: number | null;
} {
  const now = new Date();

  if (user.subscriptionStatus === "active") {
    return { plan: "active", canGenerate: true, trialDaysLeft: null };
  }

  if (user.subscriptionStatus === "trial" && user.trialEndsAt) {
    if (new Date(user.trialEndsAt) > now) {
      const msLeft = new Date(user.trialEndsAt).getTime() - now.getTime();
      const daysLeft = Math.ceil(msLeft / (1000 * 60 * 60 * 24));
      return { plan: "trial", canGenerate: true, trialDaysLeft: daysLeft };
    }
    return { plan: "blocked", canGenerate: false, trialDaysLeft: 0 };
  }

  if (user.subscriptionStatus === "past_due" || user.subscriptionStatus === "canceled" || user.subscriptionStatus === "halted") {
    return { plan: "blocked", canGenerate: false, trialDaysLeft: null };
  }

  if (generationsUsed < 1) {
    return { plan: "free", canGenerate: true, trialDaysLeft: null };
  }
  return { plan: "free", canGenerate: false, trialDaysLeft: null };
}

router.get("/subscription/status", requireAuth, async (req: any, res): Promise<void> => {
  const user = await getOrCreateUser(req.userId);
  const [genCount] = await db
    .select({ count: count() })
    .from(contentGenerationsTable)
    .where(eq(contentGenerationsTable.userId, req.userId));

  const generationsUsed = Number(genCount?.count ?? 0);
  const { plan, canGenerate, trialDaysLeft } = computePlan(user, generationsUsed);

  res.json({
    plan,
    canGenerate,
    generationsUsed,
    trialEndsAt: user.trialEndsAt?.toISOString() ?? null,
    trialDaysLeft,
    subscriptionStatus: user.subscriptionStatus,
    razorpaySubscriptionId: user.razorpaySubscriptionId,
  });
});

let cachedPlanId: string | null = null;

async function getOrCreatePlan(razorpay: any): Promise<string> {
  if (cachedPlanId) return cachedPlanId;

  const existing = await razorpay.plans.all({ count: 50 });
  const found = existing.items?.find((p: any) => p.item?.name === "Content Engine AI Pro");
  if (found) {
    cachedPlanId = found.id;
    return cachedPlanId!;
  }

  const plan = await razorpay.plans.create({
    period: "monthly",
    interval: 1,
    item: {
      name: "Content Engine AI Pro",
      amount: 29900,
      currency: "INR",
      description: "Unlimited AI content generation across all platforms",
    },
  });
  cachedPlanId = plan.id;
  return cachedPlanId!;
}

router.post("/subscription/create", requireAuth, async (req: any, res): Promise<void> => {
  const razorpay = getRazorpay();
  if (!razorpay) {
    res.status(503).json({ error: "Payment gateway not configured. Please add Razorpay keys." });
    return;
  }

  const user = await getOrCreateUser(req.userId);

  let razorpayCustomerId = user.razorpayCustomerId;
  if (!razorpayCustomerId) {
    const customer = await razorpay.customers.create({
      name: user.email ?? req.userId,
      email: user.email ?? undefined,
      notes: { userId: req.userId },
    });
    razorpayCustomerId = customer.id;
    await db.update(usersTable)
      .set({ razorpayCustomerId })
      .where(eq(usersTable.id, req.userId));
  }

  const planId = await getOrCreatePlan(razorpay);

  const trialStartDate = new Date();
  const trialEndsAt = new Date(trialStartDate.getTime() + 7 * 24 * 60 * 60 * 1000);
  const startAtUnix = Math.floor(trialEndsAt.getTime() / 1000);

  const subscription = await razorpay.subscriptions.create({
    plan_id: planId,
    customer_notify: 1,
    quantity: 1,
    total_count: 120,
    start_at: startAtUnix,
    notes: { userId: req.userId },
  });

  await db.update(usersTable)
    .set({
      razorpaySubscriptionId: subscription.id,
      subscriptionStatus: "trial",
      trialStartDate,
      trialEndsAt,
    })
    .where(eq(usersTable.id, req.userId));

  res.json({
    subscriptionId: subscription.id,
    keyId: process.env.RAZORPAY_KEY_ID,
    planName: "Content Engine AI Pro",
    amount: 29900,
    currency: "INR",
    trialEndsAt: trialEndsAt.toISOString(),
  });
});

router.post("/subscription/verify", requireAuth, async (req: any, res): Promise<void> => {
  const { razorpay_payment_id, razorpay_subscription_id, razorpay_signature } = req.body;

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

  await db.update(usersTable)
    .set({ subscriptionStatus: "trial" })
    .where(eq(usersTable.id, req.userId));

  res.json({ success: true, message: "Subscription activated. 7-day trial started." });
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
    .set({ subscriptionStatus: "canceled" })
    .where(eq(usersTable.id, req.userId));

  res.json({ success: true, message: "Subscription cancelled" });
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

  if (!subscriptionId) {
    res.json({ received: true });
    return;
  }

  const statusMap: Record<string, string> = {
    "subscription.activated": "active",
    "subscription.charged": "active",
    "subscription.halted": "past_due",
    "subscription.cancelled": "canceled",
    "subscription.expired": "canceled",
  };

  const newStatus = statusMap[event.event];
  if (newStatus) {
    await db.update(usersTable)
      .set({ subscriptionStatus: newStatus })
      .where(eq(usersTable.razorpaySubscriptionId, subscriptionId));
  }

  res.json({ received: true });
});

export default router;
