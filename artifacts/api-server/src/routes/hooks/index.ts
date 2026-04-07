import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { GenerateHooksBody, GenerateHooksResponse } from "@workspace/api-zod";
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

router.post("/hooks/generate", requireAuth, async (req: any, res): Promise<void> => {
  const parsed = GenerateHooksBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { topic, tone } = parsed.data;

  const systemPrompt = `You are a viral content strategist expert at writing hooks that stop scrolling and demand attention.
Tone: ${tone} (Casual = conversational/human, Professional = authoritative/expert, Aggressive = bold/provocative/polarizing)

Generate 10 powerful viral hooks. Each hook should use a different psychological trigger:
- Curiosity gap, Controversy, Bold claim, Fear/urgency, Relatability, Counterintuitive, Story opener, Question, Surprising stat, Promise of value

Respond ONLY with a JSON array of strings. No explanation, no markdown, no code blocks.`;

  const userPrompt = `Generate 10 viral hooks for this topic: "${topic}"

Return ONLY this JSON (no markdown):
["Hook 1", "Hook 2", "Hook 3", "Hook 4", "Hook 5", "Hook 6", "Hook 7", "Hook 8", "Hook 9", "Hook 10"]`;

  const response = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 2048,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  });

  const rawContent = response.choices[0]?.message?.content ?? "[]";

  let hooks: string[];
  try {
    hooks = JSON.parse(rawContent);
    if (!Array.isArray(hooks)) {
      hooks = [];
    }
  } catch {
    const arrayMatch = rawContent.match(/\[[\s\S]*\]/);
    if (arrayMatch) {
      hooks = JSON.parse(arrayMatch[0]);
    } else {
      hooks = [];
    }
  }

  res.json(GenerateHooksResponse.parse({ hooks }));
});

export default router;
