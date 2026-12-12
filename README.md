# Persona AI

Fill a form, pick a template and colours, and get a live portfolio website, the source code as a zip, and an email with the link.

- **Frontend:** React + Vite + Tailwind + Framer Motion (`frontend/`)
- **Backend:** FastAPI (Python) (`backend/`)
- **Auth, database, image storage:** Supabase
- **AI "Professionalise":** Gemini with automatic fallback to Groq (add xAI Grok too if you want)
- **Generated portfolios:** plain HTML + CSS + JavaScript (6 templates x 100 colour palettes, 3D background, project carousel, skill icons, 10 avatar styles x 4 skin tones)
- **Email:** Resend (optional)

---------------------------------------------------------------------

## 1. Run it on your computer (2 minutes, no accounts needed)

The project ships in **demo mode**: no Supabase, no keys. The login page shows a "Continue in demo mode" button, data is saved in `backend/data/`, and the AI button reports "busy" until you add a key.

You need Python 3.11+ and Node 18+.

**Terminal 1: backend**
```bash
cd backend
python -m venv venv
venv\Scripts\activate            # Windows      (Mac/Linux: source venv/bin/activate)
pip install -r requirements.txt
uvicorn main:app --reload
```
Check http://localhost:8000/health and the API docs at http://localhost:8000/docs

**Terminal 2: frontend**
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173

To turn the AI on locally, put a key in `backend/.env` (`GEMINI_API_KEY=` and/or `GROQ_API_KEY=`) and restart the backend.

Run the backend tests any time: `cd backend && python -m pytest -q`

---------------------------------------------------------------------

## 2. Production setup (real login, Google sign-in, storage)

### A. Supabase
1. Create a project at https://supabase.com
2. **SQL Editor -> New query**, paste all of `supabase/schema.sql`, click **Run**. This creates the `portfolios` table and the public `portfolio-images` bucket with safe policies.
3. **Project Settings -> API**: copy the Project URL, the `anon` key and the `service_role` key.
   The `service_role` key is a secret. It goes ONLY in the backend environment, never in the frontend.
4. **Authentication -> Providers -> Email**: on. (Leave "Confirm email" on for real users. Users must click the link in their email before logging in.)
5. **Google login** (do ALL of these, in this order):
   1. Google Cloud Console -> **APIs & Services -> OAuth consent screen**. Fill the app name and your email. If the status is **Testing**, add every Google account that should be able to sign in under **Test users**, or press **Publish app**. Otherwise Google shows "Access blocked".
   2. **Credentials -> Create credentials -> OAuth client ID -> Web application.** Under **Authorized redirect URIs** add exactly:
      `https://<your-project-ref>.supabase.co/auth/v1/callback`
      (find the exact value in Supabase -> Authentication -> Providers -> Google -> "Callback URL").
   3. Copy the **Client ID** and **Client secret** into **Supabase -> Authentication -> Providers -> Google**, switch **Enable** on, and Save.
   4. **Supabase -> Authentication -> URL Configuration:**
      - **Site URL:** your Vercel URL, for example `https://your-app.vercel.app`
      - **Redirect URLs:** add both `https://your-app.vercel.app` and `https://your-app.vercel.app/**`, and for local testing `http://localhost:5173` and `http://localhost:5173/**`
   5. Make sure the frontend `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` and the backend `SUPABASE_URL` belong to the SAME Supabase project. On Vercel, redeploy after changing env vars.

   The login page now checks your Supabase project: if Google is switched off it shows a clear message instead of an error page, and if Google or Supabase sends the user back with an error, the reason is shown on screen.
6. In Google login, users land on the builder automatically after choosing their account.
7. **Forgot password:** works automatically once Supabase email is on. The login page has a "Forgot password?" link, the user gets an email, and the link opens a "Choose a new password" page.
   - Make sure `https://your-app.vercel.app/**` is in **Redirect URLs** (step 4). If it is missing, the link still works: it opens your home page and the app sends the user to the reset page.
   - Supabase's built-in email sender is rate limited (a few emails per hour). For real users add your own SMTP under **Project Settings -> Authentication -> SMTP Settings**.
   - Reset links are single use and expire. An expired link shows a friendly message and a button to request a new one.

### B. AI keys (both are free to create)
- Gemini: https://aistudio.google.com/apikey
- Groq: https://console.groq.com/keys

Order is set by `AI_PROVIDER_ORDER=gemini,groq`. If Gemini returns a quota error (429) it is skipped for 5 minutes and Groq answers instead; a bad key pauses that provider for 1 hour. To add xAI Grok put `XAI_API_KEY` in and use `AI_PROVIDER_ORDER=gemini,groq,xai`.
If a model name stops working, change `GEMINI_MODEL` / `GROQ_MODEL` (free-tier model names change over time).

### C. Email (optional)
Create a key at https://resend.com. With Resend's default test sender (`onboarding@resend.dev`) you can only email **your own Resend account address**. To email any user, verify a domain in Resend and set `RESEND_FROM="Persona AI <hello@yourdomain.com>"`.
Without a key the app still works: the result page shows the link, QR code and zip download, and says email is not configured.

### D. Deploy the backend on Render
1. Push this project to GitHub.
2. Render -> **New -> Blueprint** -> pick the repo (it reads `render.yaml`). Or create a Web Service manually: Root Directory `backend`, Build `pip install -r requirements.txt`, Start `uvicorn main:app --host 0.0.0.0 --port $PORT`.
3. Set the environment variables (table below). Use `DEMO_MODE=false`.
4. When it is live, open `https://<your-api>.onrender.com/health`. It should show `"supabase": true` and your AI providers.
   (Render's free plan sleeps after inactivity, so the first request can take 30 to 60 seconds.)

### E. Deploy the frontend on Vercel
1. Vercel -> **Add New Project** -> same repo, **Root Directory: `frontend`** (Vite is detected automatically).
2. Environment variables:
   - `VITE_API_URL` = your Render URL (no trailing slash)
   - `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
3. Deploy. Then go back to Render and set `FRONTEND_URL` = your Vercel URL (needed for CORS) and `PUBLIC_BASE_URL` = your Render URL. Redeploy the backend.

Portfolio links look like `https://<your-api>.onrender.com/p/your-name-ab12`.

---------------------------------------------------------------------

## Environment variables

**backend/.env**
| Variable | Meaning |
|---|---|
| `DEMO_MODE` | `true` locally without Supabase. **Must be `false` in production.** |
| `PUBLIC_BASE_URL` | Public URL of the backend, used to build portfolio links |
| `FRONTEND_URL` | Allowed frontend origin(s) for CORS, comma separated |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | From Supabase -> Settings -> API |
| `AI_PROVIDER_ORDER` | e.g. `gemini,groq` |
| `AI_DAILY_LIMIT` | AI calls per user per day (default 40) |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Google AI Studio key and model |
| `GROQ_API_KEY`, `GROQ_MODEL` | Groq key and model |
| `XAI_API_KEY`, `XAI_MODEL` | Optional xAI Grok |
| `RESEND_API_KEY`, `RESEND_FROM` | Optional email |

**frontend/.env**
| Variable | Meaning |
|---|---|
| `VITE_API_URL` | Backend URL |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Leave both empty for demo mode |

---------------------------------------------------------------------

## How it works

```
React app --login--> Supabase Auth
   |  upload images -> Supabase Storage (falls back to compact inline images)
   '-- form JSON + access token --> FastAPI
         /ai/bio, /ai/project   -> Gemini -> (fallback) Groq
         /portfolio/preview     -> template + theme -> HTML (live preview)
         /portfolio/generate    -> saves to Supabase, returns /p/<slug>, emails link + zip
         /p/<slug>              -> public portfolio page
         /portfolio/download/html -> ONE self-contained .html file (identical to the live page)
         /portfolio/download    -> zip: self-contained index.html + editable/ (index.html, style.css, script.js)
```
- Each user has one portfolio and one stable link. Generating again updates it in place.
- Every request to the backend is authenticated by checking the user's Supabase token.
- All user text is HTML-escaped and all links are validated (`javascript:` links are dropped).

## Project layout
```
backend/   main.py, routers/ (ai, portfolio), ai/ (fallback providers, prompts),
           core/ (auth, store, mailer, models), generator/ (templates, themes.py, icons.py, assets), tests/
frontend/  src/pages (Landing, Login, Builder, Result), src/components, src/lib
supabase/  schema.sql
render.yaml
```

## Look and feel
The app sits on a calm, slowly moving sky (drifting clouds, a sunrise glow, a sea of clouds and floating light) built from the colours of a cloud-sea photo. It lives in `frontend/src/components/SkyBackground.jsx` and `frontend/src/index.css`. Animations switch off automatically for visitors who prefer reduced motion.
The landing page previews use sample data defined as `SAMPLE` in `backend/generator/__init__.py`. Change the name, avatar and text there.

## Customising
- **Add a colour palette:** add a line to `CATALOG` in `backend/generator/themes.py`.
- **Add a template:** add an entry to `TEMPLATES` in `backend/generator/__init__.py` and a `.t-your-id` block in `backend/generator/assets/portfolio.css`.
- **Add an avatar style:** add it to `STYLES`, `HAIR` and `_hair()` in `backend/generator/avatars.py`.
- **Add a skill icon mapping:** `backend/generator/icons.py` (unknown skills automatically try Devicon, then Simple Icons, then a lettered badge).

## Troubleshooting
| Symptom | Fix |
|---|---|
| "Cannot reach the server" | Backend not running, or `VITE_API_URL` is wrong. Restart the frontend after changing `.env`. |
| Browser console shows a CORS error | Put your exact frontend URL in the backend `FRONTEND_URL` (no trailing slash) and redeploy. |
| "Your session has expired" after login | `SUPABASE_URL` / `SUPABASE_ANON_KEY` mismatch between frontend and backend. |
| Google login: "Access blocked" from Google | OAuth consent screen is in Testing. Add the account as a Test user, or Publish the app. |
| Google login: `redirect_uri_mismatch` | The redirect URI in Google Cloud must be exactly `https://<ref>.supabase.co/auth/v1/callback`. |
| Google login: lands on localhost:3000 or the wrong site | Fix Site URL and Redirect URLs in Supabase -> Authentication -> URL Configuration (step 4 above). |
| Reset email never arrives | Check spam. Supabase's default sender is heavily rate limited, so add SMTP (see step 7). |
| Google button is greyed out | Google provider is switched off in Supabase -> Authentication -> Providers. |
| Downloaded portfolio looks plain | You opened a file from inside the zip viewer. Use **Download page (.html)** (one file), or extract the zip first. |
| "The AI is busy right now" | No key set, key invalid, or both providers over quota. Check `/health` and the backend logs. |
| Email says it was refused (403) | Resend test sender only delivers to your own address. Verify a domain. |
| Skill icons show letters | The icon CDNs were unreachable or that skill has no public logo. The letter badge is the fallback. |

## Security checklist
- Never put the `service_role` key, the AI keys or the Resend key in the frontend or in Git. `.env` is in `.gitignore`.
- If you ever pasted a key in a chat, an issue or a commit, regenerate it.
- Production must have `DEMO_MODE=false`.
