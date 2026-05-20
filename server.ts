/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const db = new Database('platform.db');
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key';

// Initialize Gemini
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY as string,
  httpOptions: {
    headers: { 'User-Agent': 'aistudio-build' }
  }
});

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    user_code TEXT UNIQUE,
    balance REAL DEFAULT 0,
    iqd_balance REAL DEFAULT 0,
    completedTasks INTEGER DEFAULT 0,
    vipLevel INTEGER DEFAULT 1,
    membership_level INTEGER DEFAULT 0,
    membership_expiry DATETIME,
    last_membership_claim DATE,
    role TEXT DEFAULT 'user',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );

  CREATE TABLE IF NOT EXISTS withdrawals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    amount REAL,
    currency TEXT,
    method TEXT,
    address TEXT,
    status TEXT DEFAULT 'pending',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(userId) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS deposits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER,
    amount REAL,
    currency TEXT,
    method TEXT,
    transactionId TEXT,
    status TEXT DEFAULT 'pending',
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(userId) REFERENCES users(id)
  );
`);

// Migration: Add columns if they don't exist
const tableInfo = db.prepare("PRAGMA table_info(users)").all() as any[];
const columns = tableInfo.map(c => c.name);

if (!columns.includes('user_code')) {
  db.exec("ALTER TABLE users ADD COLUMN user_code TEXT UNIQUE");
}
if (!columns.includes('iqd_balance')) {
  db.exec("ALTER TABLE users ADD COLUMN iqd_balance REAL DEFAULT 0");
}
if (!columns.includes('membership_level')) {
  db.exec("ALTER TABLE users ADD COLUMN membership_level INTEGER DEFAULT 0");
}
if (!columns.includes('membership_expiry')) {
  db.exec("ALTER TABLE users ADD COLUMN membership_expiry DATETIME");
}
if (!columns.includes('last_membership_claim')) {
  db.exec("ALTER TABLE users ADD COLUMN last_membership_claim DATE");
}
if (!columns.includes('referred_by')) {
  db.exec("ALTER TABLE users ADD COLUMN referred_by TEXT");
}

db.exec(`
  INSERT OR IGNORE INTO settings (key, value) VALUES ('usdtWalletAddress', '0x1234567890abcdef1234567890abcdef12345678');
  INSERT OR IGNORE INTO settings (key, value) VALUES ('zainCash', '07836192013');
  INSERT OR IGNORE INTO settings (key, value) VALUES ('masterCard', '1335116412');
  INSERT OR IGNORE INTO settings (key, value) VALUES ('fib', '07857476481');
  INSERT OR IGNORE INTO settings (key, value) VALUES ('asiaCell', '9647730938330');
  INSERT OR IGNORE INTO settings (key, value) VALUES ('withdrawLimitPerTxUsdt', '10');
  INSERT OR IGNORE INTO settings (key, value) VALUES ('withdrawLimitDailyUsdt', '10');
  INSERT OR IGNORE INTO settings (key, value) VALUES ('withdrawLimitPerTxIqd', '15000');
  INSERT OR IGNORE INTO settings (key, value) VALUES ('withdrawLimitDailyIqd', '15000');
`);

// Create default admin if not exists
const adminExists = db.prepare('SELECT id FROM users WHERE role = ?').get('admin');
if (!adminExists) {
  const hashedPassword = bcrypt.hashSync('admin123', 10);
  db.prepare('INSERT INTO users (username, password, user_code, role) VALUES (?, ?, ?, ?)').run('admin', hashedPassword, '000000', 'admin');
  console.log('Default admin created: admin / admin123 / Code: 000000');
}

function generateUserCode() {
  let code;
  let exists = true;
  while (exists) {
    code = Math.floor(100000 + Math.random() * 900000).toString();
    const check = db.prepare('SELECT id FROM users WHERE user_code = ?').get(code);
    if (!check) exists = false;
  }
  return code;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Auth Middleware
  const authenticate = (req: any, res: any, next: any) => {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Unauthorized' });
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
      next();
    } catch (err) {
      res.status(401).json({ error: 'Invalid token' });
    }
  };

  const isAdmin = (req: any, res: any, next: any) => {
    if ((req as any).user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
    next();
  };

  // API Routes
  app.post('/api/auth/register', (req, res) => {
    const { username, password, referredBy } = req.body;
    try {
      const userCode = generateUserCode();
      const hashedPassword = bcrypt.hashSync(password, 10);
      
      let initialBalance = 0;
      let validReferrerCode = null;

      if (referredBy) {
        // Validate referrer code
        const referrer = db.prepare('SELECT id FROM users WHERE user_code = ?').get(referredBy) as any;
        if (referrer) {
          validReferrerCode = referredBy;
          initialBalance = 0.10; // 0.10 USDT (10 cents / 0.1 cents in user notation) signup bonus
        }
      }

      const info = db.prepare('INSERT INTO users (username, password, user_code, balance, referred_by) VALUES (?, ?, ?, ?, ?)').run(
        username,
        hashedPassword,
        userCode,
        initialBalance,
        validReferrerCode
      );

      res.json({ success: true, userId: info.lastInsertRowid, userCode, bonusCredited: initialBalance > 0 });
    } catch (err) {
      console.error('Registration error:', err);
      res.status(400).json({ error: 'Username already exists' });
    }
  });

  app.post('/api/auth/login', (req, res) => {
    const { username, password, userCode } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as any;
    if (!user || !bcrypt.compareSync(password, user.password) || user.user_code !== userCode) {
      return res.status(401).json({ error: 'Invalid credentials or code' });
    }
    const token = jwt.sign({ id: user.id, username: user.username, role: user.role, userCode: user.user_code }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ token, user: { id: user.id, username: user.username, role: user.role, userCode: user.user_code, balance: user.balance, iqd_balance: user.iqd_balance, completedTasks: user.completedTasks, vipLevel: user.vipLevel } });
  });

  app.get('/api/user/me', authenticate, (req, res) => {
    const user = db.prepare('SELECT id, username, user_code, balance, iqd_balance, completedTasks, vipLevel, membership_level, membership_expiry, last_membership_claim, role FROM users WHERE id = ?').get((req as any).user.id) as any;
    res.json(user);
  });

  app.post('/api/tasks/insight', authenticate, async (req, res) => {
    const { taskName, category, difficulty, language = 'en' } = req.body;
    
    try {
      const prompt = `You are a professional marketing analyst for "FLOSNA", a task-to-earn platform.
      Provide a brief (max 30 words), professional, and encouraging market insight for a task named "${taskName}" in the category "${category}" with ${difficulty} difficulty.
      The insight should be in ${language === 'ar' ? 'Arabic' : 'English'}.
      Focus on why this task is important for the digital economy.
      Format: A single paragraph without quotes.`;

      const result = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      res.json({ insight: result.text || 'Marketing data simulation in progress...' });
    } catch (err) {
      console.error('Gemini Error:', err);
      res.json({ insight: language === 'ar' ? 'جاري تحليل بيانات السوق...' : 'Market data analysis in progress...' });
    }
  });

  const MEMBERSHIP_PLANS = [
    { level: 1, cost: 30000, dailyReward: 2000, usdtMultiplier: 1.5 },
    { level: 2, cost: 90000, dailyReward: 7000, usdtMultiplier: 3.0 },
    { level: 3, cost: 180000, dailyReward: 13000, usdtMultiplier: 6.0 },
    { level: 4, cost: 280000, dailyReward: 18000, usdtMultiplier: 10.0 },
    { level: 5, cost: 350000, dailyReward: 20000, usdtMultiplier: 18.0 },
  ];

  app.post('/api/membership/purchase', authenticate, (req, res) => {
    const { level } = req.body;
    const plan = MEMBERSHIP_PLANS.find(p => p.level === level);
    if (!plan) return res.status(400).json({ error: 'Invalid plan' });

    const user = db.prepare('SELECT * FROM users WHERE id = ?').get((req as any).user.id) as any;
    if (user.iqd_balance < plan.cost) {
      return res.status(400).json({ error: 'Insufficient IQD balance' });
    }

    const expiry = new Date();
    expiry.setDate(expiry.getDate() + 365);

    db.prepare('UPDATE users SET iqd_balance = iqd_balance - ?, membership_level = ?, membership_expiry = ? WHERE id = ?')
      .run(plan.cost, level, expiry.toISOString(), user.id);

    res.json({ success: true, membershipLevel: level, membershipExpiry: expiry.toISOString() });
  });

  app.post('/api/tasks/complete', authenticate, (req, res) => {
    const { difficulty = 'medium' } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get((req as any).user.id) as any;
    const today = new Date().toISOString().split('T')[0];

    // Check Membership Daily Limit
    if (user.membership_level > 0 && new Date(user.membership_expiry) > new Date()) {
      if (user.last_membership_claim === today) {
        return res.status(403).json({ error: 'Daily limit reached. Please come back tomorrow.' });
      }
    }
    
    // USDT Reward
    let reward = 1.5;
    if (difficulty === 'easy') reward = 0.5;
    if (difficulty === 'hard') reward = 4.0;
    
    // IQD Reward and USDT Multiplier (if membership is active)
    let iqdReward = 0;
    
    if (user.membership_level > 0 && new Date(user.membership_expiry) > new Date()) {
      const plan = MEMBERSHIP_PLANS.find(p => p.level === user.membership_level);
      if (plan) {
        // Apply USDT Multiplier
        reward = reward * plan.usdtMultiplier;

        // IQD Daily Reward (once per day)
        if (user.last_membership_claim !== today) {
          iqdReward = plan.dailyReward;
        }
      }
    }

    const newBalance = user.balance + reward;
    const newIqdBalance = user.iqd_balance + iqdReward;
    const newCompletedTasks = user.completedTasks + 1;
    
    db.prepare('UPDATE users SET balance = ?, iqd_balance = ?, completedTasks = ?, last_membership_claim = ? WHERE id = ?')
      .run(newBalance, newIqdBalance, newCompletedTasks, iqdReward > 0 ? today : user.last_membership_claim, (req as any).user.id);
    
    res.json({ success: true, newBalance, newIqdBalance, completedTasks: newCompletedTasks, reward, iqdReward });
  });

  app.get('/api/withdrawals', authenticate, (req, res) => {
    const withdrawals = db.prepare('SELECT * FROM withdrawals WHERE userId = ? ORDER BY createdAt DESC').all((req as any).user.id);
    res.json(withdrawals);
  });

  app.post('/api/withdrawals', authenticate, (req, res) => {
    const { amount, method, address, currency = 'USDT' } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get((req as any).user.id) as any;
    
    const balanceField = currency === 'USDT' ? 'balance' : 'iqd_balance';
    if (user[balanceField] < amount) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }

    // Load current limits from settings
    const settingsList = db.prepare('SELECT key, value FROM settings').all() as any[];
    const settings = settingsList.reduce((acc: any, curr: any) => {
      acc[curr.key] = curr.value;
      return acc;
    }, {});

    const limitPerTx = currency === 'USDT' 
      ? parseFloat(settings.withdrawLimitPerTxUsdt || '10') 
      : parseFloat(settings.withdrawLimitPerTxIqd || '15000');

    const limitDaily = currency === 'USDT' 
      ? parseFloat(settings.withdrawLimitDailyUsdt || '10') 
      : parseFloat(settings.withdrawLimitDailyIqd || '15000');

    // 1. Per-transaction limit check
    if (amount < limitPerTx) {
      return res.status(400).json({ 
        error: currency === 'USDT' 
          ? `Withdrawal amount ($${amount}) is below the minimum per-transaction limit of $${limitPerTx}` 
          : `مبلغ السحب (${amount.toLocaleString()} دينار) أقل من الحد الأدنى للعملية الواحدة البالغ ${limitPerTx.toLocaleString()} دينار` 
      });
    }

    // 2. Daily limits check
    const todayWithdrawals = db.prepare(`
      SELECT SUM(amount) as total 
      FROM withdrawals 
      WHERE userId = ? 
        AND currency = ? 
        AND status != 'failed' 
        AND datetime(createdAt) >= datetime('now', 'start of day')
    `).get(user.id, currency) as any;

    const dailyTotal = parseFloat(todayWithdrawals?.total || 0);
    if (dailyTotal + amount > limitDaily) {
      return res.status(400).json({
        error: currency === 'USDT'
          ? `This request exceeds the daily withdrawal limit of $${limitDaily}. Remaining today: $${Math.max(0, limitDaily - dailyTotal).toFixed(2)}`
          : `يتجاوز هذا الطلب حد السحب اليومي البالغ ${limitDaily.toLocaleString()} دينار. المتبقي اليوم: ${Math.max(0, limitDaily - dailyTotal).toLocaleString()} دينار`
      });
    }

    const transaction = db.transaction(() => {
      db.prepare(`UPDATE users SET ${balanceField} = ${balanceField} - ? WHERE id = ?`).run(amount, user.id);
      db.prepare('INSERT INTO withdrawals (userId, amount, currency, method, address) VALUES (?, ?, ?, ?, ?)').run(
        user.id, amount, currency, method, address
      );
    });

    try {
      transaction();
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Failed to process withdrawal' });
    }
  });

  app.get('/api/deposits', authenticate, (req, res) => {
    const deposits = db.prepare('SELECT * FROM deposits WHERE userId = ? ORDER BY createdAt DESC').all((req as any).user.id);
    res.json(deposits);
  });

  app.post('/api/deposits', authenticate, (req, res) => {
    const { amount, method, transactionId, currency = 'USDT' } = req.body;
    db.prepare('INSERT INTO deposits (userId, amount, currency, method, transactionId) VALUES (?, ?, ?, ?, ?)').run(
      (req as any).user.id, amount, currency, method, transactionId
    );
    res.json({ success: true });
  });

  app.get('/api/settings', (req, res) => {
    const settings = db.prepare('SELECT key, value FROM settings').all() as any[];
    const settingsObj = settings.reduce((acc: any, curr: any) => {
      acc[curr.key] = curr.value;
      return acc;
    }, {});
    res.json(settingsObj);
  });

  // Admin Routes
  app.get('/api/admin/users', authenticate, isAdmin, (req, res) => {
    const users = db.prepare('SELECT id, username, user_code, referred_by, balance, iqd_balance, completedTasks, vipLevel, role, createdAt FROM users').all();
    res.json(users);
  });

  app.post('/api/admin/users/:id/balance', authenticate, isAdmin, (req, res) => {
    const { balance, iqdBalance } = req.body;
    db.prepare('UPDATE users SET balance = ?, iqd_balance = ? WHERE id = ?').run(balance, iqdBalance, req.params.id);
    res.json({ success: true });
  });

  app.post('/api/admin/settings', authenticate, isAdmin, (req, res) => {
    const settings = req.body;
    const insert = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
    
    const transaction = db.transaction((data) => {
      for (const [key, value] of Object.entries(data)) {
        insert.run(key, value);
      }
    });
    
    transaction(settings);
    res.json({ success: true });
  });

  app.get('/api/admin/deposits', authenticate, isAdmin, (req, res) => {
    const deposits = db.prepare(`
      SELECT d.*, u.username 
      FROM deposits d 
      JOIN users u ON d.userId = u.id 
      ORDER BY d.createdAt DESC
    `).all();
    res.json(deposits);
  });

  app.post('/api/admin/deposits/:id/status', authenticate, isAdmin, (req, res) => {
    const { status } = req.body;
    const deposit = db.prepare('SELECT * FROM deposits WHERE id = ?').get(req.params.id) as any;
    
    if (!deposit) return res.status(404).json({ error: 'Deposit not found' });
    if (deposit.status !== 'pending') return res.status(400).json({ error: 'Deposit already processed' });

    const transaction = db.transaction(() => {
      db.prepare('UPDATE deposits SET status = ? WHERE id = ?').run(status, req.params.id);
      if (status === 'completed') {
        const balanceField = deposit.currency === 'USDT' ? 'balance' : 'iqd_balance';
        db.prepare(`UPDATE users SET ${balanceField} = ${balanceField} + ? WHERE id = ?`).run(deposit.amount, deposit.userId);
      }
    });

    try {
      transaction();
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update deposit status' });
    }
  });

  app.get('/api/admin/withdrawals', authenticate, isAdmin, (req, res) => {
    const withdrawals = db.prepare(`
      SELECT w.*, u.username 
      FROM withdrawals w 
      JOIN users u ON w.userId = u.id 
      ORDER BY w.createdAt DESC
    `).all();
    res.json(withdrawals);
  });

  app.post('/api/admin/withdrawals/:id/status', authenticate, isAdmin, (req, res) => {
    const { status } = req.body;
    const withdrawal = db.prepare('SELECT * FROM withdrawals WHERE id = ?').get(req.params.id) as any;

    if (!withdrawal) return res.status(404).json({ error: 'Withdrawal not found' });
    if (withdrawal.status !== 'pending') return res.status(400).json({ error: 'Withdrawal already processed' });

    const transaction = db.transaction(() => {
      db.prepare('UPDATE withdrawals SET status = ? WHERE id = ?').run(status, req.params.id);
      if (status === 'failed') {
        // Refund
        const balanceField = withdrawal.currency === 'USDT' ? 'balance' : 'iqd_balance';
        db.prepare(`UPDATE users SET ${balanceField} = ${balanceField} + ? WHERE id = ?`).run(withdrawal.amount, withdrawal.userId);
      }
    });

    try {
      transaction();
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Failed to update withdrawal status' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
