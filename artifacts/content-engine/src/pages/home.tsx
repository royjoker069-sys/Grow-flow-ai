import { useState, useEffect } from "react";
import { Link, Redirect, Switch, Route, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Sparkles, Zap, Globe, Clock, ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground overflow-hidden selection:bg-primary/30">
      {/* Background effects */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-violet-600/20 blur-[120px] rounded-full mix-blend-screen" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-purple-600/20 blur-[120px] rounded-full mix-blend-screen" />
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-[0.03] mix-blend-overlay" />
      </div>

      <nav className="relative z-10 flex items-center justify-between px-6 py-4 max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-purple-600 flex items-center justify-center glow-primary">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-white/70">
            Content Engine AI
          </span>
        </div>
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

      <main className="relative z-10 flex flex-col items-center justify-center px-4 pt-24 pb-32 text-center max-w-5xl mx-auto">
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

        <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
          <Link href="/sign-up">
            <Button size="lg" className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground glow-primary rounded-full px-8 h-14 text-base">
              Start Generating Free <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-32 text-left w-full max-w-4xl">
          <div className="glass-panel p-6 rounded-2xl relative group overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-violet-600/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <Globe className="w-8 h-8 text-violet-400 mb-4" />
            <h3 className="font-semibold text-lg mb-2 text-white/90">Platform Native</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Content perfectly formatted for each platform's unique algorithm and audience expectations.
            </p>
          </div>
          <div className="glass-panel p-6 rounded-2xl relative group overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-600/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <Zap className="w-8 h-8 text-purple-400 mb-4" />
            <h3 className="font-semibold text-lg mb-2 text-white/90">Viral Hooks</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Stop the scroll with AI-generated hooks tested against top-performing content patterns.
            </p>
          </div>
          <div className="glass-panel p-6 rounded-2xl relative group overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-pink-600/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <Clock className="w-8 h-8 text-pink-400 mb-4" />
            <h3 className="font-semibold text-lg mb-2 text-white/90">Save Hours</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">
              What used to take hours of formatting and rewriting now happens in exactly one click.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
