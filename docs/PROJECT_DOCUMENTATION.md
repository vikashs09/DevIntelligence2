# Dev Intelligence — Consolidated Project Documentation

> Consolidated from all project setup, upgrade, UI/UX, bugfix, and audit markdown files (excluding \README.md\).

## Table of Contents

- [Setup Guide](#setup-guide) (\$(System.Collections.Hashtable.Path)\)
- [Run Instructions](#run-instructions) (\$(System.Collections.Hashtable.Path)\)
- [GitHub App Setup](#github-app-setup) (\$(System.Collections.Hashtable.Path)\)
- [Integrated Features](#integrated-features) (\$(System.Collections.Hashtable.Path)\)
- [Upgrade Notes](#upgrade-notes) (\$(System.Collections.Hashtable.Path)\)
- [Complete Upgrade Guide](#complete-upgrade-guide) (\$(System.Collections.Hashtable.Path)\)
- [Advanced Upgrade Architecture](#advanced-upgrade-architecture) (\$(System.Collections.Hashtable.Path)\)
- [Chat & Notes Upgrade](#chat-notes-upgrade) (\$(System.Collections.Hashtable.Path)\)
- [Chat, Project, Auth & Graph Fixes](#chat-project-auth-graph-fixes) (\$(System.Collections.Hashtable.Path)\)
- [UI Redesign Notes](#ui-redesign-notes) (\$(System.Collections.Hashtable.Path)\)
- [UI/UX Overhaul](#uiux-overhaul) (\$(System.Collections.Hashtable.Path)\)
- [Workspace Polish Report](#workspace-polish-report) (\$(System.Collections.Hashtable.Path)\)
- [Bugfix Notes](#bugfix-notes) (\$(System.Collections.Hashtable.Path)\)
- [Fixes Log](#fixes-log) (\$(System.Collections.Hashtable.Path)\)
- [Implementation Report](#implementation-report) (\$(System.Collections.Hashtable.Path)\)
- [Audit Report](#audit-report) (\$(System.Collections.Hashtable.Path)\)

---

## Setup Guide

*Source: \$(System.Collections.Hashtable.Path)\*

# Dev Intelligence — Setup & Integration Guide

## 1. What is included

This build is a React + Vite frontend with an Express + Socket.IO + MongoDB backend.

Implemented/fixed:

- Clean authentication flow with consistent JWT session storage.
- Email/password login + signup + OTP verification.
- Google OAuth (optional).
- **GitHub OAuth login/signup**.
- Authenticated GitHub account connection for existing users.
- Per-user GitHub token use for repository intelligence, with optional server-token fallback.
- Repository linking and project association.
- GitHub pull-request, issue and commit metrics.
- 30-day GitHub activity signal.
- Weighted project health score:
  - Task evidence: 40%
  - GitHub activity: 25%
  - Issue health: 20%
  - PR health: 15%
- Explainable risk register.
- Task tracker with status, priority, project, assignee and due date.
- Task-assignment notifications.
- Real-time Socket.IO group chat.
- Real-time peer-to-peer chat.
- `@mention` suggestions and notification creation.
- Notification center with read/read-all controls.
- Clickable profile from header/sidebar.
- Profile editing.
- Responsive layout for mobile, tablet, laptop and large screens.
- Fixed splash/logo animation so icon and full logo do not overlap.
- Analytics report download as JSON.
- Print-friendly report that can be saved as PDF from the browser.
- GitHub webhook event ingestion.
- Mobile navigation drawer.
- Consistent API session helpers.

---

## 2. Required tools

Install these on the development machine:

1. **Node.js 20+** (Node 22 is also supported by the application code).
2. **npm** (comes with Node.js).
3. **MongoDB Atlas** account, or a local MongoDB server.
4. **GitHub account** for OAuth and repository access.
5. **GitHub OAuth App** for GitHub login and account connection.
6. Optional:
   - Google Cloud OAuth credentials for Google login.
   - Gmail App Password / SMTP account for email OTP and invitations.
   - OpenRouter API key for the AI assistant.
   - GitHub Webhook secret if automatic webhook events are used.
7. A modern browser such as Chrome, Edge or Firefox.
8. VS Code is recommended for editing.

---

## 3. Project structure

```text
devintel-build/
├── backend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── config/
│       ├── middleware/
│       ├── models/
│       ├── routes/
│       ├── services/
│       └── server.js
│
├── frontend/
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── pages/
│       ├── services/
│       └── App.jsx
│
└── SETUP.md
```

`node_modules` and real `.env` files are intentionally excluded from the clean delivery zip.

---

## 4. Install dependencies

Open PowerShell in the project folder.

### Backend

```powershell
cd backend
npm install
```

### Frontend

```powershell
cd ../frontend
npm install
```

---

## 5. Configure MongoDB

Copy:

```text
backend/.env.example
```

to:

```text
backend/.env
```

Set:

```env
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER.mongodb.net/dev_intelligence?retryWrites=true&w=majority
JWT_SECRET=your_long_random_secret
CLIENT_URL=http://localhost:5173
```

Do not commit `.env`.

---

## 6. Configure frontend

Copy:

```text
frontend/.env.example
```

to:

```text
frontend/.env
```

Use:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

---

# 7. GitHub OAuth login/signup

Go to GitHub:

```text
GitHub → Settings → Developer settings → OAuth Apps → New OAuth App
```

Use:

```text
Application name:
Dev Intelligence

Homepage URL:
http://localhost:5173

Authorization callback URL:
http://localhost:5000/api/auth/github/callback
```

Create the application.

Copy the Client ID and Client Secret into:

```env
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
GITHUB_CALLBACK_URL=http://localhost:5000/api/auth/github/callback
```

Restart the backend.

### Login/signup flow

The authentication screen now has:

```text
Continue with GitHub
```

If the GitHub email already belongs to a Dev Intelligence account:

```text
GitHub
   ↓
Existing account
   ↓
Existing team
   ↓
JWT session
   ↓
Dashboard
```

If it is a new account:

```text
GitHub
   ↓
Create User
   ↓
Create Team
   ↓
User becomes Leader
   ↓
JWT session
   ↓
Dashboard
```

---

# 8. Connect GitHub after normal login

A user can also:

```text
Login with email/password
        ↓
GitHub page
        ↓
Connect GitHub
        ↓
GitHub authorization
        ↓
GitHub account linked
```

This is useful for existing users who did not initially use GitHub login.

The GitHub access token is stored server-side and is never sent to the React application.

For a production deployment, use an encrypted secret/token storage strategy.

---

# 9. GitHub project connectivity

After GitHub is connected:

```text
GitHub page
     ↓
Available repositories
     ↓
Select repository
     ↓
Enter owner + repository
     ↓
Select project
     ↓
Sync repository
```

The system stores:

- Stars
- Forks
- Open issues
- Total issues
- Open PRs
- Total PRs
- Merged PRs
- 30-day commits
- Default branch
- Language
- Last sync time

Project ↔ GitHub relationship is stored in MongoDB.

---

# 10. GitHub webhook

Create a webhook in the GitHub repository:

```text
Repository
→ Settings
→ Webhooks
→ Add webhook
```

Payload URL:

```text
https://YOUR-BACKEND-DOMAIN/api/webhooks/github
```

Content type:

```text
application/json
```

Secret:

```text
same value as GITHUB_WEBHOOK_SECRET
```

Useful events:

- Push
- Pull requests
- Issues
- Issue comments

For localhost, GitHub cannot directly reach `localhost`. Use a public tunnel such as Cloudflare Tunnel/ngrok for webhook testing.

---

# 11. Start the application

### Terminal 1 — backend

```powershell
cd backend
npm start
```

Expected:

```text
MongoDB connected
API: http://localhost:5000
Socket.IO: http://localhost:5000
```

### Terminal 2 — frontend

```powershell
cd frontend
npm run dev
```

Open:

```text
http://localhost:5173
```

---

# 12. Test authentication

Test normal signup:

```text
Signup
→ Create team
→ Enter name/email/password
→ Receive OTP
→ Verify
→ Dashboard
```

Test team joining:

```text
Signup
→ Join team
→ Team ID
→ Verify email
→ Dashboard
```

Test GitHub:

```text
Login screen
→ Continue with GitHub
→ Authorize
→ Dashboard
```

---

# 13. Test real-time group chat

Open two browser windows using two users from the same team.

```text
User A → Chat → #general
User B → Chat → #general
```

Send from A.

Expected:

```text
User A
   ↓
Socket.IO
   ↓
MongoDB Message
   ↓
message:new
   ↓
User B instantly receives message
```

No refresh should be required.

---

# 14. Test peer-to-peer chat

Open:

```text
Chat
→ People
→ Select teammate
```

The conversation becomes:

```text
User A ↔ User B
```

Private messages are stored with:

```text
type = direct
sender
recipient
team
```

---

# 15. Test @mentions

Inside chat type:

```text
@Rah
```

A teammate suggestion should appear.

Select the teammate and send:

```text
@Rahul please review the authentication task
```

The backend:

1. Saves the message.
2. Stores mentioned user IDs.
3. Creates a notification.
4. Sends a real-time notification event.

---

# 16. Test task assignment

Go to:

```text
Task Tracker
→ New task
```

Set:

```text
Title
Priority
Status
Assignee
Project
Due date
```

When another teammate is assigned:

```text
Task created
     ↓
Notification created
     ↓
Assignee sees notification
```

---

# 17. Health checker

The health model is:

```text
Health Score =
(Task Evidence × 40%)
+
(GitHub Activity × 25%)
+
(Issue Health × 20%)
+
(PR Health × 15%)
```

The dashboard displays every component separately.

### Task evidence

Based on task completion with an overdue penalty.

### GitHub activity

Uses a normalized 30-day activity target.

### Issue health

Open issues reduce the issue-health component.

### PR health

Merged PR ratio contributes to PR health.

The system also creates explainable signals for:

- Overdue tasks
- High/critical unfinished tasks
- Elevated open-issue ratio
- Growing PR queue
- No recent GitHub activity

---

# 18. Reports

Go to:

```text
Analytics & Reports
```

Available:

```text
JSON report
```

and:

```text
Print / PDF
```

For PDF:

```text
Print / PDF
→ Browser print dialog
→ Save as PDF
```

The report contains:

- Health score
- Task metrics
- GitHub metrics
- Health components
- Risk register
- Generation time

---

# 19. Profile

Profile can be opened by clicking:

```text
Top-right avatar
```

or:

```text
Sidebar → user profile
```

Profile includes:

- Name
- Email
- Role
- Team
- Team ID
- Verification status
- Avatar
- GitHub account

---

# 20. Responsive design

The UI has dedicated responsive layouts for:

```text
Mobile
Tablet
Laptop
Desktop
Large screen
```

Mobile:

```text
☰ menu
↓
navigation drawer
```

Chat automatically switches from:

```text
channels + conversation
```

to:

```text
conversation-focused mobile layout
```

---

# 21. Security checklist before deployment

Before deploying:

- Never upload `.env`.
- Never put MongoDB credentials in frontend files.
- Never put GitHub OAuth secrets in React.
- Never put AI keys in React.
- Use HTTPS.
- Use a strong JWT secret.
- Use separate production OAuth callback URLs.
- Rotate any credentials that have been exposed in old/local archives.
- Prefer a GitHub App or encrypted per-user token storage for production.
- Configure CORS to the exact production frontend domain.
- Use a production MongoDB user with minimum required permissions.

---

# 22. Production deployment

Recommended:

```text
Frontend
   ↓
Vercel / Netlify

Backend
   ↓
Render / Railway / Fly.io / VPS

Database
   ↓
MongoDB Atlas

GitHub
   ↓
OAuth + Webhooks

AI
   ↓
OpenRouter / chosen provider
```

Production environment:

```env
CLIENT_URL=https://your-frontend-domain.com
GITHUB_CALLBACK_URL=https://your-backend-domain.com/api/auth/github/callback
GOOGLE_CALLBACK_URL=https://your-backend-domain.com/api/auth/google/callback
VITE_API_URL=https://your-backend-domain.com/api
VITE_SOCKET_URL=https://your-backend-domain.com
```

Do not use localhost values in production.

---

# 23. Troubleshooting

### Frontend import error

Run:

```powershell
cd frontend
npm install
npm run build
```

### Socket unauthorized

Check:

```text
localStorage
devintel_token
```

and backend:

```text
JWT_SECRET
```

### GitHub says OAuth is not configured

Check:

```env
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GITHUB_CALLBACK_URL=
```

Then restart backend.

### GitHub repository request fails

Check:

```text
GitHub page
→ Connected
```

Then reconnect GitHub if required.

### Chat does not update

Check both terminals and browser console.

Expected backend:

```text
Socket connected
```

Expected browser:

```text
Socket connected
```

### MongoDB connection fails

Check:

```env
MONGO_URI
```

and MongoDB Atlas:

```text
Network Access
Database Access
```

---

## Final architecture

```text
                 DEV INTELLIGENCE
                        │
        ┌───────────────┴───────────────┐
        │                               │
     React/Vite                    Express API
        │                               │
        │                         ┌─────┴─────┐
        │                         │           │
        │                     MongoDB      Socket.IO
        │                         │           │
        │                         │       Real-time
        │                         │         Chat
        │                         │
        └──────────────┬──────────┘
                       │
              GitHub OAuth/API
                       │
                 GitHub Webhooks
                       │
              Health + Risk Engine
                       │
                  AI Assistant
```

---

## Run Instructions

*Source: \$(System.Collections.Hashtable.Path)\*

# Quick start

## 1. Configure backend

Open `backend/.env` and set at minimum:

```env
MONGO_URI=mongodb://127.0.0.1:27017/dev_intelligence
JWT_SECRET=change_this_to_a_long_random_secret
CLIENT_URL=http://localhost:5173
```

For email verification, add SMTP values. For AI, add `AI_API_KEY`. For GitHub, add `GITHUB_TOKEN`. For Google, add Google OAuth values.

## 2. Install

```powershell
npm install
npm --prefix backend install
npm --prefix frontend install
```

## 3. Start backend

```powershell
cd backend
npm run dev
```

## 4. Start frontend in a second terminal

```powershell
cd frontend
npm run dev
```

Open `http://localhost:5173`.

## First test

1. Create Team.
2. Enter a real email address.
3. Receive OTP.
4. Verify OTP.
5. Dashboard opens with your new empty workspace.
6. Create a project/task.
7. Open Team and invite a member.
8. Open Team Chat in two browser windows to test real-time messages.
9. Configure AI_API_KEY and ask the AI Assistant about the project.
10. Configure GITHUB_TOKEN and sync a repository from GitHub.

---

## GitHub App Setup

*Source: \$(System.Collections.Hashtable.Path)\*

# DevIntelligenceproject — GitHub App integration

The project now supports GitHub App installations in addition to the existing GitHub OAuth connection.

## Required GitHub App settings

Set the App's **Setup URL** to:

`https://YOUR_BACKEND_HOST/api/github/app/setup`

Enable webhooks and use the existing `GITHUB_WEBHOOK_SECRET` value. The app installation URL is:

`https://github.com/apps/devintelligenceproject/installations/new`

## Environment variables

```env
GITHUB_APP_ID=your_numeric_app_id
GITHUB_APP_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\n...\\n-----END PRIVATE KEY-----"
GITHUB_APP_INSTALL_URL=https://github.com/apps/devintelligenceproject/installations/new
GITHUB_WEBHOOK_SECRET=your_webhook_secret
```

## Recommended permissions

Configure only the permissions required by the features you enable. The UI advertises repository metadata, pull requests, issues, Actions and webhooks; security/code scanning permissions should be enabled only if those dashboard features are activated in the GitHub App.

## Flow

1. An authenticated Dev Intelligence user clicks **Install DevIntelligenceproject**.
2. The backend creates a short-lived signed state and sends the user to GitHub.
3. GitHub asks the user to choose an account/repositories and approve the App permissions.
4. GitHub redirects to `/api/github/app/setup?installation_id=...&state=...`.
5. The backend verifies the signed state and the installation using the GitHub App credentials.
6. The installation is stored in MongoDB.
7. Repository APIs prefer the installation-scoped Octokit client and fall back to the existing OAuth connection when appropriate.
8. Installation tokens are generated/managed by Octokit rather than stored as long-lived user tokens.

---

## Integrated Features

*Source: \$(System.Collections.Hashtable.Path)\*

# Dev Intelligence — Integrated GitHub Intelligence & Cinematic UI

This build supports:
- Email/password, Google OAuth and GitHub OAuth login
- Google/email users can connect GitHub later from GitHub Intelligence or Profile
- Individual/personal workspaces and team workspaces
- GitHub App installation for `DevIntelligenceproject` with signed setup-state verification
- Installation-scoped Octokit authentication with automatic installation-token lifecycle management
- GitHub App repository discovery and OAuth fallback
- Per-user GitHub OAuth access (no browser-side personal token)
- Repository intelligence: forks/parents, collaborators/permissions, commits, PRs/reviews, issues, branches, contributors, Actions/CI, releases/tags
- Live activity timeline showing who did what
- Printable GitHub reports
- Dynamic profile with GitHub account and repository metrics
- Glassmorphic/cinematic responsive UI with CSS 3D effects, motion and reduced-motion support

## OAuth setup
Set these values in `backend/.env` using the `.env.example` template:
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_CALLBACK_URL=http://localhost:5000/api/auth/google/callback`
- `GITHUB_CLIENT_ID`
- `GITHUB_CLIENT_SECRET`
- `GITHUB_CALLBACK_URL=http://localhost:5000/api/auth/github/callback`

For GitHub OAuth, enable `read:user`, `user:email`, and `repo` scopes when creating the OAuth App.

## Start
```bash
cd backend
npm install
npm run dev

cd ../frontend
npm install
npm run dev
```

Do not commit `.env` files or OAuth secrets.


## GitHub App
- Install URL: `https://github.com/apps/devintelligenceproject/installations/new`
- Setup callback: `/api/github/app/setup`
- Installation records are stored in `GitHubInstallation`.
- Linked repositories store their `installationId` and prefer GitHub App access.
- GitHub webhooks now track installation lifecycle events.
- GitHub intelligence can be sent directly to the AI analysis endpoint.

---

## Upgrade Notes

*Source: \$(System.Collections.Hashtable.Path)\*

# Dev-Intelligence Advanced Upgrade

This package extends the original application without removing its existing API routes or pages.

## Added
- Persistent Dark, Light and Cloud theme selection (header and Settings).
- Smart Notes: create, edit, pin, search, filter, link to project, convert to task, AI summaries.
- Project Reports: paste or upload `.md`, `.txt`, `.json` (client-side file reading), save, summarize, and audit against workspace activity.
- Multi-agent AI workbench: engineering suggestions, GitHub audit, report audit, graph insights, and metadata-limited file health assessment.
- AI permission scopes at user, team and project level, with backend checks and audit entries for scoped workbench operations.
- Interactive SVG graph with node-type filters, search, zoom, pan, selection, and graph insights.

## New endpoints
- `/api/notes` CRUD and `POST /api/notes/:id/task`
- `/api/reports` GET/POST/DELETE
- `/api/graph` GET
- `POST /api/ai/workbench` (modes: `file-health`, `suggestions`, `github-audit`, `report-audit`, `notes-summary`, `report-summary`, `graph-insights`)
- `PATCH /api/team/ai-permissions` (leader/manager)
- `PATCH /api/ai-permissions/projects/:id` (leader/manager)

## Setup
See `SETUP.md`. Install packages in both frontend and backend using `npm install`, configure `backend/.env` from `.env.example`, provide a running MongoDB connection and `OPENROUTER_API_KEY` for AI, then run the existing npm scripts. All report content is stored in MongoDB; files are read by the browser and transmitted as text.

## Important limitations
- File health is *metadata-limited*. The existing GitHub data model does not store repository source trees, file sizes, test coverage or churn by file; the AI is explicitly instructed not to invent these metrics. A source-indexing integration would be needed for actual file-level scores and diagnosis.
- The graph uses saved project/task/note/report/repository relationships. Risk and file nodes are not populated until first-class file/risk entities exist. SVG node positions are deterministic rather than force-simulated.
- Notes have link fields in the API schema, but the UI currently exposes basic project association and task conversion; other links can be supplied via API.
- The UI's summary action creates a text result; one-click creation from individual AI-extracted action items is not implemented.
- End-to-end runtime testing requires dependencies, a running MongoDB instance, and an OpenRouter key. The frontend build could not be run in the packaging environment because dependency installation timed out.

## Security
AI permissions are deny-overrides with a default allow for existing users, and workbench access attempts are audited. All Notes/Reports/Graph queries are scoped to the authenticated user's team. Review default permission policy before exposing sensitive workspace data.

---

## Complete Upgrade Guide

*Source: \$(System.Collections.Hashtable.Path)\*

# Dev-Intelligence — integrated engineering intelligence upgrade

## Features integrated into the existing app

- Dark/Light/Cloud CSS themes, header selector, persisted preferences.
- Role-aware AI permission scopes at user, team and project levels, with audit records of AI access.
- Smart Notes CRUD, pinning, categories, tags, project association, search and links to tasks/notes/reports/file paths/GitHub references. Convert note to task.
- Markdown, plain-text and JSON report storage and report-vs-reality AI analysis.
- Specialized AI workbench (strategy, file health, GitHub, reports, notes, graph insights).
- Structured notes/reports summarization. Notes summaries return action items with real Create Task buttons.
- AI Save Insight to Notes action; uses `ai:write_notes` scope.
- Real GitHub file-tree inventory sync: bytes, file path, language heuristic, heuristic 0-100 score and flag breakdown. File Health page provides file selection and AI refactoring plans.
- Graph Explorer for projects, tasks, reports, notes, GitHub repos, indexed files and derived risk nodes, with typed edges, type/project/search filters, pan/zoom, neighbor highlighting and inspector navigation.
- Global search includes notes and reports.
- Tests for file scoring, graph insights and existing role permission checks.

## Setup

Prerequisites: Node.js 20+, MongoDB server or Atlas, optional GitHub App or OAuth, optional OpenRouter key.

From `app/`:

```sh
npm install
npm run install:all
```

Copy `backend/.env.example` to `backend/.env` and set `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL=http://localhost:5173`. To use AI, set `OPENROUTER_API_KEY` and an available `OPENROUTER_MODEL`. Configure GitHub credentials for private repository file syncing. Copy `frontend/.env.example` to `frontend/.env`; set `VITE_API_URL=http://localhost:5000/api` and `VITE_SOCKET_URL=http://localhost:5000`.

Start development servers: `npm run dev`. Frontend at http://localhost:5173, API at http://localhost:5000. Tests: `npm --prefix backend test`; production frontend build: `npm --prefix frontend run build`.

## File inventory data quality

The GitHub tree API supplies file paths, blob byte sizes and SHA values; it does NOT supply test coverage, source complexity, code quality or per-file churn. Those fields remain **unknown**, not estimated as measured facts. Flags are size and filename-correlation heuristics. The inventory is capped at 3,000 files per repository and explicitly reports truncation. Each repository needs GitHub `contents:read` access. The Repo dropdown is populated from connected repos; choose a repo and click Sync file inventory.

## Notes on verification

All backend JavaScript files passed `node --check`; `npm --prefix backend test` passed 8 tests. All frontend JSX/JS source files were parsed with the installed TypeScript parser and had no syntax errors. The complete frontend Vite build and full MongoDB-backed end-to-end tests were **not run** because installing frontend dependencies failed in this execution environment. The external services (GitHub, MongoDB, SMTP and OpenRouter) require YOUR credentials and live connectivity, and were not verified. This is source-integrated functionality, **not a claim of production deployment or full live verification**.

## API additions

- GET `/api/github/file-health?repositoryId=...`
- POST `/api/github/file-health/:repositoryId/sync`
- POST `/api/ai/summarize` `{kind:"notes"|"reports",ids:[...],style:"brief"|"detailed"}`
- POST `/api/ai/action-task` `{title,description,priority,projectId?,noteId?}`
- POST `/api/ai/save-insight` `{title,content,projectId?,category?}`
- GET `/api/graph`
- Existing `/api/notes`, `/api/reports`, `/api/ai/workbench`, `/api/ai-permissions` retained.

---

## Advanced Upgrade Architecture

*Source: \$(System.Collections.Hashtable.Path)\*

# Advanced Upgrade — Implementation Notes

## Implemented in this delivery

- Task records now support repository, branch, commit, pull request, review, CI check, deployment and activity references.
- Task endpoints support workspace-scoped repository/branch linking, timeline retrieval and resource validation.
- GitHub webhook ingestion now requires a delivery ID, validates signatures when configured (and always in production), stores delivery records, ignores duplicate deliveries, records processing state, links matching TASK-### / #123 references from webhook payloads, updates task traceability, and emits Socket.IO events after persistence.
- GitHub webhook events are persisted in `GitHubEvent`; important actions are recorded in `AuditLog`.
- Global search endpoint searches workspace-scoped tasks, projects, repositories, users and messages.
- Ctrl/Cmd+K command palette is available in the application; it provides navigation commands and queries the global search API.
- AI chat builds its context on the server from the authenticated user's current team/workspace instead of trusting browser-supplied context. Responses include workspace evidence references and context timestamp.
- Role/permission middleware adds backward-compatible permission aliases for existing legacy roles.
- Audit log read endpoint is permission-protected.
- API responses receive request IDs and baseline security headers; a lightweight in-process rate limiter is included.

## Important operational notes

1. Configure `GITHUB_WEBHOOK_SECRET` before production. Production requests without a valid signature are rejected.
2. The current application uses `Team` as its workspace boundary. This upgrade does not silently migrate existing users to a new Organization/Workspace collection.
3. The included rate limiter is process-local. Use a shared Redis-backed limiter for multi-instance production deployments.
4. GitHub webhook processing is idempotent at delivery level, but the handler currently processes synchronously. A durable queue/worker should be added before high-volume production use.
5. Automatic task matching works when webhook branch names, PR titles/bodies, issue text, or commit messages contain a recognized task key (`TASK-123` or `#123`). It cannot infer unreferenced relationships.
6. AI evidence currently consists of scoped task/project/repository records. Full vector/semantic retrieval, CI log ingestion, and model-calibrated confidence scoring are not claimed as implemented.
7. Roles are mapped from the current `User.role` enum. Full custom role administration and organization-level multi-workspace membership require a dedicated data migration.
8. Run the backend and frontend builds and configure external GitHub/MongoDB/AI credentials in the deployment environment.

---

## Chat & Notes Upgrade

*Source: \$(System.Collections.Hashtable.Path)\*

# Dev-Intelligence — Chat & Notes Workspace Upgrade

This package is based on Dev-Intelligence-Overlap-Socket-Crash-Fixed.zip.

## New Notes experience

- Responsive 3-pane workspace: folder library, searchable notes list, and editor.
- Folder management persisted in MongoDB (create, rename, set color, delete).
- Assign a folder when creating/editing a note, or move an existing note from the notes list.
- All notes and Unfiled views; existing notes remain usable without migration.
- Deleting a folder moves its notes to Unfiled, **not** to the trash.
- Pinned notes, categories, tags, linked entities, reading view, AI summary and task conversion retained.
- Team-scoped folder access and existing project/task permission middleware enforced on server routes.

New server model: `backend/src/models/NoteFolder.js`
Updated: `backend/src/models/Note.js`, `backend/src/routes/noteRoutes.js`.

New endpoints under `/api/notes` (authenticated):

- `GET /folders` list team folders and note counts
- `POST /folders` create a folder, `name` required, `color` optional
- `PATCH /folders/:id` rename or change color
- `DELETE /folders/:id` unfile notes and delete folder
- Existing `POST /`, `PATCH /:id` now accept optional `folderId` (validated against team)
- Existing `GET /` supports optional `folderId` filter (`unfiled` for unfiled notes)

## New Chat experience

- Improved two-pane conversation layout with channel descriptions and responsive mobile view.
- Per-conversation text search, date dividers, copy message, emoji picker.
- Starter messages for empty conversations, multiline drafts (Enter to send, Shift+Enter for new line).
- Existing mentions, team channels, direct messages, Socket.IO and AI thread analysis retained.
- Smart-reply insights can be inserted into message draft or copied.
- Attachments remain disabled: they need a separate backend storage implementation.

## Setup

Use the **existing** backend and frontend `.env` files; do not replace them with ZIP examples.

Terminal 1:

```bash
cd app/backend
npm install
npm run dev
```

Terminal 2:

```bash
cd app/frontend
npm install
npm run dev
```

Open http://localhost:5173. MongoDB must be running for folders/notes.

## Verification

- Backend Node syntax checks: passed.
- Existing backend test suite: 8/8 passed.
- Frontend JSX parsing using TypeScript parser: passed.
- End-to-end browser testing, production Vite build and live database integration: not run in this environment; verify locally with `cd frontend && npm run build`.

---

## Chat, Project, Auth & Graph Fixes

*Source: \$(System.Collections.Hashtable.Path)\*

# Dev-Intelligence — Chat / Projects / Signup / Graph Fix Pass

This is an update **based on the supplied `Dev-Intelligence-Creative-Chat-Smart-Notes-Folders(1).zip`**, preserving its existing app and backend endpoints. Keep a backup of your previous app and `.env` files before switching.

## Changes in this ZIP

### Chat (`frontend/src/pages/Chat.jsx`, `frontend/src/styles.css`)
- Messenger-inspired layout based on the provided reference image: left conversation rail, searchable channels/teammates, active chat header with avatar, incoming and outgoing chat bubbles, timestamps, and bottom message composer.
- Single Socket.IO connection remains active during room/channel switching. Previously switching each channel recreated the socket.
- Strictly match direct-message events to **both** the signed-in user and the currently selected teammate, preventing unrelated private messages from appearing in the wrong conversation.
- Existing group channels, direct messaging, mentions, emoji picker, thread summaries, and message search are preserved.
- The attachment button remains disabled because there is no file-upload/storage backend for chat attachments. This is intentional, not a claim of implemented attachments.
- Responsive changes for mobile conversation tabs and chat canvas; no fictitious people, profile photos or messages were added.

### Projects (`frontend/src/pages/Projects.jsx`, `frontend/src/App.jsx`, `backend/src/routes/projectRoutes.js`)
- Rebuilt overview with summary cards, search, status filtering, better project cards and responsive grid.
- Added create/edit form, project status editing, clearer delete confirmation.
- Added repository connection modal. Project managers can choose a repository from authorized GitHub sources or enter an `owner/repository` explicitly.
- Calls **existing** `/api/github/sync` API with the selected `projectId`, rather than creating an unsupported API contract.
- Repo association is visible on the project card, with a link to GitHub, change and unlink controls.
- Deleting projects retains tasks, notes, reports, and repository records, but clears stale project references on associated records. Unlinking a repository removes the association in app storage, **not** from GitHub.

### GitHub sync endpoint (`backend/src/routes/githubRoutes.js`)
- Verifies the requested project ID is syntactically valid and belongs to the requesting user's team **before** GitHub network synchronization.
- Validates GitHub owner/name syntax and updates the project's primary GitHub fields after a successful synchronization.
- GitHub OAuth/GitHub App credentials and repository access are still required for real sync.

### Signup (`frontend/src/pages/AuthPage.jsx`, `backend/src/routes/authRoutes.js`, styles)
- Opening `GET /api/auth/signup` in a browser now **redirects to the React signup form**; actual account creation still uses POST.
- More actionable errors, verification recovery for previously created unverified accounts, and an explicit resend-OTP button.
- Password visibility toggle and form layout/spacing/accessibility improvements.
- Refuses to create new accounts when SMTP environment variables are absent. If configured SMTP fails during delivery, an unverified account remains, and the user can resend the OTP after fixing SMTP. No verification bypass or hardcoded OTP is provided.
- Email and workspace mode validation before account creation; invalid team IDs are rejected before inserting users.

### Graph (`frontend/src/pages/GraphExplorer.jsx`)
- Distinct node colors: purple projects, blue tasks, green notes, magenta reports, slate repositories, rose risks, cyan files, orange team members.
- Visible white glyphs (P/T/N/R/G/!/F/M) on nodes to support recognition beyond colors.
- Existing graph filters, zoom, focus, and details inspector remain.

### Global CSS
- Appended scoped desktop/tablet/mobile overrides, reducing overlap risks in chat/projects and addressing long text wrapping. Old CSS remains for backwards-compatible feature pages.

## Tests performed in this environment

- Backend: `npm test` — **8/8 passed**.
- Backend: `node --check` for all `backend/src/*.js` — **passed**.
- Frontend: JavaScript/JSX syntax parsed using TypeScript's parser for **27 files**, **0 parse errors**.
- CSS: stylesheet parsed using `tinycss2`, **0 top-level parse errors**.
- **Not verified:** full Vite build, live MongoDB authentication, SMTP OTP delivery, live Socket.IO sessions, GitHub OAuth/App access, and browser-level visual QA. Frontend `npm ci` could not complete in this environment due to package download failures. These are not equivalent to passing full integration tests.

## How to run locally in VS Code

Open the ZIP's `app` folder. Keep the two terminals open simultaneously:

**Terminal 1 — backend:**
```powershell
cd backend
npm install
npm run dev
```

**Terminal 2 — frontend:**
```powershell
cd frontend
npm install
npm run dev
```

Configure `backend/.env` (MongoDB, JWT secret, SMTP and optional GitHub/OpenRouter keys) and `frontend/.env` (API/socket origins). Copy `.env.example` to `.env` for each folder and edit. **Never commit `.env` or secrets to GitHub.**

Browse `http://localhost:5173`. Check backend health at `http://localhost:5000/api/health`.

## Priority manual checks (two accounts recommended)
1. From `http://localhost:5000/api/auth/signup`, confirm browser redirects to React signup; use frontend form to create a team, request OTP and verify.
2. Attempt duplicate/unverified signup; verify the resend code path and login after verification. Check SMTP error scenarios.
3. Create a project, edit status/description, search/filter it and confirm persistence after reload.
4. Connect GitHub, install/authorize repository as needed, link it via project card and confirm the linked repository appears on the project; unlink it, then verify GitHub repo itself remains intact.
5. Open two browser sessions: send group messages and direct messages, switch rooms repeatedly, confirm no messages leak between unrelated DM conversations.
6. Check chat on a narrow browser viewport and both dark/light/cloud themes. Verify conversation list, bubbles and composer stay separated.
7. Inspect Graph Explorer for all node types and confirm nodes can be differentiated by **color and label**.
8. Run `npm --prefix frontend run build` on a machine with dependencies installed and resolve any reported errors before deploying.

**Scope:** No blanket guarantee can be made that every unrelated feature is bug-free without comprehensive integration and browser testing. This archive is a working source-code fix pass, not an independently verified production deployment.

---

## UI Redesign Notes

*Source: \$(System.Collections.Hashtable.Path)\*

# Dev Intelligence — Prism Command UI 2.0

## UI redesign
The frontend keeps the existing React pages, routes, API calls, authentication, data, and business logic.

The visual layer has been refreshed through `frontend/src/styles.css` with:
- New premium Light + Dark visual system
- Graphite/white surfaces with amber + cyan accents
- Restrained glassmorphism and depth
- Updated navigation, top bar, buttons, forms, tables and cards
- Responsive layouts for desktop, tablet and mobile
- Improved focus states and reduced-motion handling
- Page-specific styling for Dashboard, Projects, Tasks, Team, Chat, AI, GitHub, Analytics, Health & Risks, Notifications, Settings and Profile
- Refreshed authentication and splash-screen presentation

## Functional preservation
No backend routes, API contracts, database models, authentication flow, page routes, or application components were intentionally removed or replaced with dummy data.

## Packaging
`node_modules` and the private `backend/.env` file are excluded from the delivery ZIP. Use the included `.env.example` files and run dependency installation in the frontend/backend directories before development.

---

## UI/UX Overhaul

*Source: \$(System.Collections.Hashtable.Path)\*

# Dev-Intelligence · UI/UX Overhaul (Nov 2026)

This is an in-place update of the supplied React/Vite + Express app. Original API routes, authentication and team/project workflows are kept.

## Updated implementation

- `frontend/src/styles.css`: Added a consistent Slate/Blue token layer covering Dark, Light and Cloud themes, typography, responsive grids, navigation, GitHub tables, AI and graph surfaces. Replaced gold brand-color constants with blue/indigo. Amber remains permitted only for semantic status indicators.
- `frontend/src/App.jsx`, `components/Header.jsx`: Functional header command/search with Ctrl/Cmd+K, Escape, arrow-key selection, server-backed `/api/search` results; theme control and routed pages retained.
- `pages/AuthPage.jsx`: Dark/Light/Cloud appearance selector and restrained backgrounds; login/signup/OTP preserved.
- `pages/AI.jsx`: Replaced agent-card dashboard with lean chat and optional Save to Notes. Existing AI chat and save-insight endpoints retained.
- `components/ContextAI.jsx`: Reusable inline AI action/panel with busy, retry and error states; delegates to `/api/ai/workbench`.
- `pages/Tasks.jsx`, `Risks.jsx`, `FileHealth.jsx`, `Reports.jsx`, `Dashboard.jsx`: Added contextual AI actions. Existing Notes/Reports summarize via `/api/ai/summarize` and support structured action-item task conversion.
- `pages/Chat.jsx`: Explicit user-initiated recent-thread summaries and suggested replies using existing `/api/ai/chat` (at most 18 recent messages / 3K characters).
- `pages/GraphExplorer.jsx`: Multi-select entity filters, project/risk filters, 3 deterministic layout options (spiral, radial, hierarchical), connected-neighbor focus (1–4 hops), pan/zoom/reset, search-to-focus, separate inspector and AI graph insight action. Force / spiral is *not* a physical force simulation.
- `backend/src/routes/graphRoutes.js`: Added team-member nodes and member-to-assigned-task edges; no user email or credential data included.
- `pages/GitHub.jsx`: Simplified disconnect/connect entry, preserved intelligence tabs and GitHub integration actions, added loading/empty handling, escaped HTML in printable reports. GitHub table/layout CSS adjusted.

## Running independently

Terminal 1: `cd backend && npm install && npm run dev`

Terminal 2: `cd frontend && npm install && npm run dev`

Copy the relevant `.env.example` files to `.env` and configure MongoDB and optional AI/GitHub credentials. Local ports typically backend :5000 and Vite :5173.

## Verification / limitations

- JavaScript backend `node --check`: passed for all `backend/src/*.js` files.
- Backend `npm test`: 8 / 8 existing tests passed.
- Frontend JSX/JS parse checks via installed TypeScript transpiler: passed.
- `npm ci` for frontend exceeded this execution environment's timeout; Vite production build and browser-based responsive/interaction tests could **not** be completed here.
- Visual layout should be inspected on actual browser viewports and integrated API flows should be tested against a running database/configured tokens before a production deployment.
- Existing legacy stylesheet remains present for compatibility and the newer token/overrides are consolidated at the bottom; further old-rule removal should be done only after cross-page visual regression checks.

---

## Workspace Polish Report

*Source: \$(System.Collections.Hashtable.Path)\*

# DevIntelligence workspace polish

## Changes
- New final stylesheet `frontend/src/workspace-polish.css` improves shared typography, theme contrast, cloud sky gradients, authentication layout, chat, graph, and responsive behavior. Existing CSS is retained to avoid removing feature-specific rules.
- `App`, `Header`, `AuthPage`, `api`: explicit theme prop (including cloud), toggleable tablet/phone menu, Escape dismissal, session expiry handling, responsive authentication screen. Existing login, signup, OTP, GitHub and Google flows are preserved.
- `Chat`: responsive conversation selector, bubble styling, AI rich text, transport upgrade option, acknowledgement timeout, history merge, draft handling. Attachment storage is still not implemented.
- `RichText`: safe React-based subset of Markdown (bold, emphasis, headings, lists, inline/fenced code). Used in assistant, contextual AI, chat, graph, GitHub, file health, reports and structured summaries. Full Markdown tables, nested formatting and link parsing are not implemented.
- `GraphExplorer`, `graphLayout`: relationship-aware force placement for up to 180 nodes, radial fallback for larger graphs, logical hierarchical layout, arrowheads, node counts, selected-node focus, connected entity inspector. Large graphs should be filtered for readability.
- `Tasks`, `taskExport`, backend task routes: team-scoped export with existing task-view permission, all accessible tasks including records beyond the tracker display limit; CSV plus downloadable HTML report with print/save-as-PDF. CSV formula-injection mitigation and HTML escaping. No new packages required.

## Verification
- All 76 frontend/backend JavaScript and JSX source files parsed with TypeScript parser, zero syntax diagnostics.
- Standalone graph layout, task row and rich text checks passed.
- Full Vite build, live browser/device checks, backend integration and OAuth/OTP/AI/Socket.IO tests could not be performed: npm dependencies were not available in the offline cache. No claim of complete runtime verification is made.

## Run locally
Use Node 22.12+ (Vite 7 requirement). In `backend`, run `npm ci`, configure `.env` from `.env.example` with your existing credentials, then `npm run dev`. In a second terminal under `frontend`, run `npm ci`, configure `.env` if needed, then `npm run dev`. Open http://localhost:5173. To verify production bundling, run `npm run build` in frontend. Restart backend to enable the new export endpoint.

## Recommended local acceptance checks
- Sign in, sign up, OTP, sign out and configured OAuth; switch among all three themes before and after signing in.
- Resize to 360, 768, 1024 and 1440 px; open/close navigation, verify page and chat scrolling.
- Test group and direct messages with two accounts, reconnect and switch conversations; test AI bold and list output in every feature.
- Filter graph, select nodes and neighbors, zoom/pan and compare layouts on actual workspace data.
- Download both report formats and open the HTML report to print/save PDF. Check permissions using different roles.

---

## Bugfix Notes

*Source: \$(System.Collections.Hashtable.Path)\*

# Dev-Intelligence: Runtime and Layout Fix (November 23, 2026)

## Changes

- `frontend/src/pages/GitHub.jsx`: Corrected `ExternalLink` JSX references to the already-imported `OpenLink` alias. This fixes the `ReferenceError: ExternalLink is not defined` when opening IntelligenceView and its activity timeline.
- `frontend/src/components/ErrorBoundary.jsx` (new): Catches individual page render errors and provides retry / dashboard actions. `App.jsx` wraps active pages in the boundary.
- `frontend/src/pages/Chat.jsx`: Uses reliable Socket.IO HTTP long-polling rather than a WebSocket-first transport. Avoids transient `WebSocket is closed before the connection is established` warnings during mount/unmount and navigation. Emitting leave-room is conditional on an established connection. The backend already allows polling.
- `frontend/src/styles.css`: Added final container-sizing, content wrapping, compact grid breakpoints, GitHub table/hero and graph inspector layout guards.
- `frontend/src/App.jsx`: Removed unused Socket.IO import.

## How to run separately

In a terminal at `app/backend`: `npm install` then `npm run dev`.

In a second terminal at `app/frontend`: `npm install` then `npm run dev`.

Keep `frontend/.env` set to `VITE_API_URL=http://localhost:5000/api` and `VITE_SOCKET_URL=http://localhost:5000`. Set `CLIENT_URL=http://localhost:5173` on the backend, and ensure MongoDB and JWT_SECRET are configured.

Verify the backend endpoint: `http://localhost:5000/api/health`.

## Verification and limits

- Backend test suite: 8/8 passing.
- Full Vite build could not be run in this environment because `node_modules/.bin/vite` is missing; run `npm install && npm run build` on your VS Code machine.
- Responsive layout changes were code-reviewed, not visually browser-tested at all resolutions. If you still see overlap, share the URL/page and screenshot plus viewport dimensions.
- The React DevTools console message is informational, not an application error.
- If Socket.IO connection remains unavailable after starting the backend, check backend logs, the MongoDB connection and `/api/health`; a backend not listening on 5000 or invalid JWT can still cause connection errors.

---

## Fixes Log

*Source: \$(System.Collections.Hashtable.Path)\*

# Fixes applied in this delivery

## Authentication
- Fixed missing `setSession` export from `services/api.js`.
- Standardized `devintel_token` + legacy `token` compatibility.
- Added authenticated `/auth/me` session refresh.
- Added GitHub OAuth login/signup.
- Added GitHub OAuth connection for existing users.
- Kept Google OAuth support.
- Added profile update endpoint.

## Splash / branding
- Fixed icon + full logo animation overlap.
- Added clean sequential splash transition.
- Added favicon.

## GitHub
- GitHub API can use the authenticated user's OAuth token.
- Optional `GITHUB_TOKEN` fallback remains available.
- Repository list, status and sync are connected to the authenticated account.
- Repository sync can attach a repository to a project.
- 30-day commit activity is tracked.
- Pull requests and issue metrics feed the health model.
- Webhook events create workspace notifications.

## Health / tracker
- Aggregated all linked repositories instead of only the first repository.
- Health score now uses:
  - Task evidence 40%
  - GitHub activity 25%
  - Issue health 20%
  - PR health 15%
- Added overdue/high-priority/open-issue/PR-queue/activity risk signals.
- Rebuilt Task Tracker with search, filters, priority, status, assignee, project and due date.
- Task assignment creates a notification.

## Chat
- Fixed Socket.IO authentication.
- Fixed silent `chatEnabled` rejection behavior.
- Added acknowledgements and error handling.
- Added group channels.
- Added peer-to-peer chat.
- Added reconnect status.
- Added duplicate protection.
- Added @mention suggestions.
- Mentions create notifications.
- Message history remains in MongoDB.

## Notifications
- Added Notification model and routes.
- Added read and mark-all-read behavior.
- Added real-time notification events.

## Profile
- Header avatar opens profile.
- Sidebar profile opens profile.
- Profile details and GitHub account status are visible.
- Name/avatar can be edited.

## Reports
- Added JSON report download.
- Added print-friendly report that can be saved as PDF.

## Responsive UI
- Added mobile navigation drawer.
- Added responsive tablet/laptop/desktop layouts.
- Reworked chat, tracker, GitHub, analytics and profile layouts for small screens.

## Clean delivery
- Real `.env` files are excluded.
- `node_modules` is excluded.
- `.env.example` files document required configuration.


## GitHub App / security fixes in this delivery
- Added `GitHubInstallation` model and installation-aware repository access.
- Added signed GitHub App installation state and setup callback verification.
- Added DevIntelligenceproject installation URL and installation management UI.
- GitHub App access uses Octokit installation authentication instead of storing long-lived installation tokens.
- GitHub repository intelligence prefers App installation access when a repository is covered by an installation and falls back to OAuth.
- AI chat is now protected by the authenticated-session middleware.
- GitHub Intelligence can send real repository evidence directly to AI for repository-specific analysis.
- Webhook handling now recognizes installation lifecycle, workflow, release and deployment events.
- Added water-glass responsive UI layer with reduced-motion support.

## Validation note
Backend JavaScript syntax was validated successfully. Frontend production build could not be completed in this sandbox because the package manager dependency download timed out; this is an environment/network limitation, not a reported source syntax error. Run `npm install` and `npm run build` in `frontend` locally/CI to complete the Vite build validation.

---

## Implementation Report

*Source: \$(System.Collections.Hashtable.Path)\*

# Dev Intelligence — Upgrade Delivery Report

## Source project
- Original uploaded archive: `Dev-Intelligence-Prism-Ultra-GitHub-App-AI(1).zip`
- Existing stack preserved: React 19 + Vite 7 frontend; Express 5 + Socket.IO + Mongoose backend.
- Existing authentication, GitHub OAuth/App integration, pages, models and service modules retained.

## Delivered in this upgrade

### 1. Task → Branch → Commit → PR → Review → CI → Merge → Deployment traceability
- Extended Task with repository/branch, commit, PR, review, check, deployment and activity references.
- Added workspace-validated repository and branch linking through the task update API.
- Added task detail/timeline and dependency graph APIs.
- GitHub webhook processing extracts `TASK-123` and `#123` references from branch refs, commit messages, PR title/body and issue/comment content.
- Matching tasks are updated with commit, PR, review, CI and deployment records.
- PR merge events can move a linked task to `done`; opening/synchronizing a PR can move a `todo` task to `in_progress`.
- This matching depends on an explicit task key being present in GitHub content; it does not guess relationships.

### 2. GitHub webhook → Database → Socket.IO
- Added durable `GitHubEvent` records with unique delivery ID.
- Added signature verification; production rejects missing/invalid signatures.
- Duplicate delivery IDs return HTTP 202 without processing twice.
- Events are scoped to a linked repository/workspace, update task traceability, create notifications/audit entries, then emit team/user Socket.IO events.
- Added authenticated GitHub event history and sync-status endpoints.
- Processing is currently synchronous. A persistent queue/worker and periodic reconciliation are still required for high-volume production use.

### 3. Workspace-context AI
- AI context is now assembled server-side from the authenticated user's team records: tasks, projects and linked repositories.
- Client-supplied context is not trusted as the source of truth.
- AI access respects the workspace AI setting and permission middleware.
- Response includes context record references and generation timestamp.
- Prompt instructs the model to distinguish facts from recommendations and cite exact task keys/repository names/PR numbers where present.
- Vector/semantic retrieval, source-level quote validation, CI log ingestion and calibrated confidence scores remain future work.

### 4. Workspace permissions and audit
- Existing `Team` is retained as the current workspace boundary to avoid breaking legacy user/team data.
- Added backward-compatible role-to-permission mapping for existing roles.
- Added permission checks to task, project, AI and audit routes.
- Project updates now whitelist fields rather than mass-assigning request bodies.
- Added audit records for task/project actions and GitHub webhook activity.
- Full Organization → multiple Workspaces → per-workspace Membership migration and custom role editor are not included in this non-destructive upgrade.

### 5. Developer productivity
- Added workspace-scoped global search across tasks, projects, repositories, users and messages.
- Added Ctrl/Cmd+K command palette with keyboard navigation and common navigation commands.
- Existing Socket.IO chat remains intact.
- Full chat feature expansion (reactions, edits/deletes, read receipts, attachments, offline queue and group administration) is not yet implemented.

### Additional delivered improvements
- Added DORA-style metrics endpoint and Analytics panel for deployment frequency, median commit-to-merge lead time, and change failure rate where webhook evidence exists.
- MTTR is explicitly shown as unavailable until reliable failure/recovery deployment pairs can be correlated.
- Added API request IDs, baseline security headers and an in-process rate limiter.
- Added audit log browsing endpoint.
- Added implementation notes under `docs/ADVANCED_UPGRADE.md`.

## Verification
- All backend JavaScript files passed `node --check`.
- All frontend JavaScript/JSX files passed TypeScript parser validation (`tsc` with JSX parsing and no type-checking).
- Full dependency installation and Vite production build could not be completed in this environment because the npm registry package was not available from the local cache and the install attempt timed out.
- MongoDB/GitHub OAuth/App/webhook/AI end-to-end tests require the user's configured external services and credentials; they are not claimed as passed.

## Required local verification
1. Copy `backend/.env.example` to `backend/.env` and configure MongoDB URI, strong JWT secret, GitHub App/OAuth values, `GITHUB_WEBHOOK_SECRET`, and AI provider key.
2. Copy `frontend/.env.example` to `frontend/.env`.
3. Run `npm ci` in backend and frontend on a network-enabled machine.
4. Run `npm run build` in frontend.
5. Start MongoDB, backend and frontend; exercise the acceptance checklist in `docs/ADVANCED_UPGRADE.md`.
6. Configure the GitHub webhook URL and the same webhook secret in GitHub.
7. Before multi-instance production, replace the in-memory limiter with Redis, move webhook work to a durable queue, and configure backups/monitoring.

## Known remaining gaps
- Full multi-workspace organizations and custom RBAC administration.
- Durable background jobs, retry queues, dead-letter handling and scheduled GitHub reconciliation.
- Full GitHub task state machine including deployment gates and configurable workflow rules.
- Advanced chat capabilities beyond the existing implementation.
- Semantic search/vector database.
- AI code review with line-anchored PR comments.
- Security Center with Dependabot/CodeQL/secret-scanning normalization.
- Complete DORA MTTR and robust change-failure correlation.
- Full E2E/security test suite and production observability integration.

---

## Audit Report

*Source: \$(System.Collections.Hashtable.Path)\*

# Dev Intelligence — Code Audit & Fix Report

## Problems found and addressed

### 1. GitHub App was not actually implemented
The project had Octokit App dependencies but the backend only used OAuth access tokens. Added a real GitHub App integration with installation records, setup callback, signed state, Octokit installation authentication and repository discovery.

### 2. GitHub OAuth token was stored on the User document
Existing OAuth behavior is preserved for compatibility, but repository API calls now prefer GitHub App installation access whenever a repository is covered by an installation. Installation access tokens are managed by Octokit rather than persisted in MongoDB.

### 3. GitHub App installation was not associated with the Dev Intelligence user
Added a short-lived signed state created by an authenticated Dev Intelligence session. The setup callback verifies the installation using the GitHub App credentials before storing it.

### 4. AI endpoint had no authentication middleware
`POST /api/ai/chat` was accessible without the Dev Intelligence session. It is now protected by `auth`.

### 5. GitHub intelligence was disconnected from AI
Added `POST /api/github/ai-insight` and a repository AI copilot panel. The AI receives actual repository, PR, issue, commit, contributor, CI and activity evidence.

### 6. GitHub webhooks did not understand App lifecycle events
Added installation and installation-repositories handling and additional notification mappings for workflow, release and deployment events.

### 7. Repository records had no installation reference
Added `installationId` to `Repository`, allowing the same repository intelligence endpoints to resolve the correct GitHub App installation.

### 8. GitHub repository discovery was OAuth-centric
`/api/github/repositories` now merges repositories from active GitHub App installations and OAuth, de-duplicating by full repository name.

### 9. UI did not expose GitHub App installation
Added an ultra-glass GitHub App control plane with installation status, permission chips, install/update action, App badge and AI analysis controls.

### 10. Responsive glass UI needed a stronger visual system
Added the Prism Ultra water-glass layer: deep blur, translucent surfaces, edge highlights, cyan/violet/orange atmospheric lighting, responsive control layouts and reduced-motion support.

## Remaining external configuration

These are not code defects and must be configured in GitHub/your deployment environment:

- GitHub App ID
- GitHub App private key
- GitHub App permissions
- GitHub App Setup URL: `https://YOUR_BACKEND_HOST/api/github/app/setup`
- GitHub webhook URL: `https://YOUR_BACKEND_HOST/api/webhooks/github`
- GitHub webhook secret
- OpenRouter API key/model for AI
- MongoDB URI
- JWT secret

GitHub's setup URL receives an `installation_id`; the backend must not trust that value alone, which is why this implementation uses signed state and verifies the installation with App credentials.

## Performance consideration

Repository intelligence currently makes multiple GitHub API calls and samples up to 30 pull requests for detailed review data. For production-scale organizations, the next evolution should move synchronization to a background job/queue and let webhooks update MongoDB incrementally.


