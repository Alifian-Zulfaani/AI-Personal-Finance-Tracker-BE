import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI('AIzaSyDFv8h1ag0NkC0c80k5OuJnwiE_NmPDxLY');

const txSummary = `- [EXPENSE] Beli Nasi Padang | Makanan & Minuman | Rp 30.000 | 21/04/2026\n`.repeat(30);
const systemPrompt = `Anda adalah asisten keuangan pribadi yang ramah dari Indonesia. Nama Anda adalah "FinAI".
Anda memiliki akses ke data transaksi pengguna. Berikan saran yang praktis, rapi, dan menggunakan bahasa Indonesia yang baik.

Ringkasan Keuangan Pengguna:
- Total Pemasukan: Rp 10.000.000
- Total Pengeluaran: Rp 5.000.000
- Saldo: Rp 5.000.000

Data Transaksi Terkini:
${txSummary}

Aturan:
1. Selalu gunakan Bahasa Indonesia yang sopan dan ramah
2. Format mata uang dalam Rupiah (Rp)
3. Berikan saran keuangan yang praktis dan relevan dengan konteks Indonesia
4. Jangan membahas hal di luar topik keuangan pribadi
5. Gunakan emoji sesekali agar percakapan lebih menarik
6. Jika pengguna bertanya tentang data spesifik, rujuk ke data transaksi yang tersedia`;

async function test() {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash-latest' });
    const chat = model.startChat({
      history: [
        {
          role: 'user',
          parts: [{ text: 'Sistem: ' + systemPrompt }],
        },
        {
          role: 'model',
          parts: [{ text: 'Halo! 👋 Saya FinAI, asisten keuangan pribadi Anda...' }],
        },
        {
          role: 'user',
          parts: [{ text: 'halo' }]
        },
        {
          role: 'model',
          parts: [{ text: 'Halo juga! Senang Anda kembali. Ada yang ingin dianalisis?' }]
        }
      ],
    });

    console.log("Sending complex message...");
    const result = await chat.sendMessage("Analisis pengeluaran saya bulan ini berdasar data ya");
    console.log("Response:", result.response.text());
  } catch (error) {
    console.log("CATCH BLOCK HIT!");
    console.error("Full Error object keys:", Object.keys(error as any));
    console.error("Error Message:", (error as any).message);
    if ((error as any).status) console.error("Status:", (error as any).status);
    if ((error as any).statusText) console.error("StatusText:", (error as any).statusText);
  }
}

test();
