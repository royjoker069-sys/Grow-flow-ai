import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Sparkles, Zap, Globe, Clock, ArrowRight, Star, TrendingUp, CalendarDays, BarChart3, Layers, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Logo } from "@/components/Logo";

const TAGLINES = [
  "Built for creators worldwide",
  "Helping creators grow faster",
  "Early users are loving it",
];

const TESTIMONIALS = [
  {
    name: "Sarah M.",
    role: "Fitness creator · 18k followers",
    avatar: "SM",
    avatarColor: "from-pink-500 to-rose-600",
    text: "I went from spending 3 hours writing captions to 3 minutes. GrowFlow AI nails the tone for each platform — the LinkedIn posts actually sound professional, not like AI.",
    stars: 5,
  },
  {
    name: "Marcus T.",
    role: "Tech educator · 42k subscribers",
    avatar: "MT",
    avatarColor: "from-blue-500 to-violet-600",
    text: "The Twitter thread generator is insane. I generated a thread on AI that got 800 retweets. The hooks it writes are genuinely better than what I write myself.",
    stars: 5,
  },
  {
    name: "Aisha R.",
    role: "Lifestyle blogger · 31k followers",
    avatar: "AR",
    avatarColor: "from-amber-500 to-orange-600",
    text: "Finally a tool that understands that one idea needs to sound different on Instagram vs LinkedIn. My content stopped feeling robotic the moment I switched to GrowFlow.",
    stars: 5,
  },
];

const FEATURES = [
  { icon: Globe, color: "text-violet-400", bg: "from-violet-600/10", label: "Platform Native", desc: "Content perfectly formatted for each platform's algorithm and audience expectations." },
  { icon: Zap, color: "text-purple-400", bg: "from-purple-600/10", label: "Viral Hooks", desc: "Stop the scroll with AI-generated hooks tested against top-performing content patterns." },
  { icon: Clock, color: "text-pink-400", bg: "from-pink-600/10", label: "Save Hours", desc: "What used to take hours of formatting now happens in exactly one click." },
  { icon: Layers, color: "text-blue-400", bg: "from-blue-600/10", label: "Style Modes", desc: "Switch between Casual, Bold, Storytelling, and Professional to match your voice.", pro: true },
  { icon: CalendarDays, color: "text-emerald-400", bg: "from-emerald-600/10", label: "Content Calendar", desc: "Plan your whole week of content across all platforms from one view.", pro: true },
  { icon: BarChart3, color: "text-amber-400", bg: "from-amber-600/10", label: "Performance Insights", desc: "Track your consistency, content mix, and growth trends over time.", pro: true },
];

export default function Home() {
  const [taglineIdx, setTaglineIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setTaglineIdx(i => (i + 1) % TAGLINES.length);
    }, 2800);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground overflow-hidden selection:bg-primary/30">
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-violet-600/20 blur-[120px] rounded-full mix-blend-screen" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-purple-600/20 blur-[120px] rounded-full mix-blend-screen" />
        <div className="absolute top-[40%] right-[20%] w-[30%] h-[30%] bg-pink-600/10 blur-[100px] rounded-full mix-blend-screen" />
      </div>

      <nav className="relative z-10 flex items-center justify-between px-6 py-4 max-w-7xl mx-auto">
        <Logo size="md" />
        <div className="flex items-center gap-4">
          <Link href="/sign-in">
            <span className="text-sm font-medium text-muted-foreground hover:text-foreground cursor-pointer transition-colors">
              Sign In
            </span>
          </Link>
          <Link href="/sign-up">
            <Button className="bg-primary hover:bg-primary/90 text-primary-foreground glow-primary rounded-full px-6">
              Get Started
            </Button>
          </Link>
        </div>
      </nav>

      <div className="relative z-10 flex items-center justify-center gap-6 py-3 px-4 border-y border-white/5 bg-white/[0.015]">
        <div className="flex items-center gap-1">
          {[1,2,3,4,5].map(i => <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />)}
        </div>
        <span className="text-sm font-semibold text-white/80">4.8/5</span>
        <span className="w-px h-4 bg-white/10" />
        <AnimatePresence mode="wait">
          <motion.span
            key={taglineIdx}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.35 }}
            className="text-sm text-white/50"
          >
            {TAGLINES[taglineIdx]}
          </motion.span>
        </AnimatePresence>
        <span className="w-px h-4 bg-white/10" />
        <span className="text-sm text-white/50"><span className="text-white/80 font-semibold">2,400+</span> creators</span>
      </div>

      <main className="relative z-10 flex flex-col items-center justify-center px-4 pt-20 pb-24 text-center max-w-5xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 mb-8 backdrop-blur-md">
          <span className="flex w-2 h-2 rounded-full bg-primary animate-pulse" />
          <span className="text-sm font-medium text-white/80">Content Generation 2.0 is here</span>
        </div>

        <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold tracking-tight mb-8 leading-[1.1] bg-clip-text text-transparent bg-gradient-to-b from-white via-white/90 to-white/50">
          One idea.<br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-purple-600">
            Every platform.
          </span>
        </h1>

        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mb-12 leading-relaxed">
          Turn a single thought into highly-engaging Twitter threads, LinkedIn posts, Instagram captions, and YouTube Shorts scripts in seconds.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto mb-6">
          <Link href="/sign-up">
            <Button size="lg" className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground glow-primary rounded-full px-8 h-14 text-base">
              Start Generating Free <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
          <Link href="/pricing">
            <Button size="lg" variant="ghost" className="w-full sm:w-auto rounded-full px-8 h-14 text-base border border-white/10 text-white/70 hover:text-white hover:border-white/20 hover:bg-white/5">
              View pricing
            </Button>
          </Link>
        </div>

        <p className="text-xs text-white/30 mb-20">No credit card required · Free plan available · Cancel anytime</p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-left w-full max-w-4xl">
          {FEATURES.map(({ icon: Icon, color, bg, label, desc, pro }) => (
            <div key={label} className="glass-panel p-6 rounded-2xl relative group overflow-hidden">
              <div className={`absolute inset-0 bg-gradient-to-br ${bg} to-transparent opacity-0 group-hover:opacity-100 transition-opacity`} />
              <div className="flex items-start justify-between mb-4">
                <Icon className={`w-8 h-8 ${color}`} />
                {pro && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-500/15 text-violet-300 border border-violet-500/20">
                    PRO
                  </span>
                )}
              </div>
              <h3 className="font-semibold text-lg mb-2 text-white/90">{label}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </main>

      <section className="relative z-10 py-24 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 mb-4 text-xs font-medium text-white/60">
              <TrendingUp className="w-3.5 h-3.5 text-violet-400" /> Early creators are loving it
            </div>
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-3">Real results from real creators</h2>
            <p className="text-white/50 text-base">Join thousands already growing faster with GrowFlow AI.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {TESTIMONIALS.map((t, i) => (
              <motion.div
                key={t.name}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="glass-panel rounded-2xl p-6 relative overflow-hidden"
              >
                <div className="flex items-center gap-1 mb-4">
                  {Array.from({ length: t.stars }).map((_, j) => (
                    <Star key={j} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-sm text-white/70 leading-relaxed mb-5">"{t.text}"</p>
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${t.avatarColor} flex items-center justify-center text-white font-bold text-xs`}>
                    {t.avatar}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">{t.name}</div>
                    <div className="text-[11px] text-white/40">{t.role}</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative z-10 py-20 px-4">
        <div className="max-w-2xl mx-auto text-center">
          <div className="glass-panel rounded-3xl p-10 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-violet-600/15 to-purple-600/10 pointer-events-none" />
            <div className="relative z-10">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center mx-auto mb-5 shadow-lg shadow-violet-900/40">
                <Sparkles className="w-7 h-7 text-white" />
              </div>
              <h2 className="text-3xl font-bold text-white mb-3">Start creating today</h2>
              <p className="text-white/50 mb-6">One idea. Four platforms. Seconds. Try it free — no card needed.</p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center mb-5">
                {["Instagram", "YouTube Shorts", "Twitter Thread", "LinkedIn"].map(p => (
                  <span key={p} className="inline-flex items-center gap-1 text-xs text-white/50 px-2.5 py-1 rounded-full border border-white/8 bg-white/[0.03]">
                    <Check className="w-3 h-3 text-violet-400" /> {p}
                  </span>
                ))}
              </div>
              <Link href="/sign-up">
                <Button size="lg" className="bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white font-semibold glow-primary rounded-full px-10 h-12 shadow-lg shadow-violet-900/40">
                  Get started free <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/6 py-10 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <Logo size="sm" />
          <div className="flex items-center gap-6 text-xs text-white/35">
            <Link href="/pricing"><span className="hover:text-white/60 transition-colors cursor-pointer">Pricing</span></Link>
            <Link href="/terms"><span className="hover:text-white/60 transition-colors cursor-pointer">Terms</span></Link>
            <Link href="/privacy"><span className="hover:text-white/60 transition-colors cursor-pointer">Privacy</span></Link>
            <Link href="/support"><span className="hover:text-white/60 transition-colors cursor-pointer">Support</span></Link>
          </div>
          <span className="text-xs text-white/25">© 2025 GrowFlow AI. All rights reserved.</span>
        </div>
      </footer>
    </div>
  );
}
