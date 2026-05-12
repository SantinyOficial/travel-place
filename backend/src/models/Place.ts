import pool from '../config/database';
import { Place } from '../types';

export class PlaceModel {
  private static formatDate(date: Date | string): string {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const seconds = String(d.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }

  static async create(
    userId: number,
    name: string,
    description: string,
    latitude: number,
    longitude: number,
    rating: number,
    visitDate: Date,
    imageUrl?: string,
    photoUrl?: string,
    audioUrl?: string
  ): Promise<Place> {
    const now = this.formatDate(new Date());
    const visit = this.formatDate(visitDate);

    const query = `
      INSERT INTO places (user_id, name, description, latitude, longitude, rating, visit_date, image_url, photo_url, audio_url, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const connection = await pool.getConnection();
    try {
      const [result] = await connection.execute(query, [
        userId, name, description, latitude, longitude, rating, visit,
        imageUrl || null, photoUrl || null, audioUrl || null, now, now
      ]) as any;

      const selectQuery = 'SELECT * FROM places WHERE id = ?';
      const [rows] = await connection.execute(selectQuery, [result.insertId]);
      return (rows as any)[0];
    } finally {
      connection.release();
    }
  }

  static async findById(id: number): Promise<Place | null> {
    const connection = await pool.getConnection();
    try {
      const query = 'SELECT * FROM places WHERE id = ?';
      const [rows] = await connection.execute(query, [id]);
      return (rows as any)[0] || null;
    } finally {
      connection.release();
    }
  }

  static async findByUserId(userId: number): Promise<Place[]> {
    const connection = await pool.getConnection();
    try {
      const query = 'SELECT * FROM places WHERE user_id = ? ORDER BY created_at DESC';
      const [rows] = await connection.execute(query, [userId]);
      return rows as Place[];
    } finally {
      connection.release();
    }
  }

  static async findAll(limit: number = 50, offset: number = 0): Promise<Place[]> {
    const connection = await pool.getConnection();
    try {
      // Interpolamos LIMIT y OFFSET directamente: son enteros validados y seguros
      const safeLimit = Math.floor(Math.abs(limit)) || 50;
      const safeOffset = Math.floor(Math.abs(offset)) || 0;
      const query = `SELECT * FROM places ORDER BY created_at DESC LIMIT ${safeLimit} OFFSET ${safeOffset}`;
      const [rows] = await connection.execute(query);
      return rows as Place[];
    } finally {
      connection.release();
    }
  }

  static async findNearby(latitude: number, longitude: number, radiusKm: number = 100): Promise<Place[]> {
    const connection = await pool.getConnection();
    try {
      const query = `
        SELECT *, 
          (6371 * acos(cos(radians(?)) * cos(radians(latitude)) * 
          cos(radians(longitude) - radians(?)) + 
          sin(radians(?)) * sin(radians(latitude)))) AS distance
        FROM places
        HAVING distance < ?
        ORDER BY distance ASC
      `;
      const [rows] = await connection.execute(query, [latitude, longitude, latitude, radiusKm]);
      return rows as Place[];
    } finally {
      connection.release();
    }
  }

  static async update(id: number, updates: Partial<Place>): Promise<Place | null> {
    const now = new Date();
    const fields: string[] = ['updated_at = ?'];
    const values: any[] = [now];

    if (updates.name) {
      fields.push('name = ?');
      values.push(updates.name);
    }
    if (updates.description) {
      fields.push('description = ?');
      values.push(updates.description);
    }
    if (updates.rating !== undefined) {
      fields.push('rating = ?');
      values.push(updates.rating);
    }
    if (updates.image_url) {
      fields.push('image_url = ?');
      values.push(updates.image_url);
    }

    values.push(id);

    const connection = await pool.getConnection();
    try {
      const query = `UPDATE places SET ${fields.join(', ')} WHERE id = ?`;
      await connection.execute(query, values);

      const selectQuery = 'SELECT * FROM places WHERE id = ?';
      const [rows] = await connection.execute(selectQuery, [id]);
      return (rows as any)[0] || null;
    } finally {
      connection.release();
    }
  }

  static async delete(id: number): Promise<boolean> {
    const connection = await pool.getConnection();
    try {
      const query = 'DELETE FROM places WHERE id = ?';
      const [result] = await connection.execute(query, [id]) as any;
      return result.affectedRows > 0;
    } finally {
      connection.release();
    }
  }
}
