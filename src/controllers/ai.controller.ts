import { Response } from 'express';
import { prisma } from '../index';
import { AuthRequest } from '../middleware/auth';
import { categorizeTx, chatWithAI } from '../services/aiService';

export const categorizeTransaction = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { description } = req.body;

    const category = await categorizeTx(description);

    res.json({
      success: true,
      data: { category },
    });
  } catch (error) {
    console.error('Categorize error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengkategorikan transaksi.',
    });
  }
};

export const chat = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;
    const { message, sessionId } = req.body;

    // Get or create chat session
    let session;
    if (sessionId) {
      session = await prisma.chatSession.findFirst({
        where: { id: sessionId, userId },
        include: { messages: { orderBy: { createdAt: 'asc' } } },
      });
    }

    if (!session) {
      session = await prisma.chatSession.create({
        data: {
          userId,
          title: message.substring(0, 50),
        },
        include: { messages: true },
      });
    }

    // Get user's transaction data for context
    const recentTransactions = await prisma.transaction.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
      take: 50,
    });

    // Build conversation history, ensuring valid structure
    const history: { role: 'user' | 'model', content: string }[] = [];
    session.messages.forEach((msg) => {
      const mappedRole = msg.role.toLowerCase() === 'user' ? 'user' : 'model';
      // Gemini requires alternating roles, so filter out consecutive identical roles just in case
      if (history.length > 0 && history[history.length - 1].role === mappedRole) {
          history[history.length - 1].content += '\n' + msg.content;
      } else {
          history.push({ role: mappedRole, content: msg.content });
      }
    });

    // Ensure history ends with 'model' if it's not empty, otherwise Gemini startChat might crash when we sendMessage (which is implicitly 'user')
    if (history.length > 0 && history[history.length - 1].role === 'user') {
      history.push({ role: 'model', content: 'Baik, saya mengerti. Ada hal lain yang ingin ditambahkan?' });
    }

    // Get AI response
    const aiResponse = await chatWithAI(message, history, recentTransactions);

    // Save BOTH messages ONLY if AI succeeds to prevent database pollution
    await prisma.chatMessage.create({
      data: {
        sessionId: session.id,
        role: 'USER',
        content: message,
      },
    });

    await prisma.chatMessage.create({
      data: {
        sessionId: session.id,
        role: 'ASSISTANT',
        content: aiResponse,
      },
    });

    res.json({
      success: true,
      data: {
        sessionId: session.id,
        message: aiResponse,
      },
    });
  } catch (error: any) {
    console.error('Chat error:', error);
    try {
      require('fs').appendFileSync('ai_error_log.txt', new Date().toISOString() + ' ERROR: ' + (error.stack || error.message || String(error)) + '\n\nFull error object: ' + JSON.stringify(error) + '\n\n');
    } catch (e) {}

    const isRateLimit = error?.status === 429 || error?.message?.includes('429');
    const isServiceUnavailable = error?.status === 503 || error?.message?.includes('503');

    if (isRateLimit) {
      res.status(429).json({
        success: false,
        message: 'Limit API tercapai. Mohon tunggu beberapa saat dan coba lagi.',
      });
      return;
    }

    if (isServiceUnavailable) {
      res.status(503).json({
        success: false,
        message: 'Server AI sedang sibuk (high demand). Mohon coba beberapa saat lagi.',
      });
      return;
    }

    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat memproses pesan.',
    });
  }
};

export const getChatSessions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;

    const sessions = await prisma.chatSession.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    res.json({
      success: true,
      data: { sessions },
    });
  } catch (error) {
    console.error('Get chat sessions error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil riwayat percakapan.',
    });
  }
};

export const getChatMessages = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;
    const sessionId = req.params.sessionId as string;

    const session = await prisma.chatSession.findFirst({
      where: { id: sessionId, userId },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!session) {
      res.status(404).json({
        success: false,
        message: 'Sesi percakapan tidak ditemukan.',
      });
      return;
    }

    res.json({
      success: true,
      data: { session },
    });
  } catch (error) {
    console.error('Get chat messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil pesan.',
    });
  }
};
