# GrowFlow AI

## Overview

A premium, mobile-first AI-powered content generation SaaS. Converts one idea into multi-platform content (Instagram, YouTube Shorts, Twitter, LinkedIn) instantly. Branded as **GrowFlow AI** with a TrendingUp arrow logo.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Auth**: Clerk (`@clerk/react` v6, `@clerk/express` v2)
- **AI**: OpenAI via Replit AI Integrations (`gpt-5.2`)
- **Frontend**: React + Vite + Tailwind CSS v4

## Architecture

### Subscription Plans (4-tier)
- **Explorer (Free)** — 3 free trials per tool (all features accessible as trials)
- **Spark (₹99/month)** — 15 generations/month; monthly only, no discounts; `planType="spark"` in DB
- **Creator (₹249/month)** — 50 generations/month; all tools including Improve Competitor Content; `planType="starter"` in DB
- **Infinity (₹399/month)** — Unlimited generations; all Creator features + Content Calendar, Performance Insights, Viral Score™, Trend Engine (unlimited), AI Writing Styles, Multi-Variation; `planType="pro"` in DB
- Razorpay subscription integration; `planType` DB field: "free" | "spark" | "starter" | "pro"
- `subscriptionStatus`: "free" | "trial" | "active" | "past_due" | "canceled" | "halted"
- `PlanGate.tsx` gates: all tools with 3 free trials; Calendar/Insights to "pro" plan
- `requirePlanOrTrial(toolKey)` middleware: checks plan, then 3 free trials per tool, then 402
- Pricing page (`/pricing`) and legal pages are publicly accessible

### Frontend (`artifacts/content-engine/`)
- React + Vite, dark glassmorphism theme
- **Pages**: Home (landing), Generate, History, Hooks Generator, Ideas, Strategy, Trend Engine, Improve Competitor Content, Bio Generator (`/bio`), Caption Enhancer (`/caption`), Saved, Content Calendar, Performance Insights, Support, Settings, Pricing, Privacy Policy, Terms & Conditions
- **Branding**: GrowFlow AI with `Logo.tsx` (TrendingUp arrow icon + gradient text)
- **Home page**: Rating bar (4.8/5 ★), rotating taglines, feature grid with Pro callouts, testimonials (3 creator cards), CTA section, footer with Privacy/Terms links
- **Generate page**: Quick Start Templates, Pro Features panel (Viral Mode, Multi-Variation, Style Modes — Pro-locked with lock icon + upgrade modal)
- **Content Calendar** (`/calendar`): Pro-only 7-day visual calendar with platform distribution stats
- **Performance Insights** (`/insights`): Pro-only stats dashboard (total gens, month count, streaks, style breakdown, activity chart)
- **Privacy Policy** (`/privacy`): Public page, full privacy policy
- **Terms & Conditions** (`/terms`): Public page, full T&C
- **Notification system**: `NotificationBanner.tsx` (trial ending/expired/payment failed), `NotificationPermissionModal.tsx` (browser push permission prompt after 2.5s)
- Auth: Clerk with custom sign-in/sign-up routes
- API hooks via Orval-generated `@workspace/api-client-react`
- Framer Motion animations throughout
- `UpgradeModal.tsx`: Supports "limit" | "expired" | "blocked" | "pro_feature" reasons; plan selector (Starter/Pro); named feature unlock title for Pro features
- Footer in layout: Privacy / Terms / Support links + "© GrowFlow AI"

### Backend (`artifacts/api-server/`)
- Express 5 + Clerk middleware
- Routes: `/api/content/generate`, `/api/content/variations`, `/api/content/history`, `/api/hooks/generate`, `/api/content/stats`, `/api/ideas/generate`, `/api/strategy/generate`, `/api/support`, `/api/settings/*`, `/api/favorites`, `/api/favorites/content`, `/api/favorites/:id`, `/api/subscription/status|create|verify|cancel|webhook`, `/api/bio/generate`, `/api/caption/enhance`, `/api/daily/today|complete|streak`, `/api/content/pack`
- OpenAI `gpt-5.2` for content generation
- All routes require auth (`getAuth` from `@clerk/express`)
- Subscription status computes monthly generation count for Starter plan enforcement

### Database (`lib/db/`)
- PostgreSQL via Drizzle ORM
- Tables: `content_generations`, `users` (with `planType`, `subscriptionStatus`, Razorpay fields, `weeklyDigest` notification pref, `currentStreak` int, `lastStreakDate` text), `support_messages`, `favorites` (userId + generationId composite PK), `daily_plans` (id, userId, date, idea, hook, cta, completedAt, createdAt)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Environment Variables (auto-provisioned)

- `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PUBLISHABLE_KEY` — Clerk auth
- `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` — OpenAI via Replit
- `DATABASE_URL` + PG vars — PostgreSQL
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `VITE_RAZORPAY_KEY_ID` — Razorpay payments
- `SESSION_SECRET` — session management

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
