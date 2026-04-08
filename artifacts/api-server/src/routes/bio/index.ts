import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { requireAuth, requirePlanOrTrial } from "../../middlewares/planMiddleware";

const router: IRouter = Router();

const PLATFORM_RULES: Record<string, { charLimit: number; style: string; goal: string }> = {
  Instagram: {
    charLimit: 150,
    style: "Punchy, emoji-friendly, personality-driven, ends with a micro-CTA or link prompt",
    goal: "Make visitors instantly understand who you are, what you do, and why to follow",
  },
  Twitter: {
    charLimit: 160,
    style: "Witty, credential-forward, uses '|' or '·' as separators, no fluffy adjectives",
    goal: "Signal expertise and personality in one scan — makes people click Follow immediately",
  },
  LinkedIn: {
    charLimit: 220,
    style: "Results-focused, uses power verbs, quantified proof when possible, professional tone",
    goal: "Position as a credible expert — hiring managers and clients should want to connect",
  },
  YouTube: {
    charLimit: 1000,
    style: "Keyword-rich for discovery, tells what the channel does and who it's for, includes posting schedule",
    goal: "Convert visitors to subscribers by showing exactly what content they'll get and why to subscribe now",
  },
};

router.post("/bio/generate", requireAuth, requirePlanOrTrial("bio"), async (req: any, res): Promise<void> => {
  const {
    platform = "Instagram",
    niche = "Content Creator",
    role = "",
    expertise = "",
    tone = "Professional",
    cta = "",
    achievements = "",
  } = req.body;

  const platformInfo = PLATFORM_RULES[platform] || PLATFORM_RULES["Instagram"];

  const systemPrompt = `You are a personal branding expert who has written bios for 10,000+ creators, entrepreneurs, and professionals. Your bios consistently increase profile visit-to-follow rates by 40%+ because they do three things simultaneously:
1. Establish CREDIBILITY in under 3 seconds
2. Signal PERSONALITY so the reader feels like they know the person
3. Create DESIRE — the reader WANTS to follow, connect, or hire

You understand each platform's unique algorithm and user behavior:
- Instagram: Discovery-driven. Visitors scan for personality and niche in 2 seconds. If no hook, they scroll.
- Twitter/X: Debate-driven. Credibility and wit matter most. People follow for opinions and expertise.
- LinkedIn: Trust-driven. ROI and authority signals. Readers ask "can this person help my career/business?"
- YouTube: Search-driven. The about section is for subscribers AND algorithm. Clarity + keywords win.

BANNED phrases (will get rejected): "passionate about", "lover of", "dedicated to", "aspiring", "I help people", "on a mission to", "changing the world", "thought leader", "guru", "ninja", "rockstar", "enthusiast"

PLATFORM BEING OPTIMIZED: ${platform}
PLATFORM RULES: ${platformInfo.style}
PLATFORM GOAL: ${platformInfo.goal}
MAX CHARACTERS: ${platformInfo.charLimit} per bio variation`;

  const userPrompt = `Create 3 distinct bio variations for this person on ${platform}.

PERSON DETAILS:
- Role/Title: ${role || niche}
- Niche: ${niche}
- Key Expertise: ${expertise || "Not specified — infer from role and niche"}
- Tone Preference: ${tone}
- Call to Action: ${cta || "Not specified — suggest one based on niche"}
- Notable Achievements/Credentials: ${achievements || "Not specified"}

VARIATION REQUIREMENTS:
- Variation 1 (Authority): Lead with biggest credential or result. For professionals who want to signal expertise first.
- Variation 2 (Story): Lead with transformation or journey. For creators who want relatability and personality first.  
- Variation 3 (Bold/Niche): Contrarian, witty, or ultra-specific angle. Stands out from 99% of bios in this space.

Each variation must:
- Stay within ${platformInfo.charLimit} characters
- NOT use any banned phrases
- Sound like a REAL HUMAN wrote it, not a template
- Be ready to copy-paste immediately

Return ONLY a JSON object with this structure (no markdown, no explanation):
{
  "platform": "${platform}",
  "niche": "${niche}",
  "variations": [
    {
      "label": "Authority",
      "bio": "...",
      "charCount": 0,
      "strategy": "One sentence explaining why this variation works"
    },
    {
      "label": "Story",
      "bio": "...",
      "charCount": 0,
      "strategy": "One sentence explaining why this variation works"
    },
    {
      "label": "Bold",
      "bio": "...",
      "charCount": 0,
      "strategy": "One sentence explaining why this variation works"
    }
  ],
  "proTip": "One platform-specific tip to make the bio perform even better (e.g., hashtag strategy, link-in-bio advice)"
}`;

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
      temperature: 0.85,
      max_tokens: 2000,
    });

    const raw = completion.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(raw);

    if (parsed.variations) {
      parsed.variations = parsed.variations.map((v: any) => ({
        ...v,
        charCount: v.bio?.length ?? 0,
      }));
    }

    res.json(parsed);
  } catch (err: any) {
    console.error("Bio generate error:", err);
    res.status(500).json({ error: err?.message || "Failed to generate bio" });
  }
});

export default router;
