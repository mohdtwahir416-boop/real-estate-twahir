# Twahir — Modern Multi-Tenant Real Estate Platform (Lean v1)

Twahir is a responsive, full-stack real estate web application built to allow buyers, agents, and platform administrators to discover, list, and moderate residential and commercial properties. This repository houses the codebase for **Lean v1** MVP, engineered using Next.js App Router, Tailwind CSS, and Supabase (Postgres + Row-Level Security).

---

## 🚀 Tech Stack

- **Frontend**: Next.js 14/15 (App Router, Server-Side Rendering (SSR), React, TypeScript)
- **Styling**: Tailwind CSS & Glassmorphism design tokens (Royal Blue, Electric Blue, Custom Micro-animations)
- **Backend & Database**: Supabase (Postgres Database, Auth Session Management, Row-Level Security Policies)
- **Storage**: Cloudinary (Property images and media upload integration ready)
- **Map APIs**: Mapbox GL (Interactive layout maps, autocomplete geolocation lookup stubs)

---

## 📂 Project Architecture

```
twahir/
├── app/                          # Next.js App Router (Frontend Pages & RESTful APIs)
│   ├── (auth)/                   # Authentication client pages (Login, Register, Reset, Verify)
│   ├── (dashboard)/              # 보호된 Buyer Dashboard, Settings pages
│   ├── admin/                    # Admin Control Dashboard (Control Board, Moderation panel)
│   ├── agent/                    # Agent control workspace (Dashboard, listing CRUD panels)
│   ├── api/v1/                   # Versioned RESTful API routes returning JSON shape
│   │   ├── admin/                # Administrator analytics, user management APIs
│   │   ├── auth/                 # Authentication verify/register/profile controllers
│   │   ├── favorites/            # Favorites save & delete handlers
│   │   ├── inquiries/            # Buyer contact inquiry submission controller
│   │   ├── locations/            # Geolocation autocomplete suggestions endpoint
│   │   └── properties/           # CRUD listings, Status transitions, Image links endpoints
│   ├── map/                      # Interactive geo-markers canvas layout page
│   ├── properties/               # SSR Public listings folder, Detailed review page
│   ├── globals.css               # Core styling variables, design system tokens
│   ├── layout.tsx                # App root layout, SEO settings, Google Font preloads
│   └── page.tsx                  # Interactive landing page
├── components/                   # Reusable UI component modules
│   ├── layout/                   # Global components (Responsive Glass Navbar, Footer)
│   └── property/                 # Property cards, creation forms, custom gallery sliders
├── lib/                          # Client and server utility wrappers
│   ├── supabase/                 # Server and browser cookie-based Supabase connectors
│   └── utils.ts                  # Price formatting (INR Lakh/Crore), dates, text helpers
├── supabase/                     # Supabase schema definitions
│   ├── migrations/               # Database tables setup SQL and RLS definitions
│   └── seed.sql                  # Developer seed values
├── docker-compose.yml            # Docker PG Database setup
├── package.json                  # Dependencies configuration
└── next.config.ts                # Next.js configurations
```

---

## 🐳 Docker Setup (Local Database)

To spin up a local PostgreSQL database matching the Supabase structure:

1. Make sure you have **Docker** and **Docker Compose** installed.
2. Run the following command in the project root:
   ```bash
   docker-compose up -d
   ```
3. This sets up a local Postgres database listening on port `5432` and a database manager studio interface on port `3001` (Studio).
4. Run the SQL schema scripts found under `supabase/migrations/001_schema.sql` and `supabase/migrations/002_rls.sql` inside the DB to apply tables and Row Level Security policies.

---

## 🛠️ Local Development Quickstart

### 1. Install Dependencies
Run the package installation:
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.local.example` to `.env.local`:
```bash
cp .env.local.example .env.local
```
Fill in the stubs with your actual Supabase URL, Anon Keys, Service Role Keys, Mapbox Tokens, and Cloudinary presets.

### 3. Run Development Server
Boot the Next.js local server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the Twahir application.

### 4. Build and Verify
Run production build compilation to ensure no TypeScript or packaging warnings remain:
```bash
npm run build
```

---

## 🔒 Row-Level Security (RLS) Rules

Data security is enforced directly at the Postgres layer using Supabase RLS:

- **Users**: Users can read and write only their own user records. Admins can view and update all profiles.
- **Properties**: All properties with status `available` are publicly queryable. Properties with status `pending`, `sold`, or `rented` can only be queried by the listing agent or an admin.
- **Favorites**: Users can perform insert/delete only for rows matches their own `user_id`.
- **Inquiries**: Standard buyers can query inquiries they created. Assignee agents can view/update inquiries corresponding to properties listing their agent ID.
