console.log(">>> DIAGNOSTIC: Script started. Loading core modules...");

// Phase 3 & 4 Core: Production-Grade Lottery Backend Engine
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const cron = require('node-cron');
const path = require('path');
require('dotenv').config();

console.log(">>> DIAGNOSTIC: Core modules loaded. Initializing Express & Postgres Pool...");

const app = express();
const PORT = process.env.PORT || 3000;

// PostgreSQL Connection Pool Setup
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

// Middleware Architecture
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Set View Engine for frontend templates
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(express.static(path.join(__dirname, 'public')));

// --- MICRO-MIDDLEWARE: LOCALIZATION & GEO-ROUTING ---
app.use((req, res, next) => {
  let lang = 'en';
  const cfCountry = req.headers['cf-ipcountry'] || req.headers['x-app-country'] || '';
  
  if (cfCountry.toUpperCase() === 'ID' || req.query.lang === 'ID') {
    lang = 'id';
  }
  req.language = lang;
  next();
});

// --- CORE UTILITY: CRYPTOGRAPHICALLY SECURE NUMBER GENERATOR ---
function generateTicketNumber() {
  const num = crypto.randomInt(1, 1000000);
  return String(num).padStart(6, '0');
}

// --- BOT TRAFFIC AUTOMATION ENGINE ---
async function runBotSimulationEngine() {
  console.log(">>> DIAGNOSTIC: Executing background bot simulation loop...");
  try {
    let activeRound = await pool.query("SELECT * FROM lottery_rounds WHERE status = 'active' LIMIT 1");
    if (activeRound.rows.length === 0) {
      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + 1);
      const newRound = await pool.query(
        "INSERT INTO lottery_rounds (end_date) VALUES ($1) RETURNING *",
        [endDate]
      );
      activeRound = newRound;
    }
    
    const roundId = activeRound.rows[0].id;

    const userCountRes = await pool.query("SELECT COUNT(*) FROM users WHERE is_bot = false");
    const botCountRes = await pool.query("SELECT COUNT(*) FROM users WHERE is_bot = true");
    
    let realUsers = parseInt(userCountRes.rows[0].count);
    let botUsers = parseInt(botCountRes.rows[0].count);

    if (realUsers < 100 && botUsers < 100) {
      const botsToCreate = 100 - botUsers;
      const indonesianNames = ['Budi', 'Siti', 'Agus', 'Dewi', 'Eko', 'Rini', 'Hadi', 'Mega', 'Joko', 'Sri', 'Andi', 'Putri'];
      const lastNames = ['Santoso', 'Wijaya', 'Hidayat', 'Prasetyo', 'Lestari', 'Kurniawan', 'Siregar', 'Wati'];
      
      for (let i = 0; i < botsToCreate; i++) {
        const randFirst = indonesianNames[Math.floor(Math.random() * indonesianNames.length)];
        const randLast = lastNames[Math.floor(Math.random() * lastNames.length)];
        const botName = `${randFirst} ${randLast} ${crypto.randomInt(10, 99)}`;
        const botEmail = `bot_${crypto.randomBytes(4).toString('hex')}@lottery-platform.internal`;
        const fakePassHash = await bcrypt.hash('bot-bypass-pass', 10);
        const refCode = `BOT${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
        
        await pool.query(
          "INSERT INTO users (name, email, password_hash, referral_code, is_bot, country) VALUES ($1, $2, $3, $4, true, 'ID')",
          [botName, botEmail, fakePassHash, refCode]
        );
      }
    }

    const totalTicketsRes = await pool.query("SELECT COUNT(*) FROM tickets WHERE lottery_round_id = $1", [roundId]);
    const botTicketsRes = await pool.query(
      "SELECT COUNT(*) FROM tickets t JOIN users u ON t.user_id = u.id WHERE t.lottery_round_id = $1 AND u.is_bot = true",
      [roundId]
    );

    let totalTickets = parseInt(totalTicketsRes.rows[0].count);
    let botTickets = parseInt(botTicketsRes.rows[0].count);

    let targetBotTickets = Math.ceil(totalTickets * 0.10);
    if (targetBotTickets < 10) targetBotTickets = 10;

    if (botTickets < targetBotTickets) {
      const ticketsToBuy = targetBotTickets - botTickets;
      const botsList = await pool.query("SELECT id FROM users WHERE is_bot = true");
      
      for (let i = 0; i < ticketsToBuy; i++) {
        const randomBot = botsList.rows[Math.floor(Math.random() * botsList.rows.length)];
        const tNum = generateTicketNumber();
        
        await pool.query(
          "INSERT INTO tickets (user_id, lottery_round_id, ticket_number) VALUES ($1, $2, $3)",
          [randomBot.id, roundId, tNum]
        );
      }
      
      const ticketPrice = 10000;
      const injectFunds = ticketsToBuy * ticketPrice;
      await pool.query(
        "UPDATE lottery_rounds SET total_funds_collected = total_funds_collected + $1 WHERE id = $2",
        [injectFunds, roundId]
      );
    }
    console.log(">>> DIAGNOSTIC: Bot simulation loop executed successfully.");
  } catch (err) {
    console.error("Bot Automation Loop Error:", err.message);
  }
}

// Run bot simulation loop every 5 minutes
setInterval(runBotSimulationEngine, 5 * 60 * 1000);

// --- AUTOMATED MONTHLY LOTTERY DRAW ENGINE ---
async function executeMonthlyLotteryDraw() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    
    const roundRes = await client.query("SELECT * FROM lottery_rounds WHERE status = 'active' LIMIT 1");
    if (roundRes.rows.length === 0) {
      await client.query('COMMIT');
      return;
    }
    
    const round = roundRes.rows[0];
    const totalPool = parseFloat(round.total_funds_collected);
    
    const ticketsRes = await client.query("SELECT * FROM tickets WHERE lottery_round_id = $1", [round.id]);
    if (ticketsRes.rows.length < 10) {
      console.log("Aborting Draw: Insufficient structural tickets inside active pool.");
      await client.query('ROLLBACK');
      return;
    }
    
    let tickets = ticketsRes.rows;
    for (let i = tickets.length - 1; i > 0; i--) {
      const j = crypto.randomInt(0, i + 1);
      [tickets[i], tickets[j]] = [tickets[j], tickets[i]];
    }

    const winningTickets = tickets.slice(0, 10);
    
    const prizeStructures = [
      { rank: 1, pct: 0.50 },
      { rank: 2, pct: 0.20 },
      { rank: 3, pct: 0.20 },
      { rank: 4, pct: 0.014285 }, { rank: 5, pct: 0.014285 },
      { rank: 6, pct: 0.014285 }, { rank: 7, pct: 0.014285 },
      { rank: 8, pct: 0.014285 }, { rank: 9, pct: 0.014285 },
      { rank: 10, pct: 0.014285 }
    ];

    let totalBotReclamations = 0;

    for (let i = 0; i < winningTickets.length; i++) {
      const ticket = winningTickets[i];
      const struct = prizeStructures[i];
      
      const grossPrize = totalPool * struct.pct;
      const taxAmount = grossPrize * 0.10;
      const netPrize = grossPrize - taxAmount;

      const userRes = await client.query("SELECT is_bot FROM users WHERE id = $1", [ticket.user_id]);
      const isBot = userRes.rows[0].is_bot;

      if (isBot) {
        totalBotReclamations += grossPrize;
        await client.query(
          "UPDATE tickets SET is_winner = true, rank_won = $1, prize_amount = $2 WHERE id = $3",
          [struct.rank, 0.00, ticket.id]
        );
        await client.query(
          "INSERT INTO transactions (user_id, type, amount, reference_id) VALUES ($1, 'bot_reclamation', $2, $3)",
          [ticket.user_id, grossPrize, `ROUND-${round.id}-RANK-${struct.rank}`]
        );
      } else {
        await client.query(
          "UPDATE tickets SET is_winner = true, rank_won = $1, prize_amount = $2 WHERE id = $3",
          [struct.rank, netPrize, ticket.id]
        );
        await client.query(
          "UPDATE users SET wallet_balance = wallet_balance + $1 WHERE id = $2",
          [netPrize, ticket.user_id]
        );
        await client.query(
          "INSERT INTO transactions (user_id, type, amount, reference_id) VALUES ($1, 'win_payout', $2, $3)",
          [ticket.user_id, netPrize, `TICKET-${ticket.id}`]
        );
        await client.query(
          "INSERT INTO transactions (user_id, type, amount, reference_id) VALUES ($1, 'tax_deduction', $2, $3)",
          [ticket.user_id, taxAmount, `TAX-TICKET-${ticket.id}`]
        );
      }
    }

    await client.query(
      "UPDATE lottery_rounds SET status = 'completed', bot_reclaimed_funds = $1 WHERE id = $2",
      [totalBotReclamations, round.id]
    );

    const nextEndDate = new Date();
    nextEndDate.setMonth(nextEndDate.getMonth() + 1);
    await client.query(
      "INSERT INTO lottery_rounds (total_funds_collected, status, end_date) VALUES ($1, 'active', $2)",
      [totalBotReclamations, nextEndDate]
    );

    await client.query('COMMIT');
    console.log(`Round #${round.id} drawn successfully. Rolled over: Rp ${totalBotReclamations}`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error("Critical Draw Failure execution rolled back:", err.message);
  } finally {
    client.release();
  }
}

cron.schedule('0 0 1 * *', () => {
  executeMonthlyLotteryDraw();
});

// --- CLOAKED TRANSPARENCY PUBLIC APIS ---
app.get('/api/lottery/status', async (req, res) => {
  try {
    const activeRound = await pool.query("SELECT id, total_funds_collected FROM lottery_rounds WHERE status = 'active' LIMIT 1");
    if (activeRound.rows.length === 0) {
      return res.json({ total_competitors: 0, total_prize_pool: 0 });
    }
    
    const roundId = activeRound.rows[0].id;
    const poolFunds = activeRound.rows[0].total_funds_collected;
    const countRes = await pool.query("SELECT COUNT(*) FROM tickets WHERE lottery_round_id = $1", [roundId]);
    
    res.json({
      total_competitors: parseInt(countRes.rows[0].count),
      total_prize_pool: parseFloat(poolFunds)
    });
  } catch (err) {
    res.status(500).json({ error: "Internal read error" });
  }
});

// --- USER-FACING FRONTEND ROUTE ---
app.get('/', async (req, res) => {
  const translations = {
    en: {
      hero_title: "The Ultimate Multi-Market Lottery",
      hero_subtitle: "Fair, secure, and fully automated drawings every single month.",
      pool_label: "Active Prize Pool",
      competitors_label: "Total Live Competitors",
      buy_btn: "Purchase Lottery Ticket (Rp 10,000)",
      past_winners_title: "Recent Monthly Draw Winners",
      table_name: "Name",
      table_country: "Country",
      table_account: "Masked Account",
      table_prize: "Prize Won",
      referral_title: "Earn Passive Income via Referrals",
      referral_desc: "Share your code and receive 5% to 10% instant cash payouts straight to your balance every time your referrals buy a ticket!"
    },
    id: {
      hero_title: "Lotere Multi-Pasar Utama",
      hero_subtitle: "Undian otomatis, adil, dan sepenuhnya aman setiap bulan.",
      pool_label: "Total Hadiah Aktif",
      competitors_label: "Total Kompetitor Langsung",
      buy_btn: "Beli Tiket Lotere (Rp 10.000)",
      past_winners_title: "Pemenang Undian Bulanan Terkini",
      table_name: "Nama",
      table_country: "Negara",
      table_account: "Nomor Rekening Terproteksi",
      table_prize: "Hadiah Dimenangkan",
      referral_title: "Hasilkan Pendapatan Pasif via Referral",
      referral_desc: "Bagikan kode Anda dan dapatkan komisi tunai instan 5% hingga 10% langsung ke saldo Anda setiap kali referral Anda membeli tiket!"
    }
  };

  const lang = req.language;
  const t = translations[lang] || translations['en'];

  try {
    const historicalWinnersQuery = `
      SELECT u.name, u.country, u.is_bot, t.rank_won, t.prize_amount,
             'XXXXXX' || RIGHT(u.email, 4) as masked_account 
      FROM tickets t
      JOIN users u ON t.user_id = u.id
      WHERE t.is_winner = true
      ORDER BY t.id DESC LIMIT 10
    `;
    const winnersRes = await pool.query(historicalWinnersQuery);

    const processedWinners = winnersRes.rows.map(w => {
      let displayName = w.name;
      if (w.is_bot) {
        displayName = w.name.split(' ')[0] + ' ***';
      } else {
        displayName = w.name.substring(0, 3) + '*****';
      }
      return {
        name: displayName,
        country: w.country === 'ID' ? 'Indonesia' : w.country,
        account: w.masked_account,
        prize: parseFloat(w.prize_amount).toLocaleString('id-ID', { style: 'currency', currency: 'IDR' }),
        rank: w.rank_won
      };
    });

    res.render('index', { t, winners: processedWinners, currentLang: lang });
  } catch (err) {
    console.error("Frontend UI rendering engine failure:", err.message);
    res.status(500).send("Critical Core Web Interface Generation Crash.");
  }
});

console.log(">>> DIAGNOSTIC: All routes registered. Binding network port listener...");

// --- CRITICAL BINDING PORT LISTENER ---
app.listen(PORT, () => {
  console.log(`>>> SUCCESS: Lottery Engine Core operational on Port: ${PORT}`);
  // Force seed baseline bots instantly on launch to populate database variables
  runBotSimulationEngine();
});