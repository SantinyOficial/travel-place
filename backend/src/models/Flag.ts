import pool from '../config/database';
import { Flag } from '../types';

export class FlagModel {
  static async create(placeId: number, userId: number, flagColor: string): Promise<Flag> {
    const now = new Date();

    const query = `
      INSERT INTO flags (place_id, user_id, flag_color, created_at)
      VALUES (?, ?, ?, ?)
    `;

    const connection = await pool.getConnection();
    try {
      const [result] = await connection.execute(query, [placeId, userId, flagColor, now]) as any;

      const selectQuery = 'SELECT * FROM flags WHERE id = ?';
      const [rows] = await connection.execute(selectQuery, [result.insertId]);
      return (rows as any)[0];
    } finally {
      connection.release();
    }
  }

  static async findByPlaceId(placeId: number): Promise<Flag[]> {
    const connection = await pool.getConnection();
    try {
      const query = 'SELECT * FROM flags WHERE place_id = ? ORDER BY created_at DESC';
      const [rows] = await connection.execute(query, [placeId]);
      return rows as Flag[];
    } finally {
      connection.release();
    }
  }

  static async delete(id: number): Promise<boolean> {
    const connection = await pool.getConnection();
    try {
      const query = 'DELETE FROM flags WHERE id = ?';
      const [result] = await connection.execute(query, [id]) as any;
      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }
}
