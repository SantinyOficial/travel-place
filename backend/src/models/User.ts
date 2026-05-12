import pool from '../config/database';
import { hashPassword, comparePassword } from '../utils/hashPassword';
import { User } from '../types';

export class UserModel {
  static async create(username: string, email: string, password: string): Promise<User> {
    const hashedPassword = await hashPassword(password);
    const now = new Date();

    const query = `
      INSERT INTO users (username, email, password, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?)
    `;

    const connection = await pool.getConnection();
    try {
      const [result] = await connection.execute(query, [username, email, hashedPassword, now, now]) as any;
      const userId = result.insertId;

      const selectQuery = 'SELECT id, username, email, avatar_url, bio, created_at, updated_at FROM users WHERE id = ?';
      const [rows] = await connection.execute(selectQuery, [userId]);
      return (rows as any)[0];
    } finally {
      connection.release();
    }
  }

  static async findById(id: number): Promise<User | null> {
    const connection = await pool.getConnection();
    try {
      const query = 'SELECT id, username, email, avatar_url, bio, created_at, updated_at FROM users WHERE id = ?';
      const [rows] = await connection.execute(query, [id]);
      return (rows as any)[0] || null;
    } finally {
      connection.release();
    }
  }

  static async findByEmail(email: string): Promise<(User & { password: string }) | null> {
    const connection = await pool.getConnection();
    try {
      const query = 'SELECT * FROM users WHERE email = ?';
      const [rows] = await connection.execute(query, [email]);
      return (rows as any)[0] || null;
    } finally {
      connection.release();
    }
  }

  static async authenticateUser(email: string, password: string): Promise<User | null> {
    const user = await this.findByEmail(email);
    if (!user) return null;

    const isPasswordValid = await comparePassword(password, user.password);
    if (!isPasswordValid) return null;

    const { password: _, ...userWithoutPassword } = user;
    return userWithoutPassword as User;
  }

  static async updateProfile(id: number, updates: Partial<User>): Promise<User | null> {
    const now = new Date();
    const fields: string[] = ['updated_at = ?'];
    const values: any[] = [now];

    if (updates.avatar_url) {
      fields.push('avatar_url = ?');
      values.push(updates.avatar_url);
    }
    if (updates.bio) {
      fields.push('bio = ?');
      values.push(updates.bio);
    }
    if (updates.username) {
      fields.push('username = ?');
      values.push(updates.username);
    }

    values.push(id);

    const connection = await pool.getConnection();
    try {
      const query = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;
      await connection.execute(query, values);

      const selectQuery = 'SELECT id, username, email, avatar_url, bio, created_at, updated_at FROM users WHERE id = ?';
      const [rows] = await connection.execute(selectQuery, [id]);
      return (rows as any)[0] || null;
    } finally {
      connection.release();
    }
  }
}
