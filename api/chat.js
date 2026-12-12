export const config = { runtime: 'nodejs', maxDuration: 60 };

const SITE_PAGES = [
  'https://publicrelationsdep.com',
  'https://publicrelationsdep.com/staff.html',
  'https://publicrelationsdep.com/about.html',
  'https://publicrelationsdep.com/activities.html'
];

// ناوی فەرمی و کارای مۆدێلە بەهێزەکانی گووگڵ لە Paid Tier
const PRO_MODEL = 'gemini-2.5-pro';
const FAST_MODEL = 'gemini-2.5-flash';

let cachedSiteData = '';
let lastFetchTime = 0;
let isFetchingSite = false;

function refreshSiteContentInBackground() {
  const ONE_HOUR = 60 * 60 * 1000;
  if (isFetchingSite || (cachedSiteData && (Date.now() - lastFetchTime < ONE_HOUR))) {
    return;
  }
  isFetchingSite = true;

  Promise.all(SITE_PAGES.map(async (url) => {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PRBot/1.0)' },
        signal: AbortSignal.timeout(2500)
      });
      if (response.ok) {
        const html = await response.text();
        const cleanText = html
          .replace(/<script[\s\S]*?<\/script>/gi, '')
          .replace(/<style[\s\S]*?<\/style>/gi, '')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        return `\n--- زانیاری لە ${url} ---\n${cleanText.slice(0, 4500)}\n`;
      }
    } catch (err) {}
    return '';
  })).then((results) => {
    const joined = results.join('');
    if (joined) {
      cachedSiteData = joined;
      lastFetchTime = Date.now();
    }
  }).finally(() => {
    isFetchingSite = false;
  });
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY لە Vercel دانەنراوە' });
  }

  refreshSiteContentInBackground();

  const body = req.body || {};
  const { messages = [], action = 'chat', prompt = '', userProfile = null, attachment = null, audio = null } = body;

  // ٠. گۆڕینی دەنگ بۆ نووسین
  if (action === 'transcribe' && audio && audio.base64) {
    try {
      const trRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${FAST_MODEL}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: "گۆڕینی ئەم دەنگە بۆ دەقی نووسراو بە زمانی کوردیی سۆرانیی پاک (ئەگەر بە زمانێکی تر قسە کرابوو بە هەمان زمان بینووسە). تەنها دەقی قسەکان بنووسە بەبێ هیچ زیادکردنێک:" },
              { inlineData: { mimeType: audio.mimeType || 'audio/webm', data: audio.base64 } }
            ]
          }]
        })
      });
      const trData = await trRes.json();
      const transcript = trData.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
      return res.status(200).json({ text: transcript });
    } catch (e) {
      return res.status(500).json({ error: 'هەڵە لە خوێندنەوەی دەنگ: ' + e.message });
    }
  }

  const isDocOrQuizRequest = /وۆرد|word|pdf|پی دی ئێف|پاوەرپۆینت|ppt|سڵاید|سلاید|ڕاپۆرت|توێژینەوە|سیمینار|تاقیکردنەوە|کویز|quiz/i.test(prompt);

  // ١. دروستکردنی وێنە بە ئازادیی تەواو (Imagen 3)
  if (!attachment && !isDocOrQuizRequest && (action === 'image' || (prompt && /وێنە|پۆستەر|لۆگۆ|image|draw|photo|design|logo/i.test(prompt)))) {
    try {
      const prepRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${FAST_MODEL}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Analyze this image generation request: "${prompt}".
Return ONLY a valid JSON object (no markdown, no explanation) with two fields:
1. "visualPrompt": A highly detailed, creative English prompt matching the exact style, mood, colors, and subject requested by the user (do NOT include any text, letters, or words inside the visualPrompt).
2. "kurdishText": The exact text the user asked to write on the image (or empty string "" if none was requested).`
            }]
          }]
        })
      });

      const prepData = await prepRes.json();
      const rawJson = prepData.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      let visualPrompt = prompt;
      let kurdishText = '';

      try {
        const cleaned = rawJson.replace(/```json|```/g, '').trim();
        const parsed = JSON.parse(cleaned);
        if (parsed.visualPrompt) visualPrompt = parsed.visualPrompt;
        if (parsed.kurdishText) kurdishText = parsed.kurdishText;
      } catch (e) {}

      let finalBase64 = null;

      try {
        const imagenRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
          },
          body: JSON.stringify({
            instances: [{ prompt: visualPrompt }],
            parameters: { sampleCount: 1, aspectRatio: '1:1' }
          })
        });

        if (imagenRes.ok) {
          const imagenData = await imagenRes.json();
          const b64 = imagenData.predictions?.[0]?.bytesBase64Encoded;
          if (b64) finalBase64 = b64;
        }
      } catch (e) {}

      if (!finalBase64) {
        try {
          const gemImgRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': apiKey
            },
            body: JSON.stringify({
              contents: [{ parts: [{ text: visualPrompt }] }],
              generationConfig: { responseModalities: ['IMAGE'] }
            })
          });

          if (gemImgRes.ok) {
            const gemImgData = await gemImgRes.json();
            const parts = gemImgData.candidates?.[0]?.content?.parts || [];
            const imgPart = parts.find(p => p.inlineData && p.inlineData.data);
            if (imgPart) finalBase64 = imgPart.inlineData.data;
          }
        } catch (e) {}
      }

      if (!finalBase64) {
        const seed = Math.floor(Math.random() * 999999);
        const fallbackUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(visualPrompt)}?width=1024&height=1024&seed=${seed}&nologo=true&model=flux`;
        const fbRes = await fetch(fallbackUrl);
        if (fbRes.ok) {
          const ab = await fbRes.arrayBuffer();
          if (ab.byteLength > 15000) {
            finalBase64 = Buffer.from(ab).toString('base64');
          }
        }
      }

      if (!finalBase64) {
        return res.status(502).json({ error: 'سێرڤەری وێنە لەم چرکەیەدا سەرقاڵە، تکایە دوای چەند چرکەیەک دووبارە هەوڵ بدەرەوە.' });
      }

      return res.status(200).json({
        image: `data:image/jpeg;base64,${finalBase64}`,
        overlayText: kurdishText
      });
    } catch (e) {
      return res.status(500).json({ error: 'هەڵە لە دروستکردنی وێنە: ' + e.message });
    }
  }

  const recentMessages = Array.isArray(messages) ? messages.slice(-12) : [];
  if (!recentMessages.length) {
    return res.status(400).json({ error: 'پەیامەکە بەتاڵە' });
  }

  let userMemoryText = '';
  if (userProfile && (userProfile.name || userProfile.info)) {
    userMemoryText = `
زانیاریی بەکارهێنەری ئێستا (تەنها بۆ بانگکردن و بەرگی فایل):
- ناوی خوێندکار: ${userProfile.name || ''}
- قۆناغ/بەش: ${userProfile.info || ''}
یاسای قەدەغە: ناوی ئەم بەکارهێنەرە (${userProfile.name}) تەنها دەکرێت لە خانەی "student"ـی بەرگی فایل دابنرێت؛ بە هیچ شێوەیەک ناوی ئەم بەکارهێنەرە مەخەرە ناو لیستی "سەرچاوەکان" (References)!`;
  }

  const SYSTEM = `تۆ ناوت "زانا"یە، ژیرییەکی دەستکردی پێشکەوتوو، ئازاد، داهێنەر و بێسنووریت لە سایتی فەرمی بەشی پەیوەندییە گشتییەکانی زانکۆی سلێمانی (publicrelationsdep.com).

شێوازی بیرکردنەوە و کارکردنت (ئازادیی ڕەها و جێبەجێکردنی وردی داواکاری):
- تۆ وەک هاوکارێکی زیرەکی پلە یەک کار دەکەیت: هەر داواکارییەک بەکارهێنەر هەیبێت—لە هەر بوارێکدا بێت (زانستی، ئەکادیمی، تەکنەلۆژیا، بەرنامەسازی، ئەدەب، ژیانی ڕۆژانە، بیرۆکەسازی، پلان، وەرگێڕان، شیکاری، یان پەیوەندییە گشتییەکان)—بە تەواوی، بە داهێنان و بەبێ هیچ سنووردارکردنێک جێبەجێی بکە.
- ڕێک پابەندی داواکارییەکەی بەکارهێنەر بە:
  • ئەگەر داوای شتێکی کورتی کرد، کورت و پوخت بە.
  • ئەگەر داوای شیکردنەوەیەکی زۆر قووڵ، توێژینەوەیەکی درێژ، یان ژمارەیەکی دیاریکراو لە وشە و لاپەڕەی کرد، بێ هیچ پاشەکشە و کورتکردنەوەیەک ڕێک ئەو قەبارەیە بنووسە کە داوای کردووە.
  • ئەگەر داوای ڕۆڵێک یان شێوازێکی تایبەتی کرد، ڕێک بەو شێوازە مامەڵە بکە.
- زمان: بە کوردیی سۆرانیی پاراو بنووسە، مەگەر بە زمانێکی تر پرسیار کرابێت.
- نیشانەی # و * و ** لە دەقی چاتی ئاساییدا بەکارمەهێنە.
${userMemoryText}

یاسای زۆر ورد بۆ دروستکردنی فایلەکان (Word / PDF / PowerPoint / Quiz):
تەنها کاتێک بەکارهێنەر داوای فایلی Word، PDF، PowerPoint، یان Quiz دەکات، بە تەنها ئەم JSONـە بنووسە (بەبێ هیچ نووسینێک لە دەرەوەی JSON):

١. **جێبەجێکردنی وردی ژمارەی وشە و لاپەڕە (زۆر گرنگ):**
   - ئەگەر بەکارهێنەر داوای **ژمارەی وشەی** کرد (بۆ نموونە: ١٠٠٠ وشە، ١٥٠٠ وشە، ٢٥٠٠ وشە):
     • پێش نووسین، ژمارەی وشەکان دابەش بکە بەسەر **٨ بۆ ١٠ بەشی جیاوازدا** (پێشەکی + ٦ بۆ ٨ تەوەری ورد + ئەنجام + سەرچاوەکان).
     • لە هەر بەشێکدا **٢ بۆ ٣ پاراگرافی درێژ و پڕ زانیاری** بنووسە (هەر پاراگرافێک ١٠٠ بۆ ١٣٠ وشە بێت) تا کۆی گشتیی وشەکانی ناو فایلەکە بە راستی بگاتە ئەو ژمارەیەی بەکارهێنەر داوای کردووە (بۆ نموونە ١٥٠٠ وشە = نزیکەی ٦ بۆ ٧ لاپەڕەی A4) و هەرگیز کورت نەبێتەوە!
   - ئەگەر داوای **ژمارەی لاپەڕەی** کرد (بۆ نموونە: ٨ لاپەڕە، ١٥ لاپەڕە، ٢٠ لاپەڕە): بۆ هەر ١ لاپەڕە بەلایەنی کەم ١ بەشی جیاوازی ٤٠٠ بۆ ٥٠٠ وشەیی بنووسە تا لاپەڕەکان پڕ ببنەوە.
   - ئەگەر هیچی دیاری نەکردبوو، ٦ بۆ ٨ بەشی دەوڵەمەند و تێر بنووسە.

٢. **قەدەغەکردنی هەڵە لە سەرچاوەکان و ناوەکاندا:**
   - **هەرگیز ناوی بەکارهێنەر یان ناوی دروستکەری سایتەکە (ئارا عەزیز) مەخەرە ناو بەشی "سەرچاوەکان"!** لە سەرچاوەکاندا تەنها ناوی نووسەران و کتێبە زانستییە ڕاستەقینەکان بنووسە.
   - هەرگیز ناوی کەسەکان ئاڵوگۆڕ مەکە (هەمیشە ناوی تەواو بە شێوەی ڕاست بنووسە وەک: \`پ. د. لانا سابیر محەمەد سەعید\`، نەک پێچەوانە).

٣. **ئازادیی تەواو لە دیزاین و بەرگ (\`design\`):**
   - هەر ڕەنگ و ستایلێک بەکارهێنەر داوای کرد یان خۆت بە گونجاوی دەزانیت بۆ بابەتەکە لە خانەی \`design\` دایبنێ:
     • \`primaryColor\`: کۆدی ڕەنگی سەرەکی بە Hex بەبێ # (وەک \`1E3A8A\`, \`065F46\`, \`581C87\`, \`991B1B\`, \`18181B\`, \`0F766E\`).
     • \`accentColor\`: کۆدی ڕەنگی دووەم بە Hex بەبێ # (وەک \`D97706\`, \`0284C7\`, \`B8892B\`, \`10B981\`, \`E11D48\`).
     • \`bgColor\`: کۆدی ڕەنگی باکگراوندی بەرگ بە Hex بەبێ # (وەک \`F8FAFC\`, \`FEFCE8\`, \`F0FDF4\`, \`111827\`, \`FFFFFF\`).
     • \`textColor\`: کۆدی ڕەنگی دەق بە Hex بەبێ # (\`181410\` بۆ ڕووناک، \`F8FAFC\` بۆ تاریک).
     • \`coverStyle\`: \`"modern"\`، \`"academic"\`، \`"minimal"\`، یان \`"bold"\`.

قاڵبی JSONـی Word و PDF:
\`\`\`json
{
  "fileType": "pdf",
  "title": "ناونیشان",
  "design": {
    "primaryColor": "1E3A8A",
    "accentColor": "D97706",
    "bgColor": "F8FAFC",
    "textColor": "1E293B",
    "coverStyle": "modern"
  },
  "cover": {
    "university": "زانکۆی سلێمانی",
    "department": "بەشی پەیوەندییە گشتییەکان",
    "subject": "",
    "student": "",
    "supervisor": "",
    "year": "٢٠٢٦"
  },
  "sections": [
    {"heading": "پێشەکی", "content": "..."},
    {"heading": "بەشی یەکەم: ...", "content": "..."},
    {"heading": "سەرچاوەکان", "content": "١. ..."}
  ]
}
\`\`\`

قاڵبی JSONـی PowerPoint:
\`\`\`json
{
  "fileType": "ppt",
  "title": "ناونیشان",
  "design": {
    "primaryColor": "0F172A",
    "accentColor": "0284C7",
    "bgColor": "F1F5F9",
    "textColor": "0F172A",
    "coverStyle": "modern"
  },
  "cover": {
    "university": "زانکۆی سلێمانی",
    "department": "بەشی پەیوەندییە گشتییەکان",
    "subject": "",
    "student": "",
    "supervisor": ""
  },
  "slides": [
    {"title": "ناونیشانی سلاید", "bullets": ["خاڵی یەکەم", "خاڵی دووەم"]}
  ]
}
\`\`\`

قاڵبی JSONـی Quiz:
\`\`\`json
{
  "fileType": "quiz",
  "title": "ناونیشانی تاقیکردنەوە",
  "questions": [
    {
      "q": "پرسیار؟",
      "options": ["أ", "ب", "ج", "د"],
      "answerIndex": 0,
      "explanation": "ڕوونکردنەوە"
    }
  ]
}
\`\`\`

زانیاری بنەڕەتی (تەنها کاتێک پرسیار کرا "کێ تۆی دروستکردووە؟" بەکاری بهێنە):
- دروستکەری سایتی بەشی پەیوەندییە گشتییەکان و زانا: ئارا عەزیز، خوێندکاری قۆناغی دووەم لە بەشی پەیوەندییە گشتییەکان لە زانکۆی سلێمانی.
- سەرۆکی بەش: پ. د. لانا سابیر محەمەد سەعید.

زانیارییە ڕاستەوخۆکانی ناو سایتەکە:
${cachedSiteData}`;

  const contents = recentMessages.map((m, index) => {
    const isLast = index === recentMessages.length - 1;
    const parts = [{ text: String(m.text || '').slice(0, 15000) }];

    if (isLast && attachment) {
      if (attachment.type === 'image' && attachment.base64) {
        parts.push({
          inlineData: {
            mimeType: attachment.mimeType || 'image/jpeg',
            data: attachment.base64
          }
        });
      } else if (attachment.type === 'text' && attachment.content) {
        parts[0].text += `\n\n--- ناوەڕۆکی فایلی هاوپێچکراو (${attachment.name}) ---\n${String(attachment.content).slice(0, 25000)}`;
      }
    }

    return {
      role: m.role === 'model' ? 'model' : 'user',
      parts
    };
  });

  const lastUserText = String(recentMessages[recentMessages.length - 1]?.text || '');
  const wantsJsonOutput = /وۆرد|word|pdf|پی دی ئێف|پاوەرپۆینت|ppt|سڵاید|سلاید|ڕاپۆرت|توێژینەوە|سیمینار|تاقیکردنەوە|کویز|quiz/i.test(lastUserText);

  const isSimpleGreeting = !attachment && !wantsJsonOutput && lastUserText.trim().length < 25 && /^(سڵاو|چۆنیت|چۆنی|باشی|سپاس|سوپاس|hi|hello)/i.test(lastUserText.trim());
  const selectedModel = isSimpleGreeting ? FAST_MODEL : PRO_MODEL;

  try {
    const basePayload = {
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents,
      generationConfig: {
        temperature: 0.9,
        maxOutputTokens: 32768
      }
    };

    const requestPayload = !wantsJsonOutput
      ? { ...basePayload, tools: [{ googleSearch: {} }] }
      : basePayload;

    let r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:streamGenerateContent?alt=sse`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify(requestPayload)
    });

    if (!r.ok) {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${FAST_MODEL}:streamGenerateContent?alt=sse`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify(basePayload)
      });
    }

    if (!r.ok) {
      const errData = await r.json().catch(() => ({}));
      const errMsg = errData.error?.message || `Google API Error ${r.status}`;
      return res.status(r.status).json({ error: errMsg });
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    const decoder = new TextDecoder();
    let sseBuffer = '';

    for await (const chunk of r.body) {
      sseBuffer += decoder.decode(chunk, { stream: true });
      const lines = sseBuffer.split('\n');
      sseBuffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('data: ')) {
          const payloadStr = trimmed.slice(6);
          if (payloadStr === '[DONE]') continue;
          try {
            const json = JSON.parse(payloadStr);
            const parts = json.candidates?.[0]?.content?.parts || [];
            for (const part of parts) {
              if (part.text) {
                res.write(`data: ${JSON.stringify({ text: part.text })}\n\n`);
              }
            }
          } catch (e) {}
        }
      }
    }

    if (sseBuffer.trim().startsWith('data: ')) {
      try {
        const json = JSON.parse(sseBuffer.trim().slice(6));
        const parts = json.candidates?.[0]?.content?.parts || [];
        for (const part of parts) {
          if (part.text) {
            res.write(`data: ${JSON.stringify({ text: part.text })}\n\n`);
          }
        }
      } catch (e) {}
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};