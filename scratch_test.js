"use strict";
var __awaiter =
  (this && this.__awaiter) ||
  function (thisArg, _arguments, P, generator) {
    function adopt(value) {
      return value instanceof P
        ? value
        : new P(function (resolve) {
            resolve(value);
          });
    }
    return new (P || (P = Promise))(function (resolve, reject) {
      function fulfilled(value) {
        try {
          step(generator.next(value));
        } catch (e) {
          reject(e);
        }
      }
      function rejected(value) {
        try {
          step(generator["throw"](value));
        } catch (e) {
          reject(e);
        }
      }
      function step(result) {
        result.done
          ? resolve(result.value)
          : adopt(result.value).then(fulfilled, rejected);
      }
      step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
  };
var __generator =
  (this && this.__generator) ||
  function (thisArg, body) {
    var _ = {
        label: 0,
        sent: function () {
          if (t[0] & 1) throw t[1];
          return t[1];
        },
        trys: [],
        ops: [],
      },
      f,
      y,
      t,
      g = Object.create(
        (typeof Iterator === "function" ? Iterator : Object).prototype,
      );
    return (
      (g.next = verb(0)),
      (g["throw"] = verb(1)),
      (g["return"] = verb(2)),
      typeof Symbol === "function" &&
        (g[Symbol.iterator] = function () {
          return this;
        }),
      g
    );
    function verb(n) {
      return function (v) {
        return step([n, v]);
      };
    }
    function step(op) {
      if (f) throw new TypeError("Generator is already executing.");
      while ((g && ((g = 0), op[0] && (_ = 0)), _))
        try {
          if (
            ((f = 1),
            y &&
              (t =
                op[0] & 2
                  ? y["return"]
                  : op[0]
                    ? y["throw"] || ((t = y["return"]) && t.call(y), 0)
                    : y.next) &&
              !(t = t.call(y, op[1])).done)
          )
            return t;
          if (((y = 0), t)) op = [op[0] & 2, t.value];
          switch (op[0]) {
            case 0:
            case 1:
              t = op;
              break;
            case 4:
              _.label++;
              return { value: op[1], done: false };
            case 5:
              _.label++;
              y = op[1];
              op = [0];
              continue;
            case 7:
              op = _.ops.pop();
              _.trys.pop();
              continue;
            default:
              if (
                !((t = _.trys), (t = t.length > 0 && t[t.length - 1])) &&
                (op[0] === 6 || op[0] === 2)
              ) {
                _ = 0;
                continue;
              }
              if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) {
                _.label = op[1];
                break;
              }
              if (op[0] === 6 && _.label < t[1]) {
                _.label = t[1];
                t = op;
                break;
              }
              if (t && _.label < t[2]) {
                _.label = t[2];
                _.ops.push(op);
                break;
              }
              if (t[2]) _.ops.pop();
              _.trys.pop();
              continue;
          }
          op = body.call(thisArg, _);
        } catch (e) {
          op = [6, e];
          y = 0;
        } finally {
          f = t = 0;
        }
      if (op[0] & 5) throw op[1];
      return { value: op[0] ? op[1] : void 0, done: true };
    }
  };
Object.defineProperty(exports, "__esModule", { value: true });
var generative_ai_1 = require("@google/generative-ai");
var genAI = new generative_ai_1.GoogleGenerativeAI(
  "AIzaSyDFv8h1ag0NkC0c80k5OuJnwiE_NmPDxLY",
);
var txSummary =
  "- [EXPENSE] Beli Nasi Padang | Makanan & Minuman | Rp 30.000 | 21/04/2026\n".repeat(
    30,
  );
var systemPrompt =
  'Anda adalah asisten keuangan pribadi yang ramah dari Indonesia. Nama Anda adalah "FinAI".\nAnda memiliki akses ke data transaksi pengguna. Berikan saran yang praktis, rapi, dan menggunakan bahasa Indonesia yang baik.\n\nRingkasan Keuangan Pengguna:\n- Total Pemasukan: Rp 10.000.000\n- Total Pengeluaran: Rp 5.000.000\n- Saldo: Rp 5.000.000\n\nData Transaksi Terkini:\n'.concat(
    txSummary,
    "\n\nAturan:\n1. Selalu gunakan Bahasa Indonesia yang sopan dan ramah\n2. Format mata uang dalam Rupiah (Rp)\n3. Berikan saran keuangan yang praktis dan relevan dengan konteks Indonesia\n4. Jangan membahas hal di luar topik keuangan pribadi\n5. Gunakan emoji sesekali agar percakapan lebih menarik\n6. Jika pengguna bertanya tentang data spesifik, rujuk ke data transaksi yang tersedia",
  );
function test() {
  return __awaiter(this, void 0, void 0, function () {
    var model, chat, result, error_1;
    return __generator(this, function (_a) {
      switch (_a.label) {
        case 0:
          _a.trys.push([0, 2, , 3]);
          model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
          chat = model.startChat({
            history: [
              {
                role: "user",
                parts: [{ text: "Sistem: " + systemPrompt }],
              },
              {
                role: "model",
                parts: [
                  {
                    text: "Halo! 👋 Saya FinAI, asisten keuangan pribadi Anda...",
                  },
                ],
              },
              {
                role: "user",
                parts: [{ text: "halo" }],
              },
              {
                role: "model",
                parts: [
                  {
                    text: "Halo juga! Senang Anda kembali. Ada yang ingin dianalisis?",
                  },
                ],
              },
            ],
          });
          console.log("Sending complex message...");
          return [
            4 /*yield*/,
            chat.sendMessage(
              "Analisis pengeluaran saya bulan ini berdasar data ya",
            ),
          ];
        case 1:
          result = _a.sent();
          console.log("Response:", result.response.text());
          return [3 /*break*/, 3];
        case 2:
          error_1 = _a.sent();
          console.log("CATCH BLOCK HIT!");
          console.error("Full Error object keys:", Object.keys(error_1));
          console.error("Error Message:", error_1.message);
          if (error_1.status) console.error("Status:", error_1.status);
          if (error_1.statusText)
            console.error("StatusText:", error_1.statusText);
          return [3 /*break*/, 3];
        case 3:
          return [2 /*return*/];
      }
    });
  });
}
test();
