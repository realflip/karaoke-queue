// Singer camera: runs on a spare phone, tablet or laptop (index.html?cam=ROOM).
// Films the singer, adds a background or face filter, and streams the picture to the TV.
window.KQ_CAM = async function(ctx){
  const { room, T, $, toast, uid, pin, sha, iceDone } = ctx;
  const W = 640, H = 480;
  const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
  const out = $('camCv'); out.width = W; out.height = H;
  const g = out.getContext('2d');
  const video = document.createElement('video'); video.playsInline = true; video.muted = true;
  const frame = document.createElement('canvas'); frame.width = W; frame.height = H; const fg = frame.getContext('2d', { willReadFrequently:false });
  const mask = document.createElement('canvas'), mg = mask.getContext('2d');
  const small = document.createElement('canvas'); small.width = 80; small.height = 60; const sg = small.getContext('2d');
  let facing = 'user', stream = null, bg = 'none', fx = 'none', showOnTv = true, pc = null, offerId = '', stopped = false;
  let seg = null, face = null, mp = null, bgCanvas = null;

  const BGS = [['none', 'None'], ['blur', 'Blur'], ['stage', 'Stage'], ['concert', 'Concert'], ['disco', 'Disco'], ['neon', 'Neon'], ['city', 'City night'], ['sunset', 'Sunset'], ['beach', 'Beach'], ['space', 'Space']];
  // your own photos, kept on this device only
  const MYKEY = 'kq_cambg';
  let mine = []; try{ mine = JSON.parse(localStorage.getItem(MYKEY) || '[]'); }catch(e){}
  const saveMine = () => { try{ localStorage.setItem(MYKEY, JSON.stringify(mine)); return true; }catch(e){ return false; } };
  const imgCache = {};
  const myImg = id => { const m = mine.find(x => x.id === id); if (!m) return null; if (!imgCache[id]){ const im = new Image(); im.src = m.src; imgCache[id] = im; } return imgCache[id]; };
  const FXS = [['none', 'None'], ['shades', 'Shades'], ['crown', 'Crown'], ['hat', 'Party hat'], ['glow', 'Glow']];
  const chips = () => {
    $('camBg').innerHTML = BGS.map(b => '<button type="button" data-bg="' + b[0] + '" class="' + (b[0] === bg ? 'on' : '') + '">' + b[1] + '</button>').join('')
      + mine.map((m, i) => '<button type="button" data-bg="my:' + m.id + '" class="' + ('my:' + m.id === bg ? 'on' : '') + '" style="padding:3px 10px 3px 3px;display:inline-flex;align-items:center;gap:6px"><img alt="" src="' + m.src + '" style="width:44px;height:33px;object-fit:cover;border-radius:6px">Photo ' + (i + 1) + '</button>').join('')
      + '<button type="button" data-bg="add" class="ghost">+ Add your photo</button>'
      + (bg.startsWith('my:') ? '<button type="button" data-bg="del" class="ghost">Remove this photo</button>' : '');
    $('camFx').innerHTML = FXS.map(b => '<button type="button" data-fx="' + b[0] + '" class="' + (b[0] === fx ? 'on' : '') + '">' + b[1] + '</button>').join('');
  };
  const state = (txt, good) => { $('camState').textContent = txt; $('camState').className = 'tag ' + (good ? 'mint' : ''); };

  /* --- camera --- */
  async function startCam(){
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = await navigator.mediaDevices.getUserMedia({ video:{ facingMode:facing, width:{ ideal:640 }, height:{ ideal:480 } }, audio:false });
    video.srcObject = stream; await video.play();
  }

  /* --- Google MediaPipe: person cut-out for backgrounds, face points for filters (loaded only when needed) --- */
  function loadMP(){
    if (!mp) mp = (async () => {
      const V = await import(MP + '/vision_bundle.mjs');
      const files = await V.FilesetResolver.forVisionTasks(MP + '/wasm');
      return { V, files };
    })();
    return mp;
  }
  async function ensureSeg(){
    if (seg) return;
    $('camNote').textContent = 'Loading background effects…';
    const { V, files } = await loadMP();
    seg = await V.ImageSegmenter.createFromOptions(files, { baseOptions:{ modelAssetPath:'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite', delegate:'GPU' }, runningMode:'VIDEO', outputCategoryMask:false, outputConfidenceMasks:true });
    $('camNote').textContent = '';
  }
  async function ensureFace(){
    if (face) return;
    $('camNote').textContent = 'Loading face filters…';
    const { V, files } = await loadMP();
    face = await V.FaceLandmarker.createFromOptions(files, { baseOptions:{ modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task', delegate:'GPU' }, runningMode:'VIDEO', numFaces:1 });
    $('camNote').textContent = '';
  }

  /* --- painted backgrounds --- */
  function makeBg(kind){
    const c = document.createElement('canvas'); c.width = W; c.height = H; const b = c.getContext('2d');
    if (kind === 'stage'){
      b.fillStyle = '#1b1430'; b.fillRect(0, 0, W, H);
      [[90, '#ffd23f'], [330, '#ff3d7f'], [560, '#2de1c2']].forEach(([x, col]) => { b.globalAlpha = .22; b.fillStyle = col; b.beginPath(); b.moveTo(x - 30, 0); b.lineTo(x + 30, 0); b.lineTo(x + 170, H); b.lineTo(x - 170, H); b.fill(); });
      b.globalAlpha = 1; b.fillStyle = '#2a1f45'; b.fillRect(0, H * .8, W, H * .2);
    } else if (kind === 'beach'){
      let gr = b.createLinearGradient(0, 0, 0, H * .55); gr.addColorStop(0, '#4fb3e8'); gr.addColorStop(1, '#bfe8f7'); b.fillStyle = gr; b.fillRect(0, 0, W, H * .55);
      b.fillStyle = '#ffd96b'; b.beginPath(); b.arc(W * .8, H * .18, 40, 0, 7); b.fill();
      b.fillStyle = '#1f8fb8'; b.fillRect(0, H * .55, W, H * .15);
      b.fillStyle = '#f2d59b'; b.fillRect(0, H * .7, W, H * .3);
    } else if (kind === 'concert'){
      b.fillStyle = '#0b0618'; b.fillRect(0, 0, W, H);
      [['#ff3d7f', 60], ['#2de1c2', 230], ['#ffd23f', 410], ['#7a5cff', 580]].forEach(([col, x]) => { const gr = b.createRadialGradient(x, 0, 5, x, 0, 330); gr.addColorStop(0, col); gr.addColorStop(1, 'transparent'); b.globalAlpha = .55; b.fillStyle = gr; b.fillRect(0, 0, W, H); });
      b.globalAlpha = 1; b.fillStyle = '#05030b';
      for (let x = -20; x < W + 40; x += 34){ const hh = 70 + Math.random() * 40; b.beginPath(); b.arc(x, H - hh, 16, 0, 7); b.fill(); b.fillRect(x - 20, H - hh + 10, 40, hh); if (Math.random() < .3){ b.fillRect(x + 6, H - hh - 60, 8, 50); } }
    } else if (kind === 'disco'){
      const gr = b.createRadialGradient(W / 2, H * .25, 10, W / 2, H * .4, W * .8); gr.addColorStop(0, '#3b1d5e'); gr.addColorStop(1, '#0d0718'); b.fillStyle = gr; b.fillRect(0, 0, W, H);
      const cols = ['#ff3d7f', '#2de1c2', '#ffd23f', '#7a5cff', '#ff8a3d'];
      for (let i = 0; i < 140; i++){ b.globalAlpha = .25 + Math.random() * .5; b.fillStyle = cols[i % cols.length]; b.beginPath(); b.arc(Math.random() * W, Math.random() * H, 2 + Math.random() * 6, 0, 7); b.fill(); }
      b.globalAlpha = 1; b.strokeStyle = '#aaa'; b.lineWidth = 2; b.beginPath(); b.moveTo(W / 2, 0); b.lineTo(W / 2, H * .12); b.stroke();
      const r = 48; for (let y = -r; y < r; y += 10) for (let x = -r; x < r; x += 10){ if (x * x + y * y > r * r) continue; const v = 150 + Math.random() * 105; b.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 20 > 255 ? 255 : v + 20) + ')'; b.fillRect(W / 2 + x, H * .12 + r + y, 9, 9); }
    } else if (kind === 'neon'){
      b.fillStyle = '#0a0420'; b.fillRect(0, 0, W, H);
      const gr = b.createLinearGradient(0, 0, 0, H * .55); gr.addColorStop(0, '#24005a'); gr.addColorStop(1, '#ff3d7f'); b.fillStyle = gr; b.fillRect(0, 0, W, H * .55);
      b.fillStyle = '#ffd23f'; b.beginPath(); b.arc(W / 2, H * .55, 90, Math.PI, 0); b.fill();
      b.strokeStyle = '#2de1c2'; b.lineWidth = 2; b.shadowColor = '#2de1c2'; b.shadowBlur = 8;
      for (let i = 0; i <= 12; i++){ b.beginPath(); b.moveTo(W / 2, H * .55); b.lineTo(-W + i * W / 4, H); b.stroke(); }
      for (let y = H * .58, d = 6; y < H; y += d, d *= 1.35){ b.beginPath(); b.moveTo(0, y); b.lineTo(W, y); b.stroke(); }
      b.shadowBlur = 0;
    } else if (kind === 'city'){
      const gr = b.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#060b24'); gr.addColorStop(1, '#25165a'); b.fillStyle = gr; b.fillRect(0, 0, W, H);
      b.fillStyle = '#f4f1d0'; b.beginPath(); b.arc(W * .82, H * .16, 26, 0, 7); b.fill();
      for (let x = 0; x < W;){ const bw = 30 + Math.random() * 60, bh = 120 + Math.random() * 230; b.fillStyle = '#0c0a1e'; b.fillRect(x, H - bh, bw, bh);
        for (let wy = H - bh + 10; wy < H - 10; wy += 16) for (let wx = x + 6; wx < x + bw - 8; wx += 12) if (Math.random() < .45){ b.fillStyle = Math.random() < .8 ? '#ffd96b' : '#8fd3ff'; b.fillRect(wx, wy, 5, 8); }
        x += bw + 4; }
    } else if (kind === 'sunset'){
      const gr = b.createLinearGradient(0, 0, 0, H * .62); gr.addColorStop(0, '#3a1c71'); gr.addColorStop(.5, '#d76d77'); gr.addColorStop(1, '#ffaf7b'); b.fillStyle = gr; b.fillRect(0, 0, W, H * .62);
      b.fillStyle = '#ffd96b'; b.beginPath(); b.arc(W * .5, H * .62, 70, Math.PI, 0); b.fill();
      const sea = b.createLinearGradient(0, H * .62, 0, H); sea.addColorStop(0, '#c06a6a'); sea.addColorStop(1, '#2b1640'); b.fillStyle = sea; b.fillRect(0, H * .62, W, H * .38);
      b.fillStyle = '#1a0d22'; b.save(); b.translate(W * .1, H); b.rotate(-.12); b.fillRect(-6, -300, 12, 300);
      for (let i = 0; i < 7; i++){ b.save(); b.translate(0, -300); b.rotate(-1.4 + i * .45); b.beginPath(); b.ellipse(60, 0, 62, 11, 0, 0, 7); b.fill(); b.restore(); } b.restore();
    } else if (kind === 'space'){
      b.fillStyle = '#070a1f'; b.fillRect(0, 0, W, H);
      for (let i = 0; i < 160; i++){ b.fillStyle = 'rgba(255,255,255,' + Math.random() + ')'; b.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
      b.fillStyle = '#7a5cff'; b.beginPath(); b.arc(W * .82, H * .25, 50, 0, 7); b.fill();
      b.strokeStyle = '#c9b8ff'; b.lineWidth = 6; b.beginPath(); b.ellipse(W * .82, H * .25, 85, 18, -.3, 0, 7); b.stroke();
    }
    return c;
  }

  /* --- face filters, drawn on face points --- */
  function drawFace(lm){
    const p = i => ({ x:lm[i].x * W, y:lm[i].y * H });
    const L = p(33), R = p(263), top = p(10), chin = p(152);
    const ang = Math.atan2(R.y - L.y, R.x - L.x), eye = Math.hypot(R.x - L.x, R.y - L.y), fh = Math.hypot(chin.x - top.x, chin.y - top.y);
    g.save(); g.translate((L.x + R.x) / 2, (L.y + R.y) / 2); g.rotate(ang);
    if (fx === 'shades'){
      const w = eye * .62, h = eye * .36;
      g.fillStyle = '#0b0b10';
      [-1, 1].forEach(s => { g.beginPath(); if (g.roundRect) g.roundRect(s * eye * .5 - w / 2, -h / 2, w, h, h * .4); else g.rect(s * eye * .5 - w / 2, -h / 2, w, h); g.fill(); });
      g.fillRect(-eye * .2, -h * .3, eye * .4, h * .14);
      g.fillStyle = 'rgba(255,255,255,.35)'; [-1, 1].forEach(s => g.fillRect(s * eye * .5 - w * .3, -h * .3, w * .18, h * .12));
    } else if (fx === 'crown' || fx === 'hat'){
      g.translate(0, -fh * .62);
      if (fx === 'crown'){ g.font = Math.round(eye * 1.7) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText('👑', 0, eye * .25); }
      else {
        const w = eye * 1.3, h = eye * 1.6;
        g.fillStyle = '#ff3d7f'; g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.lineTo(0, -h); g.fill();
        g.fillStyle = '#ffd23f'; for (let i = 1; i < 4; i++){ g.beginPath(); g.arc((i - 2) * w * .18, -h * i / 4.5, eye * .07, 0, 7); g.fill(); }
        g.beginPath(); g.arc(0, -h, eye * .14, 0, 7); g.fill();
      }
    }
    g.restore();
  }

  /* --- draw loop --- */
  function render(){
    if (stopped) return;
    requestAnimationFrame(render);
    if (video.readyState < 2) return;
    const ts = performance.now(), vw = video.videoWidth, vh = video.videoHeight, s = Math.max(W / vw, H / vh);
    fg.save();
    if (facing === 'user'){ fg.translate(W, 0); fg.scale(-1, 1); }
    fg.drawImage(video, (W - vw * s) / 2, (H - vh * s) / 2, vw * s, vh * s);
    fg.restore();
    if (fx === 'glow'){   // soft, bright "beauty" look
      sg.drawImage(frame, 0, 0, 80, 60);
      fg.globalAlpha = .38; fg.drawImage(small, 0, 0, W, H); fg.globalAlpha = 1;
      fg.fillStyle = 'rgba(255,214,190,.10)'; fg.fillRect(0, 0, W, H);
    }
    let lm = null;
    if (face && (fx === 'shades' || fx === 'crown' || fx === 'hat')){
      try{ const r = face.detectForVideo(frame, ts); lm = r.faceLandmarks && r.faceLandmarks[0]; }catch(e){}
    }
    if (seg && bg !== 'none'){
      let ok = false;
      try{
        seg.segmentForVideo(frame, ts, r => {
          const m = r.confidenceMasks && r.confidenceMasks[0]; if (!m) return;
          const a = m.getAsFloat32Array(), mw = m.width, mh = m.height;
          if (mask.width !== mw){ mask.width = mw; mask.height = mh; }
          const id = mg.createImageData(mw, mh);
          for (let i = 0; i < a.length; i++) id.data[i * 4 + 3] = Math.max(0, Math.min(255, (a[i] - .35) * 640));
          mg.putImageData(id, 0, 0); ok = true;
        });
      }catch(e){}
      if (ok){
        if (bg === 'blur'){ sg.drawImage(frame, 0, 0, 80, 60); g.drawImage(small, 0, 0, W, H); }
        else if (bg.startsWith('my:')){ const im = myImg(bg.slice(3)); if (im && im.complete && im.naturalWidth) g.drawImage(im, 0, 0, W, H); else g.drawImage(frame, 0, 0); }
        else g.drawImage(bgCanvas || (bgCanvas = makeBg(bg)), 0, 0);
        fg.globalCompositeOperation = 'destination-in'; fg.drawImage(mask, 0, 0, W, H); fg.globalCompositeOperation = 'source-over';
        g.drawImage(frame, 0, 0);
      } else g.drawImage(frame, 0, 0);
    } else g.drawImage(frame, 0, 0);
    if (lm) drawFace(lm);
  }

  /* --- streaming to the TV (WebRTC; the room's database only passes the connection details) --- */
  async function connect(){
    if (stopped) return;
    if (pc) try{ pc.close(); }catch(e){}
    state('Connecting to the TV…');
    const id = uid(8), my = pc = new RTCPeerConnection({ iceServers:[{ urls:'stun:stun.l.google.com:19302' }] });
    const st = out.captureStream(24);
    st.getVideoTracks().forEach(t => my.addTrack(t, st));
    my.onconnectionstatechange = () => {
      if (my !== pc) return;
      if (my.connectionState === 'connected') state(showOnTv ? 'Live on the TV' : 'Connected (hidden)', true);
      if (my.connectionState === 'failed' || my.connectionState === 'disconnected'){ state('Reconnecting…'); setTimeout(() => { if (my === pc) connect(); }, 3000); }
    };
    await my.setLocalDescription(await my.createOffer());
    await iceDone(my);
    offerId = id;
    T.rtcSend('offer', { id, sdp:my.localDescription.sdp, on:showOnTv, sig:await sha('cam|' + pin + '|' + id) });
    setTimeout(() => { if (my === pc && my.connectionState !== 'connected') state('TV not answering. Is the party screen open?'); }, 12000);
  }
  T.rtcListen('answer', async a => {
    if (!a || a.id !== offerId || !pc || pc.signalingState !== 'have-local-offer') return;
    try{ await pc.setRemoteDescription({ type:'answer', sdp:a.sdp }); }catch(e){}
  });
  T.rtcListen('want', () => { if (!stopped && (!pc || pc.connectionState !== 'connected')) connect(); });

  /* --- controls --- */
  $('camBg').onclick = async e => {
    const b = e.target.closest('[data-bg]'); if (!b) return;
    if (b.dataset.bg === 'add'){ $('camFile').click(); return; }
    if (b.dataset.bg === 'del'){
      const id = bg.slice(3); mine = mine.filter(x => x.id !== id); delete imgCache[id]; saveMine(); bg = 'none'; chips(); return;
    }
    bg = b.dataset.bg; bgCanvas = null; chips();
    if (bg !== 'none') try{ await ensureSeg(); }catch(err){ $('camNote').textContent = "Background effects couldn't load on this device."; bg = 'none'; chips(); }
  };
  $('camFile').onchange = async () => {   // turn a photo into a background: crop to fit, shrink, keep on this device
    const f = $('camFile').files[0]; $('camFile').value = ''; if (!f) return;
    const url = URL.createObjectURL(f), im = new Image();
    try{ await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = url; }); }
    catch(e){ toast("That file isn't a photo this device can open."); return; }
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const k = Math.max(W / im.naturalWidth, H / im.naturalHeight);
    x.drawImage(im, (W - im.naturalWidth * k) / 2, (H - im.naturalHeight * k) / 2, im.naturalWidth * k, im.naturalHeight * k);
    URL.revokeObjectURL(url);
    const m = { id:uid(6), src:c.toDataURL('image/jpeg', .8) };
    mine.push(m);
    while (mine.length > 12) mine.shift();
    while (!saveMine() && mine.length > 1) mine.shift();
    bg = 'my:' + m.id; chips();
    try{ await ensureSeg(); }catch(err){ $('camNote').textContent = "Background effects couldn't load on this device."; bg = 'none'; chips(); }
    toast('Photo added as a background');
  };
  $('camFx').onclick = async e => {
    const b = e.target.closest('[data-fx]'); if (!b) return;
    fx = b.dataset.fx; chips();
    if (fx === 'shades' || fx === 'crown' || fx === 'hat') try{ await ensureFace(); }catch(err){ $('camNote').textContent = "Face filters couldn't load on this device."; fx = 'none'; chips(); }
  };
  $('camOn').onchange = () => { showOnTv = $('camOn').checked; T.rtcSend('cam', { id:offerId, on:showOnTv }); state(showOnTv ? 'Live on the TV' : 'Hidden from the TV', showOnTv); };
  $('camFlip').onclick = async () => { facing = facing === 'user' ? 'environment' : 'user'; try{ await startCam(); }catch(e){ toast("Couldn't switch cameras."); } };
  $('camStop').onclick = () => {
    stopped = true; if (pc) try{ pc.close(); }catch(e){}
    if (stream) stream.getTracks().forEach(t => t.stop());
    T.rtcSend('cam', { id:offerId, on:false }); state('Camera stopped');
    $('camStop').textContent = 'Stopped. Reload to start again'; $('camStop').disabled = true;
  };

  chips();
  try{ await startCam(); }
  catch(e){ state('No camera'); toast('Allow camera access for this page, then reload.', 7000); return; }
  render(); connect();
};
