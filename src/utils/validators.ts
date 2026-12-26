import { z } from 'zod';

const normalizedEmailSchema = z
  .string({ required_error: 'Email wajib diisi' })
  .trim()
  .toLowerCase()
  .email('Format email tidak valid');

const optionalValidDateSchema = z
  .string()
  .optional()
  .refine(
    (val) => {
      if (!val || val.trim() === '') return true;
      return !Number.isNaN(new Date(val).getTime());
    },
    { message: 'Format tanggal tidak valid' }
  )
  .transform((val) => {
    if (!val || val.trim() === '') return undefined;
    return new Date(val);
  });

export const registerSchema = z.object({
  name: z
    .string({ required_error: 'Nama wajib diisi' })
    .trim()
    .min(2, 'Nama minimal 2 karakter')
    .max(100, 'Nama maksimal 100 karakter'),
  email: normalizedEmailSchema,
  password: z
    .string({ required_error: 'Password wajib diisi' })
    .min(6, 'Password minimal 6 karakter')
    .max(100, 'Password maksimal 100 karakter'),
});

export const loginSchema = z.object({
  email: normalizedEmailSchema,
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
    .trim()
    .min(1, 'Kategori wajib diisi')
    .max(60, 'Kategori maksimal 60 karakter'),
  amount: z
    .number({ required_error: 'Jumlah wajib diisi', invalid_type_error: 'Jumlah harus berupa angka' })
    .finite('Jumlah tidak valid')
    .positive('Jumlah harus lebih dari 0'),
  description: z
    .string({ required_error: 'Deskripsi wajib diisi' })
    .trim()
    .min(1, 'Deskripsi wajib diisi')
    .max(255, 'Deskripsi maksimal 255 karakter'),
  date: optionalValidDateSchema,
});

export const chatMessageSchema = z.object({
  message: z
    .string({ required_error: 'Pesan wajib diisi' })
    .trim()
    .min(1, 'Pesan tidak boleh kosong')
    .max(4000, 'Pesan maksimal 4000 karakter'),
  sessionId: z.string().trim().min(1).optional(),
});

export const categorizeSchema = z.object({
  description: z
    .string({ required_error: 'Deskripsi wajib diisi' })
    .trim()
    .min(1, 'Deskripsi tidak boleh kosong')
    .max(255, 'Deskripsi maksimal 255 karakter'),
});

const AVATAR_DATA_URL_REGEX = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Nama minimal 2 karakter')
      .max(100, 'Nama maksimal 100 karakter')
      .optional(),
    avatarUrl: z
      .union([
        z.null(),
        z
          .string()
          .max(350_000, 'Ukuran foto profil terlalu besar (maksimal ~250KB)')
          .regex(
            AVATAR_DATA_URL_REGEX,
            'Format foto harus berupa JPG, PNG, atau WebP'
          ),
      ])
      .optional(),
  })
  .refine(
    (data) => data.name !== undefined || data.avatarUrl !== undefined,
    { message: 'Minimal satu data profil harus diperbarui' }
  );

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type TransactionInput = z.infer<typeof transactionSchema>;
export type ChatMessageInput = z.infer<typeof chatMessageSchema>;
export type CategorizeInput = z.infer<typeof categorizeSchema>;
