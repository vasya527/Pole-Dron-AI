const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const ADMIN_ID = process.env.ADMIN_TELEGRAM_ID;
const SECRET = process.env.TELEGRAM_WEBHOOK_SECRET;

async function tg(method, body) {
  const r = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: "POST",
    headers: {"content-type": "application/json"},
    body: JSON.stringify(body)
  });
  return r.json();
}
async function say(chat_id, text, extra = {}) {
  return tg("sendMessage", {chat_id, text, ...extra});
}
const menu = {
  keyboard: [
    ["Обробка гербіцидами", "Внесення фунгіцидів"],
    ["Десикація соняшнику", "Листкове підживлення"],
    ["Замовити обробку поля"]
  ],
  resize_keyboard: true
};

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(200).send("ПОЛЕ ДРОН AI webhook is ready");
  if (!TOKEN || !ADMIN_ID || !SECRET) return res.status(500).send("Missing environment variables");
  if (req.headers["x-telegram-bot-api-secret-token"] !== SECRET) return res.status(401).send("Unauthorized");

  const update = req.body || {};
  const msg = update.message;
  if (!msg?.chat?.id || !msg.text) return res.status(200).json({ok:true});

  const chatId = msg.chat.id;
  const text = msg.text.trim();
  const stateKey = `pole_dron_state_${chatId}`;
  // Stateless starter flow: customer sends details in one message after choosing a service.
  if (text === "/start") {
    await say(chatId,
      "Вітаємо! Це ПОЛЕ ДРОН AI — помічник ТОВ «ПОЛЕ ДРОН».\n\nПрацюємо двома агродронами XAG P100 Pro.\nОрієнтовний тариф: 450 грн/га з ПДВ.\n\nОберіть послугу або натисніть «Замовити обробку поля».",
      {reply_markup: menu}
    );
  } else if (text === "Замовити обробку поля" || menu.keyboard.flat().includes(text)) {
    await say(chatId,
      `Ви обрали: ${text}.\n\nЩоб оформити заявку, надішліть одним повідомленням:\n1) Ваше ім'я та господарство\n2) Телефон\n3) Населений пункт / область\n4) Культура\n5) Площа в гектарах\n6) Бажана дата\n\nМенеджер ТОВ «ПОЛЕ ДРОН» уточнить деталі та підтвердить замовлення.`
    );
  } else {
    const customer = msg.from?.username ? `@${msg.from.username}` : "не вказано";
    const fullName = [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(" ");
    const lead = `НОВА ЗАЯВКА — ПОЛЕ ДРОН AI\n\nКлієнт: ${fullName || "не вказано"}\nTelegram: ${customer}\nChat ID: ${chatId}\n\nПовідомлення клієнта:\n${text}`;
    await tg("sendMessage", {chat_id: ADMIN_ID, text: lead});
    await say(chatId, "Дякуємо! Вашу заявку передано менеджеру ТОВ «ПОЛЕ ДРОН». Ми зв'яжемося з вами для уточнення деталей.");
  }
  return res.status(200).json({ok:true});
}
