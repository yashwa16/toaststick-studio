# Master Project Specification: Next-Gen AI-Native One-Page Site Builder

A high-performance, modular, AI-native one-page site builder designed for speed, zero-maintenance scaling, and seamless AI agent interaction via the Model Context Protocol (MCP).

---

## 1. Product Vision & Core Principles

### One-Liner
A blisteringly fast, modular builder for one-page landing pages and portfolios, where published sites are pure static HTML with **zero runtime JavaScript**, costing near-zero to serve at massive scale, and fully controllable by humans or AI agents.

### The 5 Architectural Laws
1. **Zero Runtime JS on Public Sites:** Published pages emit raw, optimized HTML5 and a single purged CSS file (< 25 KB total payload, Lighthouse 100, LCP < 0.8s on mobile).
2. **Public Traffic Never Touches Laravel or PostgreSQL:** Public visitors hit Nginx and Cloudflare CDN directly reading pre-rendered static files from disk. Zero PHP processes or DB connections are consumed by visitors.
3. **Absolute Domain & Cookie Isolation:**
   - App & Dashboard: `app.yourdomain.com`
   - Marketing Site: `yourdomain.com`
   - Published Sites: `*.yourdomain.page` and custom domains (`client.com`)
   *User-injected scripts or embeds on published pages cannot access app session cookies or tokens.*
4. **AI-First & MCP-Native:** The entire page is a typed JSON Abstract Syntax Tree (AST). Changes happen through a deterministic **Command Engine**, allowing AI models (via Model Context Protocol) and human users to build and modify sites with 100% undo/redo fidelity.
5. **Frictionless "Try First, Sign Up on Publish" Onboarding:** Visitors can launch the editor immediately, design their page, and only authenticate when they hit "Publish".

---

## 2. System Architecture & Request Flows

```
PUBLIC TRAFFIC:
Visitor ➔ Cloudflare CDN / Wildcard SSL ➔ Nginx on VPS ➔ Static Disk: /published/{subdomain}/index.html (0 PHP, 0 DB)

APP & DASHBOARD:
User ➔ React 19 Studio / Dashboard ➔ Laravel 13 API ➔ PostgreSQL 16 (JSONB)
                                     ➔ Publish Pipeline ➔ Writes Static HTML to Disk

SUPER ADMIN:
Admin ➔ FilamentPHP v3 (/admin) ➔ PostgreSQL 16 (Full moderation, Takedown, Users, Leads)

AI & MCP LAYER:
AI Agents (Antigravity/Claude) ➔ Model Context Protocol (MCP) Server ➔ Atomic AST Commands ➔ Laravel API
```

---

## 3. Technology Stack

| Layer | Technology | Key Responsibility |
| :--- | :--- | :--- |
| **Studio & Dashboard** | **React 19 + Vite + Tailwind v4** | Interactive canvas, live responsive preview, drag-and-drop, theme manager, leads inbox. |
| **State & Commands** | **Zustand + Immer** | Immutable Document AST management with 100% Undo/Redo command stack. |
| **Backend API** | **Laravel 13 (PHP 8.4/8.5)** | Core REST API, Auth (Sanctum), Drafts & Versions, Publishing pipeline. |
| **Super Admin** | **FilamentPHP v3/v5** | User management, abuse/phishing takedown, leads inspection. |
| **Database** | **PostgreSQL 16** | Native `JSONB` for Document ASTs + version snapshots. |
| **Edge & CDN** | **Cloudflare** | Wildcard SSL (`*.yourdomain.page`), global edge caching, DDoS protection, DNS. |
| **Web Server** | **Nginx** | Serves compiled static HTML directly from disk with zero PHP execution. |
| **AI Protocol** | **@modelcontextprotocol/sdk** | Standardized MCP tools exposing site creation and AST mutation to LLMs. |

---

## 4. Key Subsystems & URLs

- **Frontend Studio & Dashboard:** `http://127.0.0.1:5173/`
- **Backend API:** `http://site-builder-api.test`
- **Super Admin Panel:** `http://site-builder-api.test/admin`
  - *Login:* `admin@builder.com`
  - *Password:* `password`
- **Published Sites:** `http://site-builder-api.test/published/{slug}/index.html`

---

## 5. PostgreSQL Database Schema

- `users`: id, name, email, password, role, plan, timestamps
- `sites`: id, user_id, name, slug, draft_json (jsonb), status, published_at, custom_domain, timestamps
- `site_versions`: id, site_id, version_num, snapshot_json (jsonb), created_at
- `form_submissions`: id, site_id, data (jsonb), ip_hash, timestamps

