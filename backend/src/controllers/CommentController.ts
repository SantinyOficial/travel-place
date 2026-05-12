import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { CommentModel } from '../models/Comment';
import { PlaceModel } from '../models/Place';

export class CommentController {
  static async createComment(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'No autenticado' });
      }

      const { placeId, content } = req.body;

      if (!placeId || !content) {
        return res.status(400).json({ error: 'PlaceId y contenido requeridos' });
      }

      const place = await PlaceModel.findById(placeId);
      if (!place) {
        return res.status(404).json({ error: 'Lugar no encontrado' });
      }

      const comment = await CommentModel.create(placeId, req.user.id, content);
      res.status(201).json({ message: 'Comentario creado', comment });
    } catch (error) {
      console.error('Error creando comentario:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  static async getPlaceComments(req: AuthRequest, res: Response) {
    try {
      const { placeId } = req.params;
      const comments = await CommentModel.findByPlaceId(parseInt(placeId));
      res.json({ comments });
    } catch (error) {
      console.error('Error obteniendo comentarios:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  static async deleteComment(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'No autenticado' });
      }

      const { commentId } = req.params;
      const success = await CommentModel.delete(parseInt(commentId));

      if (!success) {
        return res.status(404).json({ error: 'Comentario no encontrado' });
      }

      res.json({ message: 'Comentario eliminado' });
    } catch (error) {
      console.error('Error eliminando comentario:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }
}
