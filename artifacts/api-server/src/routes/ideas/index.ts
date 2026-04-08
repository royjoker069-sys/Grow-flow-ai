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

const CONTENT_PATTERNS = [
  "Do This Not That",
  "Stop This Mistake",
  "The Truth About X",
  "X vs Y Comparison",
  "Story Arc (Before → After)",
  "Step-by-Step Framework",
  "Specific Result Breakdown",
  "Contrarian Opinion",
  "Little-Known Secret",
  "Common Myth Debunked",
];

const nicheContextMap: Record<string, string> = {
  Fitness: "fitness, workout, nutrition, body transformation, training, health",
  Finance: "personal finance, investing, wealth building, money management, financial freedom",
  Tech: "technology, software, productivity tools, automation, coding, AI",
  Motivation: "mindset, personal development, goal setting, habits, psychology, success",
  Business: "entrepreneurship, startups, marketing, sales, leadership, operations",
  Lifestyle: "life design, travel, relationships, creativity, experiences, minimalism",
  General: "general content creation, personal brand, social media growth",
};

router.post("/ideas/generate", requireAuth, async (req: any, res): Promise<void> => {
  const { niche = "General", goal = "grow my audience" } = req.body;

  const nicheContext = nicheContextMap[niche] || nicheContextMap["General"];

  const systemPrompt = `You are an expert content strategist who generates high-performing content ideas for ${niche} creators. You know exactly what works on social media because you deeply understand:
- Human psychology and what triggers sharing behavior
- Platform algorithms and what they reward
- The difference between generic content that gets ignored and specific content that goes viral

Your ideas are:
- SPECIFIC: Each idea targets a precise pain point or desire, never a vague topic
- STRATEGIC: Each idea uses a proven content pattern that outperforms generic posts
- ACTIONABLE: Each idea can be executed immediately by a creator
- DIFFERENTIATED: No two ideas use the same approach or angle

NICHE CONTEXT: ${nicheContext}
CREATOR GOAL: ${goal}

Quality standard: If an idea could apply to literally any niche, it's too generic. Reject it and start over.`;

  const patternsList = CONTENT_PATTERNS.map((p, i) => `Idea ${i + 1}: Use the "${p}" pattern`).join("\n");

  const userPrompt = `Generate exactly 10 battle-tested content ideas for a ${niche} creator whose goal is to ${goal}.

Each idea must use a different content pattern:
${patternsList}

For each idea, provide:
- idea: The specific content topic/title (concrete, not vague)
- hook: The exact first line someone would read or hear (specific, creates immediate curiosity)
- angle: The unique perspective or framing that makes this stand out from 1000 other posts on this topic
- whyItWorks: The psychological reason this will drive engagement (1-2 sentences, name the specific mechanism)
- pattern: Which content pattern it uses (from the list above)

Return ONLY this exact JSON (no markdown, no code blocks):
{
  "ideas": [
    {
      "idea": "specific topic/title here",
      "hook": "exact first line here",
      "angle": "the unique angle here",
      "whyItWorks": "psychological reason here",
      "pattern": "pattern name here"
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
      parsed = jsonMatch ? JSON.parse(jsonMatch[0]) : { ideas: [] };
    }

    res.json({ ideas: parsed.ideas ?? [] });
  } catch (err: any) {
    console.error("Ideas generation error:", err);
    res.status(500).json({ error: "Failed to generate ideas" });
  }
});

export default router;
