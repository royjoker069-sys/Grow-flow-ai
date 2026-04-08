import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import crypto from "crypto";

const router: IRouter = Router();

const requireAuth = (req: any, res: any, next: any) => {
  const auth = getAuth(req);
  const userId = auth?.sessionClaims?.userId || auth?.userId;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  req.userId = userId;
  next();
};

function getRazorpay() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;
  const Razorpay = require("razorpay");
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

const ALLOWED_TIP_AMOUNTS = [4900, 9900] as const;
const TIP_LABELS: Record<number, string> = {
  4900: "Quick Coffee · ₹49",
  9900: "Big Coffee · ₹99",
};

router.post("/payment/tip/create", requireAuth, async (req: any, res): Promise<void> => {
  const razorpay = getRazorpay();
  if (!razorpay) {
    res.status(503).json({ error: "Payment gateway not configured." });
    return;
  }

  const { amount } = req.body as { amount: number };
  if (!ALLOWED_TIP_AMOUNTS.includes(amount as any)) {
    res.status(400).json({ error: "Invalid tip amount. Must be 4900 or 9900 (in paise)." });
    return;
  }

  try {
    const receipt = `tip_${req.userId.slice(0, 10)}_${Date.now()}`;
    const order = await razorpay.orders.create({
      amount,
      currency: "INR",
      receipt,
      notes: {
        userId: req.userId,
        type: "support_tip",
        label: TIP_LABELS[amount] ?? "Coffee tip",
      },
    });

    res.json({
      orderId: order.id,
      keyId: process.env.RAZORPAY_KEY_ID,
      amount,
      currency: "INR",
      label: TIP_LABELS[amount] ?? "Coffee",
    });
  } catch (err: any) {
    console.error("Tip order create error:", err);
    res.status(500).json({ error: err?.message || "Failed to create payment order" });
  }
});

router.post("/payment/tip/verify", requireAuth, async (req: any, res): Promise<void> => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, amount } = req.body;

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    res.status(400).json({ error: "Missing payment verification fields" });
    return;
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    res.status(503).json({ error: "Payment gateway not configured" });
    return;
  }

  const expectedSig = crypto
    .createHmac("sha256", keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  if (expectedSig !== razorpay_signature) {
    res.status(400).json({ error: "Invalid payment signature" });
    return;
  }

  const label = amount ? (TIP_LABELS[Number(amount)] ?? "Coffee tip") : "Coffee tip";

  res.json({
    success: true,
    message: `Thank you so much! Your ${label} means the world to us. ☕`,
    paymentId: razorpay_payment_id,
  });
});

export default router;
