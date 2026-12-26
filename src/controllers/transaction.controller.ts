import { Response } from 'express';
import { Prisma } from '@prisma/client';
import { prisma } from '../index';
import { AuthRequest } from '../middleware/auth';

const ALLOWED_SORT_FIELDS = new Set(['date', 'amount', 'category', 'createdAt']);
const ALLOWED_TYPES = new Set(['INCOME', 'EXPENSE']);
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function parseValidDate(value: string | undefined): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function toLocalDateKey(date: Date, tzOffsetMinutes: number): string {
  const localMs = date.getTime() - tzOffsetMinutes * 60_000;
  return new Date(localMs).toISOString().slice(0, 10);
}

function getUtcRangeForLocalDateKey(dateKey: string, tzOffsetMinutes: number): { gte: Date; lte: Date } {
  const [year, month, day] = dateKey.split('-').map(Number);
  const startUtcMs = Date.UTC(year, month - 1, day, 0, 0, 0, 0) + tzOffsetMinutes * 60_000;
  const endUtcMs = Date.UTC(year, month - 1, day, 23, 59, 59, 999) + tzOffsetMinutes * 60_000;
  return { gte: new Date(startUtcMs), lte: new Date(endUtcMs) };
}

export const getTransactions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId!;
    const rawPage = Number.parseInt(String(req.query.page ?? '1'), 10);
    const rawLimit = Number.parseInt(String(req.query.limit ?? '10'), 10);
    const pageNum = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
    const limitNum = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 10;
    const skip = (pageNum - 1) * limitNum;

    const type = typeof req.query.type === 'string' ? req.query.type.trim().toUpperCase() : undefined;
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;
    const startDateRaw = typeof req.query.startDate === 'string' ? req.query.startDate : undefined;
    const endDateRaw = typeof req.query.endDate === 'string' ? req.query.endDate : undefined;

    const rawSortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'date';
    const rawSortOrder = typeof req.query.sortOrder === 'string' ? req.query.sortOrder.toLowerCase() : 'desc';
    const sortBy = ALLOWED_SORT_FIELDS.has(rawSortBy) ? rawSortBy : 'date';
    const sortOrder: 'asc' | 'desc' = rawSortOrder === 'asc' ? 'asc' : 'desc';

    const rawTzOffset = Number.parseInt(String(req.query.tzOffset ?? '0'), 10);
    const tzOffset =
      Number.isFinite(rawTzOffset) && rawTzOffset >= -840 && rawTzOffset <= 840
        ? rawTzOffset
        : 0;

    // Build filter
    const where: Prisma.TransactionWhereInput = { userId };

    if (type) {
      if (!ALLOWED_TYPES.has(type)) {
        res.status(400).json({
          success: false,
          message: 'Tipe transaksi tidak valid. Gunakan INCOME atau EXPENSE.',
        });
        return;
      }
      where.type = type as 'INCOME' | 'EXPENSE';
    }

    if (category) {
      where.category = category;
    }

    if (search) {
      where.OR = [
        { description: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (startDateRaw || endDateRaw) {
      const startDate = parseValidDate(startDateRaw);
      const endDate = parseValidDate(endDateRaw);
      if ((startDateRaw && !startDate) || (endDateRaw && !endDate)) {
        res.status(400).json({
          success: false,
          message: 'Format filter tanggal tidak valid.',
        });
        return;
      }
      where.date = {
        ...(startDate ? { gte: startDate } : {}),
        ...(endDate ? { lte: endDate } : {}),
      };
    }

    const orderBy: Prisma.TransactionOrderByWithRelationInput = { [sortBy]: sortOrder };

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        orderBy,
        skip,
        take: limitNum,
      }),
      prisma.transaction.count({ where }),
    ]);

    // Compute accurate per-day totals for all dates present on the current page
    const dailyTotals: Record<string, { income: number; expense: number; count: number }> = {};
    if (transactions.length > 0) {
      const dateKeys = [...new Set(transactions.map((tx) => toLocalDateKey(tx.date, tzOffset)))];
      const dayRangeConditions = dateKeys.map((key) => ({
        date: getUtcRangeForLocalDateKey(key, tzOffset),
      }));

      const dayTransactions = await prisma.transaction.findMany({
        where: {
          AND: [where, { OR: dayRangeConditions }],
        },
        select: {
          date: true,
          type: true,
          amount: true,
        },
      });

      for (const tx of dayTransactions) {
        const key = toLocalDateKey(tx.date, tzOffset);
        if (!dailyTotals[key]) {
          dailyTotals[key] = { income: 0, expense: 0, count: 0 };
        }
        dailyTotals[key].count += 1;
        if (tx.type === 'INCOME') {
          dailyTotals[key].income += tx.amount;
        } else {
          dailyTotals[key].expense += tx.amount;
        }
      }
    }

    res.json({
      success: true,
      data: {
        transactions,
        dailyTotals,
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
    const monthParam = req.query.month ? Number.parseInt(String(req.query.month), 10) : undefined;
    const yearParam = req.query.year ? Number.parseInt(String(req.query.year), 10) : undefined;

    if (
      (monthParam !== undefined && (!Number.isFinite(monthParam) || monthParam < 1 || monthParam > 12)) ||
      (yearParam !== undefined && (!Number.isFinite(yearParam) || yearParam < 1970 || yearParam > 2100))
    ) {
      res.status(400).json({
        success: false,
        message: 'Parameter bulan atau tahun tidak valid.',
      });
      return;
    }

    const now = new Date();
    const targetMonth = monthParam !== undefined ? monthParam - 1 : now.getMonth();
    const targetYear = yearParam !== undefined ? yearParam : now.getFullYear();

    const startOfMonth = new Date(targetYear, targetMonth, 1);
    const endOfMonth = new Date(targetYear, targetMonth + 1, 0, 23, 59, 59, 999);
    const sixMonthsStart = new Date(targetYear, targetMonth - 5, 1);

    // Fetch 6-month range in a single query + all-time totals in parallel
    const [sixMonthTransactions, allTimeTotals] = await Promise.all([
      prisma.transaction.findMany({
        where: {
          userId,
          date: {
            gte: sixMonthsStart,
            lte: endOfMonth,
          },
        },
        select: {
          amount: true,
          type: true,
          category: true,
          date: true,
        },
      }),
      prisma.transaction.groupBy({
        by: ['type'],
        where: { userId },
        _sum: { amount: true },
      }),
    ]);

    const currentMonthTxs = sixMonthTransactions.filter(
      (t) => t.date >= startOfMonth && t.date <= endOfMonth
    );

    const totalIncome = currentMonthTxs
      .filter((t) => t.type === 'INCOME')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalExpense = currentMonthTxs
      .filter((t) => t.type === 'EXPENSE')
      .reduce((sum, t) => sum + t.amount, 0);

    // Overall balance across all recorded transactions
    const allTimeIncome = allTimeTotals.find((g) => g.type === 'INCOME')?._sum.amount ?? 0;
    const allTimeExpense = allTimeTotals.find((g) => g.type === 'EXPENSE')?._sum.amount ?? 0;
    const balance = allTimeIncome - allTimeExpense;

    // Group expenses by category for target month
    const categoryBreakdown: Record<string, number> = {};
    currentMonthTxs
      .filter((t) => t.type === 'EXPENSE')
      .forEach((t) => {
        categoryBreakdown[t.category] = (categoryBreakdown[t.category] || 0) + t.amount;
      });

    // Build 6-month trend buckets in memory
    const trendBuckets = new Map<string, { month: string; year: number; income: number; expense: number }>();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(targetYear, targetMonth - i, 1);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      trendBuckets.set(key, {
        month: MONTH_NAMES[d.getMonth()],
        year: d.getFullYear(),
        income: 0,
        expense: 0,
      });
    }

    for (const tx of sixMonthTransactions) {
      const key = `${tx.date.getFullYear()}-${tx.date.getMonth()}`;
      const bucket = trendBuckets.get(key);
      if (!bucket) continue;
      if (tx.type === 'INCOME') {
        bucket.income += tx.amount;
      } else {
        bucket.expense += tx.amount;
      }
    }

    res.json({
      success: true,
      data: {
        totalIncome,
        totalExpense,
        balance,
        categoryBreakdown,
        monthlyTrend: Array.from(trendBuckets.values()),
        transactionCount: currentMonthTxs.length,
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
