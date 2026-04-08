import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useGenerateContent, useGenerateVariations } from "@workspace/api-client-react";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2, Copy, RefreshCw, Check, Sparkles, Linkedin, Twitter, X,
  Download, Hash, Zap, MessageCircle, Film, ChevronDown, ChevronUp, Crown, Heart,
  TrendingUp, Users, BarChart2, Activity, Brain, Flame, Lock
} from "lucide-react";
import { SiInstagram, SiYoutube } from "react-icons/si";
import { motion, AnimatePresence } from "framer-motion";
import { UpgradeModal } from "@/components/UpgradeModal";
import { useSubscriptionStatus } from "@/hooks/useSubscription";
import { FeedbackModal, checkShouldShowRating, checkShouldShowFeedback, incrementGenCount } from "@/components/FeedbackModal";
import { WeeklyReportCard } from "@/components/WeeklyReportCard";

const LIVE_ACTIVITY = [
  { name: "Priya S.", action: "generated a Viral post", platform: "Instagram", time: "2s ago", color: "text-pink-400" },
  { name: "Marcus T.", action: "created a Twitter thread", platform: "Twitter", time: "5s ago", color: "text-blue-400" },
  { name: "Rahul G.", action: "generated Business content", platform: "LinkedIn", time: "8s ago", color: "text-sky-400" },
  { name: "Aisha R.", action: "created a YouTube script", platform: "YouTube", time: "12s ago", color: "text-red-400" },
  { name: "Sneha K.", action: "generated a Story post", platform: "Instagram", time: "15s ago", color: "text-pink-400" },
  { name: "Devon L.", action: "built a 7-tweet thread", platform: "Twitter", time: "20s ago", color: "text-blue-400" },
  { name: "Vikram P.", action: "created Educational content", platform: "LinkedIn", time: "23s ago", color: "text-sky-400" },
  { name: "Meera J.", action: "generated Viral hooks", platform: "Instagram", time: "28s ago", color: "text-pink-400" },
];

function LiveActivityTicker() {
  const [idx, setIdx] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setIdx(i => (i + 1) % LIVE_ACTIVITY.length);
        setVisible(true);
      }, 400);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const item = LIVE_ACTIVITY[idx];
  return (
    <div className="flex items-center gap-2 overflow-hidden">
      <span className="flex w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
      <AnimatePresence mode="wait">
        {visible && (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3 }}
            className="flex items-center gap-1.5 text-[11px] text-white/45 whitespace-nowrap"
          >
            <span className="font-semibold text-white/60">{item.name}</span>
            <span>{item.action}</span>
            <span className={`font-semibold ${item.color}`}>· {item.platform}</span>
            <span className="text-white/25 hidden sm:inline">· {item.time}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function AnimatedOrbs() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
      <div className="orb-1 absolute top-[10%] right-[5%] w-[380px] h-[380px] rounded-full"
        style={{ background: "radial-gradient(circle, rgba(124,58,237,0.18) 0%, transparent 70%)" }} />
      <div className="orb-2 absolute bottom-[15%] left-[3%] w-[300px] h-[300px] rounded-full"
        style={{ background: "radial-gradient(circle, rgba(168,85,247,0.12) 0%, transparent 70%)" }} />
      <div className="orb-3 absolute top-[50%] left-[40%] w-[250px] h-[250px] rounded-full"
        style={{ background: "radial-gradient(circle, rgba(217,70,239,0.08) 0%, transparent 70%)" }} />
    </div>
  );
}

function ContentScoreBadge({ score, label, color }: { score: number; label: string; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] text-white/40 font-medium w-20 shrink-0">{label}</span>
      <div className="flex-1 h-1.5 rounded-full bg-white/5 overflow-hidden">
        <div
          className={`h-full rounded-full score-bar ${color}`}
          style={{ "--score-width": `${score}%` } as any}
        />
      </div>
      <span className={`text-[11px] font-bold ${color.replace('bg-', 'text-')}`}>{score}</span>
    </div>
  );
}

interface ContentAnalysis {
  viralityScore: number;
  hookStrength: number;
  engagementPotential: number;
  shareability: number;
  emotionalTrigger: string;
  curiosityGap: string;
  targetAudienceReaction: string;
  improvementTip: string;
}

function CampaignScorePanel({ data, analysis, analysisLoading }: { data: any; analysis?: ContentAnalysis | null; analysisLoading?: boolean }) {
  const [showWhy, setShowWhy] = useState(false);

  const scores = analysis
    ? [
        { label: "Virality", score: analysis.viralityScore, color: "bg-red-400" },
        { label: "Hook Strength", score: analysis.hookStrength, color: "bg-pink-400" },
        { label: "Engagement", score: analysis.engagementPotential, color: "bg-violet-400" },
        { label: "Shareability", score: analysis.shareability, color: "bg-emerald-400" },
      ]
    : [
        { label: "Virality", score: 78 + Math.floor(Math.random() * 18), color: "bg-red-400" },
        { label: "Hook Strength", score: 80 + Math.floor(Math.random() * 16), color: "bg-pink-400" },
        { label: "Engagement", score: 75 + Math.floor(Math.random() * 20), color: "bg-violet-400" },
        { label: "Shareability", score: 72 + Math.floor(Math.random() * 18), color: "bg-emerald-400" },
      ];

  const avg = analysis?.viralityScore ?? Math.round(scores.reduce((a, s) => a + s.score, 0) / scores.length);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      className="rounded-xl border border-white/8 overflow-hidden"
      style={{ background: "linear-gradient(135deg, rgba(124,58,237,0.08) 0%, rgba(255,255,255,0.02) 100%)" }}
    >
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Brain className="w-3.5 h-3.5 text-violet-400" />
            <span className="text-xs font-semibold text-white/60">
              {analysisLoading ? "Analyzing content..." : "AI Content Score"}
            </span>
            {analysisLoading && (
              <div className="w-3 h-3 border border-violet-400/40 border-t-violet-400 rounded-full animate-spin" />
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <div className={`text-xl font-bold ${avg >= 85 ? 'text-emerald-400' : avg >= 75 ? 'text-violet-400' : 'text-amber-400'}`}>{avg}</div>
            <div className="text-[10px] text-white/25 font-medium">/100</div>
          </div>
        </div>
        <div className="space-y-2.5">
          {scores.map(s => (
            <ContentScoreBadge key={s.label} score={s.score} label={s.label} color={s.color} />
          ))}
        </div>
      </div>

      {analysis && (
        <div className="border-t border-white/6">
          <button
            onClick={() => setShowWhy(!showWhy)}
            className="w-full flex items-center justify-between px-4 py-3 text-xs text-white/40 hover:text-white/70 transition-colors group"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-400/70 group-hover:text-amber-400 transition-colors" />
              <span className="font-semibold">Why this works</span>
            </div>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showWhy ? "rotate-180" : ""}`} />
          </button>

          <AnimatePresence>
            {showWhy && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22 }}
                className="overflow-hidden"
              >
                <div className="px-4 pb-4 space-y-3 border-t border-white/5 pt-3">
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest flex items-center gap-1.5">
                      <span className="text-red-400">❤️</span> Emotional Trigger
                    </p>
                    <p className="text-xs text-white/65 leading-relaxed">{analysis.emotionalTrigger}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest flex items-center gap-1.5">
                      <span className="text-amber-400">🧠</span> Curiosity Gap
                    </p>
                    <p className="text-xs text-white/65 leading-relaxed">{analysis.curiosityGap}</p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-white/30 uppercase tracking-widest flex items-center gap-1.5">
                      <span className="text-violet-400">👥</span> Audience Reaction
                    </p>
                    <p className="text-xs text-white/65 leading-relaxed">{analysis.targetAudienceReaction}</p>
                  </div>
                  {analysis.improvementTip && (
                    <div className="rounded-lg px-3 py-2.5 mt-1"
                      style={{ background: "rgba(124,58,237,0.1)", border: "1px solid rgba(124,58,237,0.18)" }}>
                      <p className="text-[10px] font-bold text-violet-300/70 uppercase tracking-widest mb-1">💡 Pro Tip</p>
                      <p className="text-xs text-white/60 leading-relaxed">{analysis.improvementTip}</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </motion.div>
  );
}

const NICHES = ["General", "Fitness", "Finance", "Tech", "Motivation", "Business", "Lifestyle"] as const;

const TEMPLATES = [
  { icon: "🔥", label: "Instagram Viral", idea: "5 psychological triggers that make people instantly share your content", contentType: "Viral" as const, tone: "Aggressive" as const, niche: "General" as const },
  { icon: "💼", label: "Business Authority", idea: "The one mindset shift that took my business from struggling to thriving", contentType: "Educational" as const, tone: "Professional" as const, niche: "Business" as const },
  { icon: "📖", label: "Personal Story", idea: "The biggest failure that changed everything I thought I knew", contentType: "Story" as const, tone: "Casual" as const, niche: "Motivation" as const },
  { icon: "⚡", label: "Daily Motivation", idea: "3 brutal truths about success that nobody talks about", contentType: "Viral" as const, tone: "Aggressive" as const, niche: "Motivation" as const },
] as const;

const LOADING_MESSAGES = [
  "Analyzing your idea...",
  "Crafting high-performing content...",
  "Crafting platform-native hooks...",
  "Generating high-converting content...",
  "Optimizing for each platform...",
  "Adding psychological triggers...",
  "Almost there...",
];

const formSchema = z.object({
  idea: z.string().min(5, "Idea must be at least 5 characters"),
  contentType: z.enum(["Educational", "Story", "Viral"]),
  tone: z.enum(["Casual", "Professional", "Aggressive"]),
  niche: z.enum(NICHES).default("General"),
});

type Platform = "instagram" | "youtube" | "twitter" | "linkedin";

interface CopyButtonProps {
  text: string;
  label?: string;
  size?: "sm" | "xs";
}

function CopyButton({ text, label, size = "sm" }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    if (label) toast({ title: `${label} copied!` });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      onClick={handleCopy}
      className={`inline-flex items-center gap-1 rounded-md transition-all duration-200 font-medium hover:scale-[1.03] active:scale-[0.98]
        ${size === "xs"
          ? "px-2 py-0.5 text-[10px] gap-1"
          : "px-2.5 py-1 text-xs gap-1.5"
        }
        ${copied
          ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
          : "bg-white/5 hover:bg-white/10 text-white/50 hover:text-white/80 border border-white/10 hover:border-white/20"
        }`}
    >
      {copied
        ? <><Check className={size === "xs" ? "w-2.5 h-2.5" : "w-3 h-3"} /> Copied</>
        : <><Copy className={size === "xs" ? "w-2.5 h-2.5" : "w-3 h-3"} /> {label || "Copy"}</>
      }
    </button>
  );
}

interface SectionProps {
  label: string;
  labelColor?: string;
  content: string;
  copyLabel?: string;
  isCode?: boolean;
  isHashtags?: boolean;
  isTweet?: boolean;
  tweetIndex?: number;
  tweetTotal?: number;
}

function ContentSection({ label, labelColor = "text-white/40", content, copyLabel, isHashtags, isTweet, tweetIndex, tweetTotal }: SectionProps) {
  return (
    <div className="space-y-1.5 group/section">
      <div className="flex items-center justify-between">
        <span className={`text-[10px] font-bold uppercase tracking-widest ${labelColor}`}>
          {isTweet ? (
            <span className="flex items-center gap-1.5">
              {label}
              <span className="text-white/20 font-mono">{tweetIndex}/{tweetTotal}</span>
            </span>
          ) : label}
        </span>
        <CopyButton text={content} label={copyLabel || label} size="xs" />
      </div>
      <div className={`text-sm leading-relaxed whitespace-pre-wrap
        ${isHashtags ? "text-violet-400/90 font-medium text-xs leading-loose" : "text-white/85"}
      `}>
        {content}
      </div>
    </div>
  );
}

interface PlatformConfig {
  icon: any;
  label: string;
  accentColor: string;
  borderColor: string;
  glowColor: string;
  bgColor: string;
  iconColor: string;
}

const PLATFORM_CONFIG: Record<Platform, PlatformConfig> = {
  instagram: {
    icon: SiInstagram,
    label: "Instagram",
    accentColor: "from-pink-500 via-rose-500 to-orange-400",
    borderColor: "border-pink-500/20",
    glowColor: "rgba(236,72,153,0.15)",
    bgColor: "bg-pink-500/5",
    iconColor: "text-pink-400",
  },
  youtube: {
    icon: SiYoutube,
    label: "YouTube Shorts",
    accentColor: "from-red-500 to-red-600",
    borderColor: "border-red-500/20",
    glowColor: "rgba(239,68,68,0.15)",
    bgColor: "bg-red-500/5",
    iconColor: "text-red-400",
  },
  twitter: {
    icon: Twitter,
    label: "X / Twitter Thread",
    accentColor: "from-slate-300 to-slate-400",
    borderColor: "border-slate-500/20",
    glowColor: "rgba(148,163,184,0.12)",
    bgColor: "bg-slate-400/5",
    iconColor: "text-slate-300",
  },
  linkedin: {
    icon: Linkedin,
    label: "LinkedIn",
    accentColor: "from-blue-500 to-blue-600",
    borderColor: "border-blue-500/20",
    glowColor: "rgba(59,130,246,0.15)",
    bgColor: "bg-blue-500/5",
    iconColor: "text-blue-400",
  },
};

interface PlatformCardProps {
  platform: Platform;
  content: any;
  onRegenerate: () => void;
  isRegenerating: boolean;
  index: number;
}

function buildPlatformText(platform: Platform, content: any): string {
  if (!content) return "";
  switch (platform) {
    case "instagram":
      return [
        content.hook && `HOOK:\n${content.hook}`,
        content.caption && `\nCAPTION:\n${content.caption}`,
        content.cta && `\nCTA:\n${content.cta}`,
        content.hashtags && `\nHASHTAGS:\n${content.hashtags}`,
      ].filter(Boolean).join("\n");
    case "youtube":
      return [
        content.hook && `HOOK:\n${content.hook}`,
        content.title && `\nTITLE:\n${content.title}`,
        content.script && `\nSCRIPT:\n${content.script}`,
      ].filter(Boolean).join("\n");
    case "twitter":
      return (content.tweets || []).map((t: string, i: number) => `[${i + 1}/${content.tweets.length}] ${t}`).join("\n\n");
    case "linkedin":
      return [
        content.headline && `${content.headline}`,
        content.post && `\n${content.post}`,
        content.cta && `\n${content.cta}`,
        content.hashtags && `\n${content.hashtags}`,
      ].filter(Boolean).join("\n");
    default:
      return "";
  }
}

function PlatformCard({ platform, content, onRegenerate, isRegenerating, index }: PlatformCardProps) {
  const [expanded, setExpanded] = useState(true);
  const config = PLATFORM_CONFIG[platform];
  const Icon = config.icon;
  const fullText = buildPlatformText(platform, content);

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.08, duration: 0.4, ease: "easeOut" }}
      className={`relative rounded-2xl border ${config.borderColor} overflow-hidden flex flex-col`}
      style={{
        background: `linear-gradient(135deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.02) 100%)`,
        backdropFilter: "blur(20px)",
        boxShadow: `0 0 40px 0 ${config.glowColor}, inset 0 1px 0 rgba(255,255,255,0.06)`,
      }}
    >
      {isRegenerating && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-20 flex items-center justify-center rounded-2xl">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-7 h-7 text-violet-400 animate-spin" />
            <span className="text-xs text-white/60 font-medium">Regenerating...</span>
          </div>
        </div>
      )}

      <div className={`h-0.5 w-full bg-gradient-to-r ${config.accentColor} opacity-70`} />

      <div className={`flex items-center justify-between px-5 py-3.5 ${config.bgColor} border-b border-white/5`}>
        <div className="flex items-center gap-2.5">
          <Icon className={`w-4 h-4 ${config.iconColor} flex-shrink-0`} />
          <span className="font-semibold text-sm text-white/90 tracking-tight">{config.label}</span>
        </div>
        <div className="flex items-center gap-1">
          <CopyButton text={fullText} label={config.label} />
          <button
            onClick={onRegenerate}
            disabled={isRegenerating}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md bg-white/5 hover:bg-white/10 text-white/50 hover:text-white/80 border border-white/10 hover:border-white/20 transition-all font-medium disabled:opacity-50"
          >
            <RefreshCw className="w-3 h-3" />
            New
          </button>
          <button
            onClick={() => setExpanded(!expanded)}
            className="p-1.5 rounded-md text-white/30 hover:text-white/60 hover:bg-white/5 transition-all"
          >
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="px-5 py-4 space-y-4">
              {platform === "instagram" && content && (
                <>
                  {content.hook && (
                    <ContentSection label="Hook" labelColor="text-pink-400/60" content={content.hook} copyLabel="Hook" />
                  )}
                  {content.caption && (
                    <ContentSection label="Caption" labelColor="text-white/40" content={content.caption} copyLabel="Caption" />
                  )}
                  {content.cta && (
                    <ContentSection label="Call to Action" labelColor="text-orange-400/60" content={content.cta} copyLabel="CTA" />
                  )}
                  {content.hashtags && (
                    <ContentSection label="Hashtags" labelColor="text-violet-400/60" content={content.hashtags} copyLabel="Hashtags" isHashtags />
                  )}
                </>
              )}

              {platform === "youtube" && content && (
                <>
                  {content.hook && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-red-400/60">Hook (First 3 Seconds)</span>
                        <CopyButton text={content.hook} label="Hook" size="xs" />
                      </div>
                      <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 text-white font-semibold text-sm leading-relaxed">
                        {content.hook}
                      </div>
                    </div>
                  )}
                  {content.title && (
                    <ContentSection label="Suggested Title" labelColor="text-white/40" content={content.title} copyLabel="Title" />
                  )}
                  {content.script && (
                    <ContentSection label="Full Script" labelColor="text-white/40" content={content.script} copyLabel="Script" />
                  )}
                </>
              )}

              {platform === "twitter" && content?.tweets && (
                <div className="space-y-3">
                  {content.tweets.map((tweet: string, i: number) => (
                    <div
                      key={i}
                      className="rounded-xl border border-white/5 bg-white/[0.02] px-4 py-3 space-y-2"
                    >
                      <ContentSection
                        label="Tweet"
                        content={tweet}
                        copyLabel={`Tweet ${i + 1}`}
                        isTweet
                        tweetIndex={i + 1}
                        tweetTotal={content.tweets.length}
                      />
                      <div className="flex items-center justify-between pt-0.5">
                        <span className={`text-[10px] font-mono ${tweet.length > 240 ? "text-red-400" : "text-white/20"}`}>
                          {tweet.length}/280
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {platform === "linkedin" && content && (
                <>
                  {content.headline && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-blue-400/60">Opening Hook</span>
                        <CopyButton text={content.headline} label="Headline" size="xs" />
                      </div>
                      <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl px-4 py-3 text-white font-semibold text-sm leading-relaxed">
                        {content.headline}
                      </div>
                    </div>
                  )}
                  {content.post && (
                    <ContentSection label="Post Body" labelColor="text-white/40" content={content.post} copyLabel="Post Body" />
                  )}
                  {content.cta && (
                    <ContentSection label="Call to Action" labelColor="text-blue-400/60" content={content.cta} copyLabel="CTA" />
                  )}
                  {content.hashtags && (
                    <ContentSection label="Hashtags" labelColor="text-violet-400/60" content={content.hashtags} copyLabel="Hashtags" isHashtags />
                  )}
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function buildAllPlatformsText(data: any): string {
  if (!data?.content) return "";
  const { idea, contentType, tone, content } = data;
  const lines: string[] = [
    `CONTENT CAMPAIGN`,
    `================`,
    `Idea: ${idea}`,
    `Type: ${contentType} | Tone: ${tone}`,
    ``,
    ``,
    `INSTAGRAM`,
    `---------`,
    buildPlatformText("instagram", content.instagram),
    ``,
    ``,
    `YOUTUBE SHORTS`,
    `--------------`,
    buildPlatformText("youtube", content.youtube),
    ``,
    ``,
    `X / TWITTER THREAD`,
    `------------------`,
    buildPlatformText("twitter", content.twitter),
    ``,
    ``,
    `LINKEDIN`,
    `--------`,
    buildPlatformText("linkedin", content.linkedin),
  ];
  return lines.join("\n");
}

export default function Generate() {
  const searchParams = new URLSearchParams(
    typeof window !== "undefined" ? window.location.search : ""
  );
  const prefillIdea = searchParams.get("idea") ?? "";
  const prefillType = (searchParams.get("contentType") ?? "Educational") as "Educational" | "Story" | "Viral";
  const prefillTone = (searchParams.get("tone") ?? "Professional") as "Casual" | "Professional" | "Aggressive";
  const autoGenerate = searchParams.get("auto") === "1";

  const [generatedContent, setGeneratedContent] = useState<any>(null);
  const [contentAnalysis, setContentAnalysis] = useState<ContentAnalysis | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [regeneratingPlatform, setRegeneratingPlatform] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeReason, setUpgradeReason] = useState<"limit" | "expired" | "blocked" | "pro_feature">("limit");
  const [proFeatureName, setProFeatureName] = useState("");
  const [viralMode, setViralMode] = useState(false);
  const [multiVariation, setMultiVariation] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);
  const [favoriteLoading, setFavoriteLoading] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [ratingTrigger, setRatingTrigger] = useState("gen-3");
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const [warningDismissed, setWarningDismissed] = useState(false);
  const [sparkNudgeDismissed, setSparkNudgeDismissed] = useState(false);
  const [generationBlockedMsg, setGenerationBlockedMsg] = useState<string | null>(null);
  const [savedPrefs, setSavedPrefs] = useState<{ niche: string | null; tonePreference: string | null; platformPreference: string | null } | null>(null);
  const prefsLoadedRef = useRef(false);
  const [showPostGenNudge, setShowPostGenNudge] = useState(false);
  const { toast } = useToast();
  const { data: sub, refetch: refetchSub } = useSubscriptionStatus();
  const [, navigate] = useLocation();

  const isFreeUser = sub && sub.planType === "free" && sub.plan === "free";
  const isSparkUser = sub && sub.planType === "spark" && (sub.plan === "active" || sub.plan === "trial");
  const isCreatorUser = sub && (sub.planType === "starter" || sub.planType === "spark") && (sub.plan === "active" || sub.plan === "trial");
  const generationsUsed = sub?.monthlyGenerationsUsed ?? 0;
  const generationLimit = sub?.generationLimit ?? 3;
  const showMidLimitWarning = isFreeUser && !warningDismissed && generationsUsed === 2 && sub?.canGenerate;
  const sparkLimit = isSparkUser ? (sub?.generationLimit ?? 15) : 15;
  const showSparkLowUsageNudge = isSparkUser && !sparkNudgeDismissed && generationsUsed >= 10 && sub?.canGenerate;

  useEffect(() => {
    if (!sub) return;
    if (sub.planType === "free" && sub.plan === "free") {
      const used = sub.monthlyGenerationsUsed ?? 0;
      const backupKey = "generation_count_backup";
      try {
        const stored = parseInt(localStorage.getItem(backupKey) ?? "0", 10);
        if (used === 0 && stored > 0) {
          console.warn(`[GrowFlow] Generation count discrepancy: backend=0, localStorage=${stored}. Backend is authoritative.`);
        }
      } catch {}
    }
  }, [sub]);

  useEffect(() => {
    if (prefsLoadedRef.current) return;
    prefsLoadedRef.current = true;
    fetch("/api/settings/preferences")
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data && (data.niche || data.tonePreference || data.platformPreference)) {
          setSavedPrefs(data);
        }
      })
      .catch(() => null);
  }, []);

  const generateMutation = useGenerateContent({
    mutation: {
      onSuccess: (data) => {
        setGeneratedContent(data);
        setIsFavorited(false);
        setGenerationBlockedMsg(null);
        const count = incrementGenCount();
        if (checkShouldShowRating(count)) {
          setRatingTrigger("gen-3");
          setTimeout(() => setShowRatingModal(true), 1500);
        }
        refetchSub();
        try {
          const nudgeDismissed = sessionStorage.getItem("postGenNudgeDismissed");
          const nudgeShown = sessionStorage.getItem("postGenNudgeShown");
          if (!nudgeDismissed && !nudgeShown && sub && sub.plan === "free" && !showUpgradeModal) {
            sessionStorage.setItem("postGenNudgeShown", "1");
            setShowPostGenNudge(true);
          }
        } catch {}
        try {
          const backupKey = "generation_count_backup";
          const current = parseInt(localStorage.getItem(backupKey) ?? "0", 10);
          localStorage.setItem(backupKey, String(current + 1));
        } catch {}
      },
      onError: (error: any) => {
        if (error?.status === 402 || error?.data?.error === "upgrade_required") {
          const plan = error?.data?.plan;
          const reason = plan === "trial" ? "expired" : "limit";
          setUpgradeReason(reason);
          setShowUpgradeModal(true);
          const msg = error?.data?.message;
          setGenerationBlockedMsg(msg || "You've reached your generation limit. Upgrade to continue.");
          refetchSub();
          if (checkShouldShowFeedback()) {
            setTimeout(() => { setRatingTrigger("limit-hit"); setShowRatingModal(true); }, 2500);
          }
          return;
        }
        setGenerationBlockedMsg(null);
        const isOffline = typeof window !== "undefined" && !window.navigator.onLine;
        const is5xx = (error?.status ?? 0) >= 500;
        toast({
          variant: "destructive",
          title: isOffline ? "No internet connection" : is5xx ? "AI temporarily unavailable" : "Generation failed",
          description: isOffline
            ? "Check your connection and try again."
            : is5xx
            ? "Our AI is temporarily overloaded. Please try again in a moment."
            : "Something went wrong. Please try again.",
        });
      }
    }
  });

  const variationMutation = useGenerateVariations({
    mutation: {
      onSuccess: (data) => {
        setGeneratedContent(data);
        setRegeneratingPlatform(null);
      },
      onError: () => {
        toast({ variant: "destructive", title: "Regeneration failed" });
        setRegeneratingPlatform(null);
      }
    }
  });

  useEffect(() => {
    if (!generateMutation.isPending) { setLoadingMsgIdx(0); return; }
    const interval = setInterval(() => {
      setLoadingMsgIdx(i => (i + 1) % LOADING_MESSAGES.length);
    }, 1600);
    return () => clearInterval(interval);
  }, [generateMutation.isPending]);

  useEffect(() => {
    if (!generatedContent) return;
    setContentAnalysis(null);
    setAnalysisLoading(true);
    const { idea, niche, contentType } = generatedContent;
    const platforms = generatedContent.content ?? {};
    fetch("/api/content/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idea, niche, contentType, platforms }),
    })
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (data && typeof data.viralityScore === "number") {
          setContentAnalysis(data);
        }
      })
      .catch(() => null)
      .finally(() => setAnalysisLoading(false));
  }, [generatedContent?.id]);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      idea: prefillIdea,
      contentType: prefillType,
      tone: prefillTone,
      niche: "General",
    }
  });

  useEffect(() => {
    if (autoGenerate && prefillIdea) {
      generateMutation.mutate({ data: { idea: prefillIdea, contentType: prefillType, tone: prefillTone } });
    }
  }, []);

  function onSubmit(values: z.infer<typeof formSchema>) {
    const { niche, ...rest } = values;
    const ideaWithNiche = niche && niche !== "General"
      ? `[Niche: ${niche}] ${rest.idea}`
      : rest.idea;
    generateMutation.mutate({ data: { ...rest, idea: ideaWithNiche } } as any);
  }

  function handleTemplate(template: typeof TEMPLATES[number]) {
    form.setValue("idea", template.idea);
    form.setValue("contentType", template.contentType);
    form.setValue("tone", template.tone);
    form.setValue("niche", template.niche);
  }

  async function handleFavoriteToggle() {
    if (!generatedContent?.id || favoriteLoading) return;
    setFavoriteLoading(true);
    try {
      const method = isFavorited ? "DELETE" : "POST";
      await fetch(`/api/favorites/${generatedContent.id}`, { method });
      setIsFavorited(!isFavorited);
      toast({ title: isFavorited ? "Removed from saved" : "Saved to favorites!" });
    } catch {
      toast({ variant: "destructive", title: "Failed to save" });
    } finally {
      setFavoriteLoading(false);
    }
  }

  function handleRegenerate(platform: Platform) {
    if (!generatedContent) return;
    setRegeneratingPlatform(platform);
    variationMutation.mutate({
      data: {
        idea: generatedContent.idea,
        contentType: generatedContent.contentType as any,
        tone: generatedContent.tone as any,
        platform
      }
    });
  }

  function handleCopyAll() {
    const text = buildAllPlatformsText(generatedContent);
    navigator.clipboard.writeText(text);
    setCopiedAll(true);
    toast({ title: "All content copied to clipboard!" });
    setTimeout(() => setCopiedAll(false), 2500);
  }

  function handleDownload() {
    const text = buildAllPlatformsText(generatedContent);
    const idea = generatedContent?.idea ?? "content";
    const slug = idea.slice(0, 30).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `content-campaign-${slug}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Downloaded!" });
  }

  const isLoading = generateMutation.isPending;
  const platforms: Platform[] = ["instagram", "youtube", "twitter", "linkedin"];

  const isLimited = sub && !sub.canGenerate;

  function UsageCounter() {
    if (!sub) return null;
    if (isFreeUser) {
      return (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-white/10 bg-white/[0.04] text-[11px] font-semibold"
        >
          <span className={generationsUsed >= generationLimit ? "text-red-400" : generationsUsed === generationLimit - 1 ? "text-amber-400" : "text-violet-300"}>
            {generationsUsed}
          </span>
          <span className="text-white/30">/</span>
          <span className="text-white/50">{generationLimit} used</span>
        </motion.div>
      );
    }
    if (isCreatorUser) {
      const limit = sub.generationLimit ?? 50;
      return (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-white/10 bg-white/[0.04] text-[11px] font-semibold"
        >
          <span className={generationsUsed >= limit ? "text-red-400" : "text-violet-300"}>
            {generationsUsed}
          </span>
          <span className="text-white/30">/</span>
          <span className="text-white/50">{limit} used this month</span>
        </motion.div>
      );
    }
    return null;
  }

  return (
    <div className="space-y-6 pb-16 relative">
      <AnimatedOrbs />
      <UpgradeModal
        open={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        reason={upgradeReason}
        featureName={proFeatureName}
        targetPlan={upgradeReason === "pro_feature" ? "pro" : "starter"}
      />
      <FeedbackModal open={showRatingModal} onClose={() => setShowRatingModal(false)} trigger={ratingTrigger} />

      <div className="relative z-10">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-1">
          <div>
            <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold tracking-tight text-white mb-1">Generate Content</h1>
            <p className="text-white/45 text-sm md:text-base">One idea → four platforms, fully optimized.</p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <UsageCounter />
            {[
              { icon: Flame, label: "Hot Now", value: "Viral hooks", color: "text-orange-400" },
              { icon: TrendingUp, label: "Trending", value: "+18% reach", color: "text-emerald-400" },
            ].map(({ icon: Icon, label, value, color }) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.2 }}
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/8 bg-white/[0.03]"
              >
                <Icon className={`w-3 h-3 ${color}`} />
                <div>
                  <div className={`text-[10px] font-bold ${color}`}>{value}</div>
                  <div className="text-[9px] text-white/25">{label}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between mt-3 mb-1">
          <LiveActivityTicker />
          <div className="flex items-center gap-3 shrink-0">
            {[
              { label: "4 Platforms", icon: Activity },
              { label: "2,400+ Users", icon: Users },
            ].map(({ label, icon: Icon }) => (
              <div key={label} className="hidden sm:flex items-center gap-1 text-[10px] text-white/25">
                <Icon className="w-3 h-3" /> {label}
              </div>
            ))}
          </div>
        </div>

        {savedPrefs && (savedPrefs.niche || savedPrefs.tonePreference || savedPrefs.platformPreference) && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-violet-500/20 bg-violet-500/8 text-[11px] text-violet-300/80 font-medium"
          >
            <Sparkles className="w-3 h-3 text-violet-400" />
            Based on your previous content style
            {savedPrefs.niche && <span className="text-violet-300/60">· {savedPrefs.niche}</span>}
            {savedPrefs.tonePreference && <span className="text-violet-300/60">· {savedPrefs.tonePreference}</span>}
          </motion.div>
        )}

        <div className="h-px bg-gradient-to-r from-violet-500/30 via-purple-500/20 to-transparent mt-3" />
      </div>

      <WeeklyReportCard />

      <div className="relative z-10">
        <p className="text-[10px] text-white/30 uppercase tracking-widest font-semibold mb-3">Quick Start Templates</p>
        <div className="grid grid-cols-2 gap-2">
          {TEMPLATES.map((t, i) => (
            <motion.button
              key={t.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              onClick={() => handleTemplate(t)}
              className="text-left px-3 py-2.5 rounded-xl border border-white/8 hover:border-violet-500/30 bg-white/[0.02] hover:bg-violet-500/8 transition-all duration-200 group relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-violet-500/0 to-violet-500/0 group-hover:from-violet-600/5 group-hover:to-transparent transition-all duration-300" />
              <div className="relative">
                <div className="text-base mb-0.5">{t.icon}</div>
                <div className="text-xs font-semibold text-white/75 group-hover:text-white leading-tight">{t.label}</div>
                <div className="text-[10px] text-white/30 mt-0.5">{t.contentType} · {t.tone}</div>
              </div>
            </motion.button>
          ))}
        </div>
      </div>

      <AnimatePresence>
        {showMidLimitWarning && (
          <motion.div
            key="mid-limit-warning"
            initial={{ opacity: 0, y: -8, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -8, height: 0 }}
            transition={{ duration: 0.25 }}
            className="relative z-10 overflow-hidden"
          >
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/8 px-5 py-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-amber-200 font-semibold text-sm leading-tight">You're about to reach your free limit</p>
                  <p className="text-amber-300/60 text-xs mt-0.5 truncate">1 generation remaining — upgrade for unlimited access</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-semibold text-xs shadow-lg shadow-violet-900/40 transition-transform hover:scale-[1.03] active:scale-[0.99]"
                  onClick={() => { setUpgradeReason("limit"); setShowUpgradeModal(true); }}
                >
                  Unlock unlimited growth with Infinity
                </Button>
                <button
                  onClick={() => setWarningDismissed(true)}
                  className="text-amber-400/40 hover:text-amber-400/70 transition-colors p-1"
                  aria-label="Dismiss"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSparkLowUsageNudge && (
          <motion.div
            key="spark-low-usage-nudge"
            initial={{ opacity: 0, y: -8, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -8, height: 0 }}
            transition={{ duration: 0.25 }}
            className="relative z-10 overflow-hidden"
          >
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/8 px-5 py-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-amber-200 font-semibold text-sm leading-tight">Running low — upgrade to Creator and never stop creating</p>
                  <p className="text-amber-300/60 text-xs mt-0.5">You've used {generationsUsed}/{sparkLimit} this month</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  size="sm"
                  className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-semibold text-xs shadow-lg shadow-violet-900/40 transition-transform hover:scale-[1.03] active:scale-[0.99]"
                  onClick={() => navigate("/pricing")}
                >
                  Upgrade to Creator
                </Button>
                <button
                  onClick={() => setSparkNudgeDismissed(true)}
                  className="text-amber-400/40 hover:text-amber-400/70 transition-colors p-1"
                  aria-label="Dismiss"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {isLimited && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 rounded-xl border border-violet-500/25 bg-violet-500/8 px-5 py-4 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <Crown className="w-5 h-5 text-violet-400 flex-shrink-0" />
            <div>
              <p className="text-violet-200 font-semibold text-sm">
                {sub.plan === "trial" ? "Your trial has expired" : "You've reached your free limit"}
              </p>
              <p className="text-violet-300/60 text-xs mt-0.5">
                {sub.plan === "trial"
                  ? "Your 7-day trial ended. Subscribe to keep generating."
                  : "You've used all 3 free generations. Upgrade to continue."}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-semibold text-xs shrink-0 shadow-lg shadow-violet-900/40 transition-transform hover:scale-[1.03] active:scale-[0.99]"
            onClick={() => { setUpgradeReason("limit"); setShowUpgradeModal(true); }}
          >
            <Zap className="w-3.5 h-3.5 mr-1.5" /> Upgrade
          </Button>
        </motion.div>
      )}

      <div className="relative z-10">
      <div
        className="rounded-2xl border border-violet-500/15 p-5 md:p-6 lg:p-8 relative overflow-hidden"
        style={{
          background: "linear-gradient(135deg, rgba(124,58,237,0.1) 0%, rgba(255,255,255,0.03) 100%)",
          backdropFilter: "blur(20px)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06), 0 0 40px rgba(124,58,237,0.08)",
        }}
      >
        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-violet-500/40 to-transparent" />
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <FormField
              control={form.control}
              name="idea"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-white/70 text-sm font-medium">Your idea or topic</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="e.g. 5 ways AI is replacing junior developers — and what to do about it..."
                      className="resize-none h-[88px] bg-black/20 border-white/10 focus-visible:ring-violet-500/40 focus-visible:border-violet-500/40 text-white placeholder:text-white/25 text-sm rounded-xl"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage className="text-red-400 text-xs" />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="niche"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white/70 text-sm font-medium">Niche</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-black/20 border-white/10 text-white focus:ring-violet-500/40 rounded-xl">
                          <SelectValue placeholder="Select niche" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-[#0f0a1e] border-white/10">
                        {NICHES.map(n => (
                          <SelectItem key={n} value={n} className="text-white/80 focus:text-white focus:bg-violet-600/20">{n}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage className="text-red-400 text-xs" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="contentType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white/70 text-sm font-medium">Content Style</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-black/20 border-white/10 text-white focus:ring-violet-500/40 rounded-xl">
                          <SelectValue placeholder="Select style" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-[#0f0a1e] border-white/10">
                        <SelectItem value="Educational" className="text-white/80 focus:text-white focus:bg-violet-600/20">
                          <span className="flex items-center gap-2"><Zap className="w-3.5 h-3.5 text-violet-400" /> Educational</span>
                        </SelectItem>
                        <SelectItem value="Story" className="text-white/80 focus:text-white focus:bg-violet-600/20">
                          <span className="flex items-center gap-2"><MessageCircle className="w-3.5 h-3.5 text-blue-400" /> Story / Personal</span>
                        </SelectItem>
                        <SelectItem value="Viral" className="text-white/80 focus:text-white focus:bg-violet-600/20">
                          <span className="flex items-center gap-2"><Film className="w-3.5 h-3.5 text-pink-400" /> Viral / Controversial</span>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage className="text-red-400 text-xs" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="tone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-white/70 text-sm font-medium">Tone of Voice</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-black/20 border-white/10 text-white focus:ring-violet-500/40 rounded-xl">
                          <SelectValue placeholder="Select tone" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-[#0f0a1e] border-white/10">
                        <SelectItem value="Casual" className="text-white/80 focus:text-white focus:bg-violet-600/20">Casual & Approachable</SelectItem>
                        <SelectItem value="Professional" className="text-white/80 focus:text-white focus:bg-violet-600/20">Professional & Authoritative</SelectItem>
                        <SelectItem value="Aggressive" className="text-white/80 focus:text-white focus:bg-violet-600/20">Punchy & Aggressive</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage className="text-red-400 text-xs" />
                  </FormItem>
                )}
              />
            </div>

            <div className="rounded-xl border border-white/6 bg-white/[0.015] p-4">
              <div className="flex items-center gap-2 mb-3">
                <Crown className="w-3.5 h-3.5 text-violet-400" />
                <span className="text-[11px] font-semibold text-white/50 uppercase tracking-widest">Pro Features</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { id: "viral", label: "Viral Mode", desc: "Max-engagement hooks", icon: "⚡" },
                  { id: "multi", label: "Multi-Variation", desc: "Generate 3 variations", icon: "🔀" },
                  { id: "style", label: "Style Modes", desc: "Bold, Story & more", icon: "🎨" },
                ] as const).map(({ id, label, desc, icon }) => {
                  const isProUser = sub?.planType === "pro" && sub?.plan === "active";
                  const isOn = id === "viral" ? viralMode : id === "multi" ? multiVariation : false;
                  const btn = (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        if (!isProUser) {
                          setProFeatureName(label);
                          setUpgradeReason("pro_feature");
                          setShowUpgradeModal(true);
                        } else {
                          if (id === "viral") setViralMode(v => !v);
                          if (id === "multi") setMultiVariation(v => !v);
                        }
                      }}
                      className={`relative text-left p-3 rounded-xl border transition-all duration-200 group w-full
                        ${isProUser && isOn
                          ? "border-violet-500/40 bg-violet-500/10"
                          : "border-white/6 hover:border-violet-500/20 hover:bg-violet-500/5"
                        }
                      `}
                    >
                      <div className="flex items-start justify-between mb-1">
                        <span className="text-base">{icon}</span>
                        {!isProUser ? (
                          <Lock className="w-3 h-3 text-violet-500/60" />
                        ) : isOn ? (
                          <div className="w-3.5 h-3.5 rounded-full bg-violet-500 border border-violet-400" />
                        ) : (
                          <div className="w-3.5 h-3.5 rounded-full border border-white/20" />
                        )}
                      </div>
                      <div className="text-xs font-semibold text-white/70">{label}</div>
                      <div className="text-[10px] text-white/30 mt-0.5">{desc}</div>
                    </button>
                  );
                  if (!isProUser) {
                    return (
                      <Tooltip key={id}>
                        <TooltipTrigger asChild>{btn}</TooltipTrigger>
                        <TooltipContent
                          side="top"
                          className="bg-[#1a0d3d] border border-violet-500/30 text-violet-200 text-xs px-2.5 py-1.5"
                        >
                          Available in Infinity Plan
                        </TooltipContent>
                      </Tooltip>
                    );
                  }
                  return btn;
                })}
              </div>
            </div>

            <AnimatePresence>
              {generationBlockedMsg && (
                <motion.div
                  key="blocked-inline"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="flex items-start gap-2.5 rounded-xl border border-red-500/20 bg-red-500/8 px-4 py-3 mb-3">
                    <Lock className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="text-red-300 text-sm font-medium leading-snug">{generationBlockedMsg}</p>
                      <button
                        type="button"
                        onClick={() => { setUpgradeReason("limit"); setShowUpgradeModal(true); }}
                        className="text-xs text-violet-400 hover:text-violet-300 underline mt-1 transition-colors"
                      >
                        Upgrade now to continue
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setGenerationBlockedMsg(null)}
                      className="text-red-400/40 hover:text-red-400/70 transition-colors shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="pt-1 flex justify-end">
              {isLimited ? (
                <Button
                  type="button"
                  size="lg"
                  onClick={() => { setUpgradeReason("limit"); setShowUpgradeModal(true); }}
                  className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-semibold px-8 rounded-xl shadow-lg shadow-violet-900/40 transition-all duration-200 hover:scale-[1.03] active:scale-[0.99]"
                >
                  <Crown className="w-4 h-4 mr-2" /> Upgrade to Generate
                </Button>
              ) : (
                <Button
                  type="submit"
                  size="lg"
                  disabled={isLoading}
                  className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-semibold px-8 rounded-xl shadow-lg shadow-violet-900/40 transition-all duration-200 hover:scale-[1.03] active:scale-[0.99]"
                >
                  {isLoading ? (
                    <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Generating...</>
                  ) : (
                    <><Sparkles className="w-4 h-4 mr-2" /> Generate Campaign</>
                  )}
                </Button>
              )}
            </div>
          </form>
        </Form>
      </div>
      </div>

      <div className="relative z-10">
      <AnimatePresence mode="wait">
        {isLoading && !generatedContent && (
          <motion.div
            key="skeleton"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="flex items-center gap-2.5 mb-5">
              <Loader2 className="w-3.5 h-3.5 text-violet-400 animate-spin shrink-0" />
              <AnimatePresence mode="wait">
                <motion.span
                  key={loadingMsgIdx}
                  initial={{ opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="text-sm text-white/55 font-medium"
                >
                  {LOADING_MESSAGES[loadingMsgIdx]}
                </motion.span>
              </AnimatePresence>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {platforms.map((p, i) => {
              const config = PLATFORM_CONFIG[p];
              return (
                <div
                  key={p}
                  className="rounded-2xl border border-white/6 overflow-hidden"
                  style={{ background: "rgba(255,255,255,0.02)" }}
                >
                  <div className={`h-0.5 bg-gradient-to-r ${config.accentColor} opacity-40`} />
                  <div className={`flex items-center gap-2.5 px-5 py-3.5 ${config.bgColor} border-b border-white/5`}>
                    <div className="w-4 h-4 rounded bg-white/10 animate-pulse" />
                    <div className="h-3.5 w-24 rounded bg-white/8 animate-pulse" />
                  </div>
                  <div className="px-5 py-5 space-y-4">
                    {[100, 80, 60, 90].map((w, j) => (
                      <div key={j} className={`h-3 w-[${w}%] rounded bg-white/5 animate-pulse`} style={{ width: `${w}%`, animationDelay: `${j * 0.15}s` }} />
                    ))}
                  </div>
                </div>
              );
            })}
            </div>
          </motion.div>
        )}

        {generatedContent && !isLoading && (
          <motion.div
            key="content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-5"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/8 px-4 py-3"
              style={{ background: "rgba(124,58,237,0.06)", backdropFilter: "blur(12px)" }}
            >
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-xs text-white/60 font-medium">Campaign ready</span>
                <span className="text-xs text-white/30 hidden sm:block">·</span>
                <span className="text-xs text-white/35 hidden sm:block truncate max-w-[180px]">"{generatedContent.idea}"</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCopyAll}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-all duration-200
                    ${copiedAll
                      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                      : "bg-white/5 hover:bg-white/10 text-white/60 hover:text-white border-white/10 hover:border-white/20"
                    }`}
                >
                  {copiedAll ? <><Check className="w-3 h-3" /> All Copied!</> : <><Copy className="w-3 h-3" /> Copy All</>}
                </button>
                <button
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-white/10 hover:border-white/20 bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-all duration-200"
                >
                  <Download className="w-3 h-3" /> Download .txt
                </button>
                <button
                  onClick={handleFavoriteToggle}
                  disabled={favoriteLoading}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-all duration-200 ${
                    isFavorited
                      ? "bg-pink-500/15 text-pink-400 border-pink-500/30"
                      : "bg-white/5 hover:bg-white/10 text-white/60 hover:text-white border-white/10 hover:border-white/20"
                  }`}
                >
                  {favoriteLoading
                    ? <Loader2 className="w-3 h-3 animate-spin" />
                    : <Heart className={`w-3 h-3 transition-all ${isFavorited ? "fill-pink-400" : ""}`} />
                  }
                  {isFavorited ? "Saved" : "Save"}
                </button>
              </div>
            </motion.div>

            <AnimatePresence>
              {showPostGenNudge && !showUpgradeModal && (
                <motion.div
                  key="post-gen-nudge"
                  initial={{ opacity: 0, y: -8, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: "auto" }}
                  exit={{ opacity: 0, y: -8, height: 0 }}
                  transition={{ duration: 0.3 }}
                  className="overflow-hidden"
                >
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-violet-500/20 bg-violet-500/[0.06] px-4 py-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <Sparkles className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                      <p className="text-xs text-white/65 truncate">
                        Imagine generating 10x more content like this...
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => { setUpgradeReason("limit"); setShowUpgradeModal(true); }}
                        className="text-xs font-semibold text-violet-300 hover:text-violet-200 transition-colors"
                      >
                        Upgrade
                      </button>
                      <button
                        onClick={() => {
                          setShowPostGenNudge(false);
                          try { sessionStorage.setItem("postGenNudgeDismissed", "1"); } catch {}
                        }}
                        className="text-white/25 hover:text-white/50 transition-colors"
                        aria-label="Dismiss"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.div
              className="grid grid-cols-1 lg:grid-cols-2 gap-5"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
            >
              {platforms.map((platform, i) => (
                <PlatformCard
                  key={platform}
                  platform={platform}
                  content={generatedContent.content?.[platform]}
                  onRegenerate={() => handleRegenerate(platform)}
                  isRegenerating={regeneratingPlatform === platform}
                  index={i}
                />
              ))}
            </motion.div>

            <CampaignScorePanel data={generatedContent} analysis={contentAnalysis} analysisLoading={analysisLoading} />

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="rounded-xl border border-violet-500/20 bg-gradient-to-r from-violet-500/8 to-purple-500/6 p-4 flex items-center gap-3"
            >
              <div className="w-9 h-9 rounded-xl bg-violet-500/20 flex items-center justify-center text-lg shrink-0">📦</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white/80">Want Reel Script + Carousel + LinkedIn too?</p>
                <p className="text-xs text-white/40 mt-0.5">Content Pack generates all 5 formats from one idea</p>
              </div>
              <a
                href={`/pack?idea=${encodeURIComponent(generatedContent?.idea ?? "")}`}
                className="shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-all"
              >
                <Crown className="w-3.5 h-3.5" /> Try Pack
              </a>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
}
