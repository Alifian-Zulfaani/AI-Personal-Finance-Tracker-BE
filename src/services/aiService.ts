import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

const CATEGORIES = [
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

export async function categorizeTx(description: string): Promise<string> {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const prompt = `Kamu adalah sistem kategorisasi transaksi keuangan di Indonesia.
Berdasarkan deskripsi transaksi berikut, tentukan kategori yang paling sesuai.

Kategori yang tersedia:
${CATEGORIES.map((c) => `- ${c}`).join('\n')}

Deskripsi transaksi: "${description}"

Jawab HANYA dengan nama kategori yang sesuai, tanpa penjelasan tambahan.`;

    const result = await model.generateContent(prompt);
    const response = result.response.text().trim();

    // Validate the response is a valid category
    const matchedCategory = CATEGORIES.find(
      (c) => c.toLowerCase() === response.toLowerCase()
    );

    return matchedCategory || 'Lainnya';
  } catch (error) {
    console.error('AI categorize error:', error);
    return 'Lainnya';
  }
}

interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}

interface Transaction {
  type: string;
  category: string;
  amount: number;
  description: string;
  date: Date;
}

export async function chatWithAI(
  userMessage: string,
  history: ChatMessage[],
  transactions: Transaction[]
): Promise<string> {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    // Format transaction data for context
    const txSummary = transactions.length > 0
      ? transactions.slice(0, 30).map((t) => {
          const formattedAmount = new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
          }).format(t.amount);
          const date = new Date(t.date).toLocaleDateString('id-ID');
          return `- [${t.type}] ${t.description} | ${t.category} | ${formattedAmount} | ${date}`;
        }).join('\n')
      : 'Belum ada data transaksi.';

    const totalIncome = transactions
      .filter((t) => t.type === 'INCOME')
      .reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = transactions
      .filter((t) => t.type === 'EXPENSE')
      .reduce((sum, t) => sum + t.amount, 0);

    const systemPrompt = `Anda adalah asisten keuangan pribadi yang ramah dari Indonesia. Nama Anda adalah "FinAI".
Anda memiliki akses ke data transaksi pengguna. Berikan saran yang praktis, rapi, dan menggunakan bahasa Indonesia yang baik.

Ringkasan Keuangan Pengguna:
- Total Pemasukan: Rp ${totalIncome.toLocaleString('id-ID')}
- Total Pengeluaran: Rp ${totalExpense.toLocaleString('id-ID')}
- Saldo: Rp ${(totalIncome - totalExpense).toLocaleString('id-ID')}

Data Transaksi Terkini:
${txSummary}

Aturan:
1. Selalu gunakan Bahasa Indonesia yang sopan dan ramah
2. Format mata uang dalam Rupiah (Rp)
3. Berikan saran keuangan yang praktis dan relevan dengan konteks Indonesia
4. Jangan membahas hal di luar topik keuangan pribadi
5. Gunakan emoji sesekali agar percakapan lebih menarik
6. Jika pengguna bertanya tentang data spesifik, rujuk ke data transaksi yang tersedia`;

    // Build chat history for Gemini
    const chatHistory = history.map((msg) => ({
      role: msg.role === 'user' ? 'user' as const : 'model' as const,
      parts: [{ text: msg.content }],
    }));

    const chat = model.startChat({
      history: [
        {
          role: 'user',
          parts: [{ text: 'Sistem: ' + systemPrompt }],
        },
        {
          role: 'model',
          parts: [{ text: 'Halo! 👋 Saya FinAI, asisten keuangan pribadi Anda. Saya siap membantu menganalisis keuangan dan memberikan saran yang bermanfaat. Ada yang bisa saya bantu hari ini?' }],
        },
        ...chatHistory,
      ],
    });

    const result = await chat.sendMessage(userMessage);
    return result.response.text();
  } catch (error) {
    console.error('AI chat error:', error);
    return 'Maaf, terjadi kesalahan saat memproses pesan Anda. Silakan coba lagi nanti. 🙏';
  }
}
