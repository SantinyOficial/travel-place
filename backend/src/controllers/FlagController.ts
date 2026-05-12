import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { FlagModel } from '../models/Flag';
import { PlaceModel } from '../models/Place';

export class FlagController {
  static async createFlag(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'No autenticado' });
      }

      const { placeId, flagColor } = req.body;

      if (!placeId || !flagColor) {
        return res.status(400).json({ error: 'PlaceId y flagColor requeridos' });
      }

      const place = await PlaceModel.findById(placeId);
      if (!place) {
        return res.status(404).json({ error: 'Lugar no encontrado' });
      }

      const flag = await FlagModel.create(placeId, req.user.id, flagColor);
      res.status(201).json({ message: 'Bandera creada', flag });
    } catch (error) {
      console.error('Error creando bandera:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  static async getPlaceFlags(req: AuthRequest, res: Response) {
    try {
      const { placeId } = req.params;
      const flags = await FlagModel.findByPlaceId(parseInt(placeId));
      res.json({ flags });
    } catch (error) {
      console.error('Error obteniendo banderas:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  static async deleteFlag(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'No autenticado' });
      }

      const { flagId } = req.params;
      const success = await FlagModel.delete(parseInt(flagId));

      if (!success) {
        return res.status(404).json({ error: 'Bandera no encontrada' });
      }

      res.json({ message: 'Bandera eliminada' });
    } catch (error) {
      console.error('Error eliminando bandera:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }
}
