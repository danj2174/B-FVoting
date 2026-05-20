-- ============================================================
-- TIGER VOTES - Supabase Database Schema
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Settings table (team name, admin password hash)
CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY DEFAULT 1,
  team_name TEXT NOT NULL DEFAULT 'My Team',
  admin_password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT single_row CHECK (id = 1)
);

-- Seasons table
CREATE TABLE IF NOT EXISTS seasons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  year INTEGER NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Players table
CREATE TABLE IF NOT EXISTS players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Games (matches) table
CREATE TABLE IF NOT EXISTS games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id UUID REFERENCES seasons(id) ON DELETE CASCADE,
  round_number INTEGER NOT NULL,
  opponent TEXT,
  match_date DATE,
  voting_open BOOLEAN DEFAULT FALSE,
  voting_closed BOOLEAN DEFAULT FALSE,
  results_posted BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Votes table
CREATE TABLE IF NOT EXISTS votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  game_id UUID REFERENCES games(id) ON DELETE CASCADE,
  voter_token TEXT NOT NULL,  -- anonymous token stored in localStorage
  player_id UUID REFERENCES players(id) ON DELETE CASCADE,
  points INTEGER NOT NULL CHECK (points IN (1, 2, 3)),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(game_id, voter_token, points),     -- one vote per points value per game
  UNIQUE(game_id, voter_token, player_id)   -- can't vote same player twice
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE seasons ENABLE ROW LEVEL SECURITY;
ALTER TABLE players ENABLE ROW LEVEL SECURITY;
ALTER TABLE games ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;

-- Allow all reads (public app)
CREATE POLICY "Public read settings" ON settings FOR SELECT USING (true);
CREATE POLICY "Public read seasons" ON seasons FOR SELECT USING (true);
CREATE POLICY "Public read players" ON players FOR SELECT USING (true);
CREATE POLICY "Public read games" ON games FOR SELECT USING (true);
CREATE POLICY "Public read votes" ON votes FOR SELECT USING (true);

-- Allow all writes (admin auth handled in app layer)
CREATE POLICY "Allow insert settings" ON settings FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow update settings" ON settings FOR UPDATE USING (true);

CREATE POLICY "Allow insert seasons" ON seasons FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow delete seasons" ON seasons FOR DELETE USING (true);

CREATE POLICY "Allow insert players" ON players FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow update players" ON players FOR UPDATE USING (true);
CREATE POLICY "Allow delete players" ON players FOR DELETE USING (true);

CREATE POLICY "Allow insert games" ON games FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow update games" ON games FOR UPDATE USING (true);
CREATE POLICY "Allow delete games" ON games FOR DELETE USING (true);

CREATE POLICY "Allow insert votes" ON votes FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow delete votes" ON votes FOR DELETE USING (true);

-- ============================================================
-- INITIAL SETUP (optional - run after creating settings)
-- Replace 'YOUR_HASHED_PASSWORD' with bcrypt hash of your password
-- Default password is: tiger123 (change this!)
-- Hash generated with: https://bcrypt-generator.com/ (cost factor 10)
-- ============================================================
-- INSERT INTO settings (id, team_name, admin_password_hash) 
-- VALUES (1, 'Angry Tigers', '$2b$10$YourHashedPasswordHere')
-- ON CONFLICT (id) DO NOTHING;
