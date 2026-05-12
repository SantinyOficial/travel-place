import { Router } from 'express';
import { CommentController } from '../controllers/CommentController';
import { authMiddleware } from '../middleware/auth';

const router = Router();

router.post('/', authMiddleware, CommentController.createComment);
router.get('/:placeId', CommentController.getPlaceComments);
router.delete('/:commentId', authMiddleware, CommentController.deleteComment);

export default router;
