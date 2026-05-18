# CAMPUSFIX AI

A production-oriented full-stack smart campus management platform for AI issue triage, realtime campus operations, and GPS bus tracking.

## Stack

- Next.js App Router, React, TypeScript, Tailwind CSS
- Clerk Authentication with Google OAuth and role-based access
- Supabase PostgreSQL through Prisma
- Socket.IO realtime server for Render
- Cloudinary image uploads
- Google Maps live bus tracking
- Vercel-ready Next.js frontend and Render-ready Socket.IO backend
- Prisma schema/client and seed data
- Hybrid AI categorization: local rules plus optional OpenAI
- Vitest for unit coverage

## Setup

1. Copy `.env.example` to `.env`.
2. Fill Clerk, Supabase Postgres, Cloudinary, Google Maps, and OpenAI values.
3. Install dependencies with `npm.cmd install` on Windows PowerShell.
4. Run `npm.cmd run db:generate`.
5. Run `npm.cmd run db:push` and `npm.cmd run db:seed`.
6. Start locally with `npm.cmd run dev`.

Use Clerk public metadata `role` with values `STUDENT`, `ADMIN`, or `DRIVER`.

## Main Routes

- `/sign-in`
- `/sign-up`
- `/report?room=CSE-LAB-3`
- `/dashboard`
- `/issues/new`
- `/issues/[id]`
- `/admin`
- `/admin/issues`
- `/admin/buses`
- `/staff`
- `/driver`
- `/buses`

## Verification

```powershell
npm.cmd run typecheck
npm.cmd run test
npm.cmd run build
```

Run the realtime backend separately for local development:

```powershell
npm.cmd run dev:socket
```
