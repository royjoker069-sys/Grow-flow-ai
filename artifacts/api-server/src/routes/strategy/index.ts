import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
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

const DAY_LABELS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

router.post("/strategy/generate", requireAuth, async (req: any, res): Promise<void> => {
  const { niche = "General", goal = "grow my audience and establish authority" } = req.body;

  const systemPrompt = `You are a senior content strategist who creates 7-day execution plans for ${niche} creators. Your strategies are used by creators who have grown from 0 to 100K+ followers.

You understand:
- The psychology of content sequencing (how to build momentum across a week)
- Platform-specific best practices (what works on Instagram vs Twitter vs LinkedIn vs YouTube Shorts)
- Content mix theory (balancing Educational / Story / Viral for optimal algorithm performance)
- How to build a weekly narrative that makes the audience feel progress

STRATEGY PRINCIPLES:
1. Monday: Start strong — high-value educational content that establishes authority
2. Tuesday: Go personal — story or experience-based content builds connection
3. Wednesday: Mid-week viral attempt — controversial or counterintuitive take
4. Thursday: Practical value — step-by-step or framework content
5. Friday: Engagement driver — question, poll, or community content
6. Saturday: Repurpose/Insight — share a surprising stat, quote, or insight
7. Sunday: Reflection/Motivation — sets up the next week, builds anticipation

The plan should feel like a STORY ARC across the week, not 7 disconnected posts.`;

  const userPrompt = `Create a 7-day content strategy for a ${niche} creator whose goal is: ${goal}

The 7 days are: ${DAY_LABELS.join(", ")}

For each day provide:
- day: number (1-7)
- dayLabel: the day name (Monday through Sunday)
- platform: primary platform to post on (Instagram / YouTube Shorts / Twitter / LinkedIn)
- contentType: Educational / Story / Viral
- topic: the specific content topic (concrete, not vague)
- angle: the unique angle or framing for this specific topic
- hook: the exact suggested first line/hook for this piece of content
- reasoning: why this content type and topic on this day (reference the weekly arc strategy)

The week should feel cohesive — each day building on the momentum of the previous. The topics should relate to each other thematically while each being independently valuable.

Return ONLY this exact JSON (no markdown, no code blocks):
{
  "plan": [
    {
      "day": 1,
      "dayLabel": "Monday",
      "platform": "LinkedIn",
      "contentType": "Educational",
      "topic": "specific topic here",
      "angle": "specific angle here",
      "hook": "exact hook line here",
      "reasoning": "why this works on day 1 of the week"
    }
  ]
}`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 4000,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });

    const rawContent = response.choices[0]?.message?.content ?? "{}";

    let parsed: any;
    try {
      parsed = JSON.parse(rawContent);
    } catch {
      const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
      parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : { plan: [] };
    }

    res.json({ plan: parsed.plan ?? [] });
  } catch (err: any) {
    console.error("Strategy generation error:", err);
    res.status(500).json({ error: "Failed to generate strategy" });
  }
});

export default router;
