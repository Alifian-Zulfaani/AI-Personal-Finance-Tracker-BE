import { Router } from 'express';
import {
  categorizeTransaction,
  chat,
  getChatSessions,
  getChatMessages,
} from '../controllers/ai.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { chatMessageSchema, categorizeSchema } from '../utils/validators';

const router = Router();

// All routes require authentication
router.use(authenticate);

// POST /api/ai/categorize
router.post('/categorize', validate(categorizeSchema), categorizeTransaction);

// POST /api/ai/chat
router.post('/chat', validate(chatMessageSchema), chat);

// GET /api/ai/chat/sessions
router.get('/chat/sessions', getChatSessions);

// GET /api/ai/chat/sessions/:sessionId
router.get('/chat/sessions/:sessionId', getChatMessages);

export default router;
