# EdTech DocEngine — Local-First Collaborative Document Editor

> **House of Edtech Fullstack Developer Assignment v2.1**
> Build a Local-First, Collaborative Document Editor with Offline Synchronization, Deterministic Conflict Resolution (Yjs CRDT), and Granular Version Control Time Travel.

---

## 🌟 Key Architecture Highlights

1. **Local-First Architecture (`y-indexeddb` & Yjs CRDT)**
   - Client-side IndexedDB serves as the primary source of truth.
   - Users can open, edit, and close documents with **zero network blocking** or UI lag.
   - Keystrokes are immediately persisted locally.

2. **Background Sync Engine & Conflict Resolution**
   - Implements a serverless-friendly **HTTP State Vector Exchange Protocol**.
   - When connection is restored, pending outbox updates are pushed to `/api/documents/[id]/sync`.
   - Conflicts are deterministically resolved using **Yjs CRDT**, guaranteeing identical state across all clients without data loss.

3. **Granular Authorization & Tenant Scoping**
   - **Role Hierarchy**: `OWNER`, `EDITOR`, `VIEWER`.
   - Strict server-side verification: Viewers are blocked from submitting write update payloads (`403 Forbidden`).

4. **Rate Limiting & OOM Defense**
   - Uses **Upstash Redis** (with in-memory fallback) to rate-limit `/api/documents/[id]/sync`.
   - Enforces strict **5MB payload limits** and validates Yjs binary updates inside `try/catch` decoding blocks before database insertion.

5. **Version Control & Safe Time Travel**
   - Capture snapshots of Yjs binary states in MongoDB Atlas.
   - Safe Restore: Instead of wiping history, the system computes a forward-moving CRDT diff that restores text while preserving monotonic vector clocks for active collaborators.

6. **AI Copilot Add-On**
   - Integrated via **Vercel AI SDK** with **Google Gemini**.
   - Capabilities: Executive Summarization, Paragraph Auto-Completion, Grammar Fixing, and Professional Tone Transformation.

---

## 🚀 Quick Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` and add your credentials:
```bash
cp .env.example .env.local
```

Fill in your connection details:
- `MONGODB_URI`: Your MongoDB Atlas connection string.
- `JWT_SECRET`: Any random 32+ character secret string.
- `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`: (Optional) Free serverless Redis from Upstash.
- `GOOGLE_GENERATIVE_AI_API_KEY`: (Optional) Gemini API Key.

### 3. Run Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🌐 Deployment Guidelines

- **Frontend & Serverless API Routes**: Deploy directly to **Vercel** (`vercel --prod`).
- **Database**: Hosted on **MongoDB Atlas**.
- **Redis**: Hosted on **Upstash Redis**.
