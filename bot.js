const express = require('express');
const TelegramBot = require('node-telegram-bot-api');

const app = express();
app.use(express.json());

// Render Port
const PORT = process.env.PORT || 3000;

// Token
const token = process.env.TOKEN;

// Webhook URL (سنضعه في Render بعد النشر)
const WEBHOOK_URL = process.env.WEBHOOK_URL;

// Bot بدون polling
const bot = new TelegramBot(token);

// Set webhook
bot.setWebHook(`${WEBHOOK_URL}/bot${token}`);

// Web endpoint for Telegram updates
app.post(`/bot${token}`, (req, res) => {
    bot.processUpdate(req.body);
    res.sendStatus(200);
});

// Health check
app.get('/', (req, res) => {
    res.send('Bot is alive');
});

/* =========================
   YOUR LOGIC (same as before)
========================= */

const CHANNEL_ID = '@CoronaryQuestions';

bot.on('message', async (msg) => {
    const text = msg.text;
    if (!text) return;

    const parts = text.split('\n\n');

    const title = parts[0].trim();
    const questionsText = parts.slice(1).join('\n\n').trim();

    // Title
    const sentTitle = await bot.sendMessage(
        CHANNEL_ID,
        `🔻🔻🔻🔻🔻🔻🔻\n${title}\n🔻🔻🔻🔻🔻🔻🔻`
    );

    try {
        await bot.pinChatMessage(CHANNEL_ID, sentTitle.message_id);
    } catch (e) {}

    const questions = questionsText.split(/\n\s*\n/);

    for (let q of questions) {
        const lines = q.split('\n');
        if (lines.length < 5) continue;

        const question = lines[0].replace(/^\d+\.\s*/, '').trim();

        let options = [];
        let correctIndex = -1;

        for (let i = 1; i <= 4; i++) {
            let option = lines[i].replace(/^[A-D]\)\s*/, '').trim();

            if (option.includes('✅')) {
                correctIndex = i - 1;
                option = option.replace('✅', '').trim();
            }

            options.push(option);
        }

        if (correctIndex === -1) continue;

        await bot.sendPoll(CHANNEL_ID, question, options, {
            type: 'quiz',
            correct_option_id: correctIndex
        });
    }

    await bot.sendMessage(CHANNEL_ID, '✅✅✅ تم بحمد الله ✅✅✅');
});

// لازم نسمع على port
app.listen(PORT, () => {
    console.log(`Server running on ${PORT}`);
});
