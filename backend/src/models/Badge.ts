import pool from '../config/database';
import { Badge } from '../types';

export class BadgeModel {
  static async create(placeId: number, userId: number, badgeType: string): Promise<Badge> {
    const now = new Date();

    const query = `
      INSERT INTO badges (place_id, user_id, badge_type, created_at)
      VALUES (?, ?, ?, ?)
    `;

    const connection = await pool.getConnection();
    try {
      const [result] = await connection.execute(query, [placeId, userId, badgeType, now]) as any;

      const selectQuery = 'SELECT * FROM badges WHERE id = ?';
      const [rows] = await connection.execute(selectQuery, [result.insertId]);
      return (rows as any)[0];
    } finally {
      connection.release();
    }
  }

  static async findByPlaceId(placeId: number): Promise<Badge[]> {
    const connection = await pool.getConnection();
    try {
      const query = 'SELECT * FROM badges WHERE place_id = ? ORDER BY created_at DESC';
      const [rows] = await connection.execute(query, [placeId]);
      return rows as Badge[];
    } finally {
      connection.release();
    }
  }

  static async findByUserId(userId: number): Promise<Badge[]> {
    const connection = await pool.getConnection();
    try {
      const query = 'SELECT * FROM badges WHERE user_id = ? ORDER BY created_at DESC';
      const [rows] = await connection.execute(query, [userId]);
      return rows as Badge[];
    } finally {
      connection.release();
    }
  }

  static async delete(id: number): Promise<boolean> {
    const connection = await pool.getConnection();
    try {
      const query = 'DELETE FROM badges WHERE id = ?';
      const [result] = await connection.execute(query, [id]) as any;
      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }
}
