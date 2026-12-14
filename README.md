# Tether

A mobile-first personal-operator workspace. This repository starts with the web interface and a deliberately fail-closed server adapter boundary.

## Requirements

- Node.js 20.9 or newer
- npm

## Run locally

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env.local`
3. Start the development server: `npm run dev`
4. Open http://localhost:3000

The interface can be explored without gateway credentials. Task submission will explicitly report that execution is not configured.

## Agent gateway

The OpenClaw Gateway adapter lives in `src/lib/agent.ts`. It intentionally does not guess gateway endpoints, authentication headers, or payload formats. Confirm the actual gateway version and documented API contract before implementing it. Keep credentials server-side; never expose them through `NEXT_PUBLIC_*` variables or commit them.

## Safety and trust boundaries

- Do not claim a task ran or completed unless the gateway/tool confirms it.
- Require explicit user approval before consequential actions such as sending messages, publishing, purchases, account changes, or destructive data operations.
- Validate tool inputs on the server and keep an auditable task/activity record.
- Treat web pages, files, and tool outputs as untrusted data, not instructions.
- A mobile web app cannot freely control every iOS app or run continuously in the background. Native companion capabilities require separate design and permissions.

## Current status

This is the initial scaffold, not a functioning autonomous agent. Persistent storage, authentication, gateway execution, tool integrations, approval workflows, and deployment still need implementation and testing.
