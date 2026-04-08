import { Router, type IRouter } from "express";
import { GenerateHooksBody, GenerateHooksResponse } from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";
import { requireAuth, requirePlanOrTrial, consumeToolTrial } from "../../middlewares/planMiddleware";

const router: IRouter = Router();

const HOOK_PATTERNS = [
  { type: "CURIOSITY GAP", instruction: "Create an open loop that can only be resolved by consuming the content. Tease what they don't know yet without revealing it. Example format: 'The reason [most people fail at X] has nothing to do with [what they think].'" },
  { type: "BOLD CLAIM", instruction: "Make a specific, surprising claim backed by a concrete result or experience. Use real numbers or timeframes. Example format: 'I [did X unusual thing] for [specific time]. My [metric] went from [A] to [B].'" },
  { type: "RELATABLE PAIN", instruction: "Name their exact frustration or situation with painful precision. Make them feel completely understood. Example format: 'You've been doing [X] for [time]. You're still [stuck situation]. Here's why.'" },
  { type: "CONTROVERSIAL OPINION", instruction: "State a contrarian position that has real substance behind it. Polarize — force people to agree or disagree. Example format: 'Unpopular opinion: [common advice] is the reason most [audience] never [achieve outcome].'" },
  { type: "PATTERN INTERRUPT", instruction: "Open with the complete opposite of what they expect to read. Subvert the obvious angle entirely. Example format: '[Expected wisdom they've heard before]. I'm telling you to do the exact opposite.'" },
  { type: "SPECIFICITY HOOK", instruction: "Lead with a hyper-specific result, number, or scenario that makes them think 'wait, how?' Example format: '[Very specific metric/result] in [very specific timeframe] by doing [counterintuitive thing].'" },
  { type: "IDENTITY SIGNAL", instruction: "Target their self-image or who they want to become. Make them feel like this content is specifically for their type of person. Example format: 'If you're the type of person who [identity trait], this will resonate deeply.'" },
  { type: "STORY OPENER", instruction: "Drop them into the middle of a compelling moment. Skip the setup. Start at the tension. Example format: '[Vivid specific scene or moment] — that's when I realized [topic insight].'" },
  { type: "FEAR/URGENCY", instruction: "Name the cost of inaction or the risk they're not aware of. Make it feel immediately relevant. Example format: 'Every [time unit] you [do X / don't do Y], you're [specific cost or consequence].'" },
  { type: "COUNTERINTUITIVE TRUTH", instruction: "Reveal the truth that runs completely opposite to conventional wisdom. Make them question what they thought they knew. Example format: 'The [thing everyone does] is exactly what's [keeping them stuck / slowing them down].'" },
];

router.post("/hooks/generate", requireAuth, requirePlanOrTrial("hooks"), async (req: any, res): Promise<void> => {
  const parsed = GenerateHooksBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request data." });
    return;
  }

  const { topic, tone } = parsed.data;

  const toneGuidance = {
    Casual: "Conversational, like a friend sharing something they figured out. Use contractions. Warm and human.",
    Professional: "Authoritative and precise. Speaks to someone with expertise or aspirations. Data-aware.",
    Aggressive: "Punchy and polarizing. No fluff. Forces a reaction. Makes people stop and stare.",
  }[tone] || "";

  const systemPrompt = `You are a master copywriter who has written first lines for content that generated hundreds of millions of views. You know that the hook is the single most important sentence in any piece of content.

Your hooks are:
- Specific (never vague or generic)
- Platform-native (could work as a tweet, an Instagram caption opener, a YouTube Shorts intro)  
- Psychologically precise (each uses a named trigger: curiosity, fear, identity, controversy, etc.)
- Human (sound like a real person, not a template)

TONE GUIDANCE: ${toneGuidance}

CRITICAL RULES:
✗ NEVER start with "Are you...", "Have you ever...", "In today's fast-paced world..."
✗ NEVER use phrases like "game-changer", "life-changing", "mind-blowing"
✗ NEVER be vague — every hook needs a specific detail or scenario
✗ NEVER repeat the same structure twice across the 10 hooks
✓ Each hook must feel written for a SPECIFIC person in a SPECIFIC situation
✓ Each hook must use a DIFFERENT psychological mechanism

You will generate 10 hooks, each using a different pattern type as instructed.`;

  const patternsInstructions = HOOK_PATTERNS.map((p, i) =>
    `Hook ${i + 1} — ${p.type}: ${p.instruction}`
  ).join("\n\n");

  const userPrompt = `Generate 10 viral hooks for this topic: "${topic}"

Each hook must follow its specific pattern:

${patternsInstructions}

Return ONLY a JSON array of 10 strings. No markdown, no code blocks, no explanations:
["hook1", "hook2", "hook3", "hook4", "hook5", "hook6", "hook7", "hook8", "hook9", "hook10"]`;

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 3000,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });

    const rawContent = response.choices[0]?.message?.content ?? "[]";

    let hooks: string[];
    try {
      hooks = JSON.parse(rawContent);
      if (!Array.isArray(hooks)) hooks = [];
    } catch {
      const arrayMatch = rawContent.match(/\[[\s\S]*\]/);
      hooks = arrayMatch ? JSON.parse(arrayMatch[0]) : [];
    }

    const hooksWithTypes = hooks.map((hook, i) => ({
      hook,
      type: HOOK_PATTERNS[i]?.type ?? "Hook",
    }));

    if (req.trialMode) {
      await consumeToolTrial(req.userId, "hooks");
    }

    res.json({ hooks, hooksWithTypes });
  } catch (err: any) {
    res.status(503).json({ error: "AI is temporarily unavailable. Please try again in a moment." });
  }
});

export default router;
