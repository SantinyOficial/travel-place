import pool from '../config/database';
import { Recommendation } from '../types';

export class RecommendationModel {
  static async create(placeId: number, userId: number, recommendationText: string): Promise<Recommendation> {
    const now = new Date();

    const query = `
      INSERT INTO recommendations (place_id, user_id, recommendation_text, created_at)
      VALUES (?, ?, ?, ?)
    `;

    const connection = await pool.getConnection();
    try {
      const [result] = await connection.execute(query, [placeId, userId, recommendationText, now]) as any;

      const selectQuery = 'SELECT * FROM recommendations WHERE id = ?';
      const [rows] = await connection.execute(selectQuery, [result.insertId]);
      return (rows as any)[0];
    } finally {
      connection.release();
    }
  }

  static async findByPlaceId(placeId: number): Promise<any[]> {
    const connection = await pool.getConnection();
    try {
      const query = `
        SELECT r.*, u.username, u.avatar_url
        FROM recommendations r
        JOIN users u ON r.user_id = u.id
        WHERE r.place_id = ?
        ORDER BY r.created_at DESC
      `;
      const [rows] = await connection.execute(query, [placeId]);
      return rows as any[];
    } finally {
      connection.release();
    }
  }

  static async delete(id: number): Promise<boolean> {
    const connection = await pool.getConnection();
    try {
      const query = 'DELETE FROM recommendations WHERE id = ?';
      const [result] = await connection.execute(query, [id]) as any;
      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }
}
