import { Response } from 'express';
import { prisma } from '../index';
import { AuthRequest } from '../middleware/auth';

export const getTransactions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;
    const page = (req.query.page as string) || '1';
    const limit = (req.query.limit as string) || '10';
    const type = req.query.type as string | undefined;
    const category = req.query.category as string | undefined;
    const startDate = req.query.startDate as string | undefined;
    const endDate = req.query.endDate as string | undefined;
    const sortBy = (req.query.sortBy as string) || 'date';
    const sortOrder = (req.query.sortOrder as string) || 'desc';

    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    // Build filter
    const where: any = { userId };

    if (type) {
      where.type = type;
    }

    if (category) {
      where.category = category;
    }

    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }

    // Build sort
    const orderBy: any = {};
    orderBy[sortBy] = sortOrder;

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        orderBy,
        skip,
        take: limitNum,
      }),
      prisma.transaction.count({ where }),
    ]);

    res.json({
      success: true,
      data: {
        transactions,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil data transaksi.',
    });
  }
};

export const getTransactionById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.userId!;

    const transaction = await prisma.transaction.findFirst({
      where: { id, userId },
    });

    if (!transaction) {
      res.status(404).json({
        success: false,
        message: 'Transaksi tidak ditemukan.',
      });
      return;
    }

    res.json({
      success: true,
      data: { transaction },
    });
  } catch (error) {
    console.error('Get transaction by id error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil data transaksi.',
    });
  }
};

export const createTransaction = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;
    const { type, category, amount, description, date } = req.body;

    const transaction = await prisma.transaction.create({
      data: {
        userId,
        type,
        category,
        amount,
        description,
        date: date ? new Date(date) : new Date(),
      },
    });

    res.status(201).json({
      success: true,
      message: 'Transaksi berhasil ditambahkan!',
      data: { transaction },
    });
  } catch (error) {
    console.error('Create transaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat menambahkan transaksi.',
    });
  }
};

export const updateTransaction = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.userId!;
    const { type, category, amount, description, date } = req.body;

    // Verify ownership
    const existing = await prisma.transaction.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      res.status(404).json({
        success: false,
        message: 'Transaksi tidak ditemukan.',
      });
      return;
    }

    const transaction = await prisma.transaction.update({
      where: { id },
      data: {
        type,
        category,
        amount,
        description,
        date: date ? new Date(date) : undefined,
      },
    });

    res.json({
      success: true,
      message: 'Transaksi berhasil diperbarui!',
      data: { transaction },
    });
  } catch (error) {
    console.error('Update transaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat memperbarui transaksi.',
    });
  }
};

export const deleteTransaction = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    const userId = req.userId!;

    // Verify ownership
    const existing = await prisma.transaction.findFirst({
      where: { id, userId },
    });

    if (!existing) {
      res.status(404).json({
        success: false,
        message: 'Transaksi tidak ditemukan.',
      });
      return;
    }

    await prisma.transaction.delete({
      where: { id },
    });

    res.json({
      success: true,
      message: 'Transaksi berhasil dihapus!',
    });
  } catch (error) {
    console.error('Delete transaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat menghapus transaksi.',
    });
  }
};

export const getTransactionSummary = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;
    const month = req.query.month as string | undefined;
    const year = req.query.year as string | undefined;

    const now = new Date();
    const targetMonth = month ? parseInt(month) - 1 : now.getMonth();
    const targetYear = year ? parseInt(year) : now.getFullYear();

    const startOfMonth = new Date(targetYear, targetMonth, 1);
    const endOfMonth = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59, 999);

    const transactions = await prisma.transaction.findMany({
      where: {
        userId,
        date: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
    });

    const totalIncome = transactions
      .filter((t) => t.type === 'INCOME')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalExpense = transactions
      .filter((t) => t.type === 'EXPENSE')
      .reduce((sum, t) => sum + t.amount, 0);

    const balance = totalIncome - totalExpense;

    // Group by category
    const categoryBreakdown: Record<string, number> = {};
    transactions
      .filter((t) => t.type === 'EXPENSE')
      .forEach((t) => {
        categoryBreakdown[t.category] = (categoryBreakdown[t.category] || 0) + t.amount;
      });

    // Monthly trend (last 6 months)
    const monthlyTrend = [];
    for (let i = 5; i >= 0; i--) {
      const trendDate = new Date(targetYear, targetMonth - i, 1);
      const trendEnd = new Date(trendDate.getFullYear(), trendDate.getMonth() + 1, 0, 23, 59, 59, 999);

      const monthTransactions = await prisma.transaction.findMany({
        where: {
          userId,
          date: { gte: trendDate, lte: trendEnd },
        },
      });

      const income = monthTransactions
        .filter((t) => t.type === 'INCOME')
        .reduce((sum, t) => sum + t.amount, 0);
      const expense = monthTransactions
        .filter((t) => t.type === 'EXPENSE')
        .reduce((sum, t) => sum + t.amount, 0);

      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

      monthlyTrend.push({
        month: monthNames[trendDate.getMonth()],
        year: trendDate.getFullYear(),
        income,
        expense,
      });
    }

    res.json({
      success: true,
      data: {
        totalIncome,
        totalExpense,
        balance,
        categoryBreakdown,
        monthlyTrend,
        transactionCount: transactions.length,
      },
    });
  } catch (error) {
    console.error('Get transaction summary error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil ringkasan transaksi.',
    });
  }
};

export const getCategories = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;

    const categories = await prisma.transaction.findMany({
      where: { userId },
      select: { category: true },
      distinct: ['category'],
    });

    const defaultCategories = [
      'Makanan & Minuman',
      'Transportasi',
      'Belanja',
      'Tagihan & Utilitas',
      'Hiburan',
      'Kesehatan',
      'Pendidikan',
      'Investasi',
      'Gaji',
      'Freelance',
      'Hadiah',
      'Lainnya',
    ];

    const userCategories = categories.map((c) => c.category);
    const allCategories = [...new Set([...defaultCategories, ...userCategories])];

    res.json({
      success: true,
      data: { categories: allCategories },
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan saat mengambil kategori.',
    });
  }
};
