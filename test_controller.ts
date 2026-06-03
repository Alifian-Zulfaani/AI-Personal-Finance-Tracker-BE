import { chatWithAI } from './src/services/aiService';

const systemPrompt = `Anda adalah asisten keuangan pribadi yang ramah...`; // Mock omitted, aiService constructs it internally.

async function test() {
  const dummyTransactions = [
    {
      id: "clsdfj123",
      userId: "user_123",
      amount: 50000,
      type: "EXPENSE",
      category: "Makanan & Minuman",
      description: "Beli Nasi Padang",
      date: new Date(),
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ];

  const history = [
    { role: 'user' as const, content: 'halo' },
    { role: 'model' as const, content: 'Halo juga! Senang Anda kembali. Saya FinAI, siap membantu Anda mengelola keuangan.\n\nAda yang ingin Anda lihat dari ringkasan keuangan Anda atau ada pertanyaan spesifik yang bisa saya bantu? 😉' }
  ];

  try {
    const response = await chatWithAI("Analisis pengeluaran saya bulan ini", history, dummyTransactions as any);
    console.log("Success:", "response is", response);
  } catch (err: any) {
    console.log("FAIL!!");
    console.log("Error status:", err.status);
    console.log("Error message:", err.message);
  }
}

test();
