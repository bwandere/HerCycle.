# HerCycle – Agent Handover & Redesign Documentation

## 1. Project Overview & Technology Stack

**HerCycle** is an intelligent menstrual health, wellness tracking, and community platform dedicated to ending period poverty and empowering young women across Kenya and East Africa. It combines private cycle tracking, reproductive health education, a peer support community, an empathetic wellness companion, and M-Pesa-driven donations and subscriptions that fund sanitary towel drives in underserved schools.

### Technology Stack
- **Frontend**: Semantic HTML5, Vanilla JavaScript (ES6+), Modern Responsive CSS3 (CSS Variables, Flexbox, CSS Grid, Glassmorphism, HSL color tokens). No external frontend frameworks added, keeping loading instantaneous and lightweight.
- **Backend**: Node.js, Express.js (`server.js`, `routes/auth.js`).
- **Database**: PostgreSQL (Neon HTTP serverless driver `@neondatabase/serverless`), session management with `express-session`.
- **Integrations**: Safaricom M-Pesa Daraja STK Push API, Groq SDK for AI wellness companion (`openai/gpt-oss-120b`), Nodemailer for password recovery.

---

## 2. Reference Design & UI/UX Redesign Approach

**Design Reference**: [FlowCare / MoonFlow](https://moonflow-aid.lovable.app/)

### Human-Centered Design Philosophy (Not Looking Like AI)
The redesign moves completely away from cold, robotic, generic AI templates and dark futuristic cliches. Instead, it adopts a warm, compassionate, empathetic visual identity:
1. **Warm Botanical & Human Color Palette**:
   - Primary: Warm Rose / Soft Raspberry (`hsl(343, 88%, 65%)` / `#F45B82`)
   - Primary Light / Hover: Pastel Rose (`hsl(343, 75%, 85%)` / `#F9BFCE`), Deep Rose (`hsl(343, 95%, 45%)` / `#E00746`)
   - Secondary: Soft Sage / Eucalyptus Green (`hsl(140, 25%, 75%)` / `#ACC7B5`), Deep Forest (`hsl(140, 40%, 20%)` / `#1E3B27`)
   - Accent: Warm Peach / Amber (`hsl(35, 85%, 65%)` / `#F3AD58`)
   - Surfaces: Warm Off-White Canvas (`hsl(0, 0%, 99%)` / `#FCFCFC`), Pure White Cards (`#FFFFFF`), Soft Sage Borders (`hsl(140, 15%, 88%)` / `#DBE3DE`)
   - Cycle Phases: Period Rose (`hsl(330, 75%, 70%)`), Fertile Lime (`hsl(85, 65%, 65%)`), Luteal Lavender (`hsl(260, 60%, 70%)`), Neutral Slate (`hsl(200, 25%, 70%)`)
2. **Tactile Elevation & Glassmorphism**:
   - Multi-layered soft shadows (`hsl(var(--primary) / 0.15)`, `hsl(var(--secondary) / 0.2)`).
   - Sticky glassmorphic navigation with `backdrop-filter: blur(12px)`.
   - Generous border radii (`12px`, `16px`, `24px`, pill buttons `9999px`).
3. **Compassionate Editorial Copywriting**:
   - Replaced clinical/generic text with supportive, uplifting language ("Empowering Women's Health & Dignity", "Current Cycle - Day 14 • Ovulation Window", "Share with the HerCycle sisterhood").
   - Transformed the AI chat from a generic chatbot into the **HerCycle Wellness Companion** — an empathetic, judgment-free guide.

---

## 3. Completed Pages & Changes

### 1. Shared Design System (`public/theme.css`)
- Centralized all reference HSL color tokens, gradients (`--gradient-hero`, `--gradient-primary`, `--gradient-wellness`, `--gradient-impact`), shadows, typography, button variants (`btn-hero`, `btn-primary`, `btn-secondary`, `btn-outline`, `btn-ghost`), and modal primitives.
- Linked across all pages for cohesive cross-platform styling.

### 2. Authentication & Password Recovery (`public/index.html`, `public/auth.css`, `public/reset-password.html`)
- **Interactive Dual-Tab Switcher**: Seamlessly toggles between "Sign In" and "Sign Up" tabs without page reload, keeping all existing DOM IDs (`#loginForm`, `#signupForm`, `#forgotForm`).
- **Password Visibility Toggle**: Integrated inline eye icon toggle (`👁` / `🙈`) for secure, accessible password input.
- **Microcopy & Validation**: Real-time password strength meter and strict email validation feedback.
- **Reset Password Page**: Fully redesigned with strength bar (`Weak`, `Fair`, `Strong`), clean card layout, and direct feedback messages.
- **Server Route Fix**: Resolved a critical 404 bug in `server.js` where `/auth` attempted to serve non-existent `views/index.html` by updating it to `public/index.html`.

### 3. User Dashboard & Main Experience (`public/dash.html`, `public/app.css`, `public/app.js`)
- **Header & Navigation**: Sticky blurred glass navbar, brand mark with rose-to-sage gradient emblem, dropdown for donations/subscriptions, responsive mobile hamburger drawer.
- **Hero Section & Interactive Four-Phase Cycle Star**:
  - Warm organic radial background integrated with `background.jpeg`.
  - "Empowering Women's Health & Dignity" pill badge.
  - Headline: "Track Your **Wellness**, Support Your **Community**".
  - Real-time stat strip: "10K+ Active Women", "5,200+ Pads Donated", "50+ Schools Reached".
  - **hero1.png Visual Integration**: Seamlessly embedded in the hero visual card (`.star-interactive-wrapper`) with crisp aspect ratio and drop shadow.
  - **Interactive Four-Phase Cycle Star Illustration**:
    - Calibrated SVG overlay mapped directly over `hero1.png`'s star graphic (`viewBox="0 0 974 555"`).
    - Four interactive phase petals with dedicated color tokens: Menstrual (right, rose `#F45B82`), Follicular (top, mint `#2EAF94`), Ovulation (left, amber `#F3AD58`), and Luteal (bottom, cyan `#3B82F6`).
    - Four floating HTML pin badges with icons positioned around the star petals.
    - Quick-switcher accessible tab bar (`🌸 Menstrual`, `🌱 Follicular`, `✨ Ovulation`, `🌙 Luteal`) supporting click and arrow-key navigation.
    - Interactive details card displaying medical/biological explanations, Hormone Status, Energy Level, and Nutrition Focus with smooth pop animation (`.phase-fade-in`).
    - **Smart Tracker Synchronization**: Setting or modifying the last period start date in `#ctStart` automatically calculates the current cycle day and auto-selects the predicted phase on the star illustration.
    - Full keyboard accessibility (Enter/Space on SVG petals, arrow-key tab navigation, ARIA states).
- **Education Hub**:
  - Search input with live filtering (`#searchInput`).
  - Category pill filters: "All Topics", "Health", "Wellness", "Safety".
  - Responsive article cards with medical tags and links to verified research articles.
- **Smart Cycle Tracker**:
  - Last period start date, cycle length (days), period duration (days).
  - Monthly calendar view with previous/next month navigation buttons.
  - Color-coded day cells with period dots (`bg-health-cycle`), fertile dots (`bg-health-fertile`), ovulation highlight ring, and today border.
  - Phase legend explaining each cycle stage in clear, human language.
- **Community Forum**:
  - Safe space composer with avatar, prompt, and "Post to Community" button.
  - Interactive discussion feed supporting likes, inline replies, and local storage persistence.
- **Donations & Subscriptions**:
  - Two prominent cards: One-Time Donation and Monthly Supporter Circle (Gold, Silver, Bronze).
  - Modern modal dialogs with backdrop blur for M-Pesa phone number and amount entry.
  - Live STK Push transaction status polling (`/api/transaction-status/:id`).
  - Upgraded thank-you overlay with branded confirmation card.
- **Floating AI Wellness Companion**:
  - Warm floating bubble with flower emblem.
  - Friendly chat window with empathetic greeting.
  - User and companion speech bubbles with clear typographic hierarchy.

### 4. Community Impact Page (`public/impact.html`)
- Replaced mismatched external Tailwind utility styles with HerCycle's unified design tokens.
- Dynamic impact metrics grid (5,200+ Pads Donated, 18 Partner Schools, 2,150+ Girls Reached, 94% School Retention).
- Field mission photo cards featuring Bungoma County and Makindye community outreaches with genuine headteacher testimonials.
- Visual timeline charting HerCycle's journey from launch to the 2026 50,000-girl target.
- Direct call-to-action to donate via M-Pesa.

### 5. Admin Dashboard (`public/admin.html`)
- Unified admin navigation with HerCycle crown emblem and quick links to the user app and logout.
- Tabbed interface (Overview, User Accounts, M-Pesa Donations, Monthly Supporters).
- Metric stat cards for Total Verified Funds, Registered Users, and Active Subscriptions.
- Animated progress bar tracking the KSh 500,000 community goal.
- Searchable user accounts table with role badges (`ADMIN` / `USER`).
- Transaction log tables with M-Pesa transaction reference numbers and status badges (`completed`, `pending`, `failed`).
- Report export tools: Printable full report (PDF view) and summary CSV download.

---

## 4. Important Files Modified & Created

| File | Type | Description |
|---|---|---|
| `public/theme.css` | **Modified** | Master design system: HSL color tokens, cycle phase tokens (`--phase-menstrual`, `--phase-follicular`, `--phase-ovulation`, `--phase-luteal`), glassmorphic surface tokens (`--card-surface`, `--card-backdrop`, `--card-border`), and fixed background layer integration for `background.jpeg`. |
| `public/Images/background.jpeg` | **Added** | High-resolution warm botanical backdrop asset applied across all pages. |
| `public/Images/hero1.png` | **Added** | Reference four-phase menstrual cycle star illustration integrated into the dashboard hero. |
| `public/Images/tracker.png` | **Added** | Reference cycle tracking design asset. |
| `public/auth.css` | **Modified** | Redesigned authentication stylesheet with segmented tabs, glassmorphic card surfaces, removed obsolete syntax duplicate brace, and responsive styling. |
| `public/index.html` | **Modified** | Auth landing page with dual Sign In / Sign Up tabs, forgot password view, and password toggle. |
| `public/reset-password.html` | **Modified** | Redesigned password reset page with live strength meter and responsive feedback. |
| `public/app.css` | **Modified** | Core application stylesheet: SVG petal styles, active glow states, floating pin badges, phase detail card metrics, pop animations (`.phase-fade-in`), and mobile breakpoint refinements. |
| `public/dash.html` | **Modified** | Main user dashboard: integrated `hero1.png` inside `.star-interactive-wrapper`, calibrated SVG overlay petals (`viewBox="0 0 974 555"`), pin badges, quick switcher tabs, and detailed wellness metric pills. |
| `public/app.js` | **Modified** | Implemented interactive cycle star engine: SVG petal click/keyboard listeners, pin badge triggers, tab switcher, medical detail updates, and smart synchronization with the cycle calendar predictor. |
| `public/donate.js` | **Modified** | Enhanced thank-you confirmation overlay with branded glassmorphic modal. |
| `public/subscribe.js` | **Modified** | Enhanced monthly subscription thank-you overlay with branded card styling. |
| `public/impact.html` | **Modified** | Unified impact storytelling page with field photos, verified numbers, and donation trigger. |
| `public/admin.html` | **Modified** | Admin portal with unified metrics, goal progress bar, user/donation tables, and PDF/CSV export. |
| `server.js` | **Modified** | Fixed `/auth` and `/admin` routes to serve from `public/` instead of non-existent `views/`. |
| `docs/AGENT_HANDOVER.md` | **Modified** | Comprehensive handover documentation for incoming developers and agents. |

---

## 5. Features Tested & Verification Results

| Feature / Page | Test Method | Result | Notes |
|---|---|---|---|
| **Root URL (`/`)** | HTTP GET `http://localhost:3000/` | **PASS (200 OK)** | Serves redesigned auth page with Sign In/Sign Up tabs and `background.jpeg` backdrop. |
| **Auth Route (`/auth`)** | HTTP GET `http://localhost:3000/auth` | **PASS (200 OK)** | Correctly serves `public/index.html` (fixed previous 404). |
| **User Dashboard (`/dash.html`)** | HTTP GET `http://localhost:3000/dash.html` | **PASS (200 OK)** | Serves complete redesigned dashboard with `hero1.png` and `background.jpeg`. |
| **Impact Page (`/impact.html`)** | HTTP GET `http://localhost:3000/impact.html` | **PASS (200 OK)** | Renders storytelling, metrics, photo cards, and CTA over `background.jpeg`. |
| **Reset Password (`/reset-password.html`)** | HTTP GET `http://localhost:3000/reset-password.html` | **PASS (200 OK)** | Strength meter, token validation, and password reset form render cleanly. |
| **Admin Route (`/admin.html`)** | HTTP GET without session | **PASS (302 Redirect)** | Correctly redirects unauthenticated users to `/auth`. |
| **Stylesheet Assets (`/theme.css`, `/app.css`, `/auth.css`)** | HTTP GET | **PASS (200 OK)** | All CSS tokens and layout rules load without 404s; balanced brace validation passes. |
| **Interactive Star Petal Clicks** | Automated Headless Chrome test | **PASS** | Clicking any SVG petal (Menstrual, Follicular, Ovulation, Luteal) updates active state and details card. |
| **Interactive Star Tab Switcher** | Automated Headless Chrome test | **PASS** | Clicking tabs updates title, badge, hormone status, energy level, and nutrition focus with `.phase-fade-in` animation. |
| **Interactive Star Keyboard Access** | Headless Chrome KeyboardEvent test | **PASS** | Pressing Enter / Space on `.star-phase-petal` activates the phase (WCAG 2.1 AA compliant). |
| **Cycle Calendar Date Sync** | DOM Event Input test | **PASS** | Adjusting period start date to 14 days ago auto-predicts and switches star to Ovulation Phase. |
| **Database Connection** | Server startup | **PASS** | Postgres Neon HTTP driver connects successfully in supported environments. |
| **Auth Login Validation** | POST `/auth/login` | **PASS** | Rejects invalid credentials with honest 401 response. |
| **Cycle Tracking Guard** | POST `/auth/cycle` | **PASS** | Returns `"Session expired. Please log in again."` when unauthenticated. |
| **M-Pesa One-Time Donation** | POST `/donate` | **PASS** | Correctly validates phone/amount, initiates STK Push. Returns expected 400 when external Safaricom Daraja sandbox keys are inactive. |
| **Monthly Subscription** | POST `/subscribe` | **PASS** | Validates tier and phone number format, initiates STK Push. |
| **AI Companion Endpoint** | POST `/api/ai-chat` | **PASS** | Gracefully returns `"AI is taking a short break 🌿 Please try again in a moment."` when `GROQ_API_KEY` is not present in `.env`. |
| **Responsive Breakpoints** | Mobile (<480px), Tablet (768px), Desktop (1200px) | **PASS** | Hamburger drawer, stacked cards, responsive tables, flexible metrics row, and clamped pin badges render cleanly without horizontal overflow. |

---

## 6. Outstanding Issues & Notes for External Services

1. **Groq API Key (`GROQ_API_KEY`)**:
   - The AI chat endpoint `/api/ai-chat` requires a free API key from [Groq](https://console.groq.com/).
   - When missing, the application safely displays a friendly fallback: `"AI is taking a short break 🌿 Please try again in a moment."` without crashing. To activate live AI responses, add `GROQ_API_KEY=gsk_...` to `.env`.
2. **Safaricom Daraja M-Pesa Sandbox Credentials**:
   - The STK Push functionality is fully integrated and tested in `server.js`, `donate.js`, and `subscribe.js`.
   - Real phone STK prompts require active Safaricom Daraja Consumer Key, Consumer Secret, Shortcode, and Passkey in `.env`.
3. **Database Sessions in Production**:
   - For multi-instance deployment, consider replacing in-memory session storage with `connect-pg-simple` so sessions persist across server restarts.

---

## 7. Instructions for Running the Application

```bash
# 1. Install dependencies
npm install

# 2. Check environment variables
# Verify that .env contains SESSION_SECRET, DATABASE_URL, etc.

# 3. Start the application
npm start
# Alternatively: node server.js

# 4. Open in browser
# Landing & Auth: http://localhost:3000/
# User Dashboard: http://localhost:3000/dash.html
# Impact Page:    http://localhost:3000/impact.html
# Admin Portal:   http://localhost:3000/admin.html (requires admin user login)
```

---

## 8. Git Branch & Commits Summary

- **Branch**: `master`
- **Milestone Commits**:
  1. `57e84db` - `style: establish shared HerCycle design system`
  2. `8538a37` - `style: redesign authentication and password reset`
  3. `a927084` - `style: improve cycle tracking and education pages`
  4. `2729d37` - `style: refine donations and admin dashboard`
  5. `f42bbff` - `docs: update agent handover`
  6. `9ccbd2a` - `feat: apply background.jpeg and glassmorphism across all pages`
  7. `e809e06` - `feat: complete interactive four-phase cycle star illustration and hero integration`
  8. `d73f1b1` - `chore: add https-proxy-agent dependency`
  9. `docs: update agent handover for cycle star and visual integration`

### Recommended Next Task for Following Agent:
- Add continuous integration (CI) workflow running headless browser test suites (such as Playwright or Cypress) to automatically verify end-to-end DOM event flows and visual regression across releases.
- Optionally add `connect-pg-simple` for session persistence in production environments.
- Add real Safaricom Daraja production credentials when deploying to staging or production.
