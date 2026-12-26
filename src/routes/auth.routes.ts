import { Router } from 'express';
import { register, login, getProfile, updateProfile } from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createRateLimiter } from '../middleware/security';
import { registerSchema, loginSchema, updateProfileSchema } from '../utils/validators';

const router = Router();

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Terlalu banyak percobaan autentikasi. Silakan coba lagi dalam beberapa menit.',
});

// POST /api/auth/register
router.post('/register', authLimiter, validate(registerSchema), register);

// POST /api/auth/login
router.post('/login', authLimiter, validate(loginSchema), login);

// GET /api/auth/profile
router.get('/profile', authenticate, getProfile);

// PATCH /api/auth/profile
router.patch('/profile', authenticate, validate(updateProfileSchema), updateProfile);

export default router;
