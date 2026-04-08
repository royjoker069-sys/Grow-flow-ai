import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Package2, Sparkles, Copy, Check, ChevronDown, Crown, Zap,
  Instagram, Film, LayoutGrid, Twitter, Linkedin, Lock
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useSubscriptionStatus } from "@/hooks/useSubscription";
import { useLocation } from "wouter";

const TONES = ["Professional", "Casual", "Aggressive", "Inspirational", "Educational"] as const;
const CONTENT_TYPES = ["Educational", "Story", "Viral", "Product/Service", "Opinion"] as const;

interface PackResult {
  idea: string;
  isPro: boolean;
  isCreator: boolean;
  instagram?: { caption: string };
  reel?: { script: string };
  carousel?: { slides: string[] };
  twitter?: { thread: string[] };
  linkedin?: { post: string };
}

function CopyBtn({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); };
  return (
    <button onClick={copy} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/6 hover:bg-white/10 text-white/50 hover:text-white text-xs transition-all shrink-0">
      {copied ? <><Check className="w-3 h-3 text-emerald-400" />{label || "Copied!"}</> : <><Copy className="w-3 h-3" />{label || "Copy"}</>}
    </button>
  );
}

function SectionCard({
  icon: Icon,
  title,
  badge,
  color,
  children,
  delay,
  locked,
  lockedReason,
}: {
  icon: any;
  title: string;
  badge?: string;
  color: string;
  children: React.ReactNode;
  delay: number;
  locked?: boolean;
  lockedReason?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className={`rounded-2xl border ${locked ? "bg-white/[0.01] border-white/5" : "bg-white/[0.035] border-white/10 hover:border-white/15 transition-all"}`}
    >
      <div className={`flex items-center gap-2.5 px-4 py-3 border-b ${locked ? "border-white/5" : "border-white/8"}`}>
        <div className={`w-7 h-7 rounded-lg ${color} flex items-center justify-center`}>
          <Icon className="w-3.5 h-3.5" />
        </div>
        <span className={`text-sm font-semibold ${locked ? "text-white/30" : "text-white/80"}`}>{title}</span>
        {badge && (
          <span className={`ml-auto text-[10px] px-2 py-0.5 rounded-full border font-semibold ${locked ? "bg-white/4 text-white/20 border-white/8" : "bg-violet-500/12 text-violet-300 border-violet-500/20"}`}>
            {badge}
          </span>
        )}
        {locked && <Lock className="w-3.5 h-3.5 text-white/20 ml-auto" />}
      </div>
      <div className={`p-4 ${locked ? "opacity-40" : ""}`}>
        {locked ? (
          <div className="text-center py-4">
            <Crown className="w-6 h-6 text-white/20 mx-auto mb-2" />
            <p className="text-white/25 text-xs">{lockedReason || "Upgrade to unlock"}</p>
          </div>
        ) : children}
      </div>
    </motion.div>
  );
}

export default function ContentPack() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const { data: sub } = useSubscriptionStatus();
  const prefill = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("idea") ?? "" : "";
  const [idea, setIdea] = useState(prefill);
  const [tone, setTone] = useState<string>("Professional");
  const [contentType, setContentType] = useState<string>("Educational");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PackResult | null>(null);

  const isPro = sub?.planType === "pro" && (sub?.plan === "active" || sub?.plan === "trial");
  const isCreator = ["starter", "spark", "pro"].includes(sub?.planType ?? "") && (sub?.plan === "active" || sub?.plan === "trial");
  const isFree = !isCreator;

  const generate = async () => {
    if (!idea.trim()) {
      toast({ title: "Enter your idea first", variant: "destructive" });
      return;
    }
    if (isFree) {
      toast({ title: "Creator plan required", description: "Upgrade to Creator or Infinity to use Content Pack", variant: "destructive" });
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/content/pack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ idea, tone, contentType }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        if (res.status === 402) {
          toast({ title: "Upgrade required", description: err.message, variant: "destructive" });
          return;
        }
        throw new Error(err.error || "Generation failed");
      }
      const data = await res.json();
      setResult(data);
    } catch (err: any) {
      toast({ title: "Generation failed", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500/25 to-purple-500/25 border border-violet-500/20 flex items-center justify-center">
              <Package2 className="w-4.5 h-4.5 text-violet-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-white">Content Pack</h1>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-300 border border-violet-500/20 font-semibold">BETA</span>
              </div>
              <p className="text-white/40 text-sm">One idea → 5 platform-ready pieces simultaneously</p>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1.5 mt-3">
            {[
              { label: "Instagram", icon: "📸", locked: false },
              { label: "Reel Script", icon: "🎬", locked: !isPro },
              { label: "Carousel", icon: "🃏", locked: !isPro },
              { label: "Twitter", icon: "🐦", locked: false },
              { label: "LinkedIn", icon: "💼", locked: !isPro },
            ].map(({ label, icon, locked }) => (
              <div key={label} className={`flex flex-col items-center gap-1 py-2 px-1 rounded-xl border text-center ${locked ? "bg-white/2 border-white/5 opacity-40" : "bg-white/[0.03] border-white/8"}`}>
                <span className="text-base">{icon}</span>
                <span className="text-[9px] text-white/50 font-medium leading-tight">{label}</span>
                {locked && <Lock className="w-2.5 h-2.5 text-white/20" />}
              </div>
            ))}
          </div>
          {!isPro && isCreator && (
            <p className="text-[10px] text-white/30 mt-2 text-center">
              Creator plan: Instagram + Twitter · <button onClick={() => setLocation("/pricing")} className="text-violet-400 hover:underline">Upgrade to Infinity</button> for all 5 formats
            </p>
          )}
          {isFree && (
            <div className="mt-3 rounded-xl bg-amber-500/8 border border-amber-500/20 p-3 flex items-center gap-2.5">
              <Crown className="w-4 h-4 text-amber-400 shrink-0" />
              <p className="text-xs text-amber-200/70">Content Pack requires Creator plan (₹249/mo). <button onClick={() => setLocation("/pricing")} className="text-amber-300 font-semibold hover:underline">View plans →</button></p>
            </div>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
          className="rounded-2xl bg-white/[0.03] border border-white/8 p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-1.5">Your Idea *</label>
            <textarea
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder="e.g. 5 productivity habits I stole from Navy SEALs that changed my mornings"
              rows={3}
              className="w-full px-3.5 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/25 text-sm focus:outline-none focus:border-violet-500/50 resize-none"
              style={{ color: "#ffffff" }}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-1.5">Content Type</label>
              <div className="relative">
                <select value={contentType} onChange={(e) => setContentType(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none appearance-none cursor-pointer"
                  style={{ color: "#ffffff" }}>
                  {CONTENT_TYPES.map(t => <option key={t} value={t} className="bg-[#1a1a2e]">{t}</option>)}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/30 pointer-events-none" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-white/50 uppercase tracking-wider mb-1.5">Tone</label>
              <div className="relative">
                <select value={tone} onChange={(e) => setTone(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white text-sm focus:outline-none appearance-none cursor-pointer"
                  style={{ color: "#ffffff" }}>
                  {TONES.map(t => <option key={t} value={t} className="bg-[#1a1a2e]">{t}</option>)}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-white/30 pointer-events-none" />
              </div>
            </div>
          </div>
          <button
            onClick={generate}
            disabled={loading || !idea.trim() || isFree}
            className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-semibold text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Generating all platforms...</>
            ) : (
              <><Sparkles className="w-4 h-4" />Generate Content Pack</>
            )}
          </button>
        </motion.div>

        <AnimatePresence>
          {result && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
              <div className="flex items-center gap-2 py-1">
                <span className="text-xs font-semibold text-white/50">Generated for:</span>
                <span className="text-xs text-white/70 italic">"{result.idea}"</span>
              </div>

              {result.instagram && (
                <SectionCard icon={() => <span className="text-sm">📸</span>} title="Instagram Caption" color="bg-pink-500/20 text-pink-300" delay={0}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-white/85 text-sm leading-relaxed whitespace-pre-wrap flex-1">{result.instagram.caption}</p>
                    <CopyBtn text={result.instagram.caption} />
                  </div>
                </SectionCard>
              )}

              {result.reel ? (
                <SectionCard icon={() => <span className="text-sm">🎬</span>} title="Reel Script" badge="Infinity" color="bg-red-500/20 text-red-300" delay={0.08}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-white/85 text-sm leading-relaxed whitespace-pre-wrap flex-1">{result.reel.script}</p>
                    <CopyBtn text={result.reel.script} />
                  </div>
                </SectionCard>
              ) : (
                <SectionCard icon={() => <span className="text-sm">🎬</span>} title="Reel Script" badge="Infinity" color="bg-red-500/20 text-red-300" delay={0.08} locked lockedReason="Upgrade to Infinity for Reel Scripts" />
              )}

              {result.carousel ? (
                <SectionCard icon={() => <span className="text-sm">🃏</span>} title="Carousel (5 Slides)" badge="Infinity" color="bg-amber-500/20 text-amber-300" delay={0.12}>
                  <div className="space-y-2">
                    {result.carousel.slides.map((slide, i) => (
                      <div key={i} className="flex items-start gap-2.5 p-3 rounded-xl bg-white/4 border border-white/6">
                        <span className="w-5 h-5 rounded-full bg-white/8 flex items-center justify-center text-[10px] font-bold text-white/50 shrink-0">{i + 1}</span>
                        <p className="text-white/80 text-sm flex-1 leading-snug">{slide}</p>
                        <CopyBtn text={slide} label="Copy" />
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex justify-end">
                    <CopyBtn text={result.carousel.slides.join("\n\n")} label="Copy All Slides" />
                  </div>
                </SectionCard>
              ) : (
                <SectionCard icon={() => <span className="text-sm">🃏</span>} title="Carousel (5 Slides)" badge="Infinity" color="bg-amber-500/20 text-amber-300" delay={0.12} locked lockedReason="Upgrade to Infinity for Carousel slides" />
              )}

              {result.twitter && (
                <SectionCard icon={() => <span className="text-sm">🐦</span>} title="Twitter Thread" color="bg-sky-500/20 text-sky-300" delay={0.16}>
                  <div className="space-y-2">
                    {result.twitter.thread.map((tweet, i) => (
                      <div key={i} className="flex items-start gap-2.5 p-3 rounded-xl bg-white/4 border border-white/6">
                        <span className="text-[10px] text-white/30 font-mono mt-0.5 w-4 shrink-0">{i + 1}/</span>
                        <p className="text-white/80 text-sm flex-1 leading-snug">{tweet}</p>
                        <CopyBtn text={tweet} label="Copy" />
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex justify-end">
                    <CopyBtn text={result.twitter.thread.join("\n\n")} label="Copy Thread" />
                  </div>
                </SectionCard>
              )}

              {result.linkedin ? (
                <SectionCard icon={() => <span className="text-sm">💼</span>} title="LinkedIn Post" badge="Infinity" color="bg-blue-500/20 text-blue-300" delay={0.2}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-white/85 text-sm leading-relaxed whitespace-pre-wrap flex-1">{result.linkedin.post}</p>
                    <CopyBtn text={result.linkedin.post} />
                  </div>
                </SectionCard>
              ) : (
                <SectionCard icon={() => <span className="text-sm">💼</span>} title="LinkedIn Post" badge="Infinity" color="bg-blue-500/20 text-blue-300" delay={0.2} locked lockedReason="Upgrade to Infinity for LinkedIn posts" />
              )}

              {!isPro && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
                  className="rounded-xl bg-gradient-to-r from-violet-500/10 to-purple-500/8 border border-violet-500/20 p-4 flex items-center gap-3">
                  <Crown className="w-5 h-5 text-violet-400 shrink-0" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-white/80">Get Reel Script, Carousel + LinkedIn</p>
                    <p className="text-xs text-white/40 mt-0.5">Unlock all 5 formats with Infinity plan</p>
                  </div>
                  <button onClick={() => setLocation("/pricing")}
                    className="shrink-0 px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-all">
                    Upgrade
                  </button>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
