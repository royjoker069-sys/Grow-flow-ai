import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

const requireAuth = (req: any, res: any, next: any) => {
  const auth = getAuth(req);
  const userId = auth?.sessionClaims?.userId || auth?.userId;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  req.userId = userId;
  next();
};

function isPlanEligible(user: any, requirePro: boolean): boolean {
  const status = user.subscriptionStatus;
  const plan = user.planType;
  if (!["active", "trial"].includes(status)) return false;
  if (requirePro) return plan === "pro";
  return ["starter", "spark", "pro"].includes(plan);
}

router.post("/content/pack", requireAuth, async (req: any, res): Promise<void> => {
  const { idea, tone = "Professional", contentType = "Educational" } = req.body;

  if (!idea?.trim()) {
    res.status(400).json({ error: "Idea is required" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId));
  if (!user) { res.status(404).json({ error: "User not found" }); return; }

  const isPro = user.subscriptionStatus === "active" && user.planType === "pro";
  const isCreator = ["active", "trial"].includes(user.subscriptionStatus) && ["starter", "spark", "pro"].includes(user.planType);

  if (!isCreator) {
    res.status(402).json({
      error: "upgrade_required",
      message: "Multi-Content Pack is available on Creator plan and above.",
      requiredPlan: "starter",
    });
    return;
  }

  const platformsToGenerate = isPro
    ? ["instagram", "reel", "carousel", "twitter", "linkedin"]
    : ["instagram", "twitter"];

  const systemPrompt = `You are a multi-platform content strategist. For a SINGLE IDEA, you create completely different content pieces optimized for each platform's unique algorithm, audience behavior, and format requirements.

IDEA: "${idea}"
TONE: ${tone}
CONTENT TYPE: ${contentType}

PLATFORM MASTERY RULES:
- Instagram Caption: 150-200 chars hook + 3 paragraphs + 5-8 hashtags. First line MUST be scroll-stopping. Emojis enhance, not replace.
- Instagram Reel Script: 30-60 second spoken script. Hook (0-3s), value delivery (3-55s), CTA (last 5s). Conversational, punchy, no filler.
- Carousel (5 slides): Slide 1 = bold hook/claim. Slides 2-4 = value/proof. Slide 5 = CTA + save prompt. Each slide = 10-15 words max.
- Twitter Thread: 5-7 tweets. Tweet 1 = controversial or surprising hook. Tweets 2-6 = one point each. Last tweet = summary + CTA. Each tweet under 240 chars.
- LinkedIn Post: Story structure. 3-5 short paragraphs. Professional insight. No hollow phrases. Ends with thoughtful question or CTA.

${!isPro ? "Generate ONLY Instagram Caption and Twitter Thread for Creator plan." : "Generate ALL 5 formats for Infinity plan."}

Return ONLY valid JSON with this structure:
{
  "instagram": { "caption": "..." },
  ${isPro ? `"reel": { "script": "..." },
  "carousel": { "slides": ["slide1 text", "slide2 text", "slide3 text", "slide4 text", "slide5 text"] },` : ""}
  "twitter": { "thread": ["tweet1", "tweet2", "tweet3", "tweet4", "tweet5"] },
  ${isPro ? `"linkedin": { "post": "..." },` : ""}
  "idea": "${idea}",
  "isPro": ${isPro}
}`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `Generate multi-platform content pack for: "${idea}". Tone: ${tone}. Type: ${contentType}.` },
      ],
      response_format: { type: "json_object" },
      temperature: 0.8,
      max_tokens: isPro ? 4000 : 1500,
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(raw);
    res.json({ ...parsed, isPro, isCreator });
  } catch (err: any) {
    console.error("Content pack error:", err);
    res.status(500).json({ error: err?.message || "Failed to generate content pack" });
  }
});

export default router;
