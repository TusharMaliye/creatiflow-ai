# CreatiFlow AI

**AI-Powered Creative Agent for Image and Video Generation**

CreatiFlow AI is a modern, full-stack creative studio web application powered by **Next.js 15 (App Router)**, **Supabase** (Auth, Postgres, RLS, Storage), and the **official fal Agent SDK (Alpha)** (`@fal-ai/client@1.11.0-alpha.4`). Users converse naturally with an intelligent creative agent to plan, clarify, upload reference materials, generate, and iteratively refine images and videos.

---

## 1. Problem Statement

Traditional generative AI tools force users to guess the right model, learn complex prompt syntax, configure dozens of sliders, and switch between disconnected dashboards for images and videos. This slows down creative exploration for designers, marketers, and product builders.

## 2. Project Objectives

- Provide a single, distraction-free conversational workspace inspired by modern AI SaaS platforms.
- Use the **actual fal Agent SDK (Alpha)** to orchestrate multi-step image/video generation, clarifying questions, approvals, and edits.
- Persist user accounts, profiles, conversations, messages, generation metadata, and reference uploads securely in **Supabase** with **Row Level Security (RLS)**.
- Keep all fal.ai API keys strictly on the server.

## 3. Core Features (Version 1)

- **Conversational AI Creative Agent**: Streams live reasoning/tool activities, asks clarifying questions (`on_ambiguity: "ask"`), supports human-in-the-loop approvals, and remembers multi-turn context via `fal.conversation_id`.
- **Image Generation & Editing**: Text-to-image, reference image support, aspect ratio & style controls, inline preview lightbox, download, regenerate, variation, and conversational edits.
- **Video Generation**: Text-to-video and image-to-video through the fal Agent SDK with duration options (shown only in Video mode), embedded video player, download, and non-blocking async response APIs.
- **Attachment System**: Drag-and-drop or browse image/video uploads (validated for type, size, and empty files) stored securely in Supabase Storage (`references` bucket), plus external URL validation.
- **Supabase Authentication & Persistence**: Email/password registration and login via `@supabase/ssr`, session refresh middleware, and automatic persistence of `profiles`, `conversations`, `messages`, and `generations` across browser refreshes and sessions.
- **My Creations Gallery**: Searchable, filterable (`All`, `Images`, `Videos`), sortable gallery linked back to the originating conversation.
- **Explore Page**: Clearly labeled sample inspiration prompts across 8 creative categories with one-click loading into the studio.
- **Settings Page**: Profile editing, dark/light theme toggle, default generation preferences, live service health indicators, and safe storage cleanup with confirmation.

---

## 4. Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Lucide React |
| Backend | Next.js Route Handlers (`nodejs` runtime, SSE streaming), Zod validation |
| AI Integration | Official **fal Agent SDK (Alpha)** via `@fal-ai/client@1.11.0-alpha.4` |
| Auth & Database | Supabase (`@supabase/supabase-js`, `@supabase/ssr`), PostgreSQL + RLS |
| File Storage | Supabase Storage (`references` bucket with user-scoped RLS policies) |

---

## 5. Project Architecture

```text
creatiflow-ai/
├── supabase/
│   └── schema.sql                  # Tables, triggers, RLS policies & Storage bucket
├── src/
│   ├── middleware.ts               # Supabase session refresh & protected route guard
│   ├── app/
│   │   ├── page.tsx                # Main Creative Studio chat workspace
│   │   ├── explore/page.tsx        # Curated sample inspiration gallery
│   │   ├── creations/page.tsx      # Persistent user creations gallery
│   │   ├── settings/page.tsx       # Profile, preferences, storage & health
│   │   ├── login/page.tsx          # Supabase email/password sign-in
│   │   ├── signup/page.tsx         # Supabase account registration
│   │   ├── auth/callback/route.ts  # Supabase Auth code exchange callback
│   │   └── api/
│   │       ├── health/route.ts         # Server health (never leaks API keys)
│   │       ├── health/fal/route.ts     # Safe live fal Agent access diagnostic
│   │       ├── models/route.ts         # Live agent.models.listAgentModels()
│   │       ├── chat/route.ts           # SSE streaming agent.stream()
│   │       ├── agent/answer/route.ts   # Resume clarification/approval via agent.responses.answer()
│   │       ├── agent/cancel/route.ts   # Cancel active run via agent.responses.cancel()
│   │       ├── agent/status/route.ts   # Poll status via agent.responses.retrieve()
│   │       ├── generate/image/route.ts # Image generation via fal Agent SDK
│   │       ├── generate/video/route.ts # Async video generation via fal Agent SDK
│   │       └── upload/route.ts         # Reference upload to Supabase Storage (fal storage fallback)
│   ├── components/
│   │   ├── AppProvider.tsx         # Auth, Supabase sync, local fallback, toasts
│   │   ├── AppShell.tsx            # Responsive layout wrapper
│   │   ├── Sidebar.tsx             # Collapsible nav + recent chats
│   │   ├── Header.tsx              # Status indicators, theme & avatar
│   │   ├── AuthForm.tsx            # Login / signup UI
│   │   ├── ChatInterface.tsx       # Streaming chat orchestration
│   │   ├── ChatMessage.tsx         # Bubbles, activities, clarification cards
│   │   ├── PromptInput.tsx         # Multiline composer & mode controls
│   │   ├── AttachmentUpload.tsx    # Drag/drop uploads & URL validator
│   │   ├── GenerationResult.tsx    # Reusable image/video result card
│   │   ├── ImagePreview.tsx        # Fullscreen image lightbox
│   │   ├── VideoPreview.tsx        # Embedded HTML5 video player
│   │   ├── CreationGallery.tsx     # Filterable gallery & detail modal
│   │   ├── LoadingState.tsx        # Typing dots & shimmer skeletons
│   │   └── EmptyState.tsx          # Welcome hero & example prompts
│   ├── lib/
│   │   ├── fal/                    # client.ts, agent.ts, generation.ts, models.ts, errors.ts
│   │   ├── supabase/               # config.ts, client.ts, server.ts, middleware.ts, repository.ts, database.types.ts
│   │   ├── explore-data.ts         # Clearly labeled sample inspiration cards
│   │   ├── storage.ts              # Local fallback repository (MVP portability)
│   │   ├── utils.ts                # UUIDs, formatting, clipboard, downloads
│   │   └── validation.ts           # Zod schemas & file/URL validation
│   └── types/index.ts              # Shared TypeScript contracts
├── .env.example
├── next.config.ts
└── README.md
```

---

## 6. Installation & Setup

### Prerequisites
- Node.js `22.22+` recommended (tested on Node `v26`)
- A [fal.ai](https://fal.ai) account with an API key created using the **`AGENT`** permission preset
- A [Supabase](https://supabase.com) project

### Step 1: Install dependencies
```bash
npm install
```

### Step 2: Configure Supabase Database & Storage
1. Open your Supabase project dashboard → **SQL Editor**.
2. Paste and execute the contents of [`supabase/schema.sql`](./supabase/schema.sql).
3. This creates:
   - `public.profiles`, `public.conversations`, `public.messages`, `public.generations`
   - Automatic `handle_new_user()` profile trigger and `updated_at` triggers
   - Strict **Row Level Security (RLS)** policies scoped to `auth.uid()`
   - Public-read, user-scoped-write **`references`** Storage bucket for uploaded reference images/videos.

### Step 3: Set environment variables
Copy `.env.example` to `.env.local` and fill in your credentials:

```bash
cp .env.example .env.local
```

```env
# Server-only fal.ai key (AGENT permission preset) — NEVER prefix with NEXT_PUBLIC_
FAL_KEY=your_fal_api_key_here

# Supabase Project URL and Anon/Publishable Key
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here
```

### Step 4: Run the application
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

To verify that the server-loaded key can access fal Agent, open
[`/api/health/fal`](http://localhost:3000/api/health/fal). The diagnostic reports
whether Agent access is authorized without returning the key.

To build for production:
```bash
npm run typecheck
npm run build
npm start
```

---

## 7. How the fal Agent SDK (Alpha) Integration Works

CreatiFlow AI uses **`@fal-ai/client@1.11.0-alpha.4`**, which contains the official `agent` client (`createFalClient({ credentials: process.env.FAL_KEY }).agent`).

> **Note:** Newer non-agent releases such as `1.11.0` and `1.11.0-alpha.6` do not include `src/agent`; `1.11.0-alpha.4` is pinned intentionally after inspecting the package types directly.

Key SDK methods used:
- `agent.stream(request, options)` — powers `POST /api/chat` via Server-Sent Events (SSE), streaming `AgentResponseView` snapshots (`output_text`, `fal.activities`, `pending_inputs`, `artifacts`, `usage`).
- `agent.responses.answer(id, { input_request_id, answer })` + `agent.responses.stream(id)` — resumes paused runs when users answer clarifying questions or approve/reject plans.
- `agent.responses.create(request)` / `retrieve(id)` / `cancel(id)` — powers non-blocking async video generation, status polling, and cancellation.
- `agent.models.listAgentModels()` — populates live Agent model choices in Settings.
- `fal.storage.upload(file)` — available as a fallback when Supabase Storage isn't configured.

Because the fal Agent SDK is a server-hosted multi-step orchestrator, CreatiFlow AI sends typed `AgentInputContent` blocks (`input_text`, `input_image`, `input_file`) and `fal.generation_settings_overrides` (plus `fal.on_ambiguity: "ask"`), while the fal Agent dynamically selects the appropriate image, video, or editing model.

---

## 8. Image & Video Generation Workflows

1. **Image Generation**:
   - User selects **IMAGE**, optionally sets style/aspect ratio and attaches a reference image (uploaded to Supabase Storage).
   - `POST /api/chat` streams `agent.stream()` with image target context and preferences.
   - Completed artifacts render inline with `GenerationResult`, persist to Supabase `generations`, and appear in **My Creations**.
   - Follow-ups like *"Make the lighting more dramatic"* reuse `falConversationId` so the agent maintains context and applies edits.

2. **Video Generation**:
   - User selects **VIDEO**, sets aspect ratio and target duration (e.g., `5s`, `8s`, `10s`), and optionally attaches a reference image for image-to-video.
   - Requests run through `agent.stream()` or `POST /api/generate/video` (defaulting to non-blocking `agent.responses.create()` for long-running jobs).
   - Results display inside an embedded HTML5 video player with download and regeneration controls.

---

## 9. Screenshots

_Add screenshots after configuring your live `.env.local` credentials:_
- Creative Studio welcome screen & dark-mode layout
- Conversational clarification & image generation result
- Video generation player inside chat
- My Creations gallery & detail modal
- Supabase auth login & Settings page

---

## 10. Known Limitations

- The fal Agent SDK is currently in **Alpha** (`1.11.0-alpha.4`); API shapes may evolve in future releases.
- Live image/video generation requires a valid `FAL_KEY` with the `AGENT` permission preset.
- Aspect ratio `4:5` is not in the strict `AgentGenerationPreferences["aspect_ratio"]` union type, so CreatiFlow AI passes it as an explicit directive in the prompt text while forwarding SDK-supported ratios directly.
- External reference URLs pasted by users must be publicly reachable by fal.ai servers.

---

## 11. Future Improvements (Version 2)

- Side-by-side image comparison & masked inpainting workflows
- Real-time Supabase Realtime sync across tabs/devices
- Credit/cost budgeting UI backed by `agent.conversations.generationSummary()`
- Team workspaces and shared creation links using `agent.conversations.sharing`
- Dedicated video timeline/storyboard editing view
