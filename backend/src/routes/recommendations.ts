import { Router } from 'express';
import { RecommendationController } from '../controllers/RecommendationController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.post('/', authMiddleware, RecommendationController.createRecommendation);
router.get('/:placeId', RecommendationController.getPlaceRecommendations);
router.delete('/:recommendationId', authMiddleware, RecommendationController.deleteRecommendation);

export default router;
