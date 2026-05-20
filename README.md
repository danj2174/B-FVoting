# 🐯 Tiger Votes

An anonymous team voting system for weekly match performance awards. Built with React, Supabase, and deployed via Vercel.

---

## Features

- 🗳️ Anonymous voting — 3pts/2pts/1pt per match
- 🔒 Can't vote for yourself, can't vote twice
- 📊 Prorated scores so vote counts are fair across different turnout
- 🏆 Top 5 results (with equal placement for ties) posted by admin
- 📋 Season leaderboard grid with all rounds and totals
- 👑 Admin panel: seasons, players, games, voting control, reports
- 📥 Excel export of vote summaries and player lists
- 📱 Fully responsive — works on any screen size

---

## Tech Stack

- **Frontend**: React + Vite + Tailwind CSS
- **Database**: Supabase (PostgreSQL)
- **Hosting**: Vercel
- **Source Control**: GitHub

---

## Setup Instructions

### Step 1: Supabase

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Open the **SQL Editor** and paste the full contents of `supabase-schema.sql`
3. Click **Run** — this creates all tables and security policies
4. Go to **Settings → API** and copy:
   - `Project URL`
   - `anon public` key

### Step 2: GitHub

```bash
# Create a new repository on github.com, then:
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/tiger-votes.git
git push -u origin main
```

### Step 3: Vercel

1. Go to [vercel.com](https://vercel.com) and click **Add New Project**
2. Import your GitHub repository
3. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL` = your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase anon key
4. Click **Deploy**

### Step 4: First Run

1. Open your deployed URL
2. You'll see the **Setup Screen** — enter your team name and set the admin password
3. Done! Share the URL with your teammates

---

## How to Use

### As Admin

1. Click **Admin** in the nav and log in with your password
2. Go to **Seasons** → create a season for the current year
3. Go to **Players** → add all players (they can vote and be voted for)
4. Go to **Games** → create a new round before each match
5. After the match → open the game for voting (**Open Voting**)
6. When done → **Close Voting** then **Post Results**
7. Go to **Reports** to view who voted for whom, export to Excel

### As a Player

1. Visit the site URL
2. Enter your first name (stored locally, used for admin visibility only)
3. If voting is open, select your 3 best, 2nd best, and 3rd best performers
4. Submit — you can only vote once per round
5. Check **Results** to see top 5 once admin posts them
6. Check **Leaderboard** for the season standings

---

## Vote Proration

To keep scores fair when turnout varies:

- Each voter casts 6 total points (3+2+1)
- If 10 players vote = 60 total points in that round
- If 20 players vote = 120 total points in that round
- All scores are scaled so the total points equal `voters × 6`
- This means a dominant performance in a low-turnout round isn't unfairly inflated

---

## Project Structure

```
src/
  components/
    Header.jsx       — Navigation with admin login
    TigerLogo.jsx    — SVG angry tiger logo
    UI.jsx           — Shared components (buttons, modals, cards)
  hooks/
    useAuth.jsx      — Auth context (admin login, team name)
  lib/
    supabase.js      — Supabase client
  pages/
    SetupPage.jsx    — First-run setup
    VotePage.jsx     — Player voting interface
    ResultsPage.jsx  — Match results (top 5)
    LeaderboardPage.jsx — Season grid leaderboard
    admin/
      AdminDashboard.jsx — Stats + settings
      AdminSeasons.jsx   — Season management
      AdminPlayers.jsx   — Player management
      AdminGames.jsx     — Game + voting control
      AdminReports.jsx   — Reports + Excel export
```

---

## Local Development

```bash
# Install dependencies
npm install

# Create .env.local
cp .env.example .env.local
# Fill in your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY

# Start dev server
npm run dev
```

---

## Security Notes

- Admin password is hashed with SHA-256 before storing
- Admin session is in `sessionStorage` (cleared on tab close)
- Voter identity is a random UUID stored in `localStorage`
- All data is in Supabase with Row Level Security enabled
- Votes are anonymous — only admin can see voter → vote associations
- For production, consider moving password hashing to a Supabase Edge Function for true bcrypt support
