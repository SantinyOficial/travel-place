import { Router } from 'express';
import { AIController } from '../controllers/AIController';

const router = Router();

// POST /api/ai/chat — consulta al asistente IA con contexto del mapa
router.post('/chat', AIController.chat);

export default router;
