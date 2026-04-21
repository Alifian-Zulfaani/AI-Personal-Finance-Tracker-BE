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

    // Save user message
    await prisma.chatMessage.create({
      data: {
        sessionId: session.id,
        role: 'USER',
        content: message,
      },
    });

    // Get user's transaction data for context
    const recentTransactions = await prisma.transaction.findMany({
      where: { userId },
      orderBy: { date: 'desc' },
      take: 50,
    });

    // Build conversation history
    const history = session.messages.map((msg) => ({
      role: msg.role.toLowerCase() as 'user' | 'model',
      content: msg.content,
    }));

    // Get AI response
    const aiResponse = await chatWithAI(message, history, recentTransactions);

    // Save AI response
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
  } catch (error) {
    console.error('Chat error:', error);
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
