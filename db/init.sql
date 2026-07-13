-- Phase 2: Core Relational Schema with Privacy Anonymity Walls & Bot Indicators
-- Target: PostgreSQL Engine

-- 1. EXTENSIONS
-- Enables cryptographically secure UUID generation for system logs if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. USERS TABLE
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    referral_code VARCHAR(50) UNIQUE NOT NULL,
    referred_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    wallet_balance NUMERIC(15, 2) DEFAULT 0.00 CHECK (wallet_balance >= 0),
    country VARCHAR(3) NOT NULL DEFAULT 'ID', -- ISO Alpha-2 Country Codes (e.g., ID, US)
    is_bot BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. LOTTERY ROUNDS TABLE
CREATE TABLE IF NOT EXISTS lottery_rounds (
    id SERIAL PRIMARY KEY,
    round_number SERIAL UNIQUE,
    total_funds_collected NUMERIC(15, 2) DEFAULT 0.00,
    bot_reclaimed_funds NUMERIC(15, 2) DEFAULT 0.00, -- Tracks rolled-over bot wins
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'completed', 'paused')),
    start_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    end_date TIMESTAMP WITH TIME ZONE NOT NULL
);

-- 4. TICKETS TABLE
CREATE TABLE IF NOT EXISTS tickets (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lottery_round_id INTEGER NOT NULL REFERENCES lottery_rounds(id) ON DELETE RESTRICT,
    -- Ticket numbers formatted as zero-padded 6-digit strings (000001 to 999999+)
    ticket_number VARCHAR(12) NOT NULL,
    purchase_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    is_winner BOOLEAN DEFAULT FALSE,
    rank_won INTEGER CHECK (rank_won BETWEEN 1 AND 10),
    prize_amount NUMERIC(15, 2) DEFAULT 0.00
);

-- 5. TRANSACTIONS LEDGER TABLE (Immutable History Log)
CREATE TABLE IF NOT EXISTS transactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(20) NOT NULL CHECK (type IN ('deposit', 'ticket_purchase', 'withdrawal', 'win_payout', 'tax_deduction', 'referral_bonus', 'bot_reclamation')),
    amount NUMERIC(15, 2) NOT NULL,
    reference_id VARCHAR(100), -- Holds gateway IDs or structural system hashes
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. SYSTEM PERFORMANCE INDEXES
-- Optimizes calculations during drawing processes and speeds up bot activity queries
CREATE INDEX IF NOT EXISTS idx_users_is_bot ON users(is_bot);
CREATE INDEX IF NOT EXISTS idx_tickets_round ON tickets(lottery_round_id);
CREATE INDEX IF NOT EXISTS idx_tickets_number ON tickets(ticket_number);
CREATE INDEX IF NOT EXISTS idx_users_referral ON users(referral_code);
CREATE INDEX IF NOT EXISTS idx_transactions_user ON transactions(user_id);