import express from "express";
import { createServer } from "http";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json());

// ─── Static files (React build) ───────────────────────────────────────────
const distPath = join(__dirname, "dist");
app.use(express.static(distPath));

// ─── Config ───────────────────────────────────────────────────────────────
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || "";
const ADMIN_CHAT_ID = process.env.TELEGRAM_ADMIN_CHAT_ID || "";
const DB_FILE = join(__dirname, "db.json");

// ─── Simple JSON Database ─────────────────────────────────────────────────
function loadDB() {
  if (!existsSync(DB_FILE)) {
    const init = {
      guruhlar: [],
      oquvchilar: [],
      tolovlar: [],
      davomatlar: [],
      xarajatlar: [],
      xabarlar: [],
      xodimlar: [],
      foizlar: {},
      settings: { botToken: BOT_TOKEN, adminChatId: ADMIN_CHAT_ID },
    };
    writeFileSync(DB_FILE, JSON.stringify(init, null, 2));
    return init;
  }
  try {
    return JSON.parse(readFileSync(DB_FILE, "utf8"));
  } catch {
    return {};
  }
}

function saveDB(data) {
  writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// ─── Telegram Helper ──────────────────────────────────────────────────────
async function sendTelegram(chatId, text, token) {
  const t = token || BOT_TOKEN;
  if (!t || !chatId) return { ok: false, error: "Token yoki ChatID yo'q" };
  try {
    const res = await fetch(`https://api.telegram.org/bot${t}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: "HTML",
      }),
    });
    return await res.json();
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

// ─── DATABASE API ──────────────────────────────────────────────────────────

// Sync: Frontend ma'lumotlarini serverga saqlash
app.post("/api/sync", (req, res) => {
  try {
    const db = loadDB();
    const incoming = req.body;
    // Merge incoming data
    const updated = { ...db, ...incoming, settings: db.settings };
    saveDB(updated);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// Load: Serverdagi ma'lumotlarni yuklash
app.get("/api/data", (req, res) => {
  try {
    const db = loadDB();
    res.json({ ok: true, data: db });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// Settings update
app.post("/api/settings", (req, res) => {
  try {
    const db = loadDB();
    db.settings = { ...db.settings, ...req.body };
    saveDB(db);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// ─── TELEGRAM API ──────────────────────────────────────────────────────────

// To'lov xabari → admin guruhiga
app.post("/api/telegram/payment", async (req, res) => {
  const db = loadDB();
  const token = db.settings?.botToken || BOT_TOKEN;
  const chatId = db.settings?.adminChatId || ADMIN_CHAT_ID;
  const { studentName, groupName, amount, month, paidBy, totalIncome, todayTotal, todayCount } = req.body;

  const text =
    `💰 <b>Yangi to'lov qabul qilindi!</b>\n\n` +
    `👤 O'quvchi: <b>${studentName}</b>\n` +
    `📚 Guruh: <b>${groupName}</b>\n` +
    `💵 Summa: <b>${Number(amount).toLocaleString("uz-UZ")} so'm</b>\n` +
    `📅 Oy: <b>${month}</b>\n` +
    `👨‍💼 Qabul qildi: <b>${paidBy}</b>\n\n` +
    `📊 <i>Bugun: ${todayCount} ta to'lov — ${Number(todayTotal).toLocaleString("uz-UZ")} so'm</i>`;

  const result = await sendTelegram(chatId, text, token);
  res.json({ ok: result.ok });
});

// Davomat xabari → guruh telegramiga (asosiy funksiya!)
app.post("/api/telegram/davomat", async (req, res) => {
  const db = loadDB();
  const token = db.settings?.botToken || BOT_TOKEN;
  const { guruhId, guruhNom, sana, oqituvchiIsm, yozuvlar, oquvchilar } = req.body;

  // Guruhning telegram chat ID sini topish
  const guruh = (db.guruhlar || []).find((g) => g.id === guruhId);
  const chatId = guruh?.telegramChatId || db.settings?.adminChatId;

  if (!chatId) {
    return res.json({ ok: false, error: "Bu guruhga Telegram Chat ID biriktirilmagan" });
  }

  // Davomat ro'yxatini tayyorlash
  const keldilar = yozuvlar.filter((y) => y.holat === "keldi");
  const kechlar = yozuvlar.filter((y) => y.holat === "kech");
  const kelmadilar = yozuvlar.filter((y) => y.holat === "kelmadi");

  const getName = (id) => {
    const o = (oquvchilar || []).find((o) => o.id === id);
    return o ? o.ism : `ID:${id}`;
  };

  let text =
    `📋 <b>Davomat hisoboti</b>\n` +
    `📚 Guruh: <b>${guruhNom}</b>\n` +
    `👨‍🏫 O'qituvchi: <b>${oqituvchiIsm}</b>\n` +
    `📅 Sana: <b>${sana}</b>\n\n`;

  if (keldilar.length > 0) {
    text += `✅ <b>Keldi (${keldilar.length}):</b>\n`;
    keldilar.forEach((y, i) => { text += `  ${i + 1}. ${getName(y.oquvchiId)}\n`; });
    text += "\n";
  }
  if (kechlar.length > 0) {
    text += `⏰ <b>Kech keldi (${kechlar.length}):</b>\n`;
    kechlar.forEach((y, i) => { text += `  ${i + 1}. ${getName(y.oquvchiId)}\n`; });
    text += "\n";
  }
  if (kelmadilar.length > 0) {
    text += `❌ <b>Kelmadi (${kelmadilar.length}):</b>\n`;
    kelmadilar.forEach((y, i) => { text += `  ${i + 1}. ${getName(y.oquvchiId)}\n`; });
    text += "\n";
  }

  text += `📊 Jami: ${yozuvlar.length} ta o'quvchi`;

  const result = await sendTelegram(chatId, text, token);
  res.json({ ok: result.ok, error: result.description });
});

// Guruhga maxsus xabar yuborish
app.post("/api/telegram/send-group-message", async (req, res) => {
  const db = loadDB();
  const token = db.settings?.botToken || BOT_TOKEN;
  const { chatId, message, groupName } = req.body;

  const text = `📢 <b>${groupName}</b>\n\n${message}`;
  const result = await sendTelegram(chatId, text, token);
  res.json({ ok: result.ok });
});

// Oylik hisobot → admin guruhiga
app.post("/api/telegram/monthly-report", async (req, res) => {
  const db = loadDB();
  const token = db.settings?.botToken || BOT_TOKEN;
  const chatId = db.settings?.adminChatId || ADMIN_CHAT_ID;
  const { month, totalPayments, totalAmount, groups } = req.body;

  let text =
    `📊 <b>Oylik hisobot — ${month}</b>\n\n` +
    `💰 Jami to'lovlar: <b>${totalPayments} ta</b>\n` +
    `💵 Jami summa: <b>${Number(totalAmount).toLocaleString("uz-UZ")} so'm</b>\n\n` +
    `<b>Guruhlar bo'yicha:</b>\n`;

  (groups || []).forEach((g, i) => {
    text += `${i + 1}. ${g.name}: ${g.count} o'quvchi — ${Number(g.amount).toLocaleString("uz-UZ")} so'm\n`;
  });

  const result = await sendTelegram(chatId, text, token);
  res.json({ ok: result.ok });
});

// Kunlik hisobot
app.post("/api/telegram/daily-report", async (req, res) => {
  const db = loadDB();
  const token = db.settings?.botToken || BOT_TOKEN;
  const chatId = db.settings?.adminChatId || ADMIN_CHAT_ID;
  const { date, payments, total, teacherReports } = req.body;

  let text =
    `🌅 <b>Kunlik hisobot — ${date}</b>\n\n` +
    `💵 Jami: <b>${Number(total).toLocaleString("uz-UZ")} so'm</b>\n` +
    `📝 To'lovlar soni: <b>${payments} ta</b>\n`;

  if (teacherReports?.length) {
    text += `\n<b>O'qituvchilar:</b>\n`;
    teacherReports.forEach((t) => {
      text += `👤 ${t.name}: ${Number(t.amount).toLocaleString("uz-UZ")} so'm\n`;
    });
  }

  const result = await sendTelegram(chatId, text, token);
  res.json({ ok: result.ok });
});

// Bot token test
app.post("/api/telegram/test", async (req, res) => {
  const { token, chatId } = req.body;
  const result = await sendTelegram(
    chatId,
    "✅ <b>Hayat Land Academy</b> — Bot muvaffaqiyatli ulandi! 🎉",
    token
  );
  res.json({ ok: result.ok, error: result.description });
});

// ─── SPA fallback ─────────────────────────────────────────────────────────
app.get("*", (req, res) => {
  const indexPath = join(distPath, "index.html");
  if (existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(404).send("Build topilmadi. Avval `npm run build` qiling.");
  }
});

// ─── Start ─────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
createServer(app).listen(PORT, () => {
  console.log(`✅ Hayat Land server ishga tushdi: http://localhost:${PORT}`);
  console.log(`🤖 Telegram bot: ${BOT_TOKEN ? "✅ Token mavjud" : "⚠️  Token yo'q (.env ga kiriting)"}`);
});
