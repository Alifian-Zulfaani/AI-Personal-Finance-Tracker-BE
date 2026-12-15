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

    // Load existing chat session if sessionId is supplied
    let existingSession = null;
    if (sessionId) {
      existingSession = await prisma.chatSession.findFirst({
        where: { id: sessionId, userId },
        include: { messages: { orderBy: { createdAt: 'asc' } } },
      });
      if (!existingSession) {
        res.status(404).json({
          success: false,
          message: 'Sesi percakapan tidak ditemukan.',
        });
        return;
      }
    }

    // Get user's recent transactions + true all-time totals in parallel
    const [recentTransactions, groupedTotals] = await Promise.all([
      prisma.transaction.findMany({
        where: { userId },
        orderBy: { date: 'desc' },
        take: 30,
      }),
      prisma.transaction.groupBy({
        by: ['type'],
        where: { userId },
        _sum: { amount: true },
      }),
    ]);

    const totalIncome = groupedTotals.find((g) => g.type === 'INCOME')?._sum.amount ?? 0;
    const totalExpense = groupedTotals.find((g) => g.type === 'EXPENSE')?._sum.amount ?? 0;

    // Build conversation history, ensuring valid alternating roles starting with 'user'
    const history: { role: 'user' | 'model'; content: string }[] = [];
    (existingSession?.messages ?? []).forEach((msg) => {
      const mappedRole = msg.role.toLowerCase() === 'user' ? 'user' : 'model';
      if (history.length === 0 && mappedRole === 'model') {
        return;
      }
      if (history.length > 0 && history[history.length - 1].role === mappedRole) {
        history[history.length - 1].content += '\n' + msg.content;
      } else {
        history.push({ role: mappedRole, content: msg.content });
      }
    });

    if (history.length > 0 && history[history.length - 1].role === 'user') {
      history.push({ role: 'model', content: 'Baik, saya mengerti. Ada hal lain yang ingin ditambahkan?' });
    }

    // Get AI response before creating/mutating session records
    const aiResponse = await chatWithAI(message, history, recentTransactions, {
      totalIncome,
      totalExpense,
    });

    const savedSessionId = await prisma.$transaction(async (tx) => {
      const targetSessionId = existingSession
        ? existingSession.id
        : (
            await tx.chatSession.create({
              data: {
                userId,
                title: message.substring(0, 50),
              },
            })
          ).id;

      await tx.chatMessage.createMany({
        data: [
          {
            sessionId: targetSessionId,
            role: 'USER',
            content: message,
          },
          {
            sessionId: targetSessionId,
            role: 'ASSISTANT',
            content: aiResponse,
          },
        ],
      });

      return targetSessionId;
    });

    res.json({
      success: true,
      data: {
        sessionId: savedSessionId,
        message: aiResponse,
      },
    });
  } catch (error: any) {
    console.error('Chat error:', error);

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

export const deleteChatSession = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;
    const sessionId = req.params.sessionId as string;

    const existing = await prisma.chatSession.findFirst({
      where: { id: sessionId, userId },
      select: { id: true },
    });

    if (!existing) {
      res.status(404).json({
        success: false,
        message: 'Sesi percakapan tidak ditemukan.',
      });
      return;
    }

    await prisma.chatSession.delete({
      where: { id: sessionId },
    });

    res.json({
      success: true,
      message: 'Riwayat percakapan berhasil dihapus!',
    });
  } catch (error) {
    console.error('Delete chat session error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat menghapus riwayat percakapan.',
    });
  }
};

export const clearChatSessions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;

    const result = await prisma.chatSession.deleteMany({
      where: { userId },
    });

    res.json({
      success: true,
      message: `${result.count} riwayat percakapan berhasil dihapus.`,
      data: { deletedCount: result.count },
    });
  } catch (error) {
    console.error('Clear chat sessions error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat menghapus seluruh riwayat percakapan.',
    });
  }
};
