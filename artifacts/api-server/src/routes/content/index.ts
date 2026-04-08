import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { eq, desc, count, sql } from "drizzle-orm";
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

async function generateContentWithAI(idea: string, contentType: string, tone: string) {
  const systemPrompt = `You are a world-class social media strategist and copywriter who creates viral, platform-native content. You deeply understand each platform's algorithm, culture, and best practices.

Content Type context:
- Educational: teach something valuable, use numbered lists, clear takeaways
- Story: narrative arc, personal experience, emotional resonance, vulnerability
- Viral: controversy, counterintuitive insight, strong opinion, pattern interrupt

Tone context:
- Casual: conversational, relatable, use contractions, feel like a friend
- Professional: authoritative, data-driven, polished, thought leadership
- Aggressive: bold claims, punchy sentences, no fluff, call out the status quo

Rules:
- Every piece MUST have a scroll-stopping hook in the first line
- Every piece MUST have a clear CTA (call to action)
- Hashtags should mix niche (5), mid-range (5), and broad (5) tags
- YouTube scripts use clear [INTRO] [MAIN] [CTA] section markers
- Twitter threads tell a complete story across all tweets
- LinkedIn posts use short paragraphs (1-2 sentences max per paragraph) with line breaks
- Always respond with ONLY valid JSON, no markdown, no code blocks`;

  const userPrompt = `Create high-converting, viral-optimized content for: "${idea}"

Return ONLY this exact JSON (no markdown, no code blocks, no explanation):
{
  "instagram": {
    "hook": "First 1-2 sentence scroll-stopper. This alone makes people stop. Use curiosity, contrast, or a bold claim.",
    "caption": "The main caption body (2-4 sentences). Expand on the hook. Tell the story or insight. No hashtags here.",
    "cta": "Single clear call to action (save this post / drop a comment / tag someone who needs this / share with a friend)",
    "hashtags": "#niche1 #niche2 #niche3 #niche4 #niche5 #mid1 #mid2 #mid3 #mid4 #mid5 #broad1 #broad2 #broad3 #broad4 #broad5"
  },
  "youtube": {
    "hook": "The exact words to say in the first 3 seconds. Ultra punchy. Max 12 words. Must create an open loop.",
    "title": "YouTube Short title (under 60 chars, keyword-rich, curiosity-driven)",
    "script": "[INTRO]\\nHook line + quick credibility or context (5 seconds)\\n\\n[MAIN CONTENT]\\nCore value delivery — teach, story, or insight (30-40 seconds). Use short punchy sentences. Natural spoken language.\\n\\n[CTA]\\nSpecific action to take + why right now (5-10 seconds)"
  },
  "twitter": {
    "tweets": [
      "Tweet 1: The hook. A bold statement, counterintuitive insight, or shocking stat. Max 240 chars. No thread label.",
      "Tweet 2: Context or backstory. Set up the problem or situation.",
      "Tweet 3: The turning point, key insight, or main lesson.",
      "Tweet 4: Practical application or example. Make it real.",
      "Tweet 5: Another supporting point or nuance.",
      "Tweet 6: The takeaway — the single most important thing to remember.",
      "Tweet 7: CTA tweet. Ask a question, invite a retweet, or tell them what to do next."
    ]
  },
  "linkedin": {
    "headline": "First line that stops the scroll. Bold statement, surprising stat, or strong opinion. No fluff.",
    "post": "Second paragraph — expand on the headline with context or story.\\n\\nThird paragraph — the core insight or lesson learned.\\n\\nFourth paragraph — practical takeaway or how to apply this.\\n\\nFifth paragraph — what most people get wrong about this topic.",
    "cta": "Closing question or action (What's your experience with this? / Save this for later / Share if this resonated)",
    "hashtags": "#hashtag1 #hashtag2 #hashtag3 #hashtag4 #hashtag5"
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
  const status = user?.subscriptionStatus ?? "free";
  let canGenerate = false;
  if (status === "active") {
    canGenerate = true;
  } else if (status === "trial" && user?.trialEndsAt && new Date(user.trialEndsAt) > now) {
    canGenerate = true;
  } else if ((status === "free" || !user) && generationsUsed < 1) {
    canGenerate = true;
  }

  if (!canGenerate) {
    res.status(402).json({
      error: "upgrade_required",
      message: status === "trial"
        ? "Your trial has expired. Subscribe to continue generating."
        : "You've used your 1 free generation. Upgrade to unlock unlimited access.",
      plan: status,
      generationsUsed,
    });
    return;
  }

  const { idea, contentType, tone } = parsed.data;

  const content = await generateContentWithAI(idea, contentType, tone);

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
});

router.post("/content/variations", requireAuth, async (req: any, res): Promise<void> => {
  const parsed = GenerateVariationsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { idea, contentType, tone } = parsed.data;

  const variationPrompt = `Create a COMPLETELY DIFFERENT angle on this idea: "${idea}". Different hook style, different structure, different perspective. Surprise me.`;

  const content = await generateContentWithAI(variationPrompt, contentType, tone);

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
