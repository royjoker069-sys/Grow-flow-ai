import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { db, betaFeedbackTable } from "@workspace/db";
import { desc } from "drizzle-orm";

const router: IRouter = Router();

const requireAuth = (req: any, res: any, next: any) => {
  const auth = getAuth(req);
  const userId = auth?.sessionClaims?.userId || auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  req.userId = userId;
  next();
};

const requireOwner = (req: any, res: any, next: any) => {
  const ownerUserId = process.env.OWNER_USER_ID;
  if (!ownerUserId) {
    res.status(403).json({ error: "Feedback review not configured" });
    return;
  }
  if (req.userId !== ownerUserId) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  next();
};

router.post("/feedback", requireAuth, async (req: any, res): Promise<void> => {
  const { rating, comment, trigger, page } = req.body;

  if (!rating || typeof rating !== "number" || rating < 1 || rating > 5) {
    res.status(400).json({ error: "Rating must be a number between 1 and 5" });
    return;
  }

  if (!trigger || typeof trigger !== "string") {
    res.status(400).json({ error: "Trigger is required" });
    return;
  }

  if (!page || typeof page !== "string") {
    res.status(400).json({ error: "Page is required" });
    return;
  }

  await db.insert(betaFeedbackTable).values({
    userId: req.userId,
    rating,
    comment: comment && typeof comment === "string" ? comment.trim() || null : null,
    trigger: trigger.trim(),
    page: page.trim(),
  });

  res.json({ success: true });
});

router.get("/feedback", requireAuth, requireOwner, async (_req: any, res): Promise<void> => {
  const rows = await db
    .select()
    .from(betaFeedbackTable)
    .orderBy(desc(betaFeedbackTable.createdAt));

  res.json({ feedback: rows });
});

export default router;
