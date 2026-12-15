import { Router } from 'express';
import {
  categorizeTransaction,
  chat,
  getChatSessions,
  getChatMessages,
  deleteChatSession,
  clearChatSessions,
} from '../controllers/ai.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createRateLimiter } from '../middleware/security';
import { chatMessageSchema, categorizeSchema } from '../utils/validators';

const router = Router();

const aiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 20,
  message: 'Terlalu banyak permintaan ke AI. Mohon tunggu sebentar.',
});

// All routes require authentication
router.use(authenticate);

// POST /api/ai/categorize
router.post('/categorize', aiLimiter, validate(categorizeSchema), categorizeTransaction);

// POST /api/ai/chat
router.post('/chat', aiLimiter, validate(chatMessageSchema), chat);

// GET /api/ai/chat/sessions
router.get('/chat/sessions', getChatSessions);

// DELETE /api/ai/chat/sessions
router.delete('/chat/sessions', clearChatSessions);

// GET /api/ai/chat/sessions/:sessionId
router.get('/chat/sessions/:sessionId', getChatMessages);

// DELETE /api/ai/chat/sessions/:sessionId
router.delete('/chat/sessions/:sessionId', deleteChatSession);

export default router;
