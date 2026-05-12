import { Router } from 'express';
import { FlagController } from '../controllers/FlagController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.post('/', authMiddleware, FlagController.createFlag);
router.get('/:placeId', FlagController.getPlaceFlags);
router.delete('/:flagId', authMiddleware, FlagController.deleteFlag);

export default router;
