import { Router, type IRouter } from "express";
import { ImproveCompetitorContentBody } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";
import { requireAuth, requirePlanOrTrial, consumeToolTrial } from "../../middlewares/planMiddleware";

const router: IRouter = Router();

router.post("/improve-competitor", requireAuth, requirePlanOrTrial("improve_competitor"), async (req: any, res): Promise<void> => {
  const parsed = ImproveCompetitorContentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request data." });
    return;
  }

  const { competitorContent } = parsed.data;

  const systemPrompt = `You are an elite content strategist and copywriter who specializes in analyzing and outperforming competitor content. You identify what makes content work, then rewrite it to be significantly more compelling, unique, and effective while avoiding any copying.

Your rewrites are:
- Original (never plagiarized — completely different phrasing, structure, and perspective)
- More specific (concrete details, numbers, relatable scenarios)
- Psychologically sharper (stronger emotional hooks, clearer value proposition)
- Platform-native (reads naturally for social media)

CRITICAL RULES:
✗ NEVER copy or closely paraphrase the original content
✗ NEVER use vague phrases like "game-changer" or "life-changing"
✓ ALWAYS be more specific than the original
✓ ALWAYS find a fresh angle the original missed`;

  const userPrompt = `Analyze this competitor content and create a superior version:

---
${competitorContent}
---

Return ONLY this exact JSON (no markdown, no code blocks):
{
  "improvedVersion": "A fully rewritten, superior version of the content. Must be completely original — different structure, different angle, different phrasing. 3-5 short paragraphs. More specific, more compelling, more human than the original.",
  "strongerHook": "A single opening line (1-2 sentences max) that is far more attention-grabbing than anything in the original. Use a specific number, a bold counterintuitive claim, or a relatable scenario that immediately creates curiosity.",
  "newAngle": "A completely different angle on the same topic that the original completely missed. 2-3 sentences describing what this fresh perspective is and why it resonates more deeply with the audience.",
  "monetization": {
    "ctaIdeas": [
      "Specific, actionable CTA tied to the content topic — not generic 'click here'. Example: 'DM me the word GROWTH and I'll send you the exact template I use.'",
      "A second distinct CTA idea that uses a different mechanism (e.g., comment trigger, link in bio, lead magnet)",
      "A third CTA that builds community or social proof (e.g., 'Share this with the one person who needs to read this')"
    ],
    "affiliateSuggestions": [
      "Specific affiliate product/service category directly relevant to this content topic with explanation of why it fits (e.g., 'Productivity tools like Notion or ClickUp — perfect fit for a productivity audience already engaged with this content')",
      "Second affiliate suggestion with a different product category or approach",
      "Third affiliate suggestion focusing on a course, book, or digital product in this niche"
    ],
    "howToEarn": [
      "Specific monetization strategy using this exact type of content — e.g., 'Build an email list with a related lead magnet, then sell a $27 mini-course on [topic]'",
      "Second earning strategy involving sponsorships or brand deals relevant to this content's niche",
      "Third strategy using community or membership models built around this content type"
    ]
  }
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 4000,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  });

  const rawContent = response.choices[0]?.message?.content ?? "{}";

  let result;
  try {
    result = JSON.parse(rawContent);
  } catch {
    const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      result = JSON.parse(jsonMatch[0]);
    } else {
      throw new Error("Failed to parse AI response as JSON");
    }
  }

  if (req.trialMode) {
    await consumeToolTrial(req.userId, "improve_competitor");
  }

  res.json(result);
});

export default router;
