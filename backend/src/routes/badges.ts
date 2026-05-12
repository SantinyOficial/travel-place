import { Router } from 'express';
import { BadgeController } from '../controllers/BadgeController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.post('/', authMiddleware, BadgeController.createBadge);
router.get('/place/:placeId', BadgeController.getPlaceBadges);
router.get('/user/:userId', BadgeController.getUserBadges);
router.delete('/:badgeId', authMiddleware, BadgeController.deleteBadge);

export default router;
