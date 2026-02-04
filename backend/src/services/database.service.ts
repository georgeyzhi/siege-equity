import { Pool, PoolClient } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'postgres',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Set search path on each new connection
pool.on('connect', (client) => {
  const schema = process.env.DB_SCHEMA || 'tokenequity';
  client.query(`SET search_path TO ${schema}`);
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

export class DatabaseService {
  // ============ Users ============

  async createUser(user: {
    id: string;
    email: string;
    passwordHash: string;
    firstName: string;
    lastName: string;
  }) {
    const result = await pool.query(
      `INSERT INTO users (id, email, password_hash, first_name, last_name)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, first_name, last_name, kyc_verified, created_at`,
      [user.id, user.email, user.passwordHash, user.firstName, user.lastName]
    );
    return this.mapUserRow(result.rows[0]);
  }

  async getUserByEmail(email: string) {
    const result = await pool.query(
      `SELECT * FROM users WHERE email = $1`,
      [email]
    );
    return result.rows[0] ? this.mapUserRow(result.rows[0], true) : null;
  }

  async getUserById(id: string) {
    const result = await pool.query(
      `SELECT * FROM users WHERE id = $1`,
      [id]
    );
    return result.rows[0] ? this.mapUserRow(result.rows[0]) : null;
  }

  private mapUserRow(row: any, includePassword = false) {
    const user: any = {
      id: row.id,
      email: row.email,
      firstName: row.first_name,
      lastName: row.last_name,
      kycVerified: row.kyc_verified,
      createdAt: row.created_at,
    };
    if (includePassword) {
      user.passwordHash = row.password_hash;
    }
    return user;
  }

  // ============ Holdings ============

  async getHoldings(userId: string) {
    const result = await pool.query(
      `SELECT * FROM holdings WHERE user_id = $1 AND balance > 0`,
      [userId]
    );
    return result.rows.map(row => ({
      symbol: row.symbol,
      balance: parseFloat(row.balance),
      avgPurchasePrice: parseFloat(row.avg_purchase_price),
      lastSyncedAt: row.last_synced_at,
    }));
  }

  async upsertHolding(userId: string, symbol: string, balance: number, avgPrice: number) {
    await pool.query(
      `INSERT INTO holdings (user_id, symbol, balance, avg_purchase_price, last_synced_at)
       VALUES ($1, $2, $3, $4, NOW())
       ON CONFLICT (user_id, symbol)
       DO UPDATE SET balance = $3, avg_purchase_price = $4, last_synced_at = NOW()`,
      [userId, symbol, balance, avgPrice]
    );
  }

  async getHolding(userId: string, symbol: string) {
    const result = await pool.query(
      `SELECT * FROM holdings WHERE user_id = $1 AND symbol = $2`,
      [userId, symbol]
    );
    if (!result.rows[0]) return null;
    return {
      symbol: result.rows[0].symbol,
      balance: parseFloat(result.rows[0].balance),
      avgPurchasePrice: parseFloat(result.rows[0].avg_purchase_price),
    };
  }

  async updateHolding(userId: string, symbol: string, amountDelta: number, newPrice: number) {
    // Get current holding
    const current = await this.getHolding(userId, symbol);

    if (current) {
      // Calculate new weighted average price for buys
      let newAvgPrice = current.avgPurchasePrice;
      const newBalance = current.balance + amountDelta;

      if (amountDelta > 0) {
        // Buying: calculate weighted average
        const totalCost = (current.balance * current.avgPurchasePrice) + (amountDelta * newPrice);
        newAvgPrice = newBalance > 0 ? totalCost / newBalance : newPrice;
      }
      // For sells, keep the same avg price

      if (newBalance <= 0) {
        // Remove holding if balance is 0 or negative
        await pool.query(
          `DELETE FROM holdings WHERE user_id = $1 AND symbol = $2`,
          [userId, symbol]
        );
      } else {
        await this.upsertHolding(userId, symbol, newBalance, newAvgPrice);
      }
    } else if (amountDelta > 0) {
      // New holding
      await this.upsertHolding(userId, symbol, amountDelta, newPrice);
    }
  }

  async recordTransaction(tx: {
    txId: string;
    userId: string;
    type: string;
    symbol: string;
    amount: number;
    price: number;
    totalValue: number;
    counterparty?: string;
    timestamp: string;
  }) {
    await this.createTransaction({
      txId: tx.txId,
      userId: tx.userId,
      type: tx.type,
      symbol: tx.symbol,
      amount: tx.amount,
      price: tx.price,
      totalValue: tx.totalValue,
      counterparty: tx.counterparty,
    });
  }

  // ============ Transactions ============

  async createTransaction(tx: {
    txId: string;
    fabricTxId?: string;
    userId: string;
    type: string;
    symbol: string;
    amount: number;
    price: number;
    totalValue: number;
    counterparty?: string;
  }) {
    await pool.query(
      `INSERT INTO transactions (tx_id, fabric_tx_id, user_id, type, symbol, amount, price, total_value, counterparty)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [tx.txId, tx.fabricTxId, tx.userId, tx.type, tx.symbol, tx.amount, tx.price, tx.totalValue, tx.counterparty]
    );
  }

  async getTransactions(userId: string, limit = 50, offset = 0) {
    const result = await pool.query(
      `SELECT * FROM transactions WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );
    return result.rows.map(row => ({
      txId: row.tx_id,
      fabricTxId: row.fabric_tx_id,
      type: row.type,
      symbol: row.symbol,
      amount: parseFloat(row.amount),
      price: parseFloat(row.price),
      totalValue: parseFloat(row.total_value),
      counterparty: row.counterparty,
      timestamp: row.created_at,
    }));
  }

  async getTransactionCount(userId: string) {
    const result = await pool.query(
      `SELECT COUNT(*) FROM transactions WHERE user_id = $1`,
      [userId]
    );
    return parseInt(result.rows[0].count);
  }

  // ============ Equity Tokens ============

  async getEquityTokens() {
    const result = await pool.query(
      `SELECT * FROM equity_tokens WHERE is_active = true ORDER BY symbol`
    );
    return result.rows.map(this.mapTokenRow);
  }

  async getEquityToken(symbol: string) {
    const result = await pool.query(
      `SELECT * FROM equity_tokens WHERE symbol = $1`,
      [symbol]
    );
    return result.rows[0] ? this.mapTokenRow(result.rows[0]) : null;
  }

  async upsertEquityToken(token: {
    symbol: string;
    companyName: string;
    totalSupply: number;
    availableSupply: number;
    pricePerToken: number;
    issuer?: string;
  }) {
    await pool.query(
      `INSERT INTO equity_tokens (symbol, company_name, total_supply, available_supply, price_per_token, issuer, issued_at, last_updated)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
       ON CONFLICT (symbol)
       DO UPDATE SET company_name = $2, total_supply = $3, available_supply = $4, price_per_token = $5, last_updated = NOW()`,
      [token.symbol, token.companyName, token.totalSupply, token.availableSupply, token.pricePerToken, token.issuer]
    );
  }

  private mapTokenRow(row: any) {
    return {
      symbol: row.symbol,
      companyName: row.company_name,
      totalSupply: parseInt(row.total_supply),
      availableSupply: parseInt(row.available_supply),
      pricePerToken: parseFloat(row.price_per_token),
      issuer: row.issuer,
      isActive: row.is_active,
      issuedAt: row.issued_at,
      lastUpdated: row.last_updated,
    };
  }

  // ============ Watchlist ============

  async getWatchlist(userId: string) {
    const result = await pool.query(
      `SELECT symbol, added_at FROM watchlist WHERE user_id = $1 ORDER BY added_at DESC`,
      [userId]
    );
    return result.rows;
  }

  async addToWatchlist(userId: string, symbol: string) {
    await pool.query(
      `INSERT INTO watchlist (user_id, symbol) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [userId, symbol]
    );
  }

  async removeFromWatchlist(userId: string, symbol: string) {
    await pool.query(
      `DELETE FROM watchlist WHERE user_id = $1 AND symbol = $2`,
      [userId, symbol]
    );
  }

  // ============ Health Check ============

  async healthCheck() {
    const result = await pool.query('SELECT NOW()');
    return result.rows[0].now;
  }
}

export const db = new DatabaseService();
export { pool };
