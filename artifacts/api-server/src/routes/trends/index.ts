import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { requireAuth, requirePlanOrTrial, consumeToolTrial } from "../../middlewares/planMiddleware";

const router: IRouter = Router();

const nicheContextMap: Record<string, string> = {
  Fitness: "fitness, workout routines, nutrition, body transformation, training, health optimization, gym culture",
  Finance: "personal finance, investing, wealth building, money management, financial independence, passive income",
  Tech: "technology trends, software tools, AI, automation, productivity, startups, developer culture",
  Motivation: "mindset, personal development, habits, productivity, psychology, self-improvement, success principles",
  Business: "entrepreneurship, marketing, sales, leadership, startups, scaling, operations, brand building",
  Lifestyle: "life design, travel, relationships, creativity, minimalism, wellness, daily habits",
  Fashion: "fashion trends, styling, outfits, aesthetics, personal style, streetwear, luxury",
  Food: "food content, recipes, restaurants, cooking techniques, food culture, nutrition, food business",
  Parenting: "parenting tips, child development, family life, education, mom/dad creator content",
  Education: "online learning, skill development, courses, knowledge sharing, teaching, edtech",
  General: "content creation, personal brand, social media growth, creator economy",
};

router.post("/trends/generate", requireAuth, requirePlanOrTrial("trends"), async (req: any, res): Promise<void> => {
  const { niche = "General" } = req.body as { niche?: string };

  const nicheContext = nicheContextMap[niche] || nicheContextMap["General"];

  const systemPrompt = `You are a world-class social media trend analyst and content strategist with deep knowledge of what's going viral RIGHT NOW across Instagram, TikTok, YouTube Shorts, Twitter, and LinkedIn.

You understand:
- The psychology behind trending content (why people stop scrolling, share, and engage)
- Platform algorithm patterns and what content types get pushed
- Emerging conversations, debates, and cultural moments in each niche
- The difference between evergreen content and trend-driven spikes

NICHE: ${niche}
CONTEXT: ${nicheContext}

Your trending ideas must be:
- CURRENT: Based on real content patterns that are exploding right now (not 2020 ideas)
- SPECIFIC: Each idea targets a precise pain point, desire, or cultural moment
- STRATEGIC: Each uses a format the algorithm rewards (curiosity, controversy, usefulness, identity)
- ACTIONABLE: A creator can execute this TODAY

NEVER output generic ideas like "share your journey" or "tips for beginners". Those are dead ideas.`;

  const userPrompt = `Generate 8 trending content ideas for a ${niche} creator that would perform exceptionally well RIGHT NOW.

For each idea, return a JSON object with:
- "title": The exact content title/topic (specific, scroll-stopping, max 12 words)
- "hook": The opening line a creator would use (the first sentence that stops someone scrolling, creates immediate tension or curiosity)
- "angle": The unique content angle or format (e.g., "Debunk the myth that...", "Behind the scenes of...", "The math nobody shows you on...")
- "whyItWorks": 2 sentences explaining the psychological/algorithmic reason this performs well right now
- "trendScore": A number 1-100 representing how hot this trend is currently (80+ = very hot)
- "platform": The primary platform where this would perform best ("Instagram" | "YouTube" | "Twitter" | "LinkedIn" | "All")

Return ONLY a valid JSON array of 8 objects. No markdown, no explanation, just the JSON array.`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.85,
      max_tokens: 2500,
    });

    const raw = completion.choices[0]?.message?.content?.trim() ?? "[]";

    let trends: any[] = [];
    try {
      const cleaned = raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "").trim();
      trends = JSON.parse(cleaned);
    } catch {
      res.status(500).json({ error: "Failed to parse trend ideas" });
      return;
    }

    if (!Array.isArray(trends)) {
      res.status(500).json({ error: "Invalid trend data format" });
      return;
    }

    if (req.trialMode) await consumeToolTrial(req.userId, "trends");
    res.json({ trends, niche });
  } catch (err) {
    console.error("Trends generate error:", err);
    res.status(500).json({ error: "Failed to generate trending ideas" });
  }
});

router.post("/content/analyze", requireAuth, requirePlanOrTrial("content_analyze"), async (req: any, res): Promise<void> => {
  const { idea, contentType = "Educational", niche = "General", platforms } = req.body as {
    idea: string;
    contentType?: string;
    niche?: string;
    platforms?: Record<string, string>;
  };

  if (!idea) {
    res.status(400).json({ error: "Missing idea" });
    return;
  }

  const contentSample = platforms
    ? Object.values(platforms).filter(Boolean).slice(0, 2).join("\n\n---\n\n").slice(0, 800)
    : "";

  const systemPrompt = `You are a viral content analyst with deep expertise in social media psychology, platform algorithms, and content performance. You analyze content and explain exactly why it will (or won't) perform well.

Your analysis is based on:
- Real psychological triggers (what makes humans stop, engage, and share)
- Platform algorithm signals (what each platform rewards)
- Audience psychology for the specific niche
- Content structure and hook effectiveness`;

  const userPrompt = `Analyze this content for performance potential:

IDEA: "${idea}"
CONTENT TYPE: ${contentType}
NICHE: ${niche}
${contentSample ? `\nSAMPLE CONTENT:\n${contentSample}` : ""}

Provide a JSON object with:
- "viralityScore": Overall virality potential (1-100, be realistic — most content scores 50-85, reserve 90+ for truly exceptional content)
- "hookStrength": How strong the opening hook is (1-100)
- "engagementPotential": Likely engagement rate relative to average (1-100)
- "shareability": How likely people are to share this (1-100)
- "emotionalTrigger": The primary emotion this content activates (1-2 sentences, specific)
- "curiosityGap": How it creates or satisfies a curiosity gap (1-2 sentences, specific)
- "targetAudienceReaction": How the target audience will react and why (1-2 sentences, specific)
- "improvementTip": One specific way to make this content perform even better (1 sentence, actionable)

Return ONLY valid JSON. No markdown, no explanation.`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.4,
      max_tokens: 600,
    });

    const raw = completion.choices[0]?.message?.content?.trim() ?? "{}";

    let analysis: any = {};
    try {
      const cleaned = raw.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/```\s*$/i, "").trim();
      analysis = JSON.parse(cleaned);
    } catch {
      res.status(500).json({ error: "Failed to parse content analysis" });
      return;
    }

    if (req.trialMode) await consumeToolTrial(req.userId, "content_analyze");
    res.json(analysis);
  } catch (err) {
    console.error("Content analyze error:", err);
    res.status(500).json({ error: "Failed to analyze content" });
  }
});

export default router;
