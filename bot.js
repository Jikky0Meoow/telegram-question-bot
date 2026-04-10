const express = require('express');
const app = express();

app.get('/', (req, res) => {
    res.send('Bot is alive');
});

app.listen(process.env.PORT || 3000, () => {
    console.log('Server running');
});

const TelegramBot = require('node-telegram-bot-api');

const token = process.env.TOKEN;
const bot = new TelegramBot(token, { polling: true });

const CHANNEL_ID = '@MedicineQuestions';

// =====================
// TITLE DETECTION ONLY
// =====================
function extractTitle(text) {
    const match = text.match(/🔻{7}\s*\n([\s\S]*?)\n🔻{7}/);
    return match ? match[1].trim() : null;
}

// =====================
// DONE MESSAGE
// =====================
function isDone(text) {
    return text.trim() === '✅✅✅ تم بحمد الله ✅✅✅';
}

// =====================
// QUESTION DETECTION
// =====================
function extractQuestions(text) {
    const blocks = [];
    let current = [];

    const lines = text.split('\n');

    for (let line of lines) {
        if (/^\d+\.\s/.test(line.trim())) {
            if (current.length) blocks.push(current.join('\n'));
            current = [line];
        } else {
            if (current.length) current.push(line);
        }
    }

    if (current.length) blocks.push(current.join('\n'));

    return blocks;
}

// =====================
bot.on('message', async (msg) => {
    const text = msg.text;
    if (!text) return;

    // 1. TITLE (ONLY IF EXISTS)
    const title = extractTitle(text);
    if (title) {
        const sent = await bot.sendMessage(
            CHANNEL_ID,
            `🔻🔻🔻🔻🔻🔻🔻\n${title}\n🔻🔻🔻🔻🔻🔻🔻`
        );

        try {
            await bot.pinChatMessage(CHANNEL_ID, sent.message_id);
        } catch (e) {
            console.log("Pin error:", e.message);
        }
    }

    // 2. DONE MESSAGE (NO EXTRA LOGIC)
    if (isDone(text)) {
        await bot.sendMessage(CHANNEL_ID, text);
        return;
    }

    // 3. QUESTIONS → POLLS
    const questions = extractQuestions(text);

    for (let q of questions) {
        const lines = q.split('\n');
        if (lines.length < 5) continue;

        const question = lines[0].replace(/^\d+\.\s*/, '').trim();

        let options = [];
        let correctIndex = -1;

        for (let i = 1; i <= 4; i++) {
            let opt = lines[i]?.replace(/^[A-D]\)\s*/, '').trim();

            if (!opt) continue;

            if (opt.includes('✅')) {
                correctIndex = i - 1;
                opt = opt.replace('✅', '').trim();
            }

            options.push(opt);
        }

        if (options.length === 4 && correctIndex !== -1) {
            try {
                await bot.sendPoll(CHANNEL_ID, question, options, {
                    type: 'quiz',
                    correct_option_id: correctIndex
                });
            } catch (e) {
                console.log("Poll error:", e.message);
            }
        }
    }
});
