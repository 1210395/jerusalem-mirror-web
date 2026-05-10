'use strict';

// ---- Config (mirror of mobile app) -------------------------------------
// TODO: replace with your own FAL key, or proxy through a backend.
const FAL_KEY = 'e299769e-3103-43e6-ae21-bcd1b4fb8283:dac09f32773e0be9b2b1d4c1d51def91';
const FAL_ENDPOINT = 'https://fal.run/fal-ai/flux-2-pro/edit';
const SHARE_BASE_URL = 'https://1210395.github.io/jerusalem-mirror-flutter/share.html';

// ---- State -------------------------------------------------------------
const state = {
  locale: 'en',
  gender: null,
  selectedCostume: null,
  capturedDataUrl: null,
  generatedImageUrl: null,
};

let stream = null;
let countdownTimer = null;
let statusInterval = null;

// ---- Localization ------------------------------------------------------
function applyLocale() {
  document.documentElement.dir = state.locale === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.lang = state.locale;
  document.querySelectorAll('[data-i18n-en]').forEach(el => {
    const key = state.locale === 'ar' ? 'i18nAr' : 'i18nEn';
    if (el.dataset[key]) el.textContent = el.dataset[key];
  });
  document.getElementById('lang-btn').textContent = state.locale === 'ar' ? 'EN' : 'العربية';
}

document.getElementById('lang-btn').addEventListener('click', () => {
  state.locale = state.locale === 'ar' ? 'en' : 'ar';
  applyLocale();
  // Re-render dynamic content
  const current = document.querySelector('.screen:not([hidden])')?.dataset.screen;
  if (current === 'costume') renderCostumes();
  if (current === 'detail') renderGarmentDetail();
  if (current === 'result') renderResult();
});

// ---- Navigation --------------------------------------------------------
function goTo(screen) {
  document.querySelectorAll('.screen').forEach(s => {
    s.hidden = s.dataset.screen !== screen;
  });
  document.getElementById('home-btn').hidden = screen === 'welcome';
  window.scrollTo(0, 0);

  if (screen === 'costume') renderCostumes();
  if (screen === 'detail') renderGarmentDetail();
  if (screen === 'capture') startCamera();
  if (screen !== 'capture') stopCamera();
  if (screen === 'processing') startGeneration();
  if (screen === 'result') renderResult();
}

document.getElementById('home-btn').addEventListener('click', reset);

// ---- Profile -----------------------------------------------------------
function setGender(g) {
  state.gender = g;
  goTo('costume');
}

// ---- Costume picker ----------------------------------------------------
function selectCostume(id) {
  const c = COSTUMES.find(x => x.id === id);
  if (!c) return;
  state.selectedCostume = c;
  goTo('detail');
}

function renderCostumes() {
  const grid = document.getElementById('costume-grid');
  const visible = state.gender
    ? COSTUMES.filter(c => c.imageGender === state.gender)
    : COSTUMES;
  grid.innerHTML = visible.map(c => {
    const name = state.locale === 'ar' ? c.nameAr : c.nameEn;
    return `
      <div class="costume-card" style="background-image: url('assets/costumes/${c.id}.jpg')"
           onclick="selectCostume('${c.id}')">
        <div class="costume-era">${c.era}</div>
        <div class="costume-name">${escapeHtml(name)}</div>
      </div>
    `;
  }).join('');
}

// ---- Garment detail ----------------------------------------------------
function renderGarmentDetail() {
  const c = state.selectedCostume;
  if (!c) return goTo('costume');
  const isAr = state.locale === 'ar';
  document.getElementById('garment-hero').style.backgroundImage = `url('assets/costumes/${c.id}.jpg')`;
  document.getElementById('garment-era').textContent = c.era;
  document.getElementById('garment-name').textContent = isAr ? c.nameAr : c.nameEn;
  document.getElementById('garment-region').textContent = isAr ? c.regionAr : c.regionEn;
  document.getElementById('garment-desc').textContent = isAr ? c.descriptionAr : c.descriptionEn;
  document.getElementById('garment-sig').textContent = isAr ? c.significanceAr : c.significanceEn;
  document.getElementById('garment-tech').textContent = isAr ? c.techniqueAr : c.techniqueEn;
  document.getElementById('garment-fact').textContent = isAr ? c.heritageFactAr : c.heritageFactEn;
}

// ---- Camera ------------------------------------------------------------
async function startCamera() {
  document.getElementById('capture-error').hidden = true;
  document.getElementById('webcam').hidden = false;
  document.getElementById('canvas').hidden = true;
  document.getElementById('capture-preview').hidden = true;
  document.getElementById('start-capture').hidden = false;
  document.getElementById('post-capture').hidden = true;
  document.getElementById('silhouette').style.display = 'block';

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 1707 } },
      audio: false,
    });
    const video = document.getElementById('webcam');
    video.srcObject = stream;
  } catch (e) {
    showCameraError(e.message);
  }
}

function stopCamera() {
  if (stream) {
    stream.getTracks().forEach(t => t.stop());
    stream = null;
  }
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
}

function showCameraError(msg) {
  document.getElementById('capture-error').hidden = false;
  document.getElementById('capture-error-msg').textContent = msg || 'Camera error';
  document.getElementById('start-capture').hidden = true;
}

function startCountdown() {
  if (!stream) return;
  let count = 3;
  const cd = document.getElementById('countdown');
  cd.hidden = false;
  cd.textContent = count;
  document.getElementById('start-capture').disabled = true;
  countdownTimer = setInterval(() => {
    count--;
    if (count <= 0) {
      clearInterval(countdownTimer);
      countdownTimer = null;
      cd.hidden = true;
      capture();
    } else {
      cd.textContent = count;
    }
  }, 1000);
}

function capture() {
  const video = document.getElementById('webcam');
  const canvas = document.getElementById('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  // Flip horizontally to match the mirrored live preview.
  ctx.translate(canvas.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0);
  state.capturedDataUrl = canvas.toDataURL('image/jpeg', 0.92);

  // Show captured photo, hide live preview & silhouette.
  document.getElementById('webcam').hidden = true;
  document.getElementById('silhouette').style.display = 'none';
  const preview = document.getElementById('capture-preview');
  preview.src = state.capturedDataUrl;
  preview.hidden = false;

  document.getElementById('start-capture').hidden = true;
  document.getElementById('start-capture').disabled = false;
  document.getElementById('post-capture').hidden = false;
  document.getElementById('post-capture').style.display = 'flex';
  stopCamera();
}

function retake() {
  startCamera();
}

function afterCapture() {
  goTo('processing');
}

// ---- Processing / FAL --------------------------------------------------
const STATUSES = {
  en: [
    'Mapping your posture to historical silhouettes…',
    'Weaving Tatreez patterns into the digital mirror…',
    'Aligning era textures and lighting…',
    'Rendering your reflection across time…',
  ],
  ar: [
    'نقوم برسم وضعيتك بناءً على صور تاريخية…',
    'ننسج زخارف التطريز في المرآة الرقمية…',
    'نوائم بين الإضاءة وملمس الحقبة…',
    'نعرض انعكاسك عبر الزمن…',
  ],
};

async function startGeneration() {
  document.getElementById('processing-error').hidden = true;
  const list = STATUSES[state.locale] || STATUSES.en;
  let i = 0;
  const statusEl = document.getElementById('status-text');
  statusEl.textContent = list[0];
  statusInterval = setInterval(() => {
    i = (i + 1) % list.length;
    statusEl.style.opacity = '0';
    setTimeout(() => {
      statusEl.textContent = list[i];
      statusEl.style.opacity = '1';
    }, 200);
  }, 3000);

  try {
    const c = state.selectedCostume;
    if (!c || !state.capturedDataUrl) {
      throw new Error('Missing costume or photo');
    }
    const isFemale = state.gender === 'female';
    const genderNoun = isFemale ? 'woman' : 'man';
    const costumeDesc = isFemale ? c.aiPromptFemale : c.aiPromptMale;

    const prompt = [
      `Photorealistic full-body heritage portrait of the same ${genderNoun} shown in the input photo,`,
      'preserving the original face, identity, age, skin tone, and expression exactly.',
      `Re-dress this ${genderNoun} as ${costumeDesc}.`,
      `This is the ${c.nameEn} (${c.era}, ${c.regionEn}) — ${c.descriptionEn}`,
      `Setting: ${c.aiBackground}.`,
      'Cinematic museum-gallery lighting, warm key light, subtle gold rim light,',
      'sharp focus on textile texture and embroidery details, shallow depth of field.',
      'Composition: 3:4 portrait, dignified posture, garment fully visible.',
      'No cartoon, no painting style, no text, no watermark.',
    ].join(' ');

    const res = await fetch(FAL_ENDPOINT, {
      method: 'POST',
      headers: {
        'Authorization': `Key ${FAL_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        image_urls: [state.capturedDataUrl],
        prompt,
        aspect_ratio: '3:4',
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`FAL ${res.status}: ${text.slice(0, 200)}`);
    }

    const data = await res.json();
    const url = data?.images?.[0]?.url;
    if (!url) throw new Error('No image returned');

    state.generatedImageUrl = url;
    clearInterval(statusInterval);
    statusInterval = null;
    setTimeout(() => goTo('result'), 600);
  } catch (e) {
    if (statusInterval) clearInterval(statusInterval);
    statusInterval = null;
    document.getElementById('processing-error').hidden = false;
    document.getElementById('processing-error-msg').textContent = e.message;
  }
}

// ---- Result ------------------------------------------------------------
function renderResult() {
  const c = state.selectedCostume;
  if (!c || !state.generatedImageUrl) return;
  const isAr = state.locale === 'ar';
  document.getElementById('result-img').src = state.generatedImageUrl;
  document.getElementById('result-name').textContent = isAr ? c.nameAr : c.nameEn;
  document.getElementById('result-region').textContent =
    `${c.era}  ·  ${isAr ? c.regionAr : c.regionEn}`;
}

// ---- Share dialog ------------------------------------------------------
let qr = null;

function openShareDialog() {
  const c = state.selectedCostume;
  if (!c || !state.generatedImageUrl) return;
  const name = state.locale === 'ar' ? c.nameAr : c.nameEn;
  const url = `${SHARE_BASE_URL}?img=${encodeURIComponent(state.generatedImageUrl)}&name=${encodeURIComponent(name)}`;

  const qrDiv = document.getElementById('qr');
  qrDiv.innerHTML = '';
  // qrcodejs renders into the container; instantiate fresh each time.
  qr = new QRCode(qrDiv, {
    text: url,
    width: 240,
    height: 240,
    colorDark: '#000000',
    colorLight: '#ffffff',
    correctLevel: QRCode.CorrectLevel.M,
  });
  document.getElementById('qr-costume').textContent = name;
  document.getElementById('share-modal').hidden = false;
}

function closeShareDialog() {
  document.getElementById('share-modal').hidden = true;
}

// ---- Reset -------------------------------------------------------------
function reset() {
  state.gender = null;
  state.selectedCostume = null;
  state.capturedDataUrl = null;
  state.generatedImageUrl = null;
  stopCamera();
  closeShareDialog();
  goTo('welcome');
}

// ---- Utilities ---------------------------------------------------------
function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ---- Boot --------------------------------------------------------------
applyLocale();
goTo('welcome');
