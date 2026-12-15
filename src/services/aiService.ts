import { GoogleGenerativeAI } from '@google/generative-ai';

function getGenAI(): GoogleGenerativeAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not defined');
  }
  return new GoogleGenerativeAI(apiKey);
}

const CATEGORIZE_PRIMARY_MODEL =
  process.env.GEMINI_CATEGORIZE_MODEL?.trim() || 'gemini-3.5-flash-lite';
const CHAT_PRIMARY_MODEL =
  process.env.GEMINI_CHAT_MODEL?.trim() || 'gemini-4-hydrogen';
const CHAT_FALLBACK_MODEL =
  process.env.GEMINI_CHAT_FALLBACK_MODEL?.trim() || 'gemini-3.5-flash-lite';

function buildModelChain(models: string[]): string[] {
  return [...new Set(models.map((m) => m.trim()).filter(Boolean))];
}

function isRetryableModelError(error: any): boolean {
  const status = error?.status;
  const message = String(error?.message || '');
  return (
    status === 429 ||
    status === 503 ||
    status === 404 ||
    message.includes('429') ||
    message.includes('503') ||
    message.includes('Service Unavailable') ||
    message.includes('high demand') ||
    message.includes('Quota') ||
    message.includes('not found')
  );
}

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
  const models = buildModelChain([CATEGORIZE_PRIMARY_MODEL, 'gemini-flash-latest']);
  const prompt = `Kamu adalah sistem kategorisasi transaksi keuangan di Indonesia.
Berdasarkan deskripsi transaksi berikut, tentukan kategori yang paling sesuai.

Kategori yang tersedia:
${CATEGORIES.map((c) => `- ${c}`).join('\n')}

Deskripsi transaksi: "${description}"

Jawab HANYA dengan nama kategori yang sesuai, tanpa penjelasan tambahan.`;

  for (let i = 0; i < models.length; i++) {
    const modelName = models[i];
    try {
      const model = getGenAI().getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      const response = result.response.text().trim();

      const matchedCategory = CATEGORIES.find(
        (c) => c.toLowerCase() === response.toLowerCase()
      );

      return matchedCategory || 'Lainnya';
    } catch (error) {
      const hasNext = i < models.length - 1;
      if (hasNext && isRetryableModelError(error)) {
        console.warn(`⚠️ AI categorize fallback from ${modelName} -> ${models[i + 1]}`);
        continue;
      }
      console.error('AI categorize error:', error);
      return 'Lainnya';
    }
  }

  return 'Lainnya';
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

interface FinancialTotals {
  totalIncome: number;
  totalExpense: number;
}

export async function chatWithAI(
  userMessage: string,
  history: ChatMessage[],
  transactions: Transaction[],
  totals?: FinancialTotals
): Promise<string> {
  try {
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

    const totalIncome = totals
      ? totals.totalIncome
      : transactions.filter((t) => t.type === 'INCOME').reduce((sum, t) => sum + t.amount, 0);
    const totalExpense = totals
      ? totals.totalExpense
      : transactions.filter((t) => t.type === 'EXPENSE').reduce((sum, t) => sum + t.amount, 0);

    const systemPrompt = `Anda adalah asisten keuangan pribadi yang ramah dari Indonesia. Nama Anda adalah "FinAI".
Anda memiliki akses ke data transaksi pengguna. Berikan saran yang praktis, rapi, dan menggunakan bahasa Indonesia yang baik.

Ringkasan Keuangan Pengguna (Keseluruhan):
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

    // Build chat history for Gemini (must start with 'user' if non-empty)
    const chatHistory = history.map((msg) => ({
      role: msg.role === 'user' ? 'user' as const : 'model' as const,
      parts: [{ text: msg.content }],
    }));

    const models = buildModelChain([
      CHAT_PRIMARY_MODEL,
      CHAT_FALLBACK_MODEL,
      'gemini-flash-latest',
    ]);

    let lastError: unknown;
    for (let i = 0; i < models.length; i++) {
      const modelName = models[i];
      try {
        const model = getGenAI().getGenerativeModel({
          model: modelName,
          systemInstruction: systemPrompt,
        });

        const chat = model.startChat({
          history: chatHistory,
        });

        const result = await chat.sendMessage(userMessage);
        return result.response.text();
      } catch (error) {
        lastError = error;
        const hasNext = i < models.length - 1;
        if (hasNext && isRetryableModelError(error)) {
          console.warn(`⚠️ AI chat fallback from ${modelName} -> ${models[i + 1]}`);
          continue;
        }
        throw error;
      }
    }

    throw lastError;
  } catch (error) {
    console.error('AI chat error:', error);
    throw error;
  }
}
