import { z } from 'zod';

export const registerSchema = z.object({
  name: z
    .string({ required_error: 'Nama wajib diisi' })
    .min(2, 'Nama minimal 2 karakter')
    .max(100, 'Nama maksimal 100 karakter'),
  email: z
    .string({ required_error: 'Email wajib diisi' })
    .email('Format email tidak valid'),
  password: z
    .string({ required_error: 'Password wajib diisi' })
    .min(6, 'Password minimal 6 karakter')
    .max(100, 'Password maksimal 100 karakter'),
});

export const loginSchema = z.object({
  email: z
    .string({ required_error: 'Email wajib diisi' })
    .email('Format email tidak valid'),
  password: z
    .string({ required_error: 'Password wajib diisi' })
    .min(1, 'Password wajib diisi'),
});

export const transactionSchema = z.object({
  type: z.enum(['INCOME', 'EXPENSE'], {
    required_error: 'Tipe transaksi wajib diisi',
    invalid_type_error: 'Tipe transaksi harus INCOME atau EXPENSE',
  }),
  category: z
    .string({ required_error: 'Kategori wajib diisi' })
    .min(1, 'Kategori wajib diisi'),
  amount: z
    .number({ required_error: 'Jumlah wajib diisi' })
    .positive('Jumlah harus lebih dari 0'),
  description: z
    .string({ required_error: 'Deskripsi wajib diisi' })
    .min(1, 'Deskripsi wajib diisi'),
  date: z
    .string()
    .optional()
    .transform((val) => (val ? new Date(val) : new Date())),
});

export const chatMessageSchema = z.object({
  message: z
    .string({ required_error: 'Pesan wajib diisi' })
    .min(1, 'Pesan tidak boleh kosong'),
  sessionId: z.string().optional(),
});

export const categorizeSchema = z.object({
  description: z
    .string({ required_error: 'Deskripsi wajib diisi' })
    .min(1, 'Deskripsi tidak boleh kosong'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type TransactionInput = z.infer<typeof transactionSchema>;
export type ChatMessageInput = z.infer<typeof chatMessageSchema>;
export type CategorizeInput = z.infer<typeof categorizeSchema>;
