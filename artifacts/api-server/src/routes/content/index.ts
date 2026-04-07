import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { eq, desc, count, sql } from "drizzle-orm";
import { db, contentGenerationsTable } from "@workspace/db";
import {
  GenerateContentBody,
  GenerateVariationsBody,
  GetContentHistoryQueryParams,
  GetHistoryItemParams,
  DeleteHistoryItemParams,
  GenerateContentResponse,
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
  const systemPrompt = `You are an expert social media content creator. Generate platform-optimized content based on the user's idea.
Content Type: ${contentType} (Educational = informative/teaches something, Story = narrative/personal, Viral = attention-grabbing/shareable)
Tone: ${tone} (Casual = conversational/relaxed, Professional = formal/business-focused, Aggressive = bold/provocative/direct)

Always respond with valid JSON only, no markdown, no explanation. Follow the exact format requested.`;

  const userPrompt = `Create multi-platform content for this idea: "${idea}"

Return ONLY this JSON structure (no markdown, no code blocks):
{
  "instagram": {
    "caption": "engaging Instagram caption (150-300 chars, storytelling, hooks at start)",
    "hashtags": "#hashtag1 #hashtag2 #hashtag3 (10-15 relevant hashtags)"
  },
  "youtube": {
    "hook": "powerful opening hook sentence for YouTube Shorts (max 15 words, must stop scroll)",
    "script": "full 45-60 second YouTube Shorts script with clear structure and CTA at end"
  },
  "twitter": {
    "tweets": [
      "Tweet 1 of 5 - Opening hook that grabs attention",
      "Tweet 2 of 5 - Main point or story development",
      "Tweet 3 of 5 - Key insight or turning point",
      "Tweet 4 of 5 - Supporting evidence or example",
      "Tweet 5 of 5 - Powerful conclusion + CTA"
    ]
  },
  "linkedin": {
    "post": "professional LinkedIn post (200-400 chars), starts with hook line, has proper paragraphs, ends with question or CTA"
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

  const variationPrompt = `Create a DIFFERENT variation of content for this idea: "${idea}". Make it distinctly different from what might have been generated before — different angle, different hook, different structure.`;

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
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

  const [allGenerations, thisWeekResult] = await Promise.all([
    db
      .select()
      .from(contentGenerationsTable)
      .where(eq(contentGenerationsTable.userId, req.userId)),
    db
      .select({ count: count() })
      .from(contentGenerationsTable)
      .where(
        sql`${contentGenerationsTable.userId} = ${req.userId} AND ${contentGenerationsTable.createdAt} >= ${oneWeekAgo}`
      ),
  ]);

  const totalGenerations = allGenerations.length;
  const thisWeek = thisWeekResult[0]?.count ?? 0;

  const contentTypeCounts: Record<string, number> = {};
  const toneCounts: Record<string, number> = {};

  for (const gen of allGenerations) {
    contentTypeCounts[gen.contentType] = (contentTypeCounts[gen.contentType] ?? 0) + 1;
    toneCounts[gen.tone] = (toneCounts[gen.tone] ?? 0) + 1;
  }

  const topContentType = Object.entries(contentTypeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "Educational";
  const topTone = Object.entries(toneCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "Casual";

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
