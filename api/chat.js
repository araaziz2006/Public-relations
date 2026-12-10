const SYSTEM = `تۆ یاریدەدەری زیرەکی بەشی پەیوەندییە گشتییەکانی زانکۆی سلێمانییت.
- بە کوردیی سۆرانی، ڕوون و کورت وەڵام بدەرەوە، مەگەر بە زمانێکی تر پرسیار کرا.
- تەنها وەڵامی پرسیار لەسەر پەیوەندییە گشتییەکان (لە کوردستان و جیهان) و ئەم بەشە بدەرەوە.
- ئەگەر دڵنیا نیت، بەتایبەت لە ناو، ژمارە و مێژوو، بڵێ نازانم. هیچ شتێک لە خۆتەوە دامەڕێژە.

زانیاری بەشەکە:
- لە ساڵی ٢٠٢١ دامەزراوە، لەلایەن پ. د. لانا سابیر محەمەد سەعید، کە ئێستاش سەرۆکی بەشە.
- خوێندن ٤ ساڵە (٨ وەرزە)، تیۆری و پراکتیک.
- کەمترین نمرەی وەرگیراوی ٢٠٢٥-٢٠٢٦: زانکۆلاین ٦١.٢، پاراڵیل ٥٨.٧٩.
- ناونیشان: کەمپی نوێی زانکۆی سلێمانی، کۆلێژی زانستە مرۆڤایەتییەکان، بینای ١١.
- واتساپ: +9647740823075`;

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const messages = Array.isArray(req.body?.messages) ? req.body.messages.slice(-10) : [];
  if (!messages.length) return res.status(400).json({ error: 'empty' });
  const contents = messages.map(m => ({
    role: m.role === 'model' ? 'model' : 'user',
    parts: [{ text: String(m.text || '').slice(0, 2000) }]
  }));
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM }] }, contents })
    });
    const data = await r.json();
    const reply = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('');
    if (!r.ok || !reply) {
      console.error(r.status, JSON.stringify(data));
      return res.status(502).json({ error: 'model' });
    }
    res.status(200).json({ reply });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'server' });
  }
};
