import { Router } from 'express';
import {
  getTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getTransactionSummary,
  getCategories,
} from '../controllers/transaction.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { transactionSchema } from '../utils/validators';

const router = Router();

// All routes require authentication
router.use(authenticate);

// GET /api/transactions/summary
router.get('/summary', getTransactionSummary);

// GET /api/transactions/categories
router.get('/categories', getCategories);

// GET /api/transactions
router.get('/', getTransactions);

// GET /api/transactions/:id
router.get('/:id', getTransactionById);

// POST /api/transactions
router.post('/', validate(transactionSchema), createTransaction);

// PUT /api/transactions/:id
router.put('/:id', validate(transactionSchema), updateTransaction);

// DELETE /api/transactions/:id
router.delete('/:id', deleteTransaction);

export default router;
