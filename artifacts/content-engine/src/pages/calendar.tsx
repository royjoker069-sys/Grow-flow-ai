import { useState } from "react";
import { motion } from "framer-motion";
import { CalendarDays, Crown, Lock, ChevronLeft, ChevronRight, Plus, Sparkles, Linkedin, Twitter } from "lucide-react";
import { SiInstagram, SiYoutube } from "react-icons/si";
import { Button } from "@/components/ui/button";
import { PlanGate } from "@/components/PlanGate";
import { useSubscriptionStatus } from "@/hooks/useSubscription";
import { useLocation } from "wouter";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const PLATFORM_ICONS: Record<string, React.ReactNode> = {
  instagram: <SiInstagram className="w-3 h-3 text-pink-400" />,
  youtube: <SiYoutube className="w-3 h-3 text-red-400" />,
  twitter: <Twitter className="w-3 h-3 text-sky-400" />,
  linkedin: <Linkedin className="w-3 h-3 text-blue-400" />,
};

const PLATFORM_COLORS: Record<string, string> = {
  instagram: "bg-pink-500/10 border-pink-500/20 text-pink-300",
  youtube: "bg-red-500/10 border-red-500/20 text-red-300",
  twitter: "bg-sky-500/10 border-sky-500/20 text-sky-300",
  linkedin: "bg-blue-500/10 border-blue-500/20 text-blue-300",
};

const SAMPLE_PLAN = [
  { platform: "instagram", title: "5 habits that changed my mornings", type: "Carousel" },
  { platform: "linkedin", title: "What I learned from failing my first launch", type: "Post" },
  null,
  { platform: "twitter", title: "Thread: The creator economy is broken. Here's why.", type: "Thread" },
  { platform: "youtube", title: "I tried posting daily for 30 days — here's what happened", type: "Short" },
  { platform: "instagram", title: "Controversial take: consistency is overrated", type: "Reel" },
  null,
];

interface CalendarSlot {
  platform: string;
  title: string;
  type: string;
}

function ContentSlot({ slot, dayIndex }: { slot: CalendarSlot | null; dayIndex: number }) {
  if (!slot) {
    return (
      <div className="h-full min-h-[96px] rounded-xl border border-dashed border-white/8 flex items-center justify-center group cursor-pointer hover:border-violet-500/30 hover:bg-violet-500/5 transition-all duration-200">
        <div className="flex flex-col items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <Plus className="w-4 h-4 text-violet-400" />
          <span className="text-[10px] text-violet-400 font-medium">Add content</span>
        </div>
      </div>
    );
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: dayIndex * 0.06 }}
      className={`rounded-xl border p-3 cursor-pointer hover:scale-[1.02] transition-all duration-200 ${PLATFORM_COLORS[slot.platform]}`}
    >
      <div className="flex items-center gap-1.5 mb-2">
        {PLATFORM_ICONS[slot.platform]}
        <span className="text-[10px] font-semibold uppercase tracking-wider opacity-70">{slot.type}</span>
      </div>
      <p className="text-xs font-medium leading-snug line-clamp-3">{slot.title}</p>
    </motion.div>
  );
}

export default function ContentCalendar() {
  const { data: sub } = useSubscriptionStatus();
  const [, setLocation] = useLocation();

  const isPro = sub?.planType === "pro";

  const today = new Date();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay() + 1);

  const weekDates = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    return d;
  });

  return (
    <PlanGate requiredPlan="pro" featureName="Content Calendar" description="Plan and visualize your entire week of content across every platform — available on the Infinity plan (₹399/month).">
      <div className="space-y-8 pb-16">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold tracking-tight mb-1.5 flex items-center gap-3">
              <CalendarDays className="w-7 h-7 text-violet-400" />
              Content Calendar
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gradient-to-r from-violet-600/20 to-purple-600/20 border border-violet-500/25 text-violet-300">
                <Crown className="w-2.5 h-2.5" /> PRO
              </span>
            </h1>
            <p className="text-white/50 text-sm">Plan your week. Post with intention. Stay consistent.</p>
          </div>
          <Button
            className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-semibold text-sm shadow-lg shadow-violet-900/40 rounded-xl shrink-0"
            onClick={() => setLocation("/generate")}
          >
            <Sparkles className="w-4 h-4 mr-2" /> Generate Ideas
          </Button>
        </div>

        <div className="rounded-2xl border border-white/8 overflow-hidden"
          style={{
            background: "linear-gradient(135deg, rgba(124,58,237,0.06) 0%, rgba(255,255,255,0.02) 100%)",
            backdropFilter: "blur(20px)",
          }}
        >
          <div className="grid grid-cols-7 border-b border-white/6">
            {weekDates.map((date, i) => {
              const isToday = date.toDateString() === today.toDateString();
              return (
                <div key={i} className={`py-3 px-2 text-center border-r border-white/5 last:border-r-0 ${isToday ? "bg-violet-600/10" : ""}`}>
                  <div className="text-[10px] font-semibold text-white/40 uppercase tracking-widest">{DAYS[i]}</div>
                  <div className={`text-sm font-bold mt-0.5 ${isToday ? "text-violet-400" : "text-white/70"}`}>
                    {date.getDate()}
                  </div>
                  {isToday && <div className="w-1.5 h-1.5 rounded-full bg-violet-400 mx-auto mt-1" />}
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-7 gap-0">
            {SAMPLE_PLAN.map((slot, i) => (
              <div key={i} className={`p-2 border-r border-white/5 last:border-r-0 min-h-[120px] ${i === new Date(today).getDay() - 1 ? "bg-violet-600/5" : ""}`}>
                <ContentSlot slot={slot} dayIndex={i} />
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-white/8 p-5"
            style={{ background: "rgba(255,255,255,0.02)", backdropFilter: "blur(16px)" }}
          >
            <h3 className="font-semibold text-white/90 mb-4 text-sm">This week at a glance</h3>
            <div className="space-y-3">
              {[
                { label: "Pieces planned", value: "5 / 7 days", color: "text-violet-400" },
                { label: "Platforms covered", value: "4 / 4", color: "text-emerald-400" },
                { label: "Formats mixed", value: "5 types", color: "text-purple-400" },
                { label: "Rest days", value: "2 days", color: "text-white/40" },
              ].map(({ label, value, color }) => (
                <div key={label} className="flex items-center justify-between">
                  <span className="text-xs text-white/50">{label}</span>
                  <span className={`text-xs font-semibold ${color}`}>{value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-white/8 p-5"
            style={{ background: "rgba(255,255,255,0.02)", backdropFilter: "blur(16px)" }}
          >
            <h3 className="font-semibold text-white/90 mb-4 text-sm">Platform distribution</h3>
            <div className="space-y-2.5">
              {[
                { platform: "instagram", label: "Instagram", count: 2, total: 5, color: "bg-pink-500" },
                { platform: "youtube", label: "YouTube Shorts", count: 1, total: 5, color: "bg-red-500" },
                { platform: "twitter", label: "Twitter / X", count: 1, total: 5, color: "bg-sky-500" },
                { platform: "linkedin", label: "LinkedIn", count: 1, total: 5, color: "bg-blue-500" },
              ].map(({ platform, label, count, total, color }) => (
                <div key={platform}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      {PLATFORM_ICONS[platform]}
                      <span className="text-xs text-white/60">{label}</span>
                    </div>
                    <span className="text-xs text-white/40">{count}</span>
                  </div>
                  <div className="h-1 rounded-full bg-white/6 overflow-hidden">
                    <div className={`h-full rounded-full ${color}`} style={{ width: `${(count / total) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </PlanGate>
  );
}
