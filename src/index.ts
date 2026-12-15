import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

// Load environment variables
dotenv.config();

// Validate critical environment variables at startup
if (!process.env.JWT_SECRET) {
  console.error('❌ Fatal: JWT_SECRET environment variable is not defined.');
  if (!process.env.VERCEL) process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error('❌ Fatal: DATABASE_URL environment variable is not defined.');
  if (!process.env.VERCEL) process.exit(1);
}

// Import routes & middleware
import authRoutes from './routes/auth.routes';
import transactionRoutes from './routes/transaction.routes';
import aiRoutes from './routes/ai.routes';
import { securityHeaders } from './middleware/security';

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 5000;

// Initialize Prisma Client as singleton (prevents connection exhaustion in serverless)
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
export const prisma = globalForPrisma.prisma ?? new PrismaClient();
globalForPrisma.prisma = prisma;

const normalizeOrigin = (value: string) => value.trim().replace(/\/+$/, '');

// Configure CORS origins
const configuredOrigins = (process.env.CLIENT_URL || 'http://localhost:3000')
  .split(',')
  .map(normalizeOrigin)
  .filter(Boolean);

const isDev = process.env.NODE_ENV !== 'production';
const localOriginPattern = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

// Middleware
app.disable('x-powered-by');
app.use(securityHeaders);
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests without Origin (e.g. curl, mobile apps, server-to-server)
    if (!origin) {
      callback(null, true);
      return;
    }
    const cleanOrigin = normalizeOrigin(origin);
    if (configuredOrigins.includes(cleanOrigin) || (isDev && localOriginPattern.test(cleanOrigin))) {
      callback(null, true);
      return;
    }
    callback(new Error(`Origin ${origin} tidak diizinkan oleh CORS`));
  },
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Root & Health check
app.get('/', (_req, res) => {
  res.json({
    status: 'ok',
    message: 'AI Finance Tracker API is running',
  });
});

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    message: 'AI Finance Tracker API is running',
    timestamp: new Date().toISOString(),
  });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/ai', aiRoutes);

// Global error handler
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Global Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Terjadi kesalahan internal server',
  });
});

async function connectWithRetry(retries = 3, delayMs = 2000): Promise<void> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await prisma.$connect();
      return;
    } catch (error) {
      console.error(`⚠️ Database connection attempt ${attempt}/${retries} failed.`);
      if (attempt === retries) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

// Start server
async function main() {
  try {
    await connectWithRetry();
    console.log('✅ Database connected successfully');

    app.listen(PORT, () => {
      console.log(`🚀 Server is running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Start local HTTP server only outside Vercel serverless runtime
if (!process.env.VERCEL) {
  main();

  // Graceful shutdown
  process.on('SIGINT', async () => {
    await prisma.$disconnect();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

export default app;
