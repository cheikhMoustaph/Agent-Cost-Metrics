# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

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

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

## Artifacts

### AgentCost.io (`artifacts/agentcost`)
- **Type**: react-vite
- **Preview path**: `/`
- **Description**: Free AI agent cost calculator for developers. Estimates monthly LLM, tool, memory, and workflow costs.
- **Architecture**: Fully client-side. No backend. No database.
- **Key files**:
  - `src/lib/models.ts` — LLM model pricing data
  - `src/lib/calculations.ts` — cost calculation logic + formatters
  - `src/lib/presets.ts` — preset agent configurations
  - `src/components/Calculator.tsx` — input form
  - `src/components/Results.tsx` — cost result cards + copy/share
  - `src/components/Suggestions.tsx` — rule-based optimization suggestions
  - `src/components/ModelTable.tsx` — model comparison table
  - `src/components/Presets.tsx` — preset buttons
  - `src/components/Waitlist.tsx` — email waitlist (localStorage)
- **Theme**: Dark-first (navy/slate background, indigo/violet accent)
- **Fonts**: Inter + JetBrains Mono

### API Server (`artifacts/api-server`)
- **Type**: api
- **Preview path**: `/api`
- **Description**: Express 5 backend. Currently only has health check endpoint.

### Canvas (`artifacts/mockup-sandbox`)
- **Type**: design (mockup sandbox)
- **Preview path**: `/__mockup`
