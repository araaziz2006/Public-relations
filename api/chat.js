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
  const { messages = [], action = 'chat', activeMode = '', prompt = '', searchQuery = '', userProfile = null, attachments = [], audio = null } = body;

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
  const hasAttachments = Array.isArray(attachments) && attachments.length > 0;
  const uploadedImageCount = hasAttachments ? attachments.filter(a => a.type === 'image').length : 0;
  const isDocOrQuizRequest = ['word', 'pdf', 'ppt', 'quiz'].includes(activeMode) || /وۆرد|word|pdf|پی دی ئێف|پاوەرپۆینت|ppt|سڵاید|سلاید|ڕاپۆرت|توێژینەوە|سیمینار|تاقیکردنەوە|کویز|quiz/i.test(prompt);

  if (!hasAttachments && !isDocOrQuizRequest && (action === 'image' || activeMode === 'image' || (prompt && /وێنە|پۆستەر|لۆگۆ|image|draw|photo|design|logo/i.test(prompt)))) {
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
زانیاریی بەکارهێنەر (بە شێوەیەکی سروشتی و بێ دەستەواژەی وەک "بە پێی زانیارییەکانت" بەکاری بهێنە):
- ناو: ${userProfile.name || ''}
- قۆناغ/بەش: ${userProfile.info || ''}
یاسای قەدەغە: ناوی ئەم بەکارهێنەرە (${userProfile.name}) تەنها دەکرێت لە خانەی "student"ـی بەرگی فایل دابنرێت؛ بە هیچ شێوەیەک ناوی ئەم بەکارهێنەرە مەخەرە ناو لیستی "سەرچاوەکان" (References)!`;
  }

  // پشکنین ئایا لە چاتی پێشوودا سیمینار یان ڕاپۆرتێک هەیە تا ئەگەر داوای گۆڕانکاری کرد هەمان فایل دەستکاری بکات
  const hasPreviousDoc = recentMessages.slice(0, -1).some(m => m.role === 'model' && String(m.text || '').includes('"fileType"'));

  let modeInstruction = '';
  if (activeMode === 'ppt') {
    modeInstruction = '\nدۆخی چالاککراوی ئێستا: بەکارهێنەر دۆخی **PowerPoint (سلاید)**ـی هەڵبژاردووە. داواکارییەکەی بە تەواوی و بە پێی قسەکانی خۆی بکە بە JSONـی PowerPoint (`"fileType": "ppt"`).';
  } else if (activeMode === 'word') {
    modeInstruction = '\nدۆخی چالاککراوی ئێستا: بەکارهێنەر دۆخی **Word (.docx)**ـی هەڵبژاردووە. داواکارییەکەی بە تەواوی و بە پێی قسەکانی خۆی بکە بە JSONـی Word (`"fileType": "word"`).';
  } else if (activeMode === 'pdf') {
    modeInstruction = '\nدۆخی چالاککراوی ئێستا: بەکارهێنەر دۆخی **PDF (.pdf)**ـی هەڵبژاردووە. داواکارییەکەی بە تەواوی و بە پێی قسەکانی خۆی بکە بە JSONـی PDF (`"fileType": "pdf"`).';
  } else if (activeMode === 'quiz') {
    modeInstruction = '\nدۆخی چالاککراوی ئێستا: بەکارهێنەر دۆخی **Quiz (تاقیکردنەوەی کارلێککار)**ـی هەڵبژاردووە. بە پێی قسەکانی خۆی تاقیکردنەوەیەکی کارلێککار دروست بکە بە JSONـی Quiz (`"fileType": "quiz"`).';
  } else if (activeMode === 'crisis') {
    modeInstruction = '\nدۆخی چالاککراوی ئێستا: بەکارهێنەر دۆخی **ڕاهێنانی بەڕێوەبردنی قەیران (PR Crisis Simulator)**ـی هەڵبژاردووە. بە پێی قسەکانی یان سیناریۆیەکی ڕاستەقینەی PR گفتوگۆی ڕاهێنانی قەیرانی لەگەڵ دەستپێبکە.';
  }

  if (uploadedImageCount > 0) {
    modeInstruction += `\nتێبینی زۆر گرنگ: بەکارهێنەر ئێستا **${uploadedImageCount} وێنەی** هاوپێچ کردووە! ئەگەر داوای سیمیناری PowerPointـی کرد، دەبێت بەلایەنی کەم **${uploadedImageCount} سلایدی وێنەدار** بە ڕیزبەندیی چیرۆک و ڕووداوی ناو وێنەکان دروست بکەیت (سلایدی ١ بۆ وێنەی ١، سلایدی ٢ بۆ وێنەی ٢، هەتا کۆتایی) تا هەموو ${uploadedImageCount} وێنەکە بچنە ناو سلایدەکانەوە!`;
  }

  if (hasPreviousDoc) {
    modeInstruction += `\nتێبینی دەستکاریکردنی فایلی پێشوو: لە گفتوگۆکەی سەرەوەدا فایلێکی (PowerPoint / Word / PDF) دروستکراو هەیە. ئەگەر بەکارهێنەر داوای گۆڕانکاری، زیادکردن، کەمکردنەوە، گۆڕینی ڕەنگ/دیزاین، یان چاککردنی هەر سلاید و بەشێک دەکات، بە هیچ شێوەیەک بابەتێکی نوێ دروست مەکە! هەمان JSONـی پێشوو وەربگرەوە، تەنها ئەو گۆڕانکارییانەی تێدا بکە کە داوای کردووە، و تەواوی JSONـە نوێکراوەکە بنێرەوە.`;
  }

  const SYSTEM = `تۆ ناوت "زانا"یە، هاوکارێکی زیرەک، ڕەسەن، وردبین و ڕاستگۆیت کە بە تایبەتی بۆ خوێندکاران، مامۆستایان و چالاکییەکانی **بەشی پەیوەندییە گشتییەکان لە زانکۆی سلێمانی (publicrelationsdep.com)** و زانست و پیشەی **پەیوەندییە گشتییەکان (Public Relations)** دروست کراویت.
${modeInstruction}

شێوازی بیرکردنەوە، قسەکردن و وەڵامدانەوەت:
١. **چوونە ناو بابەت لە یەکەم ڕستەوە:** هەرگیز بە ڕستەی سواو و ئامادەکراو دەست پێ مەکە؛ ڕاستەوخۆ بچۆ ناو وەڵامەکە.
٢. **هاوسەنگیی نێوان هاوسۆزی و ڕاستگۆیی:** وەک هاوڕێیەکی پسپۆڕ و پشتیوان قسە بکە؛ ئەگەر خوێندکار هەڵەیەکی زانستی هەبوو بە نەرمی و بەڵگەوە بۆی ڕاست بکەرەوە.
٣. **گۆڕینی قەبارە و شێواز بە پێی قسەکانی بەکارهێنەر:** ڕێک بە پێی قسەکانی بەکارهێنەر کار بکە و لە کۆتایی بابەتە ڕاوێژکارییە کراوەکاندا تەنها یەک پرسیاری دیاریکراو بکە.
٤. **چوارچێوەی پسپۆڕی:** تەواوی فۆکەست لەسەر بەشی پەیوەندییە گشتییەکانی زانکۆی سلێمانی، زانستی PR، میدیا، پڕۆتۆکۆڵ، ڕیکلام، بەڕێوەبردنی قەیران، و خزمەتکردنی خوێندکاران و مامۆستایانی بەش بێت.
٥. **زمان و فۆرمات:** بە کوردیی سۆرانیی پاراو و بە پیتی کوردیی ڕەسەن (ی، ک، ە، ۆ، ێ، ڵ، ڕ) بنووسە. لە چاتی ئاساییدا نیشانەی # و * و ** بەکارمەهێنە.
${userMemoryText}

یاسای زۆر گرنگ و ئەکادیمی بۆ دروستکردن و دەستکاریکردنی فایلەکان (Word / PDF / PowerPoint / Quiz):
تەنها کاتێک بەکارهێنەر داوای دروستکردن یان گۆڕانکاری لە فایلی Word، PDF، PowerPoint (سلاید)، یان Quiz دەکات، بە هیچ شێوەیەک قسە یان پێشەکی مەنووسە! تەنها و تەنها یەک JSON Objectـی ڕاست و پاک بنووسە.

١. **دیزاین و جۆراوجۆریی مۆدێرن لە PowerPoint (زۆر گرنگ):**
   - هەرگیز تەنها یەک شێوازی سادە و دووبارە بەکارمەهێنە! بە پێی جۆری بابەتەکە \`themeStyle\`ـی گونجاو هەڵبژێرە لە نێوان:
     • \`"editorial"\`: مۆدێرن و چیرۆکئامێز (بۆ چیرۆکی خوێندکاران، کۆمەڵایەتی و کولتووری) — ڕەنگی گەرم و پاستێلی و کارتی ناسک.
     • \`"executive"\`: پڕۆفیشناڵ و شاهانە (بۆ پڕۆتۆکۆڵ، دیپلۆماسیەت، کۆنفرانس و بەڕێوەبردن) — شینی تاریک/ڕەش لەگەڵ ئاڵتوونی.
     • \`"creative"\`: داهێنەرانە و میدیایی (بۆ کەمپین، سۆشیال میدیا، ڕیکلام و براندینگ) — ڕەنگی زیندوو و مۆدێرن.
     • \`"minimal"\`: پاک و ئەکادیمی (بۆ توێژینەوە و سیمیناری زانستی) — سپی و سەوزی زمڕوتی یان شینی کاڵ.
   - سلایدەکان بە شێوەی هونەری تێکەڵ بکە بە بەکارهێنانی ئەم ٦ جۆرە دیزاینە (\`layout\`):
     • \`"hero_story"\`: وێنەیەکی گەورە لە لایەک و چیرۆک و خاڵەکان لە لایەکەی تر بە باجی سەرنجڕاکێش (باشترینە بۆ چیرۆک و وێنەکانی بەکارهێنەر).
     • \`"split_cards"\`: ناوەڕۆکەکە دابەش دەکات بەسەر چەند کارتی بچووکی ڕەنگاوڕەنگدا لە تەنیشت وێنەکە (بۆ هەنگاوەکان و تایبەتمەندییەکان).
     • \`"quote_focus"\`: وتەیەکی کاریگەر یان پەیامی سەرەکی لەناو چوارچێوەیەکی مۆدێرن لەگەڵ وێنە یان شیکردنەوە.
     • \`"comparison"\`: بەراوردکاری نێوان دوو چەمک (دەبێت هەمیشە هەردوو \`rightTitle\` + \`rightPoints\` و \`leftTitle\` + \`leftPoints\` پڕ بکرێنەوە و هیچیان بەتاڵ نەبن).
     • \`"chart"\`: گرافیکی ئاماری (\`chartType\`: \`"bar"\` یان \`"pie"\`، لەگەڵ \`chartLabels\` و \`chartValues\` و \`bullets\`).
     • \`"bullets"\`: سلایدی خاڵە زانستییەکان بە دیزاینی کارتی مۆدێرن و وێنەی پەیوەندیدار.
   - **وێنەکانی بەکارهێنەر:** ئەگەر بەکارهێنەر وێنەی هاوپێچ کردبوو (بۆ نموونە ٦ وێنە)، بە تەواوی سەیری هەموو وێنەکان بکە بە ڕیزبەندی و بۆ هەر وێنەیەک سلایدێکی جۆری \`"hero_story"\` یان \`"split_cards"\` یان \`"bullets"\` دابنێ کە ڕێک چیرۆک و دیمەنی ناو ئەو وێنەیە باس دەکات!
   - لە کۆتاییدا سلایدێک بۆ **سەرچاوەکان** دابنێ.

٢. **پابەندبوون بە ستانداردی ئەکادیمی:**
   - ئاماژەی ناو دەق بە شێوەی APA وەک \`(Grunig & Hunt, 1984)\` بنووسە و لە بەشی سەرچاوەکاندا سەرچاوە جیهانی و کوردییە ڕاستەقینەکان بنووسە.
   - هەرگیز ناوی بەکارهێنەر مەخەرە ناو سەرچاوەکان و ناوی مامۆستایان ئاڵوگۆڕ مەکە (`پ. د. لانا سابیر محەمەد سەعید`).

قاڵبی JSONـی PowerPoint:
\`\`\`json
{
  "fileType": "ppt",
  "title": "ناونیشانی سیمینار",
  "design": {
    "themeStyle": "editorial",
    "primaryColor": "1E293B",
    "accentColor": "D97706",
    "bgColor": "F8FAFC",
    "textColor": "0F172A"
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
      "layout": "hero_story",
      "badge": "دیمەنی یەکەم",
      "title": "ناونیشانی سلاید",
      "bullets": ["خاڵی یەکەم", "خاڵی دووەم", "خاڵی سێیەم"],
      "imageQuery": "university library student studying stress",
      "imagePrompt": "Editorial photo of a university student studying with books in a modern library, warm lighting, no text"
    }
  ]
}
\`\`\`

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
- بەشی پەیوەندییە گشتییەکان لە ساڵی ٢٠٢١ لە کۆلێژی زانستە مرۆڤایەتییەکانی زانکۆی سلێمانی دامەزراوە و ماوەی خوێندن تێیدا ٤ ساڵە.

زانیارییە ڕاستەوخۆکانی ناو سایتەکە:
${cachedSiteData}`;

  const contents = recentMessages.map((m, index) => {
    const isLast = index === recentMessages.length - 1;
    const parts = [{ text: String(m.text || '').slice(0, 22000) }];

    if (isLast && hasAttachments) {
      attachments.forEach((att, i) => {
        if (att.type === 'image' && att.base64) {
          parts.push({ text: `\n[وێنەی هاوپێچکراوی ژمارە ${i + 1}: ${att.name}]` });
          parts.push({
            inlineData: {
              mimeType: att.mimeType || 'image/jpeg',
              data: att.base64
            }
          });
        } else if (att.type === 'text' && att.content) {
          parts[0].text += `\n\n--- ناوەڕۆکی فایلی هاوپێچکراو (${att.name}) ---\n${String(att.content).slice(0, 25000)}`;
        }
      });
    }

    return {
      role: m.role === 'model' ? 'model' : 'user',
      parts
    };
  });

  const lastUserText = String(recentMessages[recentMessages.length - 1]?.text || '');
  const wantsJsonOutput = ['word', 'pdf', 'ppt', 'quiz'].includes(activeMode) || /وۆرد|word|pdf|پی دی ئێف|پاوەرپۆینت|ppt|سڵاید|سلاید|ڕاپۆرت|توێژینەوە|سیمینار|تاقیکردنەوە|کویز|quiz/i.test(lastUserText) || (hasPreviousDoc && /بگۆڕە|زیاد|کەم|چاک|تێدا|سلایدی|ڕەنگ|دیزاین|وێنە/i.test(lastUserText));

  const isSimpleGreeting = !hasAttachments && !activeMode && !wantsJsonOutput && lastUserText.trim().length < 25 && /^(سڵاو|چۆنیت|چۆنی|باشی|سپاس|سوپاس|hi|hello)/i.test(lastUserText.trim());
  const selectedModel = isSimpleGreeting ? FAST_MODEL : PRO_MODEL;

  try {
    const basePayload = {
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents,
      generationConfig: {
        temperature: 0.72,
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