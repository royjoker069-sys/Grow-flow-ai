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

### Frontend (`artifacts/content-engine/`)
- React + Vite, dark glassmorphism theme
- Pages: Home (landing), Generate, History, Hooks Generator
- Auth: Clerk with custom sign-in/sign-up routes
- API hooks via Orval-generated `@workspace/api-client-react`
- Framer Motion animations throughout

### Backend (`artifacts/api-server/`)
- Express 5 + Clerk middleware
- Routes: `/api/content/generate`, `/api/content/variations`, `/api/content/history`, `/api/hooks/generate`, `/api/content/stats`
- OpenAI `gpt-5.2` for content generation
- All routes require auth (`getAuth` from `@clerk/express`)

### Database (`lib/db/`)
- PostgreSQL via Drizzle ORM
- Tables: `content_generations` (userId, idea, contentType, tone, content JSON)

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
