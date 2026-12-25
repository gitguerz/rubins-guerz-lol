// Rubin's Auto Detailing: wash it, coat it, watch it rain.
// Step 1: a glossy blue door is caked in mud; drag (or point your hand) to pressure-wash it off.
// Step 2: swipe across to apply the ceramic coating. Step 3: rain falls and beads up and rolls off.
// Also: the whole page switches between English and Spanish.

const canvas = document.getElementById('panel');                     // the stage
const ctx = canvas.getContext('2d');                                 // its pen
const dirt = document.createElement('canvas');                       // a hidden layer of mud
const dctx = dirt.getContext('2d', { willReadFrequently: true });    // its pen; read back to see how clean it is
const hint = document.getElementById('hint');                        // the line that says what to do
const autoBtn = document.getElementById('auto');                     // the do-it-for-me button (changes per step)
const handBtn = document.getElementById('hand-on');                  // "Use my hand"
const still = matchMedia('(prefers-reduced-motion: reduce)').matches; // people who asked for less motion

// ---------- words, in both languages ----------
const ES = {
  concept: 'Página de muestra hecha por <a href="https://guerz.lol/websites.html">Guerz</a>. No es el sitio oficial de Rubin. El panel del carro y el agua están dibujados con código.',
  nav1: 'Servicios', nav2: 'Reseñas', nav3: 'Horario y visita', whatsapp: 'WhatsApp a Rubin',
  h1: 'Lávalo. Cúbrelo. <span>Mira la lluvia.</span>', step1: 'Lavar', step2: 'Cubrir', step3: 'Prueba de lluvia',
  hint1: 'Arrastra sobre el lodo para quitarlo a presión.', auto: 'Lávalo por mí', hand: 'Usar mi mano', call: 'Llamar al 845-542-2688',
  privacy: 'La cámara se queda en tu dispositivo. Nada se graba ni se sube.',
  servicesTitle: 'Por dentro y por fuera, cada rincón', years: 'Casi 28 años detallando, según cuenta el propio Rubin.',
  sv1: 'Lavado y exterior', sv1p: 'Lavado y detallado hasta que vuelve el brillo.',
  sv2: 'Interior completo', sv2p: 'Asientos, alfombras, tapetes y cada superficie, para el carro de diario y para el que ha sufrido.',
  sv3: 'Manchas y cuero', sv3p: 'Hasta las manchas que ya diste por perdidas. Una clienta tuvo pintura en su cuero por años.',
  sv4: 'Recubrimiento cerámico', sv4p: 'Para carros que viven afuera. El agua hace gotas y resbala, igual que en la demostración de arriba.',
  quoteNote: 'Cada carro es distinto, así que el precio es por cotización. Manda una foto por WhatsApp.',
  reviewsTitle: 'en 74 reseñas de Google', count: '73 de 74 son de cinco estrellas.', cite3: 'Carro nuevo, estacionado afuera',
  replies: 'Rubin contesta sus reseñas, casi siempre con una palabra: "Gracias."',
  visitTitle: '130 Temple Hill Road', visitP: 'En inglés o en español, llama o escribe por WhatsApp para hacer tu cita.', directions: 'Cómo llegar',
  hours: 'Horario', d1: 'Lunes', d2: 'Martes', d3: 'Miércoles', d4: 'Jueves', d5: 'Viernes', d6: 'Sábado', d0: 'Domingo', closed: 'Cerrado',
  foot1: 'Rubin’s Auto Detailing, 130 Temple Hill Rd, New Windsor, NY. Horario y reseñas de Google; las citas son exactas y se quedan en el idioma en que se escribieron.',
  foot2: 'Página de muestra por <a href="https://guerz.lol/websites.html">Guerz</a>, diciembre de 2026. El seguimiento de la mano funciona en tu dispositivo.',
};
const LIVE = {                                                       // lines the script changes as you play
  en: { progress: n => `${n}% clean. Keep going.`, hint2: 'Clean. Now coat it: swipe across the door.', hint3: 'Coated. Here comes the rain…', hint4: 'That’s ceramic. Water can’t hold on.', auto2: 'Coat it for me', auto3: 'Do it again', handOff: 'Camera off', handStart: 'Starting camera…', handNo: 'Camera unavailable', handHint: 'Point at the door. Your hand is the wand.', open: 'Open now', closed: 'Closed now' },
  es: { progress: n => `${n}% limpio. Sigue.`, hint2: 'Limpio. Ahora el recubrimiento: desliza a lo ancho de la puerta.', hint3: 'Recubierto. Aquí viene la lluvia…', hint4: 'Eso es cerámica. El agua no se queda.', auto2: 'Cúbrelo por mí', auto3: 'Otra vez', handOff: 'Apagar cámara', handStart: 'Abriendo cámara…', handNo: 'Cámara no disponible', handHint: 'Apunta a la puerta. Tu mano es la manguera.', open: 'Abierto ahora', closed: 'Cerrado ahora' },
};
const EN = {};                                                       // the English, read from the page once
document.querySelectorAll('[data-i18n]').forEach(el => { EN[el.dataset.i18n] = el.innerHTML; }); // remember it
let lang = 'en';                                                     // current language
const L = () => LIVE[lang];                                          // the live lines for it
function setLang(next) {                                             // switch the whole page
  lang = next; const dict = lang === 'es' ? ES : EN;
  document.querySelectorAll('[data-i18n]').forEach(el => { const v = dict[el.dataset.i18n]; if (v) el.innerHTML = v; }); // our own fixed strings only
  document.documentElement.lang = lang;                              // tell browsers and screen readers
  const b = document.getElementById('lang'); b.textContent = lang === 'es' ? 'EN' : 'ES'; b.setAttribute('aria-label', lang === 'es' ? 'English' : 'Español'); // the switch shows the other language
  refreshLive(); openState();                                        // the changing lines too
}
document.getElementById('lang').addEventListener('click', () => setLang(lang === 'en' ? 'es' : 'en')); // the switch

// ---------- the panel ----------
let W = 0, H = 0, dpr = 1, step = 1, dirtLeft = 1, coat = [], beads = [], drops = [], spray = []; // state
let nozzle = null, spraying = false, lastCoatX = null, rainStart = 0;  // where the wand points, spraying?, coat tracking, rain clock
const BINS = 24;                                                     // the coat is tracked in strips across the door

function size() {                                                    // fit to the canvas, mud and all
  const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; dpr = Math.min(devicePixelRatio || 1, 2); // CSS size, sharpness
  canvas.width = dirt.width = Math.round(W * dpr); canvas.height = dirt.height = Math.round(H * dpr); // pixels
  dctx.setTransform(dpr, 0, 0, dpr, 0, 0); if (step === 1) muddy(); else dctx.clearRect(0, 0, W, H); // fresh mud if we're still washing
}
function muddy() {                                                   // cake the door in mud, heavier at the bottom
  dctx.globalCompositeOperation = 'source-over'; dctx.clearRect(0, 0, W, H);
  const base = dctx.createLinearGradient(0, 0, 0, H); base.addColorStop(0, '#8a7458'); base.addColorStop(.5, '#6b5238'); base.addColorStop(1, '#4a3826'); // dusty up top, caked mud low
  dctx.fillStyle = base; dctx.fillRect(0, 0, W, H);                  // one solid layer of grime
  const MUD = ['#5c4630', '#6b5238', '#4e3b28', '#7a6044', '#3f2f20']; // only browns
  for (let i = 0; i < 700; i++) {                                    // clumps and splatters
    const y = H * Math.pow(Math.random(), .55), x = Math.random() * W, r = 3 + Math.random() * (6 + y / H * 22); // more, bigger mud low on the door
    dctx.fillStyle = MUD[(Math.random() * MUD.length) | 0]; dctx.globalAlpha = .55 + Math.random() * .45; // a brown, mostly solid
    dctx.beginPath(); dctx.ellipse(x, y, r, r * (.6 + Math.random() * .6), Math.random() * 3, 0, 7); dctx.fill();
  }
  for (let i = 0; i < 40; i++) { const x = Math.random() * W, y0 = H * (.35 + Math.random() * .4); dctx.fillStyle = '#4a3826'; dctx.globalAlpha = .7; dctx.fillRect(x, y0, 2 + Math.random() * 3, H - y0); } // drips running down
  dctx.globalAlpha = 1;                                              // back to normal
  dirtLeft = 1;                                                      // all dirty
}
function measure() {                                                 // how much mud is left (sampled on a grid)
  const d = dctx.getImageData(0, 0, dirt.width, dirt.height).data; let dirty = 0, n = 0;
  for (let gy = 0; gy < 16; gy++) for (let gx = 0; gx < 40; gx++) { const x = Math.floor((gx + .5) / 40 * dirt.width), y = Math.floor((gy + .5) / 16 * dirt.height); if (d[(y * dirt.width + x) * 4 + 3] > 60) dirty++; n++; }
  dirtLeft = dirty / n;                                              // share still dirty
}

// ---------- the wand ----------
function blast(x, y) {                                               // pressure water hits the door at x,y
  if (step === 1) {                                                  // washing: knock mud off
    dctx.globalCompositeOperation = 'destination-out';               // erase
    const r = Math.max(30, W * .045), g = dctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(0,0,0,.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); // a soft hit
    dctx.fillStyle = g; dctx.fillRect(x - r, y - r, r * 2, r * 2); dctx.globalCompositeOperation = 'source-over';
  }
  if (!still) for (let i = 0; i < 6; i++) { const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 5; spray.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, life: 1 }); } // mist and splash
}
function coatAt(x) {                                                 // the applicator passes over x
  const b = Math.max(0, Math.min(BINS - 1, Math.floor(x / W * BINS))); // which strip
  const a = lastCoatX === null ? b : lastCoatX; for (let k = Math.min(a, b); k <= Math.max(a, b); k++) coat[k] = performance.now(); // fill every strip between moves
  lastCoatX = b;
}
function act(x, y) {                                                 // the wand or applicator does its thing here
  nozzle = [x, y];
  if (step === 1) blast(x, y);                                       // wash
  else if (step === 2) coatAt(x);                                    // coat
}
function local(e) { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; } // event to CSS pixels
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); spraying = true; act(...local(e)); }); // trigger pulled
canvas.addEventListener('pointermove', e => { const p = local(e); nozzle = p; if (spraying) act(...p); }); // moving the wand
canvas.addEventListener('pointerup', () => { spraying = false; lastCoatX = null; check(); }); // trigger released
canvas.addEventListener('pointerleave', () => { if (!spraying) nozzle = null; }); // off the door

function check() {                                                   // move to the next step when this one's done
  if (step === 1) {
    measure();
    if (dirtLeft < .06) { dctx.clearRect(0, 0, W, H); step = 2; coat = []; lastCoatX = null; refreshLive(); } // clean: on to the coat
    else hint.textContent = L().progress(Math.round((1 - dirtLeft) * 100)); // how clean so far
  } else if (step === 2 && coat.filter(Boolean).length >= BINS) { step = 3; rainStart = performance.now(); refreshLive(); } // coated: let it rain
}
function refreshLive() {                                             // the step pills, hint and button for where we are
  ['s1', 's2', 's3'].forEach((id, i) => { const el = document.getElementById(id); el.classList.toggle('on', i + 1 === step && !(step === 3 && rainStart && performance.now() - rainStart > 4500)); el.classList.toggle('done', i + 1 < step || (step === 3 && performance.now() - rainStart > 4500)); }); // pills
  if (step === 1) { hint.textContent = lang === 'es' ? ES.hint1 : EN.hint1; autoBtn.textContent = lang === 'es' ? ES.auto : EN.auto; } // wash
  if (step === 2) { hint.textContent = L().hint2; autoBtn.textContent = L().auto2; } // coat
  if (step === 3) { hint.textContent = performance.now() - rainStart > 4500 ? L().hint4 : L().hint3; autoBtn.textContent = L().auto3; } // rain
}

// ---------- do it for me ----------
let auto = null;                                                     // an automatic pass, when running
autoBtn.addEventListener('click', () => {
  if (step === 3) { step = 1; muddy(); beads = []; drops = []; coat = []; rainStart = 0; refreshLive(); return; } // start over
  auto = { t: 0, step };                                             // run this step for them
});
function runAuto(dt) {
  if (!auto) return;
  auto.t += dt * (still ? 4 : .28);                                  // progress
  const t = Math.min(1, auto.t);
  if (auto.step === 1) { const rows = 5, row = Math.floor(t * rows * .999), u = (t * rows) % 1, x = (row % 2 ? 1 - u : u) * W, y = H * (row + .5) / rows; act(x, y); act(x, y + H * .06); act(x, y - H * .06); } // sweep back and forth, top to bottom
  else if (auto.step === 2) act(t * W, H * .5);                      // one long swipe
  if (t >= 1) { if (auto.step === 1) { dctx.clearRect(0, 0, W, H); } auto = null; nozzle = null; lastCoatX = null; check(); if (step === 1) check(); } // done
}

// ---------- drawing ----------
function paintDoor(t) {                                              // a glossy blue door with garage-light reflections
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a63c4'); g.addColorStop(.45, '#0b3d91'); g.addColorStop(1, '#06204f'); // deep blue, lighter up top
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const shine = ctx.createLinearGradient(0, 0, W, 0);                // two soft light strips reflected across the door
  shine.addColorStop(0, 'rgba(255,255,255,0)'); shine.addColorStop(.28, 'rgba(255,255,255,.05)'); shine.addColorStop(.33, 'rgba(255,255,255,.42)'); shine.addColorStop(.37, 'rgba(255,255,255,.05)'); shine.addColorStop(.7, 'rgba(255,255,255,.04)'); shine.addColorStop(.74, 'rgba(255,255,255,.28)'); shine.addColorStop(.78, 'rgba(255,255,255,0)');
  ctx.fillStyle = shine; for (let k = 0; k < 20; k++) { ctx.globalAlpha = Math.sin((k + .5) / 20 * Math.PI); ctx.fillRect(0, H * (.06 + k * .027), W, H * .027 + 1); } ctx.globalAlpha = 1; // on the upper half, fading in and out so there are no hard edges
  ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(W * .52, 0); ctx.lineTo(W * .5, H); ctx.stroke(); // the seam between the doors
  ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, H * .62); ctx.quadraticCurveTo(W * .5, H * .58, W, H * .63); ctx.stroke(); // the body crease
  for (const hx of [.36, .86]) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.roundRect(W * hx - 46, H * .4, 92, 22, 11); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.beginPath(); ctx.roundRect(W * hx - 40, H * .4 + 3, 80, 6, 3); ctx.fill(); } // door handles
  coat.forEach((c, k) => { if (!c || still) return; const age = (performance.now() - c) / 900; if (age >= 1) return; const x = Math.floor(k / BINS * W), w = Math.ceil(W / BINS); ctx.fillStyle = `rgba(255,210,63,${.25 * (1 - age)})`; ctx.fillRect(x, 0, w, H); }); // a fading flash of wax where it's applied
  if (step === 3) { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(.5, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); } // once coated, the whole door has a deeper gloss, evenly
}
function rain(dt) {                                                  // drops fall; on the coated door they bead and roll off
  if (step !== 3 || still && beads.length > 60) return;
  for (let i = 0; i < 3; i++) drops.push({ x: Math.random() * W, y: -10, v: 9 + Math.random() * 5 }); // new rain
  for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.y += d.v; if (d.y > Math.random() * H) { drops.splice(i, 1); beads.push({ x: d.x, y: d.y, r: 2 + Math.random() * 5, v: 0 }); } } // a drop lands and becomes a bead
  for (let i = beads.length - 1; i >= 0; i--) { const b = beads[i]; b.v += .02 * b.r; b.y += b.v; b.x += Math.sin(b.y / 30 + b.r) * .2; if (b.y > H + 10) beads.splice(i, 1); } // beads slide down, bigger ones faster, and roll off the bottom
  if (beads.length > 500) beads.splice(0, beads.length - 500);       // keep it light
  if (performance.now() - rainStart > 4500 && hint.textContent !== L().hint4) refreshLive(); // the payoff line
}
function draw(t) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); // fresh
  paintDoor(t);                                                      // the door
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(dirt, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // the mud on top
  for (let i = spray.length - 1; i >= 0; i--) { const p = spray[i]; p.x += p.vx; p.y += p.vy; p.vy += .25; p.life -= .04; if (p.life <= 0) { spray.splice(i, 1); continue; } ctx.fillStyle = `rgba(230,244,255,${p.life * .8})`; ctx.fillRect(p.x, p.y, 2.5, 2.5); } // water mist
  ctx.strokeStyle = 'rgba(200,225,255,.5)'; ctx.lineWidth = 1.2; for (const d of drops) { ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 1, d.y - 12); ctx.stroke(); } // falling rain
  for (const b of beads) { ctx.fillStyle = 'rgba(160,200,255,.35)'; ctx.beginPath(); ctx.ellipse(b.x, b.y, b.r, b.r * 1.15, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(b.x - b.r * .35, b.y - b.r * .4, Math.max(.8, b.r * .3), 0, 7); ctx.fill(); } // beads: a clear drop with a bright highlight
  if (nozzle) {                                                      // the wand or applicator
    const [x, y] = nozzle;
    if (step === 1) { ctx.strokeStyle = 'rgba(230,244,255,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, Math.max(30, W * .045), 0, 7); ctx.stroke(); } // the spray's footprint
    if (step === 2) { ctx.fillStyle = 'rgba(255,210,63,.9)'; ctx.fillRect(x - 14, H * .08, 28, H * .84); } // the coating applicator, a tall pad
  }
}

// ---------- hand tracking ----------
let landmarker = null, camOn = false, lastCheck = 0;                // hand model and camera state
handBtn.addEventListener('click', async () => {                      // "Use my hand"
  if (camOn) { stopCam(); return; }                                  // pressing again turns it off
  handBtn.textContent = L().handStart;                               // working on it
  try {
    const video = document.getElementById('cam');                    // hidden video
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 640, height: 480 } }); // front camera
    await video.play();                                              // start the feed
    if (!landmarker) {                                               // load the hand model once
      const vision = await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs'); // MediaPipe
      const files = await vision.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'); // its engine
      landmarker = await vision.HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate: 'GPU' }, runningMode: 'VIDEO', numHands: 1 }); // one hand
    }
    camOn = true; handBtn.setAttribute('aria-pressed', 'true'); handBtn.textContent = L().handOff; // on
    hint.textContent = L().handHint;                                 // new instruction
    watch(video);                                                    // start watching
  } catch (err) { handBtn.textContent = L().handNo; }               // no camera or no permission
});
function watch(video) {                                              // follow the index fingertip
  if (!camOn) return;
  const res = landmarker.detectForVideo(video, performance.now());   // find the hand
  const h = res.landmarks && res.landmarks[0];                       // first hand
  if (h) { act((1 - h[8].x) * W, h[8].y * H); if (performance.now() - lastCheck > 400) { check(); lastCheck = performance.now(); } } // spray where it points, check now and then
  else { nozzle = null; lastCoatX = null; }                          // no hand
  requestAnimationFrame(() => watch(video));                         // next frame
}
function stopCam() {                                                 // camera off
  camOn = false; nozzle = null; const v = document.getElementById('cam');
  if (v.srcObject) v.srcObject.getTracks().forEach(t => t.stop());   // release the camera
  v.srcObject = null; handBtn.setAttribute('aria-pressed', 'false'); handBtn.textContent = lang === 'es' ? ES.hand : EN.hand; refreshLive(); // back to start
}

// ---------- loop ----------
let prev = performance.now();                                        // frame timing
function frame(t) { const dt = Math.min(.05, (t - prev) / 1000); prev = t; runAuto(dt); rain(dt); draw(t); requestAnimationFrame(frame); } // one frame
size(); addEventListener('resize', () => { if (canvas.getBoundingClientRect().width !== W) size(); }); // fit, refit when the width changes
requestAnimationFrame(frame);                                        // go

// ---------- open now, and today's row ----------
function openState() {
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' })); // shop time
  const d = now.getDay(), m = now.getHours() * 60 + now.getMinutes(); // weekday, minutes since midnight
  const badge = document.getElementById('open-badge'), open = d !== 0 && m >= 480 && m < 1080; // 8 to 6, closed Sundays
  badge.classList.toggle('is-open', open); badge.textContent = open ? L().open : L().closed; // open or not
  document.querySelectorAll('.week tr').forEach(r => r.classList.toggle('is-today', r.dataset.days === String(d))); // today
}
openState();
if ((navigator.language || '').toLowerCase().startsWith('es')) setLang('es'); // Spanish browsers start in Spanish (after everything is set up)
