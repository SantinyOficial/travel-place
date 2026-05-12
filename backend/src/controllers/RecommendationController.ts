import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { RecommendationModel } from '../models/Recommendation';
import { PlaceModel } from '../models/Place';

export class RecommendationController {
  static async createRecommendation(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'No autenticado' });
      }

      const { placeId, recommendationText } = req.body;

      if (!placeId || !recommendationText) {
        return res.status(400).json({ error: 'PlaceId y recomendación requeridos' });
      }

      const place = await PlaceModel.findById(placeId);
      if (!place) {
        return res.status(404).json({ error: 'Lugar no encontrado' });
      }

      const recommendation = await RecommendationModel.create(placeId, req.user.id, recommendationText);
      res.status(201).json({ message: 'Recomendación creada', recommendation });
    } catch (error) {
      console.error('Error creando recomendación:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  static async getPlaceRecommendations(req: AuthRequest, res: Response) {
    try {
      const { placeId } = req.params;
      const recommendations = await RecommendationModel.findByPlaceId(parseInt(placeId));
      res.json({ recommendations });
    } catch (error) {
      console.error('Error obteniendo recomendaciones:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  static async deleteRecommendation(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'No autenticado' });
      }

      const { recommendationId } = req.params;
      const success = await RecommendationModel.delete(parseInt(recommendationId));

      if (!success) {
        return res.status(404).json({ error: 'Recomendación no encontrada' });
      }

      res.json({ message: 'Recomendación eliminada' });
    } catch (error) {
      console.error('Error eliminando recomendación:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }
}
