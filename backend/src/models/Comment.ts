import pool from '../config/database';
import { Comment } from '../types';

export class CommentModel {
  static async create(placeId: number, userId: number, content: string): Promise<Comment> {
    const now = new Date();

    const query = `
      INSERT INTO comments (place_id, user_id, content, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?)
    `;

    const connection = await pool.getConnection();
    try {
      const [result] = await connection.execute(query, [placeId, userId, content, now, now]) as any;

      const selectQuery = 'SELECT * FROM comments WHERE id = ?';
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
        SELECT c.*, u.username, u.avatar_url
        FROM comments c
        JOIN users u ON c.user_id = u.id
        WHERE c.place_id = ?
        ORDER BY c.created_at DESC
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
      const query = 'DELETE FROM comments WHERE id = ?';
      const [result] = await connection.execute(query, [id]) as any;
      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }
}
