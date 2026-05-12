import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { BadgeModel } from '../models/Badge';
import { PlaceModel } from '../models/Place';

export class BadgeController {
  static async createBadge(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'No autenticado' });
      }

      const { placeId, badgeType } = req.body;

      if (!placeId || !badgeType) {
        return res.status(400).json({ error: 'PlaceId y badgeType requeridos' });
      }

      const place = await PlaceModel.findById(placeId);
      if (!place) {
        return res.status(404).json({ error: 'Lugar no encontrado' });
      }

      const badge = await BadgeModel.create(placeId, req.user.id, badgeType);
      res.status(201).json({ message: 'Badge creada', badge });
    } catch (error) {
      console.error('Error creando badge:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  static async getPlaceBadges(req: AuthRequest, res: Response) {
    try {
      const { placeId } = req.params;
      const badges = await BadgeModel.findByPlaceId(parseInt(placeId));
      res.json({ badges });
    } catch (error) {
      console.error('Error obteniendo badges:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  static async getUserBadges(req: AuthRequest, res: Response) {
    try {
      const { userId } = req.params;
      const badges = await BadgeModel.findByUserId(parseInt(userId));
      res.json({ badges });
    } catch (error) {
      console.error('Error obteniendo badges del usuario:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  static async deleteBadge(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'No autenticado' });
      }

      const { badgeId } = req.params;
      const success = await BadgeModel.delete(parseInt(badgeId));

      if (!success) {
        return res.status(404).json({ error: 'Badge no encontrada' });
      }

      res.json({ message: 'Badge eliminada' });
    } catch (error) {
      console.error('Error eliminando badge:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }
}
