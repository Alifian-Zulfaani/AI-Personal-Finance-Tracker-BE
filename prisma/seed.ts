import { PrismaClient, TransactionType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Memulai seeder untuk data Indonesia...');

  // 1. Cari atau buat khusus user demo agar tidak menimpa data user asli
  const demoEmail = 'demo@example.com';
  let user = await prisma.user.findUnique({
    where: { email: demoEmail },
  });

  if (!user) {
    const hashedPassword = await bcrypt.hash('demo1234', 12);
    user = await prisma.user.create({
      data: {
        name: 'Pengguna Demo',
        email: demoEmail,
        password: hashedPassword,
      },
    });
    console.log(`User demo dibuat (${demoEmail}) dengan ID: ${user.id}`);
  } else {
    console.log(`Ditemukan user demo dengan ID: ${user.id}, memperbarui transaksi demo.`);
  }

  // 2. Hapus data transaksi lama agar bersih (termasuk yang bahasa Inggris/dolar)
  const deletedCount = await prisma.transaction.deleteMany({
    where: {
      userId: user.id
    }
  });
  console.log(`Berhasil menghapus ${deletedCount.count} transaksi lama.`);

  // 3. Data Transaksi Rupiah 
  const dummyTransactions = [
    // Pemasukan
    {
      amount: 12000000,
      type: TransactionType.INCOME,
      category: 'Gaji',
      description: 'Gaji Bulanan',
      date: new Date(new Date().setDate(new Date().getDate() - 30)),
    },
    {
      amount: 1500000,
      type: TransactionType.INCOME,
      category: 'Bonus',
      description: 'Bonus Pencapaian',
      date: new Date(new Date().setDate(new Date().getDate() - 15)),
    },
    // Pengeluaran
    {
      amount: 1500000,
      type: TransactionType.EXPENSE,
      category: 'Tempat Tinggal',
      description: 'Sewan Kos/Kontrakan',
      date: new Date(new Date().setDate(new Date().getDate() - 29)),
    },
    {
      amount: 250000,
      type: TransactionType.EXPENSE,
      category: 'Tagihan & Utilitas',
      description: 'Token Listrik',
      date: new Date(new Date().setDate(new Date().getDate() - 28)),
    },
    {
      amount: 150000,
      type: TransactionType.EXPENSE,
      category: 'Transportasi',
      description: 'Isi Bensin Motor',
      date: new Date(new Date().setDate(new Date().getDate() - 25)),
    },
    {
      amount: 45000,
      type: TransactionType.EXPENSE,
      category: 'Makanan & Minuman',
      description: 'Makan Siang Nasi Padang',
      date: new Date(new Date().setDate(new Date().getDate() - 20)),
    },
    {
      amount: 120000,
      type: TransactionType.EXPENSE,
      category: 'Pendidikan',
      description: 'Beli Buku Pemrograman',
      date: new Date(new Date().setDate(new Date().getDate() - 18)),
    },
    {
      amount: 30000,
      type: TransactionType.EXPENSE,
      category: 'Makanan & Minuman',
      description: 'Ngopi',
      date: new Date(new Date().setDate(new Date().getDate() - 17)),
    },
    {
      amount: 100000,
      type: TransactionType.EXPENSE,
      category: 'Tagihan & Utilitas',
      description: 'Paket Data Internet',
      date: new Date(new Date().setDate(new Date().getDate() - 15)),
    },
    {
      amount: 500000,
      type: TransactionType.EXPENSE,
      category: 'Belanja',
      description: 'Belanja Bulanan Sayur & Daging',
      date: new Date(new Date().setDate(new Date().getDate() - 10)),
    },
    {
      amount: 75000,
      type: TransactionType.EXPENSE,
      category: 'Hiburan',
      description: 'Nonton Bioskop',
      date: new Date(new Date().setDate(new Date().getDate() - 5)),
    },
    {
      amount: 300000,
      type: TransactionType.EXPENSE,
      category: 'Kesehatan',
      description: 'Beli Vitamin dan Obat',
      date: new Date(new Date().setDate(new Date().getDate() - 2)),
    },
    {
      amount: 600000,
      type: TransactionType.EXPENSE,
      category: 'Transportasi',
      description: 'Servis Motor Berkala',
      date: new Date(new Date().setDate(new Date().getDate() - 1)),
    },
    {
      amount: 500000,
      type: TransactionType.EXPENSE,
      category: 'Sedekah/Donasi',
      description: 'Donasi Panti Asuhan',
      date: new Date(),
    }
  ];

  for (const trx of dummyTransactions) {
    await prisma.transaction.create({
      data: {
        userId: user.id,
        amount: trx.amount,
        type: trx.type,
        category: trx.category,
        description: trx.description,
        date: trx.date,
      },
    });
  }

  console.log(`Berhasil insert ${dummyTransactions.length} transaksi dummy (Format Indonesia).`);
  console.log('Seeding selesai!');
}

main()
  .catch((e) => {
    console.error('Terjadi kesalahan saat seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
