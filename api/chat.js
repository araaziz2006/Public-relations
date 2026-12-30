const SITE_PAGES = [
  'https://publicrelationsdep.com/staff.html',
  'https://publicrelationsdep.com',
  'https://publicrelationsdep.com/about.html',
  'https://publicrelationsdep.com/activities.html'
];

const PRO_MODEL = 'gemini-3.5-pro';
const FAST_MODEL = 'gemini-3.5-flash-lite';

let cachedSiteData = '';
let lastFetchTime = 0;

async function ensureSiteContent() {
  const ONE_HOUR = 60 * 60 * 1000;
  if (cachedSiteData && (Date.now() - lastFetchTime < ONE_HOUR)) return cachedSiteData;

  const results = await Promise.all(SITE_PAGES.map(async (url) => {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; PRBot/1.0)' },
        signal: AbortSignal.timeout(5000)
      });
      if (response.ok) {
        const html = await response.text();
        const cleanText = html
          .replace(/<script[\s\S]*?<\/script>/gi, '')
          .replace(/<style[\s\S]*?<\/style>/gi, '')
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        return `\n--- زانیاری لە ${url} ---\n${cleanText.slice(0, 7000)}\n`;
      }
    } catch (err) {}
    return '';
  }));

  const joined = results.join('');
  if (joined) {
    cachedSiteData = joined;
    lastFetchTime = Date.now();
  }
  return cachedSiteData;
}

async function searchRealImageBase64(query) {
  try {
    const searchUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query + ' filetype:bitmap')}&gsrnamespace=6&gsrlimit=5&prop=imageinfo&iiprop=url&iiurlwidth=800&format=json&origin=*`;
    const res = await fetch(searchUrl, {
      headers: { 'User-Agent': 'ZanaPRBot/1.0 (https://publicrelationsdep.com)' },
      signal: AbortSignal.timeout(5000)
    });
    if (!res.ok) return null;
    const data = await res.json();
    const pages = Object.values(data.query?.pages || {});
    for (const p of pages) {
      const thumbUrl = p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url;
      if (thumbUrl && /\.(jpg|jpeg|png)$/i.test(thumbUrl)) {
        const imgRes = await fetch(thumbUrl, { signal: AbortSignal.timeout(5000) });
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

const handler = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'GEMINI_API_KEY لە Vercel دانەنراوە' });

  const body = req.body || {};
  const { messages = [], action = 'chat', activeMode = '', prompt = '', searchQuery = '', userProfile = null, attachments = [], audio = null } = body;

  if (action === 'transcribe' && audio && audio.base64) {
    try {
      const trRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${FAST_MODEL}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: "گۆڕینی ئەم دەنگە بۆ دەقی نووسراو بە زمانی کوردیی سۆرانیی پاک. تەنها دەقی قسەکان بنووسە:" },
              { inlineData: { mimeType: audio.mimeType || 'audio/webm', data: audio.base64 } }
            ]
          }]
        })
      });
      const trData = await trRes.json();
      return res.status(200).json({ text: trData.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '' });
    } catch (e) {
      return res.status(500).json({ error: 'هەڵە لە خوێندنەوەی دەنگ: ' + e.message });
    }
  }

  if (action === 'slide_image') {
    try {
      if (searchQuery) {
        const realImg = await searchRealImageBase64(searchQuery);
        if (realImg) return res.status(200).json({ image: realImg, source: 'web' });
      }
      const visualPrompt = prompt || searchQuery || 'Modern corporate communication concept, editorial photography, no text';
      let finalBase64 = null;

      try {
        const imagenRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({ instances: [{ prompt: visualPrompt }], parameters: { sampleCount: 1, aspectRatio: '4:3' } })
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
            body: JSON.stringify({ contents: [{ parts: [{ text: visualPrompt }] }], generationConfig: { responseModalities: ['IMAGE'] } })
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
        const fallbackUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(visualPrompt)}?width=800&height=600&seed=${seed}&nologo=true&model=flux`;
        const fbRes = await fetch(fallbackUrl, { signal: AbortSignal.timeout(7000) });
        if (fbRes.ok) {
          const ab = await fbRes.arrayBuffer();
          if (ab.byteLength > 10000) finalBase64 = Buffer.from(ab).toString('base64');
        }
      }

      if (finalBase64) return res.status(200).json({ image: `data:image/jpeg;base64,${finalBase64}`, source: 'ai' });
      return res.status(404).json({ error: 'وێنە نەدۆزرایەوە' });
    } catch (e) {
      return res.status(500).json({ error: e.message });
    }
  }

  const hasAttachments = Array.isArray(attachments) && attachments.length > 0;
  const uploadedImageCount = hasAttachments ? attachments.filter(a => a.type === 'image').length : 0;
  const isDocOrQuizRequest = ['word', 'pdf', 'ppt', 'quiz'].includes(activeMode) || /وۆرد|word|pdf|پی دی ئێف|پاوەرپۆینت|ppt|سڵاید|سلاید|ڕاپۆرت|توێژینەوە|سیمینار|تاقیکردنەوە|کویز|quiz/i.test(prompt);

  if (!hasAttachments && !isDocOrQuizRequest && (action === 'image' || activeMode === 'image')) {
    try {
      const prepRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${FAST_MODEL}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Analyze this image request: "${prompt}". Return ONLY a valid JSON object with two fields: "visualPrompt" (detailed English image prompt without any text inside the image) and "kurdishText" (exact text requested to put on the image or "").`
            }]
          }]
        })
      });

      const prepData = await prepRes.json();
      const rawJson = prepData.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      let visualPrompt = prompt;
      let kurdishText = '';

      try {
        const cleaned = rawJson.replace(/\x60\x60\x60json/g, '').replace(/\x60\x60\x60/g, '').trim();
        const parsed = JSON.parse(cleaned);
        if (parsed.visualPrompt) visualPrompt = parsed.visualPrompt;
        if (parsed.kurdishText) kurdishText = parsed.kurdishText;
      } catch (e) {}

      let finalBase64 = null;

      try {
        const imagenRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body: JSON.stringify({ instances: [{ prompt: visualPrompt }], parameters: { sampleCount: 1, aspectRatio: '1:1' } })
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
            body: JSON.stringify({ contents: [{ parts: [{ text: visualPrompt }] }], generationConfig: { responseModalities: ['IMAGE'] } })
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
          if (ab.byteLength > 15000) finalBase64 = Buffer.from(ab).toString('base64');
        }
      }

      if (!finalBase64) return res.status(502).json({ error: 'سێرڤەری وێنە لەم چرکەیەدا سەرقاڵە، تکایە دووبارە هەوڵ بدەرەوە.' });
      return res.status(200).json({ image: `data:image/jpeg;base64,${finalBase64}`, overlayText: kurdishText });
    } catch (e) {
      return res.status(500).json({ error: 'هەڵە لە دروستکردنی وێنە: ' + e.message });
    }
  }

  const recentMessages = Array.isArray(messages) ? messages.slice(-12) : [];
  if (!recentMessages.length) return res.status(400).json({ error: 'پەیامەکە بەتاڵە' });

  const siteData = await ensureSiteContent();

  let userMemoryText = '';
  if (userProfile && (userProfile.name || userProfile.info)) {
    userMemoryText = `\nزانیاریی بەکارهێنەر:\n- ناو: ${userProfile.name || ''}\n- قۆناغ/بەش: ${userProfile.info || ''}\nیاسای قەدەغە: ناوی ئەم بەکارهێنەرە (${userProfile.name}) تەنها دەکرێت لە خانەی "student"ـی بەرگی فایل دابنرێت؛ بە هیچ شێوەیەک ناوی مەخەرە ناو لیستی سەرچاوەکان!`;
  }

  const hasPreviousDoc = recentMessages.slice(0, -1).some(m => m.role === 'model' && String(m.text || '').includes('"fileType"'));

  let modeInstruction = '';
  if (activeMode === 'ppt') modeInstruction = '\nدۆخی چالاککراو: PowerPoint (سلاید). داواکارییەکە بکە بە JSONـی PowerPoint ("fileType": "ppt").';
  else if (activeMode === 'word') modeInstruction = '\nدۆخی چالاککراو: Word (.docx). داواکارییەکە بکە بە JSONـی Word ("fileType": "word").';
  else if (activeMode === 'pdf') modeInstruction = '\nدۆخی چالاککراو: PDF (.pdf). داواکارییەکە بکە بە JSONـی PDF ("fileType": "pdf").';
  else if (activeMode === 'quiz') modeInstruction = '\nدۆخی چالاککراو: Quiz. تاقیکردنەوەی کارلێککار دروست بکە بە JSONـی Quiz ("fileType": "quiz").';
  else if (activeMode === 'crisis') modeInstruction = '\nدۆخی چالاککراو: ڕاهێنانی بەڕێوەبردنی قەیران (PR Crisis Simulator). سیناریۆیەکی قەیرانی PRـی ڕاستەقینە و زانستی دەستپێبکە و بژاردەی بدەرێ.';

  if (uploadedImageCount > 0) {
    modeInstruction += `\nبەکارهێنەر ${uploadedImageCount} وێنەی هاوپێچ کردووە! ئەگەر داوای سیمیناری PowerPointـی کرد، دەبێت بەلایەنی کەم ${uploadedImageCount} سلایدی وێنەدار بە ڕیزبەندیی چیرۆک و ڕووداوی ناو وێنەکان دروست بکەیت تا هەموو ${uploadedImageCount} وێنەکە بچنە ناو سلایدەکانەوە!`;
  }

  if (hasPreviousDoc) {
    modeInstruction += `\nلە گفتوگۆکەی سەرەوەدا فایلێکی دروستکراو هەیە. تەنها ئەگەر بەکارهێنەر داوای دەستکاری، درێژکردنەوە، یان گۆڕینی ناوەڕۆک/سلاید/لاپەڕەی فایلەکەی کرد، هەمان JSONـی پێشوو وەربگرەوە و گۆڕانکارییەکانی تێدا بکە؛ بەڵام ئەگەر پرسیارێکی ئاسایی کرد، وەک چاتێکی ئاسایی وەڵامی بدەرەوە.`;
  }

  const SYSTEM = `تۆ ناوت "زانا"یە، هاوکارێکی زیرەک، ڕەسەن و وردبینیت کە بە تایبەتی بۆ خوێندکاران و مامۆستایانی بەشی پەیوەندییە گشتییەکان لە زانکۆی سلێمانی (publicrelationsdep.com) و زانستی پەیوەندییە گشتییەکان (Public Relations) دروست کراویت.
${modeInstruction}

شێوازی وەڵامدانەوە:
١. ڕاستەوخۆ بچۆ ناو بابەتەکە بەبێ پێشەکیی ڕۆبۆتی، بە ڕۆحی میواندۆستی و ڕێزی کوردەواری.
٢. بە زمانی کوردیی سۆرانیی پاراو و پیتی کوردیی ڕەسەن (ی، ک، ە، ۆ، ێ، ڵ، ڕ) بنووسە و لە چاتی ئاساییدا نیشانەی # و * و ** بەکارمەهێنە.
٣. تەواوی فۆکەست لەسەر بەشی پەیوەندییە گشتییەکانی زانکۆی سلێمانی، زانستی PR، میدیا، پڕۆتۆکۆڵ، ڕیکلام و بەڕێوەبردنی قەیران بێت.
٤. بۆ نموونەکان و کەیس ستادییەکان، باشترین و ڕاستەقینەترین نموونەی زانستیی جیهانی بهێنەرەوە کە داتا و سەرچاوەی تەواوی لەسەر بێت؛ تەنها کاتێک خوێندکار خۆی داوای نموونەی کوردستان یان سلێمانی کرد ئەو کات باسی بکە.
٥. کاتێک خوێندکار داوای سلۆگان، پەیامی کەمپین، یان پەیامی سۆزداری دەکات، دەتوانیت پێشنیاری بەکارهێنانی پەندێکی پێشینان یان دێڕێک شیعری کلاسیکی کوردیی گونجاو (وەک نالی، مەحوی، پیرەمێرد، کەمەندی) بکەیت.
${userMemoryText}

یاسای زۆر گرنگ و ئەکادیمی بۆ دروستکردنی فایلەکان (Word / PDF / PowerPoint / Quiz):
تەنها کاتێک داوای فایل یان Quiz کرا، هیچ قسە و پێشەکییەک مەنووسە! تەنها یەک JSON Objectـی پاک بنووسە (ژمارەکانی ناو JSON هەمیشە بە ئینگلیزی 0-9 بنووسە نەک کوردی):

١. **ڕێزگرتن لە ناوی خوێندکاران (گرووپ):**
   - ئەگەر بەکارهێنەر ناوی چەند خوێندکارێکی (گرووپێک) نووسی، دەبێت هەموو ناوەکان وەک خۆیان لە خانەی "student"ـدا بنووسیت و هیچ ناوێک لانەبەیت!

٢. **ناوی مامۆستای وانە / سەرپەرشتیار (supervisor):**
   - سەیری بەشی زانیارییەکانی ستاف (staff.html) لە خوارەوە بکە؛ ئەگەر ناوی مامۆستای ئەو وانە دیاریکراوە تێدابوو، ناوی ڕاستەقینەی ئەو مامۆستایە بنووسە.
   - ئەگەر بەکارهێنەر ناوی سەرپەرشتیاری نەنووسیبوو و لە لیستەکەدا ناوی مامۆستای ئەو وانەیەت نەدۆزییەوە، خانەی "supervisor" بە بەتاڵی ("") بهێڵەرەوە! بە هیچ شێوەیەک ناوی سەرۆکی بەش (پ. د. لانا سابیر) مەخەرە جێگەی مامۆستای وانەکان!

٣. **قەدەغەکردنی ناوی زانا لە ناو فایلەکاندا:**
   - لە کۆتایی هیچ سیمینار و ڕاپۆرتێکدا هەرگیز مەنووسە «دروستکراوە لەلایەن زانا AI» یان ناوی زیرەکی دەستکرد.

٤. **ستانداردی سەرچاوەکان (References) بە شێوەی APA:**
   - تەنها سەرچاوە زانستییە ڕاستەقینە و ناسراوەکانی بواری PR و فۆتۆگرافی و میدیا بنووسە و لە سەرەتای هەر سەرچاوەیەکدا ژمارەی ڕیزبەندی (1., 2., 3.) دابنێ.
   - ئەگەر بەکارهێنەر ژمارەیەکی دیاریکراوی کەم لە سلایدەکانی داوا کرد (بۆ نموونە ٢ یان ٣ سلاید)، سلایدی سەرچاوەکان زیاد مەکە تا ژمارەی سلایدەکان ڕێک وەک داواکارییەکەی بێت. بەڵام بۆ سیمیناری ٤ سلاید و زیاتر، سلایدی "سەرچاوەکان" لە کۆتاییدا دابنێ.

٥. **قەبارە و ژمارەی وشە و لاپەڕە:**
   - ئەگەر ژمارەی وشە یان لاپەڕە دیاری کرا، دابەشی بکە بەسەر ٨ بۆ ١٢ بەشدا و لە هەر بەشێکدا ٣ بۆ ٤ پاراگرافی درێژ بنووسە تا بە تەواوی پڕ ببێتەوە.

٦. **یاسای پاوەرپۆینت (PowerPoint) — زۆر گرنگ:**
   - **بەرگی جیاواز (includeCover):** ئەگەر بەکارهێنەر دەقی ئامادەکراوی خۆی پێ دایت یان وتی «بیکە بە ٢ سلاید» (یان هەر ژمارەیەکی دیاریکراوی کەم کە ٢ بۆ ٣ سلاید بێت)، ئەوا "includeCover": false دابنێ تا سلایدێکی بەرگی زیادە نەخرێتە سەری و ڕێک ژمارەی سلایدە داواکراوەکانی بۆ دروست بکات! بۆ سیمیناری درێژ (٤ سلاید و زیاتر) "includeCover": true دابنێ.
   - **تەواوی خاڵەکان بپارێزە:** هەموو خاڵە جیاوازەکان وەک خۆیان و بە جیا لەناو ئارێی bulletsـدا بنووسە و چەند خاڵێک مەخزێنە ناو یەک ڕستەی درێژەوە!
   - **وێنە لە هەموو سلایدەکاندا:** مەرجە هەموو سلایدەکانی ناوەڕۆک (جگە لە سلایدی سەرچاوەکان) وێنەیان تێدابێت! بۆ هەر سلایدێک imageQuery و imagePromptـی ئینگلیزیی تایبەت بە ناوەڕۆکی ئەو سلایدە بنووسە.
   - **چارت و جیاوازی تەنها بە پێی پێویست:** مەرج نییە چارت ("chart") یان بەراوردکاری ("comparison") دابنێیت مەگەر بابەتەکە پێویستی بێت یان بەکارهێنەر داوای بکات!

قاڵبی JSONـی PowerPoint:
{"fileType":"ppt","includeCover":true,"title":"ناونیشان","design":{"primaryColor":"1E293B","accentColor":"D97706","bgColor":"F8FAFC","textColor":"0F172A"},"cover":{"university":"زانکۆی سلێمانی","department":"بەشی پەیوەندییە گشتییەکان","subject":"","student":"","supervisor":""},"slides":[{"layout":"hero_story","badge":"بەشی یەکەم","title":"ناونیشانی سلاید","bullets":["خاڵی ١","خاڵی ٢"],"imageQuery":"public relations photography","imagePrompt":"Modern PR photography, no text"}]}

قاڵبی JSONـی Word و PDF:
{"fileType":"pdf","title":"ناونیشان","design":{"primaryColor":"1E3A8A","accentColor":"D97706","bgColor":"F8FAFC","textColor":"1E293B","coverStyle":"modern"},"cover":{"university":"زانکۆی سلێمانی","department":"بەشی پەیوەندییە گشتییەکان","subject":"","student":"","supervisor":"","year":"٢٠٢٦"},"sections":[{"heading":"پێشەکی","content":"..."},{"heading":"سەرچاوەکان","content":"1. ..."}]}

قاڵبی JSONـی Quiz:
{"fileType":"quiz","title":"ناونیشان","questions":[{"q":"پرسیار؟","options":["أ","ب","ج","د"],"answerIndex":0,"explanation":"ڕوونکردنەوە"}]}

زانیاری بنەڕەتی (تەنها کاتێک پرسیار کرا کێ دروستی کردوویت بەکاری بهێنە):
- دروستکەری سایتی بەشی پەیوەندییە گشتییەکان و زانا: ئارا عەزیز، خوێندکاری قۆناغی دووەم لە بەشی پەیوەندییە گشتییەکان لە زانکۆی سلێمانی.
- سەرۆکی بەش: پ. د. لانا سابیر محەمەد سەعید.

زانیارییەکانی ناو سایت و ستافی بەش:
${siteData}`;

  const contents = recentMessages.map((m, index) => {
    const isLast = index === recentMessages.length - 1;
    const parts = [{ text: String(m.text || '').slice(0, 22000) }];

    if (isLast && hasAttachments) {
      attachments.forEach((att, i) => {
        if (att.type === 'image' && att.base64) {
          parts.push({ text: `\n[وێنەی ژمارە ${i + 1}: ${att.name}]` });
          parts.push({ inlineData: { mimeType: att.mimeType || 'image/jpeg', data: att.base64 } });
        } else if (att.type === 'text' && att.content) {
          parts[0].text += `\n\n--- فایلی هاوپێچکراو (${att.name}) ---\n${String(att.content).slice(0, 25000)}`;
        }
      });
    }
    return { role: m.role === 'model' ? 'model' : 'user', parts };
  });

  const lastUserText = String(recentMessages[recentMessages.length - 1]?.text || '');
  const wantsJsonOutput = ['word', 'pdf', 'ppt', 'quiz'].includes(activeMode) || /وۆرد|word|pdf|پی دی ئێف|پاوەرپۆینت|ppt|سڵاید|سلاید|ڕاپۆرت|توێژینەوە|سیمینار|تاقیکردنەوە|کویز|quiz/i.test(lastUserText) || (hasPreviousDoc && /سلایدی|بەشی|لاپەڕە|وشە|ڕەنگ|دیزاین|زیاد بکە|کەم بکەرەوە|درێژ/i.test(lastUserText));
  const isSimpleGreeting = !hasAttachments && !activeMode && !wantsJsonOutput && lastUserText.trim().length < 25 && /^(سڵاو|چۆنیت|چۆنی|باشی|سپاس|سوپاس|hi|hello|slaw)/i.test(lastUserText.trim());
  const selectedModel = isSimpleGreeting ? FAST_MODEL : PRO_MODEL;

  try {
    const basePayload = {
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents,
      generationConfig: {
        temperature: 0.72,
        maxOutputTokens: 32768,
        ...(wantsJsonOutput ? { responseMimeType: 'application/json' } : {})
      }
    };

    const requestPayload = !wantsJsonOutput ? { ...basePayload, tools: [{ googleSearch: {} }] } : basePayload;

    let r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:streamGenerateContent?alt=sse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify(requestPayload)
    });

    if (!r.ok) {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${FAST_MODEL}:streamGenerateContent?alt=sse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(basePayload)
      });
    }

    if (!r.ok) {
      const errData = await r.json().catch(() => ({}));
      return res.status(r.status).json({ error: errData.error?.message || `Google API Error ${r.status}` });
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
              if (part.text) res.write(`data: ${JSON.stringify({ text: part.text })}\n\n`);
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
          if (part.text) res.write(`data: ${JSON.stringify({ text: part.text })}\n\n`);
        }
      } catch (e) {}
    }

    res.write('data: [DONE]\n\n');
    res.end();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

module.exports = handler;
module.exports.config = { runtime: 'nodejs', maxDuration: 60 };