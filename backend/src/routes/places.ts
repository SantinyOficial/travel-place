import { Router } from 'express';
import { PlaceController } from '../controllers/PlaceController';
import { authMiddleware } from '../middleware/auth';
import { upload } from '../middleware/upload';

const router = Router();

// Rutas específicas DEBEN ir antes de las rutas con parámetros (:id)
router.post('/', authMiddleware, upload.fields([
  { name: 'photo', maxCount: 1 },
  { name: 'audio', maxCount: 1 }
]), PlaceController.createPlace);
router.get('/', PlaceController.getAllPlaces);
router.get('/nearby/search', PlaceController.getNearbyPlaces);
router.get('/user/:userId', PlaceController.getUserPlaces);
router.get('/:id', PlaceController.getPlaceById);
router.put('/:id', authMiddleware, PlaceController.updatePlace);
router.delete('/:id', authMiddleware, PlaceController.deletePlace);

export default router;
