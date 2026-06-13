# Enterprise Production Deployment Guide
**Multi-Tenant RAG Business Operations Assistant**

This guide provides step-by-step instructions to deploy the C# ASP.NET Core Web API backend (hosted on Railway via Docker) and the Next.js React frontend (hosted on Vercel), backed by your Supabase PostgreSQL database.

---

## 1. Git Initialization & GitHub Integration

To host the mono-repo on Railway and Vercel, you need to push the codebase to a remote GitHub repository.

### Step-by-Step Commands:
1. Open a terminal in the root workspace folder (`ai-business-ops-saas/`).
2. Initialize git and configure the initial commit:
   ```bash
   git init
   git add .
   git commit -m "feat: complete backend clean architecture APIs and premium next.js streaming frontend"
   ```
3. Create a new repository on GitHub (e.g. named `ai-business-ops-saas`).
4. Link your local repository to GitHub and push (replace with your repository URL):
   ```bash
   git branch -M main
   git remote add origin https://github.com/YOUR_GITHUB_USERNAME/ai-business-ops-saas.git
   git push -u origin main
   ```

---

## 2. Backend Deployment (Railway Hosting)

Railway uses the [railway.json](file:///c:/Users/HP/Downloads/AI_Business_Assistant/ai-business-ops-saas/railway.json) configuration located at the root of the workspace to build the C# Web API using the multi-stage [Dockerfile](file:///c:/Users/HP/Downloads/AI_Business_Assistant/ai-business-ops-saas/backend/CompanyOpsAssistant.Api/Dockerfile).

### Setup Steps:
1. Log in to [Railway.app](https://railway.app/).
2. Click **New Project** -> **Deploy from GitHub repository** -> Select `ai-business-ops-saas`.
3. Railway will automatically detect the root `railway.json` file and kick off the Docker compilation build in the `backend/CompanyOpsAssistant.Api` context.
4. Go to the service **Settings** tab and click **Generate Domain** to get a public endpoint URL (e.g. `https://your-backend.up.railway.app`).

### Required Railway Environment Variables:
Navigate to the **Variables** tab in Railway and add the following keys:

| Variable Name | Value Description | Example |
| :--- | :--- | :--- |
| `ConnectionStrings__DefaultConnection` | Supabase transaction pooler IPv4 string | `postgresql://postgres.xartcmaxpnbkjkhnmada:M1orj3uZtWe88rSU@aws-0-us-west-2.pooler.supabase.com:5432/postgres` |
| `Supabase__Url` | Supabase URL | `https://xartcmaxpnbkjkhnmada.supabase.co` |
| `Supabase__AnonKey` | Anon API Key | `sb_publishable_Fa5hCTPo7kDnA3K4EFjyYA_...` |
| `Supabase__JwtSecret` | JWT Secret Key for token validation | `sb_secret_0ykgXvo8re60XwbyPGCgww_...` |
| `Gemini__ApiKey` | Google AI Studio Key for RAG embeds | `AIzaSy...` |

> [!IMPORTANT]
> Because Railway builds are running in containerized production, ensure your Supabase connection username format uses the tenant indicator suffix `postgres.xartcmaxpnbkjkhnmada` to authorize connection routing correctly.

---

## 3. Frontend Deployment (Vercel Hosting)

Vercel is optimized for Next.js App Router deployments and offers immediate build hooks.

### Setup Steps:
1. Log in to [Vercel.com](https://vercel.com/).
2. Click **Add New** -> **Project** -> Import the `ai-business-ops-saas` repository.
3. Configure the **Build & Development Settings**:
   - **Root Directory:** Edit this option and select `frontend`.
4. Click **Deploy**. Vercel will build the frontend and issue a public URL (e.g. `https://your-app.vercel.app`).

### Required Vercel Environment Variables:
Navigate to the project **Settings** -> **Environment Variables** in Vercel:

| Variable Name | Value Description | Example / Target |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL | `https://xartcmaxpnbkjkhnmada.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Anon Key | `sb_publishable_Fa5hCTPo7kDnA3K4EFjyYA_...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret Role Key (used for proxy sign) | `sb_secret_0ykgXvo8re60XwbyPGCgww_...` |
| `BACKEND_API_URL` | The public Railway URL generated above | `https://your-backend.up.railway.app` |

---

## 4. Production Verification Flow

Once both projects are deployed:
1. Open your frontend Vercel URL.
2. The Dashboard homepage reads system statuses dynamically.
3. Switch organizations in the sidebar to see context mapping persist across routes.
4. Open `/chat` to stream responses. The frontend sends requests to its local Next.js endpoint `/api/chat/ask`, which signs a token, proxies the request to the Railway server using the secure `BACKEND_API_URL` environment value, and feeds real-time word-by-word RAG data back to the interface.
