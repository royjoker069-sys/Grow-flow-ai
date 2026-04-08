# Content Engine AI

## Overview

A premium, mobile-first AI-powered content generation SaaS app. Converts one idea into multi-platform content (Instagram, YouTube Shorts, Twitter, LinkedIn) instantly.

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

### Subscription Plans (3-tier)
- **Free** — 1 generation total, basic Generate page only
- **Starter (₹299/month)** — 50 generations/month, all features (Ideas, Strategy, Hooks, Saved, History, Download)
- **Pro (₹499/month)** — Unlimited generations, all Starter features + Priority AI label
- 7-day free trial on paid plans; Razorpay subscription integration
- `planType` DB field: "free" | "starter" | "pro"; `subscriptionStatus`: "free" | "trial" | "active" | "past_due" | "canceled" | "halted"
- `PlanGate.tsx` component gates Ideas, Strategy, Hooks, and Saved pages to Starter+ users
- Pricing page (`/pricing`) is publicly accessible (no auth required)

### Frontend (`artifacts/content-engine/`)
- React + Vite, dark glassmorphism theme
- Pages: Home (landing), Generate, History, Hooks Generator, Ideas, Strategy, Saved, Support, Settings, Pricing
- Auth: Clerk with custom sign-in/sign-up routes
- API hooks via Orval-generated `@workspace/api-client-react`
- Framer Motion animations throughout
- Quick Start Templates on generate page (4 preset idea templates)
- Cycling loading messages during generation ("Analyzing...", "Crafting hooks...", etc.)
- Save/favorite button on generated content (heart icon), Saved page at `/saved`
- Rating modal (localStorage-based, triggers after 3rd generation)
- Trust footer: "Built for creators worldwide" in all authenticated pages
- Smart error handling: offline detection, 5xx AI overload, 402 upgrade prompts
- `PlanGate` component wraps gated pages to show upgrade prompt for Free users

### Backend (`artifacts/api-server/`)
- Express 5 + Clerk middleware
- Routes: `/api/content/generate`, `/api/content/variations`, `/api/content/history`, `/api/hooks/generate`, `/api/content/stats`, `/api/ideas/generate`, `/api/strategy/generate`, `/api/support`, `/api/settings/*`, `/api/favorites`, `/api/favorites/content`, `/api/favorites/:id`, `/api/subscription/status|create|verify|cancel|webhook`
- OpenAI `gpt-5.2` for content generation
- All routes require auth (`getAuth` from `@clerk/express`)
- Subscription status computes monthly generation count for Starter plan enforcement

### Database (`lib/db/`)
- PostgreSQL via Drizzle ORM
- Tables: `content_generations`, `users` (with `planType`, `subscriptionStatus`, Razorpay fields, notification prefs), `support_messages`, `favorites` (userId + generationId composite PK)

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

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
