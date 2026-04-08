import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { eq, desc, count, sql, and, gte } from "drizzle-orm";
import { db, contentGenerationsTable, usersTable } from "@workspace/db";
import {
  GenerateContentBody,
  GenerateVariationsBody,
  GetContentHistoryQueryParams,
  GetHistoryItemParams,
  DeleteHistoryItemParams,
  GenerateContentResponse,
  GenerateVariationsResponse,
  GetContentHistoryResponse,
  GetHistoryItemResponse,
  DeleteHistoryItemResponse,
  GetContentStatsResponse,
} from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";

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

async function generateContentWithAI(idea: string, contentType: string, tone: string, niche: string = "General") {
  const contentTypeInstructions: Record<string, string> = {
    Educational: "FORMAT — Educational/Framework: Teach through a specific process, numbered revelation, or system. Position the author as someone who learned this through direct experience, not theory. Make each step actionable.",
    Story: "FORMAT — Story/Experience: Use a tight narrative arc: establish the situation → introduce the tension or mistake → deliver the transformation or insight. Be specific about what happened, when, and what changed.",
    Viral: "FORMAT — Viral/Controversial: Open with the most provocative, counterintuitive, or surprising angle. Back bold claims with specific evidence. The goal is to make people uncomfortable enough to engage.",
  };

  const toneInstructions: Record<string, string> = {
    Casual: "VOICE — Casual: Write like a knowledgeable friend excitedly sharing a discovery. Contractions, natural rhythm, occasional light humor. Warm but direct. Never preachy.",
    Professional: "VOICE — Professional: Expert sharing hard-won insight. Precise language, evidence-based claims. Confident without arrogance. Authority through specificity.",
    Aggressive: "VOICE — Aggressive: No fluff. Call out bad conventional wisdom directly. Short sentences that hit hard. Bold claims backed by conviction. Challenge the reader.",
  };

  const nicheAdaptation: Record<string, string> = {
    Fitness: "NICHE — Fitness: Use body transformation language, specific metrics (body fat %, lift numbers, rep counts), discipline/consistency tension, the gap between what people try vs what actually works. Reference training culture authentically.",
    Finance: "NICHE — Finance: Use wealth-building language with specific numbers ($X in Y months), compounding math, opportunity cost framing, FOMO of inaction. Contrast what most people do with what the financially literate do.",
    Tech: "NICHE — Tech: Use leverage/efficiency language, specific tools and time savings (e.g., '3 hours → 20 minutes'), automation, developer culture references. Speak to builders who hate wasted time.",
    Motivation: "NICHE — Motivation: Use identity-shift language ('who you're becoming'), specific mindset contrasts, the gap between current self and potential self. Avoid hollow inspiration — ground it in psychological truth.",
    Business: "NICHE — Business: Use systems, scale, and ROI language. Speak to operators and founders. Reference real metrics, delegation, leverage. 'I used to grind. Now my team does this while I...'",
    Lifestyle: "NICHE — Lifestyle: Use freedom, experience, and design language. Contrast living by default vs design. Aspirational but grounded. Specific experiences over abstract concepts.",
    General: "",
  };

  const systemPrompt = `You are an elite social media strategist and viral copywriter. You have built audiences of millions across every major platform. Your content outperforms because it combines deep psychological insight with platform-native execution.

=== PRE-WRITING ANALYSIS ===
Before writing, identify:
- TARGET AUDIENCE: Exactly who is this for? Their specific desire or frustration?
- CORE TENSION: What makes this topic emotionally charged or worth engaging with?
- CONTENT PATTERN: Which fits best?
  → "Do This Not That" (contrast wrong vs right approach)
  → "Stop This Mistake" (expose a common error, give the fix)
  → "The Truth About X" (reveal counterintuitive insight)
  → "X vs Y" (compare with a clear winner and reasoning)
  → "Story Arc" (situation → conflict → transformation)
  → "Step-by-Step Framework" (numbered, actionable)
  → "Specific Result Breakdown" (how I/they achieved X)

=== PSYCHOLOGICAL TRIGGERS — USE ONE PER PLATFORM ===
- CURIOSITY GAP: "The one thing [audience] never realizes about [topic]..."
- FEAR OF MISSING OUT: "While you [do X], others already [doing Y]..."
- IDENTITY SIGNAL: "People who [understand X] know this. Most don't."
- PATTERN INTERRUPT: Start with the opposite of what they expect
- CONTROVERSY: Contrarian take with real substance behind it
- SOCIAL PROOF + SPECIFICITY: "[Time/effort] → [specific result]. Here's exactly how."
- RELATABILITY: Name their exact situation before offering the insight

=== PLATFORM-SPECIFIC RULES ===
INSTAGRAM: Visual, emotional, punchy hook. Short paragraphs. Build curiosity progressively. CTA feels natural (save, share, comment). 15 hashtags mixing niche/mid/broad.
YOUTUBE SHORTS: First 5 words must create an irresistible open loop. Conversational, spoken-word rhythm. 45-60 seconds of content. [INTRO][MAIN CONTENT][CTA] markers.
TWITTER/X: Tweet 1 is a standalone viral statement — contrarian or surprising. Each tweet independently valuable. No "1/" labels. Max 240 chars each. Intellectual, sharp, zero fluff.
LINKEDIN: Bold professional insight opens. Line break after every 1-2 sentences. Personal experience or case study. Thought leadership through vulnerability. Question CTA invites professional dialogue.

=== QUALITY RULES — NEVER BREAK ===
✗ NEVER use: "consistency is key", "believe in yourself", "game-changer", "life-changing", "hustle hard", "success mindset"
✗ NEVER start hooks with "Are you...", "Have you ever...", "In today's world..."
✗ NEVER be vague — every claim needs a specific detail, number, or scenario
✓ ALWAYS write the hook for ONE specific person's exact situation
✓ ALWAYS give a concrete, immediately actionable takeaway
✓ ALWAYS sound like a real expert, never a content template`;

  const userPrompt = `${contentTypeInstructions[contentType] || ""}
${toneInstructions[tone] || ""}
${nicheAdaptation[niche] || ""}

TOPIC: "${idea}"

Return ONLY this exact JSON (no markdown, no code blocks, no explanation):
{
  "instagram": {
    "hook": "2-3 sentences. Specific, emotionally charged, creates a gap they must fill by reading more. Avoid generic openers.",
    "caption": "4-6 short paragraphs, max 2 sentences each. Progressive build — each paragraph makes the next one essential. No hashtags.",
    "cta": "One natural, specific action. Not 'like and follow'. Examples: 'Save this post — you'll need it later.' / 'Tag the person doing this wrong.' / 'Comment your take below.'",
    "hashtags": "#specifictag1 #specifictag2 #nichetag3 #nichetag4 #nichetag5 #midtag1 #midtag2 #midtag3 #midtag4 #midtag5 #broadtag1 #broadtag2 #broadtag3 #broadtag4 #broadtag5"
  },
  "youtube": {
    "hook": "Exact opening words (max 8 words). Creates immediate open loop. Examples: 'I stopped doing this — my results tripled.' / 'Nobody tells you this part about X.'",
    "title": "Under 55 chars. Curiosity-driven + keyword. No sensationalism.",
    "script": "[INTRO]\\n[Hook — word for word what to say. 1-2 sentences.]\\n[One line of quick context or credibility.]\\n\\n[MAIN CONTENT]\\n[5-7 punchy sentences, each a standalone insight. Natural speech. No lists — this is spoken.]\\n\\n[CTA]\\n[Specific action + reason to do it now. 1-2 sentences.]"
  },
  "twitter": {
    "tweets": [
      "Standalone viral opener. Bold claim or counterintuitive truth. Makes people stop and re-read. No setup.",
      "The context that makes tweet 1 land harder. 1-2 sentences.",
      "The key insight or turning point. What most people miss about this.",
      "Concrete evidence, specific example, or personal data point that proves the claim.",
      "The practical implication. What the reader should do differently starting today.",
      "The counterargument most skeptics raise — addressed and dismantled in 1-2 sentences.",
      "Memorable one-liner takeaway. + CTA: follow for more / share this / reply with your situation."
    ]
  },
  "linkedin": {
    "headline": "First line only. Bold professional truth. No 'I'm excited to share' or 'I've been thinking about'. Just the insight.",
    "post": "One short paragraph of personal context or experience (2 sentences max).\\n\\nThe specific lesson extracted from that experience.\\n\\nWhy 90% of professionals get this wrong.\\n\\nThe exact approach that works instead — concrete and implementable.\\n\\nWhat changed when this was applied (metric or observable outcome).",
    "cta": "Specific question that invites professionals to share their experience or perspective. Make it feel like starting a valuable conversation.",
    "hashtags": "#professionaltag1 #industrytag2 #topictag3 #audiencetag4 #broadtag5"
  }
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 8192,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  });

  const rawContent = response.choices[0]?.message?.content ?? "{}";

  let parsed;
  try {
    parsed = JSON.parse(rawContent);
  } catch {
    const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      parsed = JSON.parse(jsonMatch[0]);
    } else {
      throw new Error("Failed to parse AI response as JSON");
    }
  }

  return parsed;
}

router.post("/content/generate", requireAuth, async (req: any, res): Promise<void> => {
  const parsed = GenerateContentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId));
  if (!user) {
    await db.insert(usersTable).values({ id: req.userId }).onConflictDoNothing();
  }

  const [genCount] = await db
    .select({ count: count() })
    .from(contentGenerationsTable)
    .where(eq(contentGenerationsTable.userId, req.userId));
  const generationsUsed = Number(genCount?.count ?? 0);

  const now = new Date();
  let monthStart: Date;
  if ((user?.subscriptionStatus === "active" || user?.subscriptionStatus === "trial") && user?.trialStartDate) {
    const subStart = new Date(user.trialStartDate);
    const msIn30Days = 30 * 24 * 60 * 60 * 1000;
    const msSinceStart = now.getTime() - subStart.getTime();
    const cycleNumber = Math.floor(msSinceStart / msIn30Days);
    monthStart = new Date(subStart.getTime() + cycleNumber * msIn30Days);
  } else {
    monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  }
  const [monthlyGenCountRow] = await db
    .select({ count: count() })
    .from(contentGenerationsTable)
    .where(and(eq(contentGenerationsTable.userId, req.userId), gte(contentGenerationsTable.createdAt, monthStart)));
  const monthlyGenerationsUsed = Number(monthlyGenCountRow?.count ?? 0);

  const status = user?.subscriptionStatus ?? "free";
  let canGenerate = false;
  if (status === "active") {
    const planType = user?.planType ?? "free";
    if (planType === "spark") {
      canGenerate = monthlyGenerationsUsed < 15;
    } else if (planType === "starter") {
      canGenerate = monthlyGenerationsUsed < 50;
    } else {
      canGenerate = true;
    }
  } else if (status === "trial" && user?.trialEndsAt && new Date(user.trialEndsAt) > now) {
    const planType = user?.planType ?? "starter";
    canGenerate = planType === "starter" ? monthlyGenerationsUsed < 50 : true;
  } else if (status === "free" || !user) {
    canGenerate = generationsUsed < 3;
  }

  if (!canGenerate) {
    res.status(402).json({
      error: "upgrade_required",
      message: status === "trial"
        ? "Your trial has expired. Subscribe to continue generating."
        : status === "active" && user?.planType === "spark" && monthlyGenerationsUsed >= 15
          ? "You've reached your 15 generations/month limit on the Spark plan. Upgrade to Creator for 50 generations."
          : status === "active" && user?.planType === "starter" && monthlyGenerationsUsed >= 50
            ? "You've reached your 50 generations/month limit. Upgrade to Infinity for unlimited access."
            : "You've used your 3 free generations. Upgrade to continue.",
      plan: status,
      generationsUsed,
    });
    return;
  }

  const { idea, contentType, tone } = parsed.data;
  const niche = typeof req.body.niche === "string" ? req.body.niche : "General";

  let content: any;
  try {
    content = await generateContentWithAI(idea, contentType, tone, niche);
  } catch (err: any) {
    res.status(503).json({ error: "AI is temporarily unavailable. Please try again in a moment." });
    return;
  }

  try {
    const [generation] = await db
      .insert(contentGenerationsTable)
      .values({
        userId: req.userId,
        idea,
        contentType,
        tone,
        content,
      })
      .returning();

    res.json(GenerateContentResponse.parse({
      ...generation,
      createdAt: generation.createdAt.toISOString(),
    }));
  } catch (err: any) {
    res.status(500).json({ error: "Failed to save generation. Please try again." });
  }
});

router.post("/content/variations", requireAuth, async (req: any, res): Promise<void> => {
  const parsed = GenerateVariationsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { idea, contentType, tone } = parsed.data;

  const variationPrompt = `Create a COMPLETELY DIFFERENT angle on this idea: "${idea}". Different hook style, different structure, different perspective. Surprise me.`;

  let content: any;
  try {
    content = await generateContentWithAI(variationPrompt, contentType, tone);
  } catch (err: any) {
    res.status(503).json({ error: "AI is temporarily unavailable. Please try again in a moment." });
    return;
  }

  try {
    const [generation] = await db
      .insert(contentGenerationsTable)
      .values({
        userId: req.userId,
        idea,
        contentType,
        tone,
        content,
      })
      .returning();

    res.json(GenerateVariationsResponse.parse({
      ...generation,
      createdAt: generation.createdAt.toISOString(),
    }));
  } catch (err: any) {
    res.status(500).json({ error: "Failed to save variation. Please try again." });
  }
});

router.get("/content/history", requireAuth, async (req: any, res): Promise<void> => {
  const params = GetContentHistoryQueryParams.safeParse(req.query);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const limit = params.data.limit ?? 20;
  const offset = params.data.offset ?? 0;

  const [items, totalResult] = await Promise.all([
    db
      .select()
      .from(contentGenerationsTable)
      .where(eq(contentGenerationsTable.userId, req.userId))
      .orderBy(desc(contentGenerationsTable.createdAt))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: count() })
      .from(contentGenerationsTable)
      .where(eq(contentGenerationsTable.userId, req.userId)),
  ]);

  res.json(GetContentHistoryResponse.parse({
    items: items.map((item) => ({
      ...item,
      createdAt: item.createdAt.toISOString(),
    })),
    total: totalResult[0]?.count ?? 0,
  }));
});

router.get("/content/stats", requireAuth, async (req: any, res): Promise<void> => {
  const [totals, topContentTypeRows, topToneRows] = await Promise.all([
    db
      .select({
        total: count(),
        thisWeek: sql<number>`COUNT(*) FILTER (WHERE ${contentGenerationsTable.createdAt} >= NOW() - INTERVAL '7 days')`,
      })
      .from(contentGenerationsTable)
      .where(eq(contentGenerationsTable.userId, req.userId)),

    db
      .select({ contentType: contentGenerationsTable.contentType, cnt: count() })
      .from(contentGenerationsTable)
      .where(eq(contentGenerationsTable.userId, req.userId))
      .groupBy(contentGenerationsTable.contentType)
      .orderBy(desc(count()))
      .limit(1),

    db
      .select({ tone: contentGenerationsTable.tone, cnt: count() })
      .from(contentGenerationsTable)
      .where(eq(contentGenerationsTable.userId, req.userId))
      .groupBy(contentGenerationsTable.tone)
      .orderBy(desc(count()))
      .limit(1),
  ]);

  const totalGenerations = Number(totals[0]?.total ?? 0);
  const thisWeek = Number(totals[0]?.thisWeek ?? 0);
  const topContentType = topContentTypeRows[0]?.contentType ?? "Educational";
  const topTone = topToneRows[0]?.tone ?? "Casual";

  res.json(GetContentStatsResponse.parse({
    totalGenerations,
    thisWeek,
    topContentType,
    topTone,
    platformBreakdown: {
      instagram: totalGenerations,
      youtube: totalGenerations,
      twitter: totalGenerations,
      linkedin: totalGenerations,
    },
  }));
});

router.get("/content/history/:id", requireAuth, async (req: any, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetHistoryItemParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [item] = await db
    .select()
    .from(contentGenerationsTable)
    .where(eq(contentGenerationsTable.id, params.data.id));

  if (!item || item.userId !== req.userId) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  res.json(GetHistoryItemResponse.parse({
    ...item,
    createdAt: item.createdAt.toISOString(),
  }));
});

router.delete("/content/history/:id", requireAuth, async (req: any, res): Promise<void> => {
  const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteHistoryItemParams.safeParse({ id: parseInt(rawId, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(contentGenerationsTable)
    .where(eq(contentGenerationsTable.id, params.data.id))
    .returning();

  if (!deleted || deleted.userId !== req.userId) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  res.json(DeleteHistoryItemResponse.parse({ success: true }));
});

export default router;
