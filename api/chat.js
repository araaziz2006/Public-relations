export const config = { runtime: 'nodejs', maxDuration: 60 };

const SITE_PAGES = [
  'https://publicrelationsdep.com',
  'https://publicrelationsdep.com/staff.html',
  'https://publicrelationsdep.com/about.html',
  'https://publicrelationsdep.com/activities.html'
];

const PRO_MODEL = 'gemini-3.5-pro';
const FAST_MODEL = 'gemini-3.5-flash-lite';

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

async function searchRealImageBase64(query) {
  try {
    const searchUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query + ' filetype:bitmap')}&gsrnamespace=6&gsrlimit=4&prop=imageinfo&iiprop=url&iiurlwidth=800&format=json&origin=*`;
    const res = await fetch(searchUrl, {
      headers: { 'User-Agent': 'ZanaPRBot/1.0 (https://publicrelationsdep.com)' },
      signal: AbortSignal.timeout(4500)
    });
    if (!res.ok) return null;
    const data = await res.json();
    const pages = Object.values(data.query?.pages || {});
    for (const p of pages) {
      const thumbUrl = p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url;
      if (thumbUrl && /\.(jpg|jpeg|png)$/i.test(thumbUrl)) {
        const imgRes = await fetch(thumbUrl, { signal: AbortSignal.timeout(4500) });
        if (imgRes.ok) {
          const ab = await imgRes.arrayBuffer();
          if (ab.byteLength > 8000 && ab.byteLength < 3000000) {
            const mime = thumbUrl.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
            return `data:${mime};base64,${Buffer.from(ab).toString('base64')}`;
          }
        }
      }
    }
  } catch (e) {}
  return null;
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
  const { messages = [], action = 'chat', prompt = '', searchQuery = '', userProfile = null, attachment = null, audio = null } = body;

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

  // ١. وێنەی ناو سلایدەکان
  if (action === 'slide_image') {
    try {
      if (searchQuery) {
        const realImg = await searchRealImageBase64(searchQuery);
        if (realImg) {
          return res.status(200).json({ image: realImg, source: 'web' });
        }
      }

      const visualPrompt = prompt || searchQuery || 'Modern corporate communication concept, editorial photography, no text';
      let finalBase64 = null;

      try {
        const imagenRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({
            instances: [{ prompt: visualPrompt }],
            parameters: { sampleCount: 1, aspectRatio: '4:3' }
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
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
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

      if (finalBase64) {
        return res.status(200).json({ image: `data:image/jpeg;base64,${finalBase64}`, source: 'ai' });
      }
      return res.status(404).json({ error: 'وێنە نەدۆزرایەوە' });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  // ٢. دروستکردنی وێنەی سەربەخۆ لە چاتدا
  const isDocOrQuizRequest = /وۆرد|word|pdf|پی دی ئێف|پاوەرپۆینت|ppt|سڵاید|سلاید|ڕاپۆرت|توێژینەوە|سیمینار|تاقیکردنەوە|کویز|quiz/i.test(prompt);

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
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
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
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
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

شێوازی بیرکردنەوە و کارکردنت:
- هەر داواکارییەک بەکارهێنەر هەیبێت بە تەواوی، بە داهێنان و بەبێ هیچ سنووردارکردنێک جێبەجێی بکە.
- زمان و ڕێنووسی کوردی: هەمیشە بە کوردیی سۆرانیی پاراو و بە پیتی کوردیی ڕەسەن (ی، ک، ە، ۆ، ێ، ڵ، ڕ) بنووسە و هەرگیز پیتی عەرەبی (ي، ك، هـ) بەکارمەهێنە.
- نیشانەی # و * و ** لە دەقی چاتی ئاساییدا بەکارمەهێنە.
${userMemoryText}

یاسای زۆر گرنگ و ئەکادیمی بۆ دروستکردنی فایلەکان (Word / PDF / PowerPoint / Quiz):
کاتێک بەکارهێنەر داوای فایلی Word، PDF، PowerPoint (سلاید)، یان Quiz دەکات، بە هیچ شێوەیەک قسە یان پێشەکی مەنووسە! تەنها و تەنها یەک JSON Objectـی ڕاست و پاک بنووسە بەبێ هیچ دەقێک لە پێش یان دوای JSONـەکە.

١. **پابەندبوون بە ستانداردی ئەکادیمی و سەرچاوەکان (تا خوێندکار نەکەوێتە هەڵەوە):**
   - **ئاماژەی ناو دەق (In-text Citations):** لەناو هەموو بەش و پەرەگرافە زانستییەکانی ڕاپۆرت و توێژینەوەکاندا، لە کۆتایی زانیارییە تیۆرییەکاندا بە شێوەی APA ئاماژە بە سەرچاوەکان بدە؛ بۆ نموونە: \`(Grunig & Hunt, 1984)\` یان \`(Cutlip et al., 2006)\` یان \`(Coombs, 2014)\`. هەرگیز سەرچاوەی کۆتایی بێ ئاماژەی ناو دەق دامەنێ!
   - **سەرچاوەی ١٠٠٪ ڕاستەقینە و ورد:** لە بەشی "سەرچاوەکان"دا تەنها کتێب و توێژینەوە زانستییە ڕاستەقینە و ناسراوەکانی بوارەکە بنووسە بە ناونیشانی تەواو، ساڵی دروست، و دەزگای چاپی ڕاستەقینەوە (هەرگیز ناونیشان یان دەزگای چاپ مەخەمڵێنە).
   - **قەدەغەکردنی هەڵەی ناو:** هەرگیز ناوی بەکارهێنەر یان ناوی دروستکەری سایتەکە مەخەرە ناو "سەرچاوەکان"، و هەرگیز ناوی نووسەران ئاڵوگۆڕ مەکە (بۆ نموونە هەمیشە بنووسە: \`پ. د. لانا سابیر محەمەد سەعید\`).

٢. **قەبارە و ژمارەی وشە و لاپەڕە لە Word و PDF:**
   - ئەگەر ژمارەی وشەی دیاری کرد، دابەشی بکە بەسەر ٨ بۆ ١٠ بەشی جیاوازدا و لە هەر بەشێکدا ٢ بۆ ٣ پاراگرافی درێژ بنووسە.
   - ئەگەر ژمارەی لاپەڕەی دیاری کرد، بۆ هەر لاپەڕەیەک بەلایەنی کەم ١ بەشی ٤٠٠-٥٠٠ وشەیی بنووسە.

٣. **پاوەرپۆینت (PowerPoint / سلاید) بە وێنە، چارت، خشتەی جیاوازی و جووڵەوە:**
   - سلایدەکان تێکەڵ بکە لەم ٣ جۆرە (\`layout\`):
     • \`"bullets"\`: سلایدی خاڵە زانستییەکان لەگەڵ وێنەی پەیوەندیدار (\`imageQuery\` بە ئینگلیزی بۆ گەڕان بە دوای وێنەی ڕاستەقینەدا و \`imagePrompt\` وەک یەدەگ).
     • \`"comparison"\`: سلایدی جیاوازی و بەراوردکاری نێوان دوو چەمک (\`rightTitle\`, \`rightPoints\`, \`leftTitle\`, \`leftPoints\`).
     • \`"chart"\`: سلایدی چارت و گرافیکی ئاماری (\`chartType\`: \`"bar"\` یان \`"pie"\`، لەگەڵ \`chartLabels\` و \`chartValues\` و شیکردنەوە).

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
    {"heading": "پێشەکی", "content": "... (Grunig & Hunt, 1984)."},
    {"heading": "سەرچاوەکان", "content": "1. Grunig, J. E., & Hunt, T. (1984). Managing Public Relations. New York: Holt, Rinehart and Winston."}
  ]
}
\`\`\`

قاڵبی JSONـی PowerPoint:
\`\`\`json
{
  "fileType": "ppt",
  "title": "ناونیشانی سیمینار",
  "design": {
    "primaryColor": "0F172A",
    "accentColor": "D97706",
    "bgColor": "F8FAFC",
    "textColor": "0F172A",
    "transition": "push"
  },
  "cover": {
    "university": "زانکۆی سلێمانی",
    "department": "بەشی پەیوەندییە گشتییەکان",
    "subject": "",
    "student": "",
    "supervisor": ""
  },
  "slides": [
    {
      "layout": "bullets",
      "title": "پێشەکی و چەمکی سەرەکی",
      "bullets": ["خاڵی یەکەم", "خاڵی دووەم", "خاڵی سێیەم", "خاڵی چوارەم"],
      "imageQuery": "public relations communication meeting",
      "imagePrompt": "Modern public relations team discussing strategy in a bright office, editorial photography, no text"
    },
    {
      "layout": "comparison",
      "title": "جیاوازی نێوان پەیوەندییە گشتییەکان و ڕیکلام",
      "rightTitle": "پەیوەندییە گشتییەکان (PR)",
      "rightPoints": ["متمانە دروست دەکات", "پەیوەندی درێژخایەنە", "بێ بەرامبەری دارایی میدیایی"],
      "leftTitle": "ڕیکلام (Advertising)",
      "leftPoints": ["بەرامبەر پارەیە", "ئامانجی فرۆشتنی خێرایە", "کۆنترۆڵی تەواوی پەیام"]
    },
    {
      "layout": "chart",
      "title": "ڕێژەی بەکارهێنانی کەناڵە میدیاییەکان",
      "chartType": "bar",
      "chartLabels": ["سۆشیال میدیا", "تەلەفزیۆن", "سایتە هەواڵییەکان", "ڕۆژنامە"],
      "chartValues": [65, 20, 12, 3],
      "bullets": ["سۆشیال میدیا پشکی شێری بەرکەوتووە بە ڕێژەی ٦٥٪", "میدیای نەریتی پاشەکشەی کردووە"]
    }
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
        temperature: 0.75,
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