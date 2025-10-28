// api/chat.js (CommonJS for Vercel)
const fetch = require('node-fetch');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).send('Method Not Allowed');
  const { message, contextIndex } = req.body || {};
  if (!message) return res.status(400).json({ error: 'No message' });

  try {
    const OPENAI_KEY = process.env.OPENAI_API_KEY;
    if (!OPENAI_KEY) return res.status(500).json({ error: 'OPENAI_API_KEY not set' });

    const system = "Bạn là Mỹ Tiên, phụ trách nhân sự. Trả lời thân thiện, ngắn gọn (1-2 câu), phù hợp ngữ cảnh.";
    const questions = [
      "Chào bạn, hôm nay bạn thế nào?",
      "Mình thấy bạn hay đến họp hơi trễ vài phút. Bạn nghĩ sao về điều này?",
      "Tôi đã giúp cập nhật phần báo cáo của bạn rồi.",
      "Cảm ơn bạn vì cuộc trao đổi hôm nay."
    ];
    const ctx = questions[Math.max(0, Math.min(questions.length - 1, contextIndex || 0))];

    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENAI_KEY}`
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: `Ngữ cảnh: "${ctx}". Nhân viên: "${message}"` }
        ],
        max_tokens: 140,
        temperature: 0.8
      })
    });

    const j = await resp.json();
    const reply = j.choices?.[0]?.message?.content?.trim() || 'Cảm ơn bạn!';
    return res.json({ reply });
  } catch (err) {
    console.error('api/chat error', err);
    return res.status(500).json({ error: err.message || String(err) });
  }
};
