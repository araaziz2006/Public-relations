<!DOCTYPE html>
<html lang="ckb" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, interactive-widget=resizes-content">
<title>زانا | یاریدەدەری بەشی پەیوەندییە گشتییەکان</title>
<link rel="manifest" href="manifest.json">
<meta name="theme-color" content="#181410">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="زانا AI">
<link rel="apple-touch-icon" href="IMG_5496.jpeg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;900&family=Noto+Kufi+Arabic:wght@400;500;600;700;900&display=swap" rel="stylesheet">
<script src="https://unpkg.com/docx@8.5.0/build/index.umd.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"></script>
<style>
:root{--red:#A82823;--black:#181410;--green:#1C6B45;--gold:#B8892B;--paper:#F6F1E6;--paper-2:#EFE7D6;--ink:#2A241C;--ink-soft:#5C5346;--line:rgba(24,20,16,0.14);}
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}
html,body{height:100%;width:100%;overflow:hidden;background:var(--paper);}
body{display:flex;flex-direction:column;max-width:900px;margin:0 auto;color:var(--ink);font-family:'Noto Kufi Arabic','Inter',sans-serif;line-height:1.8;position:fixed;inset:0;padding-top:env(safe-area-inset-top,0px);border-left:1px solid var(--line);border-right:1px solid var(--line);}
header{background:var(--paper);padding:10px 12px;border-bottom:2px solid var(--gold);display:flex;justify-content:space-between;align-items:center;gap:6px;flex-shrink:0;}
.brand{display:flex;align-items:center;gap:8px;min-width:0;}
.dept-logo{width:34px;height:34px;border-radius:50%;object-fit:cover;border:1.5px solid var(--red);background:#fff;flex-shrink:0;}
.header-title{font-weight:800;font-size:13.5px;color:var(--black);line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.header-sub{color:var(--red);font-weight:700;text-decoration:none;font-size:11px;}
.header-actions{display:flex;gap:5px;align-items:center;flex-shrink:0;}
.profile-btn,.menu-btn,.install-btn{padding:5px 9px;border-radius:6px;cursor:pointer;font-size:11.5px;font-weight:700;font-family:inherit;flex-shrink:0;}
.profile-btn{background:#fff;color:var(--black);border:1px solid var(--gold);max-width:115px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.install-btn{display:none;background:var(--green);color:#fff;border:none;font-size:11px;}
.menu-btn{background:var(--black);color:var(--paper);border:1px solid var(--black);}
#sidebar{position:fixed;top:0;right:0;bottom:0;width:290px;background:var(--paper-2);border-left:2px solid var(--gold);z-index:100;transform:translateX(100%);transition:transform .25s ease;display:flex;flex-direction:column;padding:14px;padding-top:calc(14px + env(safe-area-inset-top,0px));box-shadow:-6px 0 25px rgba(24,20,16,.18);}
#sidebar.open{transform:translateX(0);}
.sidebar-top{display:flex;gap:8px;margin-bottom:10px;}
.new-btn{flex:1;background:var(--black);color:var(--paper);border:none;padding:9px;border-radius:6px;font-weight:700;cursor:pointer;font-size:13px;font-family:inherit;}
.close-btn{background:var(--red);color:#fff;border:none;padding:8px 12px;border-radius:6px;cursor:pointer;font-weight:700;}
.sidebar-tabs{display:flex;gap:6px;margin-bottom:10px;background:#fff;padding:4px;border-radius:8px;border:1px solid var(--line);}
.stab{flex:1;padding:6px;border:none;border-radius:6px;background:transparent;font-family:inherit;font-size:12px;font-weight:700;color:var(--ink-soft);cursor:pointer;}
.stab.active{background:var(--red);color:#fff;}
#historyList,#archiveList{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:8px;}
#archiveList{display:none;}
.h-item,.arch-item{background:#fff;padding:9px 12px;border-radius:8px;font-size:12.5px;color:var(--ink);border:1px solid var(--line);}
.h-item{display:flex;justify-content:space-between;align-items:center;cursor:pointer;}
.h-item.active{border-color:var(--red);background:#fcf8ee;font-weight:700;}
.h-item span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:205px;}
.del-btn{background:none;border:none;color:var(--red);cursor:pointer;padding:2px 6px;font-size:14px;font-weight:700;}
.arch-item{border-color:var(--gold);display:flex;flex-direction:column;gap:6px;}
.arch-top{display:flex;justify-content:space-between;align-items:flex-start;gap:6px;}
.arch-title{font-size:12.5px;font-weight:800;color:var(--black);line-height:1.4;}
.arch-meta{font-size:10.5px;color:var(--ink-soft);}
.arch-open{width:100%;background:var(--green);color:#fff;border:none;border-radius:6px;padding:6px;font-family:inherit;font-size:11.5px;font-weight:700;cursor:pointer;}
#log{flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:12px;scroll-behavior:smooth;-webkit-overflow-scrolling:touch;}
.m{padding:12px 14px;border-radius:14px;max-width:92%;font-size:14.5px;white-space:pre-wrap;overflow-wrap:anywhere;unicode-bidi:plaintext;}
.m.card-host{white-space:normal;width:92%;}
.user{align-self:flex-start;background:var(--red);color:#fff;border-bottom-right-radius:3px;}
.model{align-self:flex-end;background:#fff;color:var(--ink);border:1px solid var(--line);border-right:3px solid var(--green);border-bottom-left-radius:3px;}
.msg-bar{display:flex;gap:8px;margin-top:8px;padding-top:6px;border-top:1px dashed var(--line);}
.msg-copy-btn{background:var(--paper);color:var(--black);border:1px solid var(--line);border-radius:6px;padding:3px 10px;font-size:11.5px;font-weight:700;cursor:pointer;font-family:inherit;}
.user-thumbs-grid{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;}
.user-thumb{width:85px;height:85px;object-fit:cover;border-radius:8px;border:1px solid rgba(255,255,255,.5);}
.user-file-badge{background:rgba(0,0,0,.2);padding:4px 10px;border-radius:6px;font-size:12px;margin-bottom:6px;display:inline-block;}
.quiz-card,.doc-card{background:var(--paper);border:1.5px solid var(--gold);border-radius:12px;padding:13px;width:100%;}
.quiz-header{display:flex;justify-content:space-between;align-items:center;border-bottom:1.5px solid var(--gold);padding-bottom:8px;margin-bottom:12px;}
.quiz-title{font-weight:900;font-size:15px;color:var(--red);}
.quiz-score{background:var(--black);color:#fff;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:700;}
.q-item{background:#fff;border:1px solid var(--line);border-radius:10px;padding:12px;margin-bottom:10px;}
.q-text{font-weight:800;font-size:14px;color:var(--black);margin-bottom:8px;}
.q-opts{display:flex;flex-direction:column;gap:6px;}
.q-opt{text-align:right;background:var(--paper);border:1px solid var(--line);border-radius:8px;padding:8px 12px;font-family:inherit;font-size:13px;color:var(--ink);cursor:pointer;font-weight:600;}
.q-opt.correct{background:#d4edda;border-color:var(--green);color:#155724;font-weight:800;}
.q-opt.wrong{background:#f8d7da;border-color:var(--red);color:#721c24;}
.q-exp{display:none;margin-top:8px;font-size:12px;color:var(--ink-soft);background:#fcf8ee;padding:6px 10px;border-radius:6px;border-right:3px solid var(--gold);}
.q-exp.show{display:block;}
.doc-header{display:flex;align-items:center;gap:10px;margin-bottom:10px;}
.doc-icon{width:40px;height:40px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:900;color:#fff;flex-shrink:0;}
.doc-icon.word{background:#185ABD;}.doc-icon.ppt{background:#C43E1C;}.doc-icon.pdf{background:#B30B00;}
.doc-title{font-weight:800;font-size:14px;color:var(--black);line-height:1.4;}
.doc-sub{font-size:11.5px;color:var(--ink-soft);}
.doc-actions{display:flex;gap:6px;flex-wrap:wrap;}
.btn-open-app{flex:1;min-width:140px;padding:9px 10px;border-radius:8px;border:none;font-family:inherit;font-size:12px;font-weight:700;cursor:pointer;color:#fff;display:flex;align-items:center;justify-content:center;gap:5px;}
.btn-open-app:disabled{opacity:.65;cursor:wait;}
.btn-open-app.word{background:#185ABD;}.btn-open-app.ppt{background:#C43E1C;}.btn-open-app.pdf{background:#B30B00;}
.btn-preview,.btn-copy{padding:9px 11px;border-radius:8px;border:1px solid var(--black);background:#fff;color:var(--black);font-family:inherit;font-size:12px;font-weight:700;cursor:pointer;}
.btn-copy{border-color:var(--green);color:var(--green);}
.preview-box{display:none;margin-top:10px;padding:12px;background:#fff;border-radius:8px;border:1px dashed var(--line);font-size:13.5px;max-height:280px;overflow-y:auto;color:var(--ink);line-height:1.85;}
.preview-box.open{display:block;}
.preview-box h4{color:var(--red);margin:10px 0 4px;font-size:14px;}
.preview-box ul{padding-right:18px;margin-bottom:8px;}
.img-wrap{display:flex;flex-direction:column;gap:8px;}
.m img.ai-out{max-width:100%;width:290px;border-radius:10px;display:block;border:1.5px solid var(--gold);}
.btn-save-img{background:var(--green);color:#fff;border:none;border-radius:8px;padding:9px 14px;font-family:inherit;font-size:12.5px;font-weight:700;cursor:pointer;width:100%;max-width:290px;}
#statusChipsBar{display:none;flex-wrap:wrap;gap:6px;align-items:center;padding:7px 12px 2px;background:var(--paper);}
#statusChipsBar.show{display:flex;}
.active-pill{display:inline-flex;align-items:center;gap:6px;background:#fff;border:1.5px solid var(--gold);color:var(--black);padding:3px 10px;border-radius:50px;font-size:11.5px;font-weight:800;}
.active-pill.file-pill{border-color:var(--green);color:var(--green);}
.active-pill button{background:none;border:none;color:var(--red);font-weight:900;font-size:13px;cursor:pointer;padding:0 2px;line-height:1;}
.bottom-dock{background:var(--paper);padding:6px 10px calc(6px + env(safe-area-inset-bottom,4px));flex-shrink:0;}
.composer-pill{display:flex;align-items:flex-end;gap:6px;background:#fff;border:1.5px solid var(--line);border-radius:26px;padding:5px 7px;box-shadow:0 2px 10px rgba(24,20,16,.06);}
.composer-pill:focus-within{border-color:var(--gold);}
.plus-btn,.mic-circle,button.send-circle{width:38px;height:38px;border-radius:50%;border:none;display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;}
.plus-btn{background:var(--paper-2);color:var(--black);font-size:22px;font-weight:700;}
.mic-circle{background:transparent;color:var(--ink);font-size:18px;}
.mic-circle.recording{background:var(--red);color:#fff;animation:pulse 1s infinite;}
@keyframes pulse{0%,100%{opacity:1;}50%{opacity:.5;}}
button.send-circle{background:var(--black);color:#fff;font-size:16px;font-weight:800;}
button.send-circle:disabled{opacity:.4;}
textarea{flex:1;min-width:0;background:transparent;color:var(--ink);border:none;padding:7px 4px;outline:none;font-family:inherit;font-size:15.5px;line-height:1.45;max-height:110px;resize:none;overflow-y:auto;}
.footer-note{text-align:center;color:var(--ink-soft);padding-top:4px;font-size:10px;}
.footer-note strong{color:var(--black);}
body.kb-open .footer-note{display:none;}
.sheet-backdrop{display:none;position:fixed;inset:0;background:rgba(24,20,16,.45);z-index:200;backdrop-filter:blur(2px);}
.sheet-backdrop.open{display:block;}
.tools-sheet{position:fixed;left:0;right:0;bottom:0;max-width:900px;margin:0 auto;background:#fff;border-top-left-radius:22px;border-top-right-radius:22px;border-top:2px solid var(--gold);z-index:201;padding:12px 16px calc(18px + env(safe-area-inset-bottom,10px));transform:translateY(100%);transition:transform .25s cubic-bezier(.2,.8,.2,1);box-shadow:0 -8px 30px rgba(0,0,0,.18);}
.tools-sheet.open{transform:translateY(0);}
.sheet-handle{width:40px;height:4px;background:var(--line);border-radius:4px;margin:0 auto 14px;}
.sheet-quick-row{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:14px;}
.quick-box{background:var(--paper);border:1px solid var(--line);border-radius:14px;padding:12px 8px;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;font-family:inherit;color:var(--black);}
.quick-box .qb-ico{font-size:22px;}.quick-box .qb-lbl{font-size:12px;font-weight:800;}
.sheet-list{display:flex;flex-direction:column;gap:4px;}
.sheet-item{display:flex;align-items:center;gap:12px;width:100%;background:transparent;border:none;border-radius:12px;padding:10px;text-align:right;cursor:pointer;font-family:inherit;}
.sheet-item:active{background:var(--paper);}
.si-icon{width:38px;height:38px;border-radius:10px;background:var(--paper);border:1px solid var(--line);display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0;}
.si-text{display:flex;flex-direction:column;}
.si-title{font-size:13.5px;font-weight:800;color:var(--black);line-height:1.3;}
.si-sub{font-size:11.5px;color:var(--ink-soft);line-height:1.3;}
</style>
</head>
<body>

<div id="sidebar">
  <div class="sidebar-top">
    <button class="new-btn" onclick="newChat()">+ گفتوگۆی نوێ</button>
    <button class="close-btn" onclick="toggleMenu()">✕</button>
  </div>
  <div class="sidebar-tabs">
    <button type="button" id="tabChats" class="stab active" onclick="switchSidebarTab('chats')">💬 چاتەکان</button>
    <button type="button" id="tabFiles" class="stab" onclick="switchSidebarTab('files')">📁 فایلەکانم (<span id="fileCount">0</span>)</button>
  </div>
  <div id="historyList"></div>
  <div id="archiveList"></div>
</div>

<div id="sheetBackdrop" class="sheet-backdrop" onclick="closeToolsSheet()"></div>
<div id="toolsSheet" class="tools-sheet">
  <div class="sheet-handle"></div>
  <div class="sheet-quick-row">
    <button type="button" class="quick-box" onclick="pickFile('photoInput')"><span class="qb-ico">🖼️</span><span class="qb-lbl">وێنەکان</span></button>
    <button type="button" class="quick-box" onclick="pickFile('cameraInput')"><span class="qb-ico">📷</span><span class="qb-lbl">کامێرا</span></button>
    <button type="button" class="quick-box" onclick="pickFile('docInput')"><span class="qb-ico">📎</span><span class="qb-lbl">فایل (PDF/Word)</span></button>
  </div>
  <div class="sheet-list">
    <button type="button" class="sheet-item" onclick="selectToolMode('image','🎨 دروستکردنی وێنە')"><div class="si-icon">🎨</div><div class="si-text"><span class="si-title">دروستکردنی وێنە و پۆستەر</span><span class="si-sub">بە وەسفی خۆت هەر وێنە و دیزاینێکت دەوێت دروستی بکە</span></div></button>
    <button type="button" class="sheet-item" onclick="selectToolMode('ppt','📊 سلاید و سیمینار (PPT)')"><div class="si-icon">📊</div><div class="si-text"><span class="si-title">دروستکردنی سلاید و سیمینار (PowerPoint)</span><span class="si-sub">سلایدی مۆدێرن بە دیزاینی جیاواز، چارت، وێنە و جووڵەوە</span></div></button>
    <button type="button" class="sheet-item" onclick="selectToolMode('word','📄 ڕاپۆرتی Word')"><div class="si-icon">📄</div><div class="si-text"><span class="si-title">نووسینی ڕاپۆرت و توێژینەوە (Word)</span><span class="si-sub">فایلی ئەکادیمی بە بەرگی فەرمی و سەرچاوەی APA</span></div></button>
    <button type="button" class="sheet-item" onclick="selectToolMode('pdf','📕 فایلی PDF')"><div class="si-icon">📕</div><div class="si-text"><span class="si-title">دروستکردنی فایلی PDF</span><span class="si-sub">دۆکیومێنتی ئامادە بۆ چاپ بە قیاسی A4</span></div></button>
    <button type="button" class="sheet-item" onclick="selectToolMode('quiz','📝 تاقیکردنەوە (Quiz)')"><div class="si-icon">📝</div><div class="si-text"><span class="si-title">تاقیکردنەوەی کارلێککار (Quiz)</span><span class="si-sub">هەڵسەنگاندنی خێرا بە پرسیار و نمرەدانان</span></div></button>
    <button type="button" class="sheet-item" onclick="selectToolMode('crisis','🎭 ڕاهێنانی قەیران (PR Simulator)')"><div class="si-icon">🎭</div><div class="si-text"><span class="si-title">ڕاهێنانی بەڕێوەبردنی قەیران (PR Simulator)</span><span class="si-sub">تاقیکردنەوەی بڕیاردان لە سیناریۆی قەیرانی ڕاستەقینەدا</span></div></button>
  </div>
</div>

<header>
  <div class="brand">
    <img src="IMG_5496.jpeg" alt="لۆگۆی بەش" class="dept-logo">
    <div>
      <div class="header-title">زانا • پەیوەندییە گشتییەکان</div>
      <a href="index.html" class="header-sub">⬅ گەڕانەوە بۆ سەرەکی</a>
    </div>
  </div>
  <div class="header-actions">
    <button id="profileBtn" class="profile-btn" onclick="editUserProfile()">👤 خۆت بناسێنە</button>
    <button id="installAppBtn" class="install-btn" onclick="installApp()">📲 ئەپپ</button>
    <button class="menu-btn" onclick="toggleMenu()">☰ مینیۆ</button>
  </div>
</header>

<div id="log" aria-live="polite" onclick="q.blur()"></div>

<div class="bottom-dock">
  <div id="statusChipsBar"></div>
  <input type="file" id="photoInput" accept="image/*" multiple style="display:none" onchange="handleFileSelect(event)">
  <input type="file" id="cameraInput" accept="image/*" capture="environment" style="display:none" onchange="handleFileSelect(event)">
  <input type="file" id="docInput" accept=".pdf,.docx,.txt,image/*" multiple style="display:none" onchange="handleFileSelect(event)">
  <form id="f" class="composer-pill">
    <button type="button" class="plus-btn" onclick="openToolsSheet()" title="ئامرازەکان">+</button>
    <textarea id="q" rows="1" placeholder="پرسیار لە زانا بکە..." maxlength="4000" enterkeyhint="send"></textarea>
    <button type="button" id="micBtn" class="mic-circle" onclick="toggleVoiceInput()" title="قسەکردن">🎙️</button>
    <button id="b" type="submit" class="send-circle" title="ناردن">⬆</button>
  </form>
  <div class="footer-note">پەرەپێدراوە لەلایەن <strong>ئارا عەزیز</strong> — خوێندکاری قۆناغی دووەم</div>
</div>

<script>
if (window.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

const norm = s => !s ? '' : String(s).replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/ھ/g,'ه').replace(/ة/g,'ە').replace(/([ئابپتجچحخدرڕزژسشعغفڤقکگلڵمنوۆهەیێ])ه(?=\s|[،.؟!:\)\]]|$)/g,'$1ە').replace(/\s+([،.؟!:])/g,'$1');

function sanitizeFileData(d) {
  if (!d || typeof d !== 'object') return d;
  if (d.title) d.title = norm(d.title);
  if (d.cover) Object.keys(d.cover).forEach(k => d.cover[k] = norm(d.cover[k]));
  (d.sections || []).forEach(s => { s.heading = norm(s.heading); s.content = norm(s.content); });
  (d.slides || []).forEach(sl => {
    sl.title = norm(sl.title);
    if (sl.badge) sl.badge = norm(sl.badge);
    if (sl.rightTitle) sl.rightTitle = norm(sl.rightTitle);
    if (sl.leftTitle) sl.leftTitle = norm(sl.leftTitle);
    ['bullets','rightPoints','leftPoints','chartLabels'].forEach(k => { if (Array.isArray(sl[k])) sl[k] = sl[k].map(norm); });
  });
  (d.questions || []).forEach(x => { x.q = norm(x.q); if (Array.isArray(x.options)) x.options = x.options.map(norm); if (x.explanation) x.explanation = norm(x.explanation); });
  return d;
}

let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredPrompt = e; installAppBtn.style.display = 'inline-block'; });
async function installApp() { if (!deferredPrompt) return; deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; installAppBtn.style.display = 'none'; }

let sessions = JSON.parse(localStorage.getItem('pr_chats') || '[]');
let savedArchive = JSON.parse(localStorage.getItem('pr_files_archive') || '[]');
let userProfile = JSON.parse(localStorage.getItem('pr_user_profile') || 'null');
let currentId = Date.now(), history = [], currentAttachments = [], selectedMode = '', selectedModeLabel = '', lastSessionImages = [];
const generatedFiles = {}, prebuiltFiles = {};

function openToolsSheet() { q.blur(); sheetBackdrop.classList.add('open'); toolsSheet.classList.add('open'); }
function closeToolsSheet() { sheetBackdrop.classList.remove('open'); toolsSheet.classList.remove('open'); }
function pickFile(id) { closeToolsSheet(); document.getElementById(id).click(); }
function selectToolMode(m, lbl) { closeToolsSheet(); selectedMode = m; selectedModeLabel = lbl; renderStatusChips(); q.focus(); }
function clearToolMode() { selectedMode = ''; selectedModeLabel = ''; renderStatusChips(); }

function renderStatusChips() {
  statusChipsBar.innerHTML = '';
  if (!selectedMode && !currentAttachments.length) { statusChipsBar.classList.remove('show'); return; }
  statusChipsBar.classList.add('show');
  if (selectedMode) statusChipsBar.innerHTML += `<span class="active-pill"><span>${selectedModeLabel}</span><button type="button" onclick="clearToolMode()">✕</button></span>`;
  if (currentAttachments.length) {
    const ic = currentAttachments.filter(a => a.type === 'image').length, dc = currentAttachments.filter(a => a.type === 'text').length;
    const txt = (ic && !dc) ? `🖼️ ${ic} وێنە` : (dc && !ic) ? `📎 ${dc} فایل` : `📎 ${currentAttachments.length} هاوپێچ`;
    statusChipsBar.innerHTML += `<span class="active-pill file-pill"><span>${txt}</span><button type="button" onclick="clearAttachment()">✕</button></span>`;
  }
}

function switchSidebarTab(tab) {
  const isChat = tab === 'chats';
  tabChats.classList.toggle('active', isChat); tabFiles.classList.toggle('active', !isChat);
  historyList.style.display = isChat ? 'flex' : 'none'; archiveList.style.display = isChat ? 'none' : 'flex';
  if (!isChat) renderArchive();
}

function saveToArchive(fd) {
  if (!fd || fd.fileType === 'quiz') return;
  const slim = JSON.parse(JSON.stringify(fd)); delete slim.userImages;
  savedArchive.unshift({ id: Date.now(), date: new Date().toLocaleDateString('ckb-IQ'), data: slim });
  if (savedArchive.length > 30) savedArchive.pop();
  try { localStorage.setItem('pr_files_archive', JSON.stringify(savedArchive)); } catch {}
  renderArchive();
}
function deleteArchiveItem(id) { savedArchive = savedArchive.filter(x => x.id !== id); localStorage.setItem('pr_files_archive', JSON.stringify(savedArchive)); renderArchive(); }
async function openArchivedFile(id, btn) {
  const item = savedArchive.find(x => x.id === id); if (!item) return;
  const old = btn.textContent; btn.textContent = '⏳ ئامادەکردن...'; btn.disabled = true;
  try { const ready = await prepareFileObject('arch_' + id, item.data); triggerNativeFileOpen(ready); } catch {}
  btn.textContent = old; btn.disabled = false;
}
function renderArchive() {
  fileCount.textContent = savedArchive.length;
  archiveList.innerHTML = savedArchive.length ? savedArchive.map(it => {
    const tl = it.data.fileType === 'word' ? 'Word (.docx)' : it.data.fileType === 'ppt' ? 'PowerPoint (.pptx)' : 'PDF (.pdf)';
    return `<div class="arch-item"><div class="arch-top"><div><div class="arch-title">${it.data.title}</div><div class="arch-meta">${tl} • ${it.date}</div></div><button class="del-btn" onclick="deleteArchiveItem(${it.id})">✕</button></div><button class="arch-open" onclick="openArchivedFile(${it.id}, this)">📂 کردنەوە / دابەزاندن</button></div>`;
  }).join('') : '<div style="text-align:center;color:var(--ink-soft);font-size:12px;padding:20px;">هێشتا هیچ فایلێکت دروست نەکردووە.</div>';
}

function updateProfileButton() { profileBtn.textContent = (userProfile && userProfile.name) ? `👤 ${userProfile.name}` : '👤 خۆت بناسێنە'; }
function editUserProfile() {
  const n = prompt('ناوی خۆت بنووسە تا زانا هەمیشە لە یادی بێت:', userProfile?.name || ''); if (n === null) return;
  if (!n.trim()) { userProfile = null; localStorage.removeItem('pr_user_profile'); }
  else {
    const inf = prompt('قۆناغەکەت بنووسە (بۆ نموونە: قۆناغی دووەم):', userProfile?.info || '') || '';
    userProfile = { name: norm(n.trim()), info: norm(inf.trim()) };
    localStorage.setItem('pr_user_profile', JSON.stringify(userProfile));
  }
  updateProfileButton(); if (!history.length) newChat();
}

const getWelcomeMessage = () => userProfile?.name ? `سڵاو ${userProfile.name}! من زانام، تایبەتم بە بەشی پەیوەندییە گشتییەکان، چۆن دەتوانم یارمەتیت بدەم؟` : 'سڵاو من زانام تایبەتم بە بەشی پەیوەندییە گشتییەکان چۆن دەتوانم یارمەتیت بدەم؟';

function attachMessageTools(box, text) {
  const bar = document.createElement('div'); bar.className = 'msg-bar';
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'msg-copy-btn'; btn.innerHTML = '📋 کۆپی';
  btn.onclick = async () => { try { await navigator.clipboard.writeText(text); btn.innerHTML = '✅ کۆپی کرا'; setTimeout(() => btn.innerHTML = '📋 کۆپی', 1800); } catch {} };
  bar.append(btn); box.append(bar);
}

let mediaRecorder = null, audioChunks = [], isRecording = false;
async function toggleVoiceInput() {
  if (isRecording && mediaRecorder) { mediaRecorder.stop(); return; }
  if (!navigator.mediaDevices?.getUserMedia) return alert('وێبگەڕەکەت ڕێگە بە مایکرۆفۆن نادات.');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioChunks = []; mediaRecorder = new MediaRecorder(stream);
    mediaRecorder.onstart = () => { isRecording = true; micBtn.classList.add('recording'); q.placeholder = '🎙️ قسە بکە... دووبارە پەنجە بنێ بۆ وەستان'; };
    mediaRecorder.ondataavailable = e => { if (e.data.size > 0) audioChunks.push(e.data); };
    mediaRecorder.onstop = async () => {
      isRecording = false; micBtn.classList.remove('recording'); stream.getTracks().forEach(t => t.stop());
      const mimeType = mediaRecorder.mimeType || (/iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent) ? 'audio/mp4' : 'audio/webm');
      const blob = new Blob(audioChunks, { type: mimeType });
      if (blob.size < 500) { q.placeholder = 'پرسیار لە زانا بکە...'; return; }
      q.placeholder = '⏳ خەریکی نووسینەوەی قسەکانتەم...'; micBtn.disabled = true;
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'transcribe', audio: { base64: reader.result.split(',')[1], mimeType } }) });
          const data = await res.json();
          if (data.text) { q.value = (q.value ? q.value + ' ' : '') + norm(data.text); q.style.height = 'auto'; q.style.height = Math.min(q.scrollHeight, 110) + 'px'; }
        } catch {}
        q.placeholder = 'پرسیار لە زانا بکە...'; micBtn.disabled = false; q.focus();
      };
      reader.readAsDataURL(blob);
    };
    mediaRecorder.start();
  } catch { alert('تکایە ڕێگە بە مایکرۆفۆن بدە.'); }
}

function clearAttachment() { currentAttachments = []; photoInput.value = ''; cameraInput.value = ''; docInput.value = ''; renderStatusChips(); }

function readImageCompressed(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      const img = new Image();
      img.onload = () => {
        const s1 = img.width > 650 ? 650 / img.width : 1;
        const c1 = document.createElement('canvas'); c1.width = Math.round(img.width * s1); c1.height = Math.round(img.height * s1);
        c1.getContext('2d').drawImage(img, 0, 0, c1.width, c1.height);
        const apiUrl = c1.toDataURL('image/jpeg', 0.62);

        const s2 = img.width > 1050 ? 1050 / img.width : 1;
        const c2 = document.createElement('canvas'); c2.width = Math.round(img.width * s2); c2.height = Math.round(img.height * s2);
        c2.getContext('2d').drawImage(img, 0, 0, c2.width, c2.height);
        const hdUrl = c2.toDataURL('image/jpeg', 0.82);

        resolve({ type: 'image', name: file.name, mimeType: 'image/jpeg', base64: apiUrl.split(',')[1], previewUrl: hdUrl });
      };
      img.onerror = reject; img.src = r.result;
    };
    r.onerror = reject; r.readAsDataURL(file);
  });
}

async function handleFileSelect(e) {
  const files = Array.from(e.target.files || []).slice(0, 6);
  if (!files.length) return;
  try {
    for (const f of files) {
      if (currentAttachments.length >= 6) break;
      if (f.type.startsWith('image/')) currentAttachments.push(await readImageCompressed(f));
      else if (f.name.endsWith('.pdf')) {
        const pdf = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise;
        let txt = '';
        for (let i = 1; i <= Math.min(pdf.numPages, 15); i++) txt += (await (await pdf.getPage(i)).getTextContent()).items.map(it => it.str).join(' ') + '\n';
        currentAttachments.push({ type: 'text', name: f.name, content: txt.trim() });
      } else if (f.name.endsWith('.docx')) {
        const res = await mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() });
        currentAttachments.push({ type: 'text', name: f.name, content: res.value.trim() });
      } else currentAttachments.push({ type: 'text', name: f.name, content: (await f.text()).trim() });
    }
    renderStatusChips(); q.focus();
  } catch (err) { alert('نەتوانرا فایلەکە بخوێنرێتەوە: ' + err.message); clearAttachment(); }
}

function adjustViewport() { if (window.visualViewport) { document.body.style.height = window.visualViewport.height + 'px'; window.scrollTo(0, 0); log.scrollTop = log.scrollHeight; } }
if (window.visualViewport) { window.visualViewport.addEventListener('resize', adjustViewport); window.visualViewport.addEventListener('scroll', adjustViewport); }
q.addEventListener('focus', () => { document.body.classList.add('kb-open'); setTimeout(adjustViewport, 100); });
q.addEventListener('blur', () => { document.body.classList.remove('kb-open'); document.body.style.height = '100%'; });
q.addEventListener('input', function() { this.style.height = 'auto'; this.style.height = Math.min(this.scrollHeight, 110) + 'px'; });
q.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); f.dispatchEvent(new Event('submit')); } });
function toggleMenu() { q.blur(); sidebar.classList.toggle('open'); }

function saveSessions() {
  if (!history.length) return;
  const idx = sessions.findIndex(s => s.id === currentId);
  const item = { id: currentId, title: history[0].text.slice(0, 28) + (history[0].text.length > 28 ? '...' : ''), messages: history };
  if (idx > -1) sessions[idx] = item; else sessions.unshift(item);
  const slim = sessions.map(s => ({ ...s, messages: s.messages.map(m => m.image ? { role: m.role, text: '[وێنە]' } : m.fileData?.userImages ? { ...m, fileData: { ...m.fileData, userImages: undefined } } : m) }));
  try { localStorage.setItem('pr_chats', JSON.stringify(slim)); } catch {}
  renderSidebar();
}
function renderSidebar() {
  historyList.innerHTML = sessions.map(s => `<div class="h-item ${s.id === currentId ? 'active' : ''}"><span onclick="loadChat(${s.id})">${s.title}</span><button class="del-btn" onclick="delChat(${s.id})">✕</button></div>`).join('');
}
function newChat() {
  currentId = Date.now(); history = []; lastSessionImages = []; clearAttachment(); clearToolMode(); log.innerHTML = '';
  const w = getWelcomeMessage(); attachMessageTools(add('model', w), w); renderSidebar(); sidebar.classList.remove('open');
}
function loadChat(id) {
  const s = sessions.find(x => x.id === id); if (!s) return;
  currentId = s.id; history = [...s.messages]; lastSessionImages = []; log.innerHTML = '';
  history.forEach(m => {
    if (m.fileData) { const b = add('model', ''); m.fileData.fileType === 'quiz' ? renderQuizCard(b, m.fileData) : renderFileCard(b, m.fileData); }
    else if (m.image) renderImageCard(add('model', ''), m.image);
    else { const b = add(m.role, m.text); if (m.role === 'model') attachMessageTools(b, m.text); }
  });
  renderSidebar(); sidebar.classList.remove('open');
}
function delChat(id) { sessions = sessions.filter(x => x.id !== id); localStorage.setItem('pr_chats', JSON.stringify(sessions)); id === currentId ? newChat() : renderSidebar(); }

function add(role, text, atts = []) {
  const d = document.createElement('div'); d.className = 'm ' + role;
  if (atts.length) {
    const imgs = atts.filter(a => a.type === 'image' && a.previewUrl), docs = atts.filter(a => a.type === 'text');
    d.innerHTML = (imgs.length ? `<div class="user-thumbs-grid">${imgs.map(im => `<img src="${im.previewUrl}" class="user-thumb">`).join('')}</div>` : '') + docs.map(dc => `<div class="user-file-badge">📎 ${dc.name}</div> `).join('') + `<div class="u-txt"></div>`;
    d.querySelector('.u-txt').textContent = text;
  } else d.textContent = text;
  log.append(d); log.scrollTop = log.scrollHeight; return d;
}

function renderQuizCard(container, rawData) {
  const data = sanitizeFileData(rawData); container.classList.add('card-host');
  const qs = data.questions || []; let score = 0;
  const card = document.createElement('div'); card.className = 'quiz-card';
  card.innerHTML = `<div class="quiz-header"><div class="quiz-title">📝 ${data.title || 'تاقیکردنەوە'}</div><div class="quiz-score">نمرە: <span class="sc-val">0</span> / ${qs.length}</div></div>`;
  const scSpan = card.querySelector('.sc-val');
  qs.forEach((it, qi) => {
    const qd = document.createElement('div'); qd.className = 'q-item';
    qd.innerHTML = `<div class="q-text">${qi + 1}. ${it.q}</div><div class="q-opts"></div><div class="q-exp">💡 ${it.explanation || ''}</div>`;
    const od = qd.querySelector('.q-opts'), ed = qd.querySelector('.q-exp'); let ans = false;
    (it.options || []).forEach((ot, oi) => {
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'q-opt'; btn.textContent = ot;
      btn.onclick = () => {
        if (ans) return; ans = true;
        if (oi === it.answerIndex) { btn.classList.add('correct'); scSpan.textContent = ++score; }
        else { btn.classList.add('wrong'); od.children[it.answerIndex]?.classList.add('correct'); }
        if (it.explanation) ed.classList.add('show');
      };
      od.append(btn);
    });
    card.append(qd);
  });
  container.innerHTML = ''; container.append(card);
}

function safeParseJson(raw) {
  let clean = raw.trim();
  const bm = clean.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
  if (bm) clean = bm[1].trim();
  else {
    const ki = clean.indexOf('"fileType"'), st = ki !== -1 ? clean.lastIndexOf('{', ki) : clean.indexOf('{'), en = clean.lastIndexOf('}');
    if (st !== -1 && en > st) clean = clean.slice(st, en + 1);
  }
  try { return JSON.parse(clean); } catch {
    let inS = false, esc = false, fix = '';
    for (const ch of clean) {
      if (esc) { fix += ch; esc = false; continue; }
      if (ch === '\\') { fix += ch; esc = true; continue; }
      if (ch === '"') { inS = !inS; fix += ch; continue; }
      fix += inS ? (ch === '\n' ? '\\n' : ch === '\r' ? '' : ch) : (/[٠-٩]/.test(ch) ? '٠١٢٣٤٥٦٧٨٩'.indexOf(ch) : ch);
    }
    return JSON.parse(fix.replace(/,\s*([}\]])/g, '$1'));
  }
}

function cleanCoverData(cov = {}) {
  const bad = ['ناوی وانە', 'ناوی ئامادەکار', 'ناوی مامۆستا', 'مامۆستای وانە', 'بەتاڵ', 'نەزانراو'];
  const cf = v => { const s = norm(String(v || '').trim()); return (!s || bad.some(b => s === b || s === b + ':')) ? '' : s; };
  return { university: cf(cov.university) || 'زانکۆی سلێمانی', department: cf(cov.department) || 'بەشی پەیوەندییە گشتییەکان', subject: cf(cov.subject), student: cf(cov.student), supervisor: cf(cov.supervisor), year: cf(cov.year) || '٢٠٢٦' };
}

function getDesignTheme(d = {}) {
  const hex = (h, fb) => { const x = String(h || '').replace(/[^0-9A-Fa-f]/g, ''); return x.length === 6 ? x : fb; };
  return { primary: hex(d.primaryColor, '0F172A'), accent: hex(d.accentColor, 'D97706'), bg: hex(d.bgColor, 'F8FAFC'), text: hex(d.textColor, '0F172A'), style: d.coverStyle || 'modern' };
}

function parseMixedLine(line, idx = 0) {
  const t = line.trim(), m = t.match(/^([٠-٩0-9]+[\.\-\)]\s*)(.+)$/);
  if (m && /[A-Za-z]/.test(m[2]) && !/[\u0600-\u06FF]/.test(m[2])) return { prefix: `${idx + 1}.`, body: m[2], isEn: true };
  return { prefix: '', body: t, isEn: /[A-Za-z]/.test(t) && !/[\u0600-\u06FF]/.test(t) };
}

async function fetchSlideImageBase64(searchQuery, prompt) {
  try {
    const ctrl = new AbortController(), tm = setTimeout(() => ctrl.abort(), 9000);
    const res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal, body: JSON.stringify({ action: 'slide_image', searchQuery: searchQuery || '', prompt: prompt || '' }) });
    clearTimeout(tm); return res.ok ? (await res.json()).image || null : null;
  } catch { return null; }
}

async function applyKurdishTextToImage(url, txt) {
  if (!txt?.trim()) return url;
  const clean = norm(txt.trim());
  try { await document.fonts.load('bold 40px "Noto Kufi Arabic"'); } catch {}
  await document.fonts.ready;
  return new Promise(res => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
      const bh = Math.max(90, Math.round(c.height * 0.16)), g = ctx.createLinearGradient(0, c.height - bh * 1.4, 0, c.height);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.4, 'rgba(0,0,0,0.65)'); g.addColorStop(1, 'rgba(0,0,0,0.88)');
      ctx.fillStyle = g; ctx.fillRect(0, c.height - bh * 1.4, c.width, bh * 1.4);
      ctx.font = `bold ${Math.max(28, Math.round(c.width * 0.052))}px "Noto Kufi Arabic", sans-serif`;
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = 'rgba(0,0,0,.9)'; ctx.shadowBlur = 10;
      ctx.fillText(clean, c.width / 2, c.height - bh * 0.52, c.width - 48);
      res(c.toDataURL('image/png'));
    };
    img.onerror = () => res(url); img.src = url;
  });
}

async function buildWordBlob(rawData) {
  const data = sanitizeFileData(rawData), { Document, Packer, Paragraph, TextRun, AlignmentType, BorderStyle } = docx;
  const cov = cleanCoverData(data.cover), theme = getDesignTheme(data.design);
  const a4 = { size: { width: 11906, height: 16838 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } };
  const pCenter = (txt, sz, col, sp = {}) => new Paragraph({ children: [new TextRun({ text: txt, bold: true, size: sz, color: col })], alignment: AlignmentType.CENTER, bidirectional: true, ...sp });

  const cover = [
    pCenter(cov.university, 32, theme.primary, { spacing: { before: 400, after: 120 } }),
    pCenter(cov.department, 28, '181410', { spacing: { after: 1300 } }),
    pCenter(data.title, 42, theme.primary, { border: { top: { color: theme.accent, space: 14, style: BorderStyle.SINGLE, size: 16 }, bottom: { color: theme.accent, space: 14, style: BorderStyle.SINGLE, size: 16 } }, spacing: { before: 400, after: 1500 } })
  ];
  if (cov.subject) cover.push(pCenter(`ناوی وانە: ${cov.subject}`, 28, '2A241C', { spacing: { after: 200 } }));
  if (cov.student) cover.push(pCenter(`ئامادەکردنی: ${cov.student}`, 28, '181410', { spacing: { after: 200 } }));
  if (cov.supervisor) cover.push(pCenter(`سەرپەرشتیار: ${cov.supervisor}`, 28, theme.primary, { spacing: { after: 400 } }));
  cover.push(pCenter(cov.year, 26, '5C5346', { spacing: { before: 600 } }));

  const body = [];
  (data.sections || []).forEach(sec => {
    body.push(new Paragraph({ children: [new TextRun({ text: sec.heading, bold: true, size: 30, color: theme.primary })], alignment: AlignmentType.RIGHT, bidirectional: true, keepNext: true, border: { bottom: { color: theme.accent, space: 4, style: BorderStyle.SINGLE, size: 8 } }, spacing: { before: 280, after: 140 } }));
    String(sec.content || '').split('\n').filter(l => l.trim()).forEach((line, idx) => {
      const p = parseMixedLine(line, idx);
      body.push(p.isEn
        ? new Paragraph({ children: [...(p.prefix ? [new TextRun({ text: p.prefix + ' ', bold: true, size: 24, color: theme.primary })] : []), new TextRun({ text: p.body, size: 24, color: '181410' })], alignment: AlignmentType.LEFT, bidirectional: false, spacing: { after: 140, line: 340 } })
        : new Paragraph({ children: [new TextRun({ text: line.trim(), size: 26, color: '181410' })], alignment: AlignmentType.RIGHT, bidirectional: true, spacing: { after: 160, line: 360 } }));
    });
  });

  return await Packer.toBlob(new Document({ sections: [{ properties: { page: a4 }, children: cover }, { properties: { page: a4 }, children: body }] }));
}

async function injectPowerPointMotion(rawBlob) {
  if (!window.JSZip) return rawBlob;
  try {
    const zip = await JSZip.loadAsync(rawBlob);
    const files = Object.keys(zip.files).filter(f => /^ppt\/slides\/slide\d+\.xml$/.test(f));
    const trans = [
      '<p:transition spd="med"><p:push dir="l"/></p:transition>',
      '<p:transition spd="med"><p:wipe dir="l"/></p:transition>',
      '<p:transition spd="med"><p:cover dir="l"/></p:transition>',
      '<p:transition spd="med"><p:fade/></p:transition>'
    ];
    for (let i = 0; i < files.length; i++) {
      let xml = await zip.file(files[i]).async('string');
      if (xml.includes('</p:sld>')) {
        zip.file(files[i], xml.replace('</p:sld>', `${trans[i % trans.length]}</p:sld>`));
      }
    }
    return await zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
  } catch { return rawBlob; }
}

async function buildPptBlob(rawData) {
  const data = sanitizeFileData(rawData), pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9'; pptx.rtlMode = true;
  const cov = cleanCoverData(data.cover), theme = getDesignTheme(data.design);
  let slides = [...(data.slides || [])], upImgs = Array.isArray(data.userImages) ? data.userImages : [];

  if (upImgs.length > 0) {
    const elig = slides.filter(s => s.layout !== 'comparison' && s.layout !== 'chart').length;
    for (let m = 0; m < upImgs.length - elig; m++) {
      slides.splice(Math.max(0, slides.length - 1), 0, { layout: 'hero_story', badge: `دیمەنی ${elig + m + 1}`, title: `${data.title} — بەشی ${elig + m + 1}`, bullets: ['بەردەوامیی چیرۆک و ڕووداوە سەرەکییەکان', 'ڕۆڵی پەیوەندی و هاوکاری لە ژینگەی زانکۆدا'] });
    }
  }

  let uCur = 0, wCnt = 0;
  const imgs = await Promise.all(slides.map(sl => {
    if (sl.layout === 'comparison' || sl.layout === 'chart') return null;
    if (upImgs.length > 0) return uCur < upImgs.length ? upImgs[uCur++] : null;
    if (wCnt >= 3) return null; wCnt++;
    return fetchSlideImageBase64(sl.imageQuery || data.title, sl.imagePrompt || `Modern editorial illustration about ${data.title}, no text`);
  }));

  const s1 = pptx.addSlide(), cImg = imgs.find(Boolean), meta = [cov.subject && `وانە: ${cov.subject}`, cov.student && `ئامادەکردنی: ${cov.student}`, cov.supervisor && `سەرپەرشتیار: ${cov.supervisor}`].filter(Boolean);
  s1.background = { color: theme.primary };
  if (cImg) {
    s1.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 4.3, h: 5.625, fill: { color: theme.accent } });
    s1.addShape(pptx.ShapeType.roundRect, { x: 0.35, y: 0.4, w: 3.6, h: 4.82, rectRadius: 0.14, fill: { color: 'FFFFFF' } });
    s1.addImage({ data: cImg, x: 0.45, y: 0.5, w: 3.4, h: 4.62, sizing: { type: 'cover', w: 3.4, h: 4.62 } });
    s1.addShape(pptx.ShapeType.roundRect, { x: 4.65, y: 0.45, w: 4.9, h: 0.48, rectRadius: 0.2, fill: { color: 'FFFFFF' } });
    s1.addText(`${cov.university}  •  ${cov.department}`, { x: 4.75, y: 0.47, w: 4.7, h: 0.44, fontSize: 12.5, bold: true, align: 'center', color: theme.primary });
    s1.addText(data.title, { x: 4.65, y: 1.25, w: 4.9, h: 2.3, fontSize: 27, bold: true, align: 'right', valign: 'middle', color: 'FFFFFF' });
    s1.addShape(pptx.ShapeType.rect, { x: 7.75, y: 3.7, w: 1.8, h: 0.06, fill: { color: theme.accent } });
    if (meta.length) s1.addText(meta.join('\n'), { x: 4.65, y: 3.92, w: 4.9, h: 1.3, fontSize: 13.5, bold: true, align: 'right', valign: 'top', color: 'E2E8F0' });
  } else {
    s1.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.3, h: 5.625, fill: { color: theme.accent } });
    s1.addShape(pptx.ShapeType.roundRect, { x: 0.75, y: 0.55, w: 8.75, h: 4.5, rectRadius: 0.16, fill: { color: 'FFFFFF' } });
    s1.addShape(pptx.ShapeType.rect, { x: 0.75, y: 0.55, w: 8.75, h: 0.12, fill: { color: theme.accent } });
    s1.addText(`${cov.university} — ${cov.department}`, { x: 1.1, y: 0.9, w: 8.05, h: 0.45, fontSize: 16, bold: true, align: 'center', color: theme.primary });
    s1.addText(data.title, { x: 1.1, y: 1.75, w: 8.05, h: 1.8, fontSize: 28, bold: true, align: 'center', valign: 'middle', color: '0F172A' });
    if (meta.length) {
      s1.addShape(pptx.ShapeType.roundRect, { x: 1.35, y: 3.8, w: 7.55, h: 0.9, rectRadius: 0.1, fill: { color: theme.bg }, line: { color: theme.accent, width: 1.2 } });
      s1.addText(meta.join('   •   '), { x: 1.45, y: 3.85, w: 7.35, h: 0.8, fontSize: 13.5, bold: true, align: 'center', valign: 'middle', color: theme.primary });
    }
  }

  slides.forEach((sl, idx) => {
    const slide = pptx.addSlide(); slide.background = { color: theme.bg };
    const imgData = imgs[idx], hasImg = Boolean(imgData);
    const isComp = sl.layout === 'comparison' && sl.rightPoints?.length && sl.leftPoints?.length;
    const isChart = sl.layout === 'chart' && sl.chartLabels?.length && sl.chartLabels.length === sl.chartValues?.length;
    const lay = isComp ? 'comparison' : isChart ? 'chart' : (sl.layout || (idx % 3 === 0 ? 'hero_story' : idx % 3 === 1 ? 'split_cards' : 'bullets'));

    if (lay === 'hero_story' && hasImg) {
      slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 4.35, h: 5.625, fill: { color: theme.primary } });
      slide.addImage({ data: imgData, x: 0.25, y: 0.25, w: 3.85, h: 5.125, sizing: { type: 'contain', w: 3.85, h: 5.125 } });
      slide.addShape(pptx.ShapeType.roundRect, { x: 7.45, y: 0.35, w: 2.1, h: 0.38, rectRadius: 0.18, fill: { color: theme.accent } });
      slide.addText(sl.badge || `بەشی ${idx + 1}`, { x: 7.45, y: 0.35, w: 2.1, h: 0.38, fontSize: 11.5, bold: true, align: 'center', valign: 'middle', color: 'FFFFFF' });
      slide.addText(sl.title, { x: 4.65, y: 0.85, w: 4.9, h: 0.9, fontSize: 21, bold: true, align: 'right', valign: 'top', color: theme.primary });
      (sl.bullets || sl.rightPoints || []).slice(0, 4).forEach((bTxt, bi) => {
        const y = 2.02 + bi * 0.78;
        slide.addShape(pptx.ShapeType.roundRect, { x: 4.65, y, w: 4.9, h: 0.68, rectRadius: 0.08, fill: { color: 'FFFFFF' }, line: { color: 'E2E8F0', width: 0.8 } });
        slide.addShape(pptx.ShapeType.rect, { x: 9.47, y: y + 0.12, w: 0.08, h: 0.44, fill: { color: bi % 2 === 0 ? theme.primary : theme.accent } });
        slide.addText(bTxt, { x: 4.78, y: y + 0.04, w: 4.6, h: 0.6, fontSize: 13.5, align: 'right', valign: 'middle', color: '1E293B' });
      });
    } else if (lay === 'split_cards') {
      const imgR = idx % 2 === 1;
      slide.addShape(pptx.ShapeType.rect, { x: 0.45, y: 0.35, w: 0.12, h: 0.65, fill: { color: theme.accent } });
      slide.addText(sl.title, { x: 0.7, y: 0.3, w: 8.2, h: 0.7, fontSize: 21, bold: true, align: 'right', valign: 'middle', color: theme.primary });
      slide.addShape(pptx.ShapeType.roundRect, { x: 9.0, y: 0.42, w: 0.55, h: 0.48, rectRadius: 0.12, fill: { color: theme.primary } });
      slide.addText(`${idx + 1}`, { x: 9.0, y: 0.42, w: 0.55, h: 0.48, fontSize: 14, bold: true, align: 'center', valign: 'middle', color: 'FFFFFF' });
      const cX = hasImg ? (imgR ? 0.45 : 4.25) : 0.45, cW = hasImg ? 5.3 : 9.1;
      (sl.bullets || sl.rightPoints || []).slice(0, 4).forEach((bTxt, bi) => {
        const y = 1.25 + bi * 0.96;
        slide.addShape(pptx.ShapeType.roundRect, { x: cX, y, w: cW, h: 0.84, rectRadius: 0.1, fill: { color: 'FFFFFF' }, line: { color: bi === 0 ? theme.accent : 'CBD5E1', width: 1.1 } });
        slide.addShape(pptx.ShapeType.roundRect, { x: cX + cW - 0.52, y: y + 0.22, w: 0.38, h: 0.38, rectRadius: 0.19, fill: { color: bi % 2 === 0 ? theme.primary : theme.accent } });
        slide.addText(`${bi + 1}`, { x: cX + cW - 0.52, y: y + 0.22, w: 0.38, h: 0.38, fontSize: 11, bold: true, align: 'center', valign: 'middle', color: 'FFFFFF' });
        slide.addText(bTxt, { x: cX + 0.15, y: y + 0.06, w: cW - 0.78, h: 0.72, fontSize: 14, align: 'right', valign: 'middle', color: '0F172A' });
      });
      if (hasImg) {
        const ix = imgR ? 6.0 : 0.45;
        slide.addShape(pptx.ShapeType.roundRect, { x: ix, y: 1.25, w: 3.55, h: 3.85, rectRadius: 0.14, fill: { color: 'FFFFFF' }, line: { color: theme.primary, width: 1.5 } });
        slide.addImage({ data: imgData, x: ix + 0.12, y: 1.37, w: 3.31, h: 3.61, sizing: { type: 'contain', w: 3.31, h: 3.61 } });
      }
    } else if (lay === 'comparison') {
      slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 10, h: 0.95, fill: { color: theme.primary } });
      slide.addText(sl.title, { x: 0.5, y: 0.18, w: 9.0, h: 0.6, fontSize: 20, bold: true, align: 'right', color: 'FFFFFF' });
      const drawCol = (x, col, ttl, pts) => {
        slide.addShape(pptx.ShapeType.roundRect, { x, y: 1.22, w: 4.4, h: 3.95, rectRadius: 0.12, fill: { color: 'FFFFFF' }, line: { color: col, width: 1.5 } });
        slide.addShape(pptx.ShapeType.rect, { x, y: 1.22, w: 4.4, h: 0.55, fill: { color: col } });
        slide.addText(ttl, { x: x + 0.1, y: 1.25, w: 4.2, h: 0.48, fontSize: 16, bold: true, align: 'center', color: 'FFFFFF' });
        slide.addText(pts.map(b => ({ text: b, options: { bullet: { type: 'bullet', code: '25C6' }, align: 'right', fontSize: 14.5, color: '1E293B', breakLine: true, paraSpaceAfter: 9 } })), { x: x + 0.15, y: 1.9, w: 4.1, h: 3.15, align: 'right', valign: 'top' });
      };
      drawCol(5.15, theme.primary, sl.rightTitle || 'لایەنی یەکەم', sl.rightPoints);
      drawCol(0.45, theme.accent, sl.leftTitle || 'لایەنی دووەم', sl.leftPoints);
    } else if (lay === 'chart') {
      slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 10, h: 0.95, fill: { color: theme.primary } });
      slide.addText(sl.title, { x: 0.5, y: 0.18, w: 9.0, h: 0.6, fontSize: 20, bold: true, align: 'right', color: 'FFFFFF' });
      slide.addShape(pptx.ShapeType.roundRect, { x: 0.45, y: 1.22, w: 5.35, h: 3.95, rectRadius: 0.12, fill: { color: 'FFFFFF' }, line: { color: 'E2E8F0', width: 1 } });
      slide.addChart(sl.chartType === 'pie' ? pptx.ChartType.pie : pptx.ChartType.bar, [{ name: sl.title, labels: sl.chartLabels.map(String), values: sl.chartValues.map(v => +v || 0) }], { x: 0.6, y: 1.35, w: 5.05, h: 3.7, chartColors: [theme.primary, theme.accent, '1C6B45', '0284C7'], showValue: true, showLegend: sl.chartType === 'pie', legendPos: 'b' });
      slide.addShape(pptx.ShapeType.roundRect, { x: 6.0, y: 1.22, w: 3.55, h: 3.95, rectRadius: 0.12, fill: { color: 'FFFFFF' }, line: { color: theme.accent, width: 1.2 } });
      slide.addText((sl.bullets || []).map(b => ({ text: b, options: { bullet: { type: 'bullet', code: '25C6' }, align: 'right', fontSize: 14.5, color: '1E293B', breakLine: true, paraSpaceAfter: 10 } })), { x: 6.15, y: 1.4, w: 3.25, h: 3.6, align: 'right', valign: 'top' });
    } else {
      slide.addShape(pptx.ShapeType.roundRect, { x: 0.45, y: 0.35, w: 0.55, h: 0.5, rectRadius: 0.12, fill: { color: theme.accent } });
      slide.addText(`${idx + 1}`, { x: 0.45, y: 0.35, w: 0.55, h: 0.5, fontSize: 15, bold: true, align: 'center', valign: 'middle', color: 'FFFFFF' });
      slide.addText(sl.title, { x: 1.15, y: 0.3, w: 8.4, h: 0.6, fontSize: 21, bold: true, align: 'right', valign: 'middle', color: theme.primary });
      slide.addShape(pptx.ShapeType.rect, { x: 0.45, y: 1.0, w: 9.1, h: 0.04, fill: { color: theme.accent } });
      const cX = hasImg ? 4.35 : 0.45, cW = hasImg ? 5.2 : 9.1;
      slide.addShape(pptx.ShapeType.roundRect, { x: cX, y: 1.22, w: cW, h: 3.95, rectRadius: 0.12, fill: { color: 'FFFFFF' }, line: { color: 'E2E8F0', width: 1 } });
      slide.addText((sl.bullets || sl.rightPoints || ['ناوەڕۆکی سلاید']).map(b => ({ text: b, options: { bullet: { type: 'bullet', code: '25C6' }, align: 'right', fontSize: 15, color: '1E293B', breakLine: true, paraSpaceAfter: 10 } })), { x: cX + 0.2, y: 1.4, w: cW - 0.4, h: 3.6, align: 'right', valign: 'top' });
      if (hasImg) {
        slide.addShape(pptx.ShapeType.roundRect, { x: 0.45, y: 1.22, w: 3.65, h: 3.95, rectRadius: 0.12, fill: { color: 'FFFFFF' }, line: { color: theme.accent, width: 1.5 } });
        slide.addImage({ data: imgData, x: 0.57, y: 1.34, w: 3.41, h: 3.71, sizing: { type: 'contain', w: 3.41, h: 3.71 } });
      }
    }
    slide.addText(`${cov.department}  •  ${data.title}`, { x: 0.45, y: 5.3, w: 9.1, h: 0.25, fontSize: 9.5, align: 'right', color: '64748B' });
  });

  return await injectPowerPointMotion(await pptx.write({ outputType: 'blob' }));
}

function splitLongParagraph(text, max = 280) {
  if (text.length <= max) return [text];
  const chunks = []; let cur = '';
  for (const s of text.split(/(?<=[.؟!،])\s+/)) {
    if ((cur + ' ' + s).trim().length > max && cur) { chunks.push(cur.trim()); cur = s; } else cur = (cur + ' ' + s).trim();
  }
  if (cur) chunks.push(cur);
  return chunks.length ? chunks : [text];
}

async function buildPdfBlob(rawData) {
  const data = sanitizeFileData(rawData); await document.fonts.ready;
  const cov = cleanCoverData(data.cover), theme = getDesignTheme(data.design), { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const wrap = document.createElement('div'); wrap.style.cssText = 'position:absolute;top:0;left:-9999px;width:794px;background:#fff;pointer-events:none;'; document.body.appendChild(wrap);
  const opts = { scale: 2, useCORS: true, backgroundColor: '#ffffff', width: 794, height: 1123, windowWidth: 794, windowHeight: 1123, scrollX: 0, scrollY: 0 };
  const sheet = () => { const s = document.createElement('div'); s.dir = 'rtl'; s.style.cssText = 'width:794px;height:1123px;background:#fff;color:#181410;font-family:"Noto Kufi Arabic",Tahoma,sans-serif;padding:42px 50px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;'; wrap.innerHTML = ''; wrap.appendChild(s); return s; };

  const cs = sheet(), metaHtml = `${cov.subject ? `<div><strong style="color:#${theme.primary};">ناوی وانە:</strong> ${cov.subject}</div>` : ''}${cov.student ? `<div><strong style="color:#${theme.primary};">ئامادەکردنی خوێندکار:</strong> ${cov.student}</div>` : ''}${cov.supervisor ? `<div><strong style="color:#${theme.primary};">سەرپەرشتیار:</strong> ${cov.supervisor}</div>` : ''}<div><strong style="color:#${theme.primary};">ساڵی خوێندن:</strong> ${cov.year}</div>`;
  cs.style.background = `#${theme.bg}`; cs.style.padding = '0';
  cs.innerHTML = `<div style="flex:1;display:flex;flex-direction:column;justify-content:space-between;border-right:24px solid #${theme.primary};padding:55px 50px;"><div><div style="font-size:24px;font-weight:900;color:#${theme.primary};margin-bottom:6px;">${cov.university}</div><div style="font-size:19px;font-weight:700;color:#${theme.text};">${cov.department}</div><div style="width:120px;height:5px;background:#${theme.accent};margin-top:18px;border-radius:4px;"></div></div><div style="padding:32px;background:#fff;border-radius:16px;box-shadow:0 8px 24px rgba(0,0,0,.06);border-right:6px solid #${theme.accent};"><div style="font-size:14px;color:#${theme.accent};font-weight:800;margin-bottom:10px;">توێژینەوە و ڕاپۆرتی ئەکادیمی</div><h1 style="font-size:29px;font-weight:900;color:#181410;line-height:1.65;">${data.title}</h1></div><div style="background:#fff;border-radius:12px;padding:22px 26px;border:1px solid rgba(0,0,0,.1);line-height:2.2;font-size:17px;color:#181410;">${metaHtml}</div></div>`;
  pdf.addImage((await html2canvas(cs, opts)).toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 210, 297);

  const items = [];
  (data.sections || []).forEach(sec => {
    items.push({ type: 'h', text: sec.heading });
    String(sec.content || '').split('\n').filter(p => p.trim()).forEach((p, idx) => {
      const pm = parseMixedLine(p, idx);
      if (pm.isEn) items.push({ type: 'en', text: (pm.prefix ? pm.prefix + ' ' : '') + pm.body });
      else splitLongParagraph(p.trim()).forEach(ch => items.push({ type: 'p', text: ch }));
    });
  });

  const setupPage = n => { const s = sheet(), b = document.createElement('div'), f = document.createElement('div'); b.style.cssText = 'height:985px;overflow:hidden;'; f.style.cssText = `height:34px;text-align:center;font-size:13px;color:#5C5346;padding-top:8px;border-top:1px solid #${theme.accent};`; f.textContent = `- ${n} -`; s.append(b, f); return { s, b }; };
  let pNum = 2, { s: curS, b: curB } = setupPage(pNum);
  for (const it of items) {
    const el = document.createElement(it.type === 'h' ? 'h2' : 'p');
    el.style.cssText = it.type === 'h' ? `color:#${theme.primary};font-size:19.5px;font-weight:800;border-bottom:2px solid #${theme.accent};padding-bottom:5px;margin:14px 0 10px;` : it.type === 'en' ? 'font-family:Arial,sans-serif;font-size:14.5px;line-height:1.65;text-align:left;color:#181410;margin-bottom:10px;' : 'font-size:16px;line-height:1.88;text-align:justify;color:#181410;margin-bottom:10px;';
    if (it.type === 'en') el.dir = 'ltr'; el.textContent = it.text; curB.appendChild(el);
    const used = el.offsetTop + el.offsetHeight;
    if ((used > 965 && curB.children.length > 1) || (it.type === 'h' && used > 845 && curB.children.length > 1)) {
      curB.removeChild(el); pdf.addPage(); pdf.addImage((await html2canvas(curS, opts)).toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 210, 297);
      ({ s: curS, b: curB } = setupPage(++pNum)); curB.appendChild(el);
    }
  }
  if (curB.children.length) { pdf.addPage(); pdf.addImage((await html2canvas(curS, opts)).toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 210, 297); }
  wrap.remove(); return pdf.output('blob');
}

async function copyFileText(id, btn) {
  const d = generatedFiles[id]; if (!d) return;
  const txt = `${d.title}\n\n` + (d.sections ? d.sections.map(s => `${s.heading}\n${s.content}`).join('\n\n') : (d.slides || []).map((s, i) => `سلایدی ${i+1}: ${s.title}\n${(s.bullets || s.rightPoints || []).map(b => '- ' + b).join('\n')}`).join('\n\n'));
  const old = btn.innerHTML;
  try { await navigator.clipboard.writeText(txt.trim()); btn.innerHTML = '✅ کۆپی کرا'; } catch { prompt('کۆپی بکە:', txt.trim()); }
  setTimeout(() => btn.innerHTML = old, 2000);
}

async function triggerNativeFileOpen(ready) {
  if (navigator.share) { try { await navigator.share({ files: [ready.file], title: ready.fileName }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
  const url = URL.createObjectURL(ready.blob), a = document.createElement('a'); a.href = url; a.download = ready.fileName; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
}

async function openOrDownloadFile(id, btn) {
  const d = generatedFiles[id]; if (!d) return;
  let ready = prebuiltFiles[id];
  if (!ready) {
    const old = btn.innerHTML; btn.innerHTML = '⏳ ئامادەکردن...'; btn.disabled = true;
    try { ready = await prepareFileObject(id, d); } catch (e) { btn.innerHTML = old; btn.disabled = false; return alert('کێشە: ' + e.message); }
    btn.innerHTML = old; btn.disabled = false;
  }
  await triggerNativeFileOpen(ready);
}

async function prepareFileObject(id, rawData) {
  const d = sanitizeFileData(rawData);
  const cfg = d.fileType === 'word' ? [buildWordBlob, 'docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'] : d.fileType === 'ppt' ? [buildPptBlob, 'pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'] : [buildPdfBlob, 'pdf', 'application/pdf'];
  const blob = await cfg[0](d), fileName = `${(d.title || 'document').replace(/[\\/:*?"<>|]/g, '').slice(0, 45)}.${cfg[1]}`;
  return prebuiltFiles[id] = { blob, file: new File([blob], fileName, { type: cfg[2] }), fileName };
}

function renderFileCard(container, rawData, isNew = false) {
  const d = sanitizeFileData(rawData); container.classList.add('card-host');
  const id = 'file_' + Math.random().toString(36).slice(2, 9); generatedFiles[id] = d;
  if (isNew) saveToArchive(d);
  const meta = d.fileType === 'ppt' ? ['P', 'فایلی PowerPoint بە دیزاینی مۆدێرن و جووڵەوە (.pptx)', '📊 کردنەوە لە PowerPoint', '🎨 ئامادەکردنی سلاید و جووڵەکان...'] : d.fileType === 'pdf' ? ['PDF', 'فایلی PDF قیاسی A4 (.pdf)', '📕 کردنەوەی PDF', '⏳ ئامادەکردنی فایل...'] : ['W', 'فایلی Word قیاسی A4 (.docx)', '📂 کردنەوە لە Word', '⏳ ئامادەکردنی فایل...'];
  const prev = d.sections ? d.sections.map(s => `<h4>${s.heading}</h4><p>${s.content}</p>`).join('') : (d.slides || []).map((s, i) => `<h4>سلایدی ${i+1}: ${s.title}</h4><ul>${(s.bullets || s.rightPoints || []).map(b => `<li>${b}</li>`).join('')}</ul>`).join('');
  container.innerHTML = `<div class="doc-card"><div class="doc-header"><div class="doc-icon ${d.fileType}">${meta[0]}</div><div><div class="doc-title">${d.title}</div><div class="doc-sub">${meta[1]}</div></div></div><div class="doc-actions"><button type="button" class="btn-open-app ${d.fileType}" id="btn_${id}" disabled onclick="openOrDownloadFile('${id}', this)">${meta[3]}</button><button type="button" class="btn-copy" onclick="copyFileText('${id}', this)">📋 کۆپی</button><button type="button" class="btn-preview" onclick="this.parentElement.nextElementSibling.classList.toggle('open')">👁️ خوێندنەوە</button></div><div class="preview-box">${prev}</div></div>`;
  prepareFileObject(id, d).finally(() => { const b = document.getElementById('btn_' + id); if (b) { b.innerHTML = meta[2]; b.disabled = false; } });
}

async function saveImageToPhone(id, btn) {
  const url = document.getElementById(id)?.src; if (!url) return;
  const old = btn.textContent; btn.textContent = 'خەریکی ئامادەکردنم...';
  try {
    const file = new File([await (await fetch(url)).blob()], 'image.png', { type: 'image/png' });
    if (navigator.share) { await navigator.share({ files: [file], title: 'وێنە' }); btn.textContent = old; return; }
    const a = document.createElement('a'); a.href = url; a.download = 'image.png'; document.body.appendChild(a); a.click(); a.remove();
  } catch { window.open(url, '_blank'); }
  btn.textContent = old;
}
function renderImageCard(container, url) {
  container.classList.add('card-host'); const id = 'img_' + Math.random().toString(36).slice(2, 9);
  container.innerHTML = `<div class="img-wrap"><img id="${id}" class="ai-out" src="${url}"><button type="button" class="btn-save-img" onclick="saveImageToPhone('${id}', this)">📥 خەزنکردنی وێنە لە مۆبایلدا</button></div>`;
}

f.onsubmit = async e => {
  e.preventDefault();
  const text = q.value.trim(); if (!text && !currentAttachments.length) return;
  const prompt = text || 'ئەم هاوپێچانەم بۆ شی بکەرەوە', atts = [...currentAttachments], mode = selectedMode;
  const upUrls = atts.filter(a => a.type === 'image' && a.previewUrl).map(a => a.previewUrl);
  if (upUrls.length) lastSessionImages = upUrls;
  q.value = ''; q.style.height = 'auto'; clearAttachment(); clearToolMode(); q.blur(); b.disabled = true;

  add('user', prompt, atts); history.push({ role: 'user', text: prompt }); saveSessions();
  const box = add('model', '...');
  const isDocReq = ['word', 'pdf', 'ppt', 'quiz'].includes(mode) || /وۆرد|word|pdf|پی دی ئێف|پاوەرپۆینت|ppt|سڵاید|سلاید|ڕاپۆرت|توێژینەوە|سیمینار|تاقیکردنەوە|کویز|quiz/i.test(prompt);

  try {
    if (!atts.length && !isDocReq && (mode === 'image' || /وێنە|پۆستەر|لۆگۆ|image|draw|photo/i.test(prompt))) {
      box.textContent = 'خەریکی دروستکردنی وێنەکەم...';
      const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'image', activeMode: mode, prompt, userProfile }) });
      const data = await r.json(); if (!r.ok || !data.image) throw new Error(data.error || 'هەڵە لە دروستکردنی وێنە');
      const finalImg = await applyKurdishTextToImage(data.image, data.overlayText);
      renderImageCard(box, finalImg); history.push({ role: 'model', text: 'وێنەیەک دروستکرا', image: finalImg }); saveSessions(); b.disabled = false; return;
    }

    const apiMsgs = history.slice(-10).map(m => m.fileData ? { role: m.role, text: JSON.stringify({ ...m.fileData, userImages: undefined }) } : { role: m.role, text: m.text });
    const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: apiMsgs, activeMode: mode, userProfile, attachments: atts.map(({ previewUrl, ...rest }) => rest) }) });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `هەڵەی سێرڤەر: ${r.status}`);

    const reader = r.body.getReader(), dec = new TextDecoder(); let full = '', buf = ''; box.textContent = '';
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      buf += dec.decode(value, { stream: true }); const lines = buf.split('\n'); buf = lines.pop() || '';
      for (const ln of lines) {
        const tr = ln.trim();
        if (tr.startsWith('data: ') && tr !== 'data: [DONE]') {
          try {
            const t = JSON.parse(tr.slice(6)).text;
            if (t) { full += t; box.textContent = (full.includes('```') || full.trim().startsWith('{') || full.includes('"fileType"')) ? 'خەریکی ئامادەکردنی فایل و دیزاینەکەم...' : norm(full.replace(/\*\*/g, '')); log.scrollTop = log.scrollHeight; }
          } catch {}
        }
      }
    }
    if (buf.trim().startsWith('data: ') && buf.trim() !== 'data: [DONE]') try { full += JSON.parse(buf.trim().slice(6)).text || ''; } catch {}

    if (full.includes('"fileType"')) {
      const fd = sanitizeFileData(safeParseJson(full));
      if (upUrls.length) fd.userImages = upUrls;
      else if (lastSessionImages.length && fd.fileType === 'ppt') fd.userImages = lastSessionImages;
      fd.fileType === 'quiz' ? renderQuizCard(box, fd) : renderFileCard(box, fd, true);
      history.push({ role: 'model', text: fd.title, fileData: fd }); saveSessions(); b.disabled = false; return;
    }

    const clean = norm(full.replace(/\*\*/g, ''));
    box.textContent = clean; attachMessageTools(box, clean); history.push({ role: 'model', text: clean }); saveSessions();
  } catch (err) { box.textContent = 'کێشە: ' + err.message; history.pop(); }
  b.disabled = false;
};

updateProfileButton(); renderArchive(); log.innerHTML = '';
const wMsg = getWelcomeMessage(); attachMessageTools(add('model', wMsg), wMsg); renderSidebar();
</script>
</body>
</html>