import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { db, supportMessagesTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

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

router.post("/support/message", requireAuth, async (req: any, res): Promise<void> => {
  const { subject, message } = req.body;

  if (!subject || typeof subject !== "string" || subject.trim().length < 3) {
    res.status(400).json({ error: "Subject is required (min 3 characters)" });
    return;
  }
  if (!message || typeof message !== "string" || message.trim().length < 10) {
    res.status(400).json({ error: "Message is required (min 10 characters)" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId));
  const email = user?.email || req.body.email || "unknown@user.com";

  await db.insert(supportMessagesTable).values({
    userId: req.userId,
    email,
    subject: subject.trim(),
    message: message.trim(),
    status: "open",
  });

  res.json({ success: true, message: "Support message received. We'll get back to you within 24 hours at growflowaihelp@gmail.com" });
});

export default router;
