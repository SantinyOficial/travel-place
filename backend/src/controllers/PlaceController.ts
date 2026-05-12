import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { PlaceModel } from '../models/Place';
import { validateCoordinates, validateRating } from '../utils/validators';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3001';

export class PlaceController {
  static async createPlace(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'No autenticado' });
      }

      const { name, description, latitude, longitude, rating, visitDate, imageUrl } = req.body;

      if (!name || !String(name).trim()) {
        return res.status(400).json({ error: 'El nombre del lugar es requerido' });
      }
      if (!description || !String(description).trim()) {
        return res.status(400).json({ error: 'La descripción es requerida' });
      }
      if (latitude === undefined || latitude === null || latitude === '') {
        return res.status(400).json({ error: 'La latitud es requerida' });
      }
      if (longitude === undefined || longitude === null || longitude === '') {
        return res.status(400).json({ error: 'La longitud es requerida' });
      }
      if (rating === undefined || rating === null || rating === '') {
        return res.status(400).json({ error: 'La calificación es requerida' });
      }

      const lat = parseFloat(latitude);
      const lng = parseFloat(longitude);
      const rat = parseFloat(rating);

      if (isNaN(lat) || isNaN(lng)) {
        return res.status(400).json({ error: 'Latitud y longitud deben ser números válidos' });
      }
      if (!validateCoordinates(lat, lng)) {
        return res.status(400).json({ error: 'Coordenadas fuera de rango (lat: -90..90, lng: -180..180)' });
      }
      if (isNaN(rat)) {
        return res.status(400).json({ error: 'La calificación debe ser un número' });
      }
      if (!validateRating(rat)) {
        return res.status(400).json({ error: 'La calificación debe ser un valor entre 1 y 5' });
      }

      // Obtener URLs de archivos subidos por multer
      const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
      const photoFile = files?.['photo']?.[0];
      const audioFile = files?.['audio']?.[0];

      const photoUrl = photoFile ? `${BASE_URL}/uploads/${photoFile.filename}` : undefined;
      const audioUrl = audioFile ? `${BASE_URL}/uploads/${audioFile.filename}` : undefined;

      const place = await PlaceModel.create(
        req.user.id,
        name,
        description,
        lat,
        lng,
        rat,
        visitDate || new Date(),
        imageUrl,
        photoUrl,
        audioUrl
      );

      res.status(201).json({ message: 'Lugar creado exitosamente', place });
    } catch (error) {
      console.error('Error creando lugar:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  static async getPlaceById(req: AuthRequest, res: Response) {
    try {
      const { id } = req.params;
      const place = await PlaceModel.findById(parseInt(id));

      if (!place) {
        return res.status(404).json({ error: 'Lugar no encontrado' });
      }

      res.json({ place });
    } catch (error) {
      console.error('Error obteniendo lugar:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  static async getUserPlaces(req: AuthRequest, res: Response) {
    try {
      const { userId } = req.params;
      const places = await PlaceModel.findByUserId(parseInt(userId));
      res.json({ places });
    } catch (error) {
      console.error('Error obteniendo lugares del usuario:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  static async getAllPlaces(req: AuthRequest, res: Response) {
    try {
      const limit = Math.floor(Math.abs(parseInt(req.query.limit as string) || 50));
      const offset = Math.floor(Math.abs(parseInt(req.query.offset as string) || 0));
      const places = await PlaceModel.findAll(limit, offset);
      res.json({ places, limit, offset });
    } catch (error) {
      console.error('Error obteniendo lugares:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  static async getNearbyPlaces(req: AuthRequest, res: Response) {
    try {
      const { latitude, longitude, radius } = req.query;

      if (latitude === undefined || longitude === undefined) {
        return res.status(400).json({ error: 'Latitud y longitud requeridas' });
      }

      const lat = parseFloat(latitude as string);
      const lng = parseFloat(longitude as string);
      const radiusKm = parseInt(radius as string) || 100;

      const places = await PlaceModel.findNearby(lat, lng, radiusKm);
      res.json({ places, center: { latitude: lat, longitude: lng }, radius: radiusKm });
    } catch (error) {
      console.error('Error obteniendo lugares cercanos:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  static async updatePlace(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'No autenticado' });
      }

      const { id } = req.params;
      const { name, description, rating, image_url } = req.body;
      const placeId = parseInt(id);

      const place = await PlaceModel.findById(placeId);

      if (!place) {
        return res.status(404).json({ error: 'Lugar no encontrado' });
      }

      if (place.user_id !== req.user.id) {
        return res.status(403).json({ error: 'No tienes permisos para editar este lugar' });
      }

      const updatedPlace = await PlaceModel.update(placeId, { name, description, rating, image_url });
      res.json({ message: 'Lugar actualizado', place: updatedPlace });
    } catch (error) {
      console.error('Error actualizando lugar:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }

  static async deletePlace(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return res.status(401).json({ error: 'No autenticado' });
      }

      const { id } = req.params;
      const placeId = parseInt(id);

      const place = await PlaceModel.findById(placeId);

      if (!place) {
        return res.status(404).json({ error: 'Lugar no encontrado' });
      }

      if (place.user_id !== req.user.id) {
        return res.status(403).json({ error: 'No tienes permisos para eliminar este lugar' });
      }

      await PlaceModel.delete(placeId);
      res.json({ message: 'Lugar eliminado' });
    } catch (error) {
      console.error('Error eliminando lugar:', error);
      res.status(500).json({ error: 'Error en el servidor' });
    }
  }
}
