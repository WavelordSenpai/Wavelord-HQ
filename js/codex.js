/* WAVELORD CODEX UI ENGINE — Reusable vertical-breathe system ONLY (zero demo content)
   - Fixed width (100%, max 520px), height breathes vertically 90px..620px
   - No transform:scale(), no horizontal expansion
   - Tap = smooth 280ms open/close (140px <-> 480px)
   - 2-finger vertical pinch = live breathe via updateCardVisual() only (zero re-render)
   - 1-finger drag = move card in DYNAMIC mode only
   - Camera mode = optional lazy-loaded MediaPipe Hands vertical pinch breathe */
(function(global){
  const MIN_H = 90;
  const MAX_H = 620;
  const CLOSED_H = 140;
  const OPEN_H = 480;
  const DEFAULT_H = 150;
  const DYNAMIC_DECK_SIZE = 12;

  function esc(s){
    return String(s == null ? '' : s)
      .replace(/&/g,'&amp;')
      .replace(/</g,'&lt;')
      .replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;');
  }

  function loadScript(src){
    return new Promise((resolve, reject) => {
      if(document.querySelector('script[data-codex-src="'+src+'"]')) return resolve();
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.setAttribute('data-codex-src', src);
      s.onload = resolve;
      s.onerror = () => reject(new Error('Failed to load ' + src));
      document.head.appendChild(s);
    });
  }

  function notify(msg){
    if(typeof global.showToast === 'function') global.showToast(msg);
  }

  function createEngine(config){
    const storageKey = 'wl_view_' + (config.key || 'section');
    const themeClass = config.themeClass || '';
    const root = document.getElementById(config.rootId);
    if(!root) return null;

    let viewMode = 'static';
    try{
      if(localStorage.getItem(storageKey) === 'codex') viewMode = 'codex';
    }catch(e){}

    let codexMode = 'STATIC'; // STATIC (locked vertical stack, breathe only) | DYNAMIC (free drag + breathe)
    let items = [];
    let cards = [];
    let deckPage = 0;
    let zCounter = 10;

    // Camera state
    let camOn = false;
    let camStream = null;
    let camInstance = null;
    let camVideo = null;
    let camCard = null;
    let camBaseH = DEFAULT_H;
    let camStartYDist = 0;
    let lastPinch = false;
    let pinchStartTime = 0;

    // Build reusable chrome
    root.classList.add('codex-root');
    if(themeClass) root.classList.add(themeClass);
    root.innerHTML = `
      <div class="codex-head">
        <div class="codex-head-title">
          <b>${esc(config.title || 'CODEX UI')}</b>
          <small>VERTICAL BREATHE • REAL-TIME • FIXED WIDTH</small>
        </div>
        <div class="codex-chip" id="cxChip">STATIC • BREATHE</div>
      </div>
      <div class="codex-pager" id="cxPager">
        <button type="button" id="cxPrev">← Prev</button>
        <span id="cxPageInfo">Deck 1 / 1</span>
        <button type="button" id="cxNext">Next →</button>
      </div>
      <div class="codex-stage is-static" id="cxStage"></div>
    `;

    // Global fixed controls / readout / cursor appended once
    let controls = document.getElementById('cxControls');
    if(!controls){
      controls = document.createElement('div');
      controls.className = 'codex-controls';
      controls.id = 'cxControls';
      controls.innerHTML = `
        <div class="codex-modes">
          <button type="button" id="cxBtnStatic" class="on">▣ STATIC</button>
          <button type="button" id="cxBtnDynamic">✦ DYNAMIC</button>
          <button type="button" id="cxCamBtn">📷 CAMERA</button>
        </div>
        <div class="codex-hint" id="cxHint">STATIC: Tap = open/close • 2-finger vertical pinch = breathe LIVE • Width locked</div>
      `;
      document.body.appendChild(controls);
    }

    let read = document.getElementById('codexRead');
    if(!read){
      read = document.createElement('div');
      read.id = 'codexRead';
      document.body.appendChild(read);
    }

    let cursor = document.getElementById('codexCursor');
    if(!cursor){
      cursor = document.createElement('div');
      cursor.id = 'codexCursor';
      document.body.appendChild(cursor);
    }

    const stage = root.querySelector('#cxStage');
    const chip = root.querySelector('#cxChip');
    const pager = root.querySelector('#cxPager');
    const pageInfo = root.querySelector('#cxPageInfo');
    const prevBtn = root.querySelector('#cxPrev');
    const nextBtn = root.querySelector('#cxNext');
    const btnStatic = controls.querySelector('#cxBtnStatic');
    const btnDynamic = controls.querySelector('#cxBtnDynamic');
    const camBtn = controls.querySelector('#cxCamBtn');
    const hint = controls.querySelector('#cxHint');

    function defaultHint(){
      return codexMode === 'DYNAMIC'
        ? 'DYNAMIC: 1-finger drag = move • 2-finger vertical pinch = breathe LIVE • Tap = open/close'
        : 'STATIC: Cards locked • 2-finger vertical pinch = breathe LIVE • Tap = open/close';
    }

    function updateCardVisual(c){
      const h = c.h;
      c.el.style.height = h + 'px';
      if(c.hLabel){
        const stateLabel = h < 120 ? 'CONTRACTED ↓' : h < 230 ? 'MEDIUM' : h < 380 ? 'EXPANDED ↑↓' : 'FULL ↑↓';
        c.hLabel.textContent = Math.round(h) + 'px • ' + stateLabel;
      }
      // Live continuous opacity: (h - threshold) / 60
      const o1 = Math.max(0, Math.min(1, (h - 140) / 60));
      const o2 = Math.max(0, Math.min(1, (h - 260) / 60));
      const o3 = Math.max(0, Math.min(1, (h - 420) / 60));
      c.sec1.style.opacity = o1;
      c.sec1.style.maxHeight = o1 > 0 ? '200px' : '0px';
      c.sec2.style.opacity = o2;
      c.sec2.style.maxHeight = o2 > 0 ? '280px' : '0px';
      c.sec3.style.opacity = o3;
      c.sec3.style.maxHeight = o3 > 0 ? '360px' : '0px';
    }

    function animateHeight(c, target){
      if(c._raf) cancelAnimationFrame(c._raf);
      const start = c.h;
      const t0 = performance.now();
      const dur = 280;
      function step(now){
        const p = Math.min(1, (now - t0) / dur);
        const ease = 1 - Math.pow(1 - p, 3);
        c.h = start + (target - start) * ease;
        updateCardVisual(c);
        if(p < 1) c._raf = requestAnimationFrame(step);
        else c._raf = null;
      }
      c._raf = requestAnimationFrame(step);
    }

    function clampDynamicXY(c, x, y){
      const stageW = stage.clientWidth || Math.min(window.innerWidth, 560);
      const cardW = c.el.offsetWidth || Math.min(stageW - 20, 520);
      const halfW = cardW / 2;
      const minX = Math.min(halfW + 6, stageW / 2);
      const maxX = Math.max(stageW - halfW - 6, stageW / 2);
      const maxY = Math.max(8, (stage.clientHeight || 520) - 96);
      return {
        x: Math.max(minX, Math.min(maxX, x)),
        y: Math.max(8, Math.min(maxY, y))
      };
    }

    function attachCardEvents(c){
      const el = c.el;
      const touches = new Map();
      let startYDist = 0, baseH = DEFAULT_H;
      let startX = 0, startY = 0, baseX = 0, baseY = 0;
      let moved = false, tapStart = 0;
      let mouseDragging = false, mStartX = 0, mStartY = 0, mBaseX = 0, mBaseY = 0, mMoved = false;

      function isInteractive(target){
        return !!(target && target.closest && target.closest('a, button, input, textarea'));
      }

      el.addEventListener('touchstart', e => {
        if(isInteractive(e.target)) return;
        for(const t of e.changedTouches) touches.set(t.identifier, { x: t.clientX, y: t.clientY });

        if(touches.size === 1){
          tapStart = Date.now();
          moved = false;
          const t = [...touches.values()][0];
          startX = t.x; startY = t.y;
          baseX = c.x; baseY = c.y;
          if(codexMode === 'DYNAMIC'){
            e.preventDefault();
            e.stopPropagation();
            el.style.zIndex = ++zCounter;
          }
        }
        if(touches.size >= 2){
          e.preventDefault();
          e.stopPropagation();
          moved = true;
          const p = [...touches.values()];
          startYDist = Math.abs(p[0].y - p[1].y);
          baseH = c.h;
          el.classList.add('sel');
          read.style.display = 'block';
          read.textContent = `${c.data.title} — ${Math.round(c.h)}px`;
        }
      }, { passive: false });

      el.addEventListener('touchmove', e => {
        if(isInteractive(e.target) && touches.size === 0) return;
        for(const t of e.changedTouches) touches.set(t.identifier, { x: t.clientX, y: t.clientY });

        if(touches.size === 1){
          const t = [...touches.values()][0];
          const dx = t.x - startX;
          const dy = t.y - startY;
          if(Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;
          if(codexMode === 'DYNAMIC'){
            e.preventDefault();
            e.stopPropagation();
            const pos = clampDynamicXY(c, baseX + dx, baseY + dy);
            c.x = pos.x; c.y = pos.y;
            el.style.left = c.x + 'px';
            el.style.top = c.y + 'px';
            hint.textContent = `DRAGGING ${c.data.title} — LIVE`;
          }
        } else if(touches.size >= 2 && startYDist > 10){
          e.preventDefault();
          e.stopPropagation();
          const p = [...touches.values()];
          const curY = Math.abs(p[0].y - p[1].y);
          const ratio = curY / startYDist;
          c.h = Math.max(MIN_H, Math.min(MAX_H, baseH * ratio));
          updateCardVisual(c);
          read.textContent = `${c.data.title} — ${Math.round(c.h)}px — ${c.h < 120 ? 'BREATHING IN ↓' : c.h < 380 ? 'EXPANDING ↑↓' : 'FULL ↑↓'}`;
          hint.textContent = `BREATHING LIVE — ${Math.round(c.h)}px — Together = close, apart = open`;
        }
      }, { passive: false });

      function endTouch(e){
        for(const t of e.changedTouches) touches.delete(t.identifier);
        if(touches.size < 2){
          startYDist = 0;
          el.classList.remove('sel');
        }
        if(touches.size === 0){
          read.style.display = 'none';
          if(!isInteractive(e.target) && !moved && Date.now() - tapStart < 280){
            animateHeight(c, c.h < 300 ? OPEN_H : CLOSED_H);
          }
          hint.textContent = defaultHint();
        }
      }
      el.addEventListener('touchend', endTouch);
      el.addEventListener('touchcancel', endTouch);

      // Desktop mouse tap / drag (DYNAMIC) + wheel breathe
      el.addEventListener('mousedown', e => {
        if(e.button !== 0 || isInteractive(e.target)) return;
        mouseDragging = true;
        mMoved = false;
        mStartX = e.clientX; mStartY = e.clientY;
        mBaseX = c.x; mBaseY = c.y;
        if(codexMode === 'DYNAMIC'){
          el.style.zIndex = ++zCounter;
        }
        const onMove = ev => {
          if(!mouseDragging) return;
          const dx = ev.clientX - mStartX;
          const dy = ev.clientY - mStartY;
          if(Math.abs(dx) > 5 || Math.abs(dy) > 5) mMoved = true;
          if(codexMode === 'DYNAMIC'){
            const pos = clampDynamicXY(c, mBaseX + dx, mBaseY + dy);
            c.x = pos.x; c.y = pos.y;
            el.style.left = c.x + 'px';
            el.style.top = c.y + 'px';
          }
        };
        const onUp = ev => {
          document.removeEventListener('mousemove', onMove);
          document.removeEventListener('mouseup', onUp);
          mouseDragging = false;
          if(!mMoved && !isInteractive(ev.target)){
            animateHeight(c, c.h < 300 ? OPEN_H : CLOSED_H);
          }
        };
        document.addEventListener('mousemove', onMove);
        document.addEventListener('mouseup', onUp);
      });

      el.addEventListener('wheel', e => {
        if(!e.ctrlKey && !e.shiftKey && codexMode === 'STATIC') return;
        e.preventDefault();
        c.h = Math.max(MIN_H, Math.min(MAX_H, c.h + (e.deltaY < 0 ? 28 : -28)));
        updateCardVisual(c);
      }, { passive: false });
    }

    function renderStage(){
      stage.classList.toggle('is-static', codexMode === 'STATIC');
      stage.classList.toggle('is-dynamic', codexMode === 'DYNAMIC');
      chip.textContent = codexMode === 'DYNAMIC' ? 'DYNAMIC • LIVE' : 'STATIC • BREATHE';
      btnStatic.classList.toggle('on', codexMode === 'STATIC');
      btnDynamic.classList.toggle('on', codexMode === 'DYNAMIC');
      hint.textContent = defaultHint();

      stage.innerHTML = '';
      cards = [];

      if(!items.length){
        pager.classList.remove('show');
        stage.innerHTML = `<div class="codex-empty">${esc(config.emptyMessage || 'No entries to display yet.')}</div>`;
        return;
      }

      let visibleItems = items;
      if(codexMode === 'DYNAMIC' && items.length > DYNAMIC_DECK_SIZE){
        const totalPages = Math.ceil(items.length / DYNAMIC_DECK_SIZE);
        if(deckPage >= totalPages) deckPage = totalPages - 1;
        if(deckPage < 0) deckPage = 0;
        const start = deckPage * DYNAMIC_DECK_SIZE;
        visibleItems = items.slice(start, start + DYNAMIC_DECK_SIZE);
        pager.classList.add('show');
        pageInfo.textContent = `Deck ${deckPage + 1} / ${totalPages} (${start + 1}–${start + visibleItems.length} of ${items.length})`;
        prevBtn.disabled = deckPage === 0;
        nextBtn.disabled = deckPage >= totalPages - 1;
      } else {
        pager.classList.remove('show');
      }

      const stageW = stage.clientWidth || Math.min(window.innerWidth - 24, 560);
      const stageH = Math.max(460, stage.clientHeight || 540);
      const frag = document.createDocumentFragment();

      visibleItems.forEach((d, i) => {
        const factors = Array.isArray(d.factors) ? d.factors : [];
        const links = Array.isArray(d.links) ? d.links : [];
        const steps = Array.isArray(d.steps) ? d.steps : [];
        const score = typeof d.score === 'number' ? Math.max(0.2, Math.min(1, d.score)) : 0.92;

        const el = document.createElement('div');
        el.className = 'codex-card';

        const actionBtns = [];
        if(d.href){
          actionBtns.push(`<a class="cx-link-btn" href="${esc(d.href)}" target="_blank" rel="noopener">${esc(d.hrefLabel || 'Open Project ↗')}</a>`);
        }
        if(d.onDelete && typeof d.onDelete === 'function'){
          actionBtns.push(`<button type="button" class="cx-del-btn" data-cx-del="1">Delete</button>`);
        }

        el.innerHTML = `
          <div class="cx-id">${esc(d.id || '')}${d.category ? ' • ' + esc(d.category) : ''}</div>
          <div class="cx-t">${esc(d.title || '')}</div>
          <div class="cx-s"><span class="hLabel">${DEFAULT_H}px</span></div>
          <div class="cx-bar"><i style="width:${Math.round(score * 100)}%"></i></div>
          <div class="cx-short">${esc(d.short || '')}</div>
          <div class="cx-sec sec1">
            <div class="cx-mini"><b>WHY:</b> ${esc(d.why || '')}</div>
            ${factors.length ? `<div class="cx-pills">${factors.slice(0, 3).map(f => `<span class="cx-pill">${esc(f)}</span>`).join('')}</div>` : ''}
          </div>
          <div class="cx-sec sec2">
            <div class="cx-mini cx-story"><b>STORY:</b>\n${esc(d.story || '')}</div>
            ${actionBtns.length ? `<div class="cx-actions">${actionBtns.join('')}</div>` : ''}
          </div>
          <div class="cx-sec sec3">
            <div class="cx-mini">
              <b>FACTORS:</b>
              <div class="cx-pills">${factors.map(f => `<span class="cx-pill">${esc(f)}</span>`).join('')}</div>
              ${links.length ? `<div class="cx-links">${links.map(l => esc(l)).join('<br>')}</div>` : ''}
              ${steps.length ? `<div class="cx-mini"><b>STEPS:</b> ${steps.map(st => esc(st)).join(' • ')}</div>` : ''}
            </div>
          </div>
          <div class="cx-hint-foot">↕ TAP OR 2-FINGER PINCH TO BREATHE</div>
        `;

        const delBtn = el.querySelector('[data-cx-del]');
        if(delBtn && d.onDelete){
          delBtn.addEventListener('click', e => {
            e.stopPropagation();
            d.onDelete();
          });
        }

        const ox = stageW / 2;
        const oy = codexMode === 'DYNAMIC'
          ? Math.min(stageH - 160, 14 + i * Math.min(34, Math.max(18, (stageH - 210) / Math.max(1, visibleItems.length))))
          : 0;

        const c = {
          data: d,
          x: ox,
          y: oy,
          ox,
          oy,
          h: DEFAULT_H,
          el,
          sec1: el.querySelector('.sec1'),
          sec2: el.querySelector('.sec2'),
          sec3: el.querySelector('.sec3'),
          hLabel: el.querySelector('.hLabel'),
          _raf: null
        };

        if(codexMode === 'DYNAMIC'){
          el.style.left = c.x + 'px';
          el.style.top = c.y + 'px';
          el.style.zIndex = i + 1;
        }

        updateCardVisual(c);
        attachCardEvents(c);
        cards.push(c);
        frag.appendChild(el);
      });

      stage.appendChild(frag);
    }

    function setCodexMode(nextMode){
      codexMode = nextMode;
      renderStage();
    }

    let camRaf = null;
    let camBusy = false;

    // Smoothing & gesture state (camera only — touch mode untouched)
    const CAM_HISTORY_LEN = 8;
    const CAM_EMA_OLD = 0.75;
    const CAM_EMA_NEW = 0.25;
    const CAM_CURSOR_OLD = 0.7;
    const CAM_CURSOR_NEW = 0.3;
    const PINCH_ON_NORM = 0.30;      // fingers close relative to palm size
    const PINCH_OFF_NORM = 0.46;     // hysteresis gap to stop flicker on quick release
    const RELEASE_WIDE_NORM = 1.15;  // open hand wide to release after breathing
    const DEAD_ZONE_NORM = 0.06;     // ignore tiny <6% palm jitter
    const MIN_PX_STEP = 2;           // ignore micro height changes <= 2px
    const BREATHE_GAIN = 560;        // px per 1.0 palm-length spread past dead zone
    const HAND_LOST_MS = 280;        // unlock cleanly if hand leaves frame

    let camYHistory = [];
    let camSmoothNormY = 0;
    let camStartNormY = 0;
    let camCursorX = null;
    let camCursorY = null;
    let camHasBreathed = false;
    let camReadyForPinch = true;
    let camLastSeenAt = 0;
    let camWideFrames = 0;
    let camLostTimer = null;

    function resetPinchSmoothing(initialNormY){
      camYHistory = [initialNormY];
      camSmoothNormY = initialNormY;
      camStartNormY = initialNormY;
      camHasBreathed = false;
      camWideFrames = 0;
    }

    function pushSmoothNormY(rawNormY){
      camYHistory.push(rawNormY);
      if(camYHistory.length > CAM_HISTORY_LEN) camYHistory.shift();
      let sum = 0;
      for(let i = 0; i < camYHistory.length; i++) sum += camYHistory[i];
      const avg = sum / camYHistory.length;
      camSmoothNormY = camSmoothNormY * CAM_EMA_OLD + avg * CAM_EMA_NEW;
      return camSmoothNormY;
    }

    function releaseLockedCard(allowTap){
      if(!camCard) return;
      const card = camCard;
      card.el.classList.remove('sel');
      if(allowTap && !camHasBreathed && (Date.now() - pinchStartTime < 320)){
        animateHeight(card, card.h < 300 ? OPEN_H : CLOSED_H);
      }
      camCard = null;
      lastPinch = false;
      camHasBreathed = false;
      camWideFrames = 0;
      read.style.display = 'none';
    }

    function stopCamera(){
      camOn = false;
      camBusy = false;
      if(camCard){
        camCard.el.classList.remove('sel');
        camCard = null;
      }
      lastPinch = false;
      camCursorX = null;
      camCursorY = null;
      camYHistory = [];
      camSmoothNormY = 0;
      camHasBreathed = false;
      camReadyForPinch = true;
      camWideFrames = 0;
      if(camLostTimer){
        clearTimeout(camLostTimer);
        camLostTimer = null;
      }
      if(camRaf){
        cancelAnimationFrame(camRaf);
        camRaf = null;
      }
      camBtn.textContent = '📷 CAMERA';
      camBtn.classList.remove('on');
      cursor.classList.remove('pinch');
      cursor.style.display = 'none';
      read.style.display = 'none';
      if(camInstance && typeof camInstance.close === 'function'){
        try{ camInstance.close(); }catch(e){}
      }
      camInstance = null;
      if(camStream){
        camStream.getTracks().forEach(t => t.stop());
        camStream = null;
      }
      if(camVideo){
        camVideo.srcObject = null;
        camVideo.remove();
        camVideo = null;
      }
      hint.textContent = defaultHint();
    }

    function cameraErrorMessage(err){
      const name = err && err.name ? err.name : '';
      if(name === 'NotAllowedError' || name === 'PermissionDeniedError'){
        return 'Camera permission denied. Allow camera access in your browser/site settings, or use touch pinch.';
      }
      if(name === 'NotFoundError' || name === 'DevicesNotFoundError'){
        return 'No camera detected on this device. Touch pinch and tap still work.';
      }
      if(name === 'NotReadableError' || name === 'TrackStartError'){
        return 'Camera is already in use by another app or tab.';
      }
      return 'Camera unavailable (' + (err && err.message ? err.message : 'check HTTPS and permissions') + ').';
    }

    function findClosestCard(cx, cy){
      let best = null, bestD = 9999;
      cards.forEach(c => {
        const r = c.el.getBoundingClientRect();
        // Inside card box = instant priority; otherwise distance to center
        const inside = cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom;
        const rx = r.left + r.width / 2;
        const ry = r.top + r.height / 2;
        const d = inside ? Math.hypot(rx - cx, ry - cy) * 0.25 : Math.hypot(rx - cx, ry - cy);
        if(d < bestD){ bestD = d; best = c; }
      });
      return bestD < 200 ? best : null;
    }

    async function toggleCamera(){
      if(camOn){
        stopCamera();
        return;
      }
      if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
        notify('Camera requires HTTPS and a supported browser. Use touch pinch instead.');
        return;
      }
      camOn = true;
      camBtn.textContent = '📷 STARTING...';
      camBtn.classList.add('on');
      hint.textContent = 'Requesting camera permission...';

      try{
        // Acquire permission and stream directly so denials are handled cleanly without MediaPipe's internal error dump
        camStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false
        });
        if(!camOn){
          camStream.getTracks().forEach(t => t.stop());
          camStream = null;
          return;
        }

        hint.textContent = 'Loading MediaPipe Hands...';
        await loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js');
        if(!camOn){
          stopCamera();
          return;
        }

        camVideo = document.createElement('video');
        camVideo.id = 'codexCamPreview';
        camVideo.autoplay = true;
        camVideo.playsInline = true;
        camVideo.muted = true;
        camVideo.srcObject = camStream;
        document.body.appendChild(camVideo);
        await camVideo.play();

        cursor.style.display = 'block';
        camBtn.textContent = '📷 CAMERA ON';
        hint.textContent = 'Quick pinch = tap • Hold pinch & spread fingers vertically = breathe • Open hand = release';

        const hands = new global.Hands({
          locateFile: f => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${f}`
        });
        hands.setOptions({
          maxNumHands: 1,
          modelComplexity: 0,
          minDetectionConfidence: 0.7,
          minTrackingConfidence: 0.6
        });
        camInstance = hands;

        hands.onResults(res => {
          if(!camOn) return;
          if(!res.multiHandLandmarks || !res.multiHandLandmarks[0]){
            // Hand left frame — unlock cleanly after short grace period
            if(camCard && !camLostTimer){
              camLostTimer = setTimeout(() => {
                camLostTimer = null;
                if(Date.now() - camLastSeenAt >= HAND_LOST_MS){
                  releaseLockedCard(false);
                  camReadyForPinch = true;
                }
              }, HAND_LOST_MS);
            }
            return;
          }

          camLastSeenAt = Date.now();
          if(camLostTimer){
            clearTimeout(camLostTimer);
            camLostTimer = null;
          }

          const lm = res.multiHandLandmarks[0];
          const wrist = lm[0], middleMcp = lm[9], thumb = lm[4], index = lm[8];

          // Normalize by palm size so distance from camera never breaks sensitivity
          const palmSize = Math.max(0.08, Math.hypot(middleMcp.x - wrist.x, middleMcp.y - wrist.y));
          const rawNormGap = Math.hypot(index.x - thumb.x, index.y - thumb.y) / palmSize;
          const rawNormY = Math.abs(index.y - thumb.y) / palmSize;

          // Smooth cursor (EMA 0.7 old / 0.3 new)
          const rawX = (1 - index.x) * window.innerWidth;
          const rawY = index.y * window.innerHeight;
          if(camCursorX === null){
            camCursorX = rawX;
            camCursorY = rawY;
          } else {
            camCursorX = camCursorX * CAM_CURSOR_OLD + rawX * CAM_CURSOR_NEW;
            camCursorY = camCursorY * CAM_CURSOR_OLD + rawY * CAM_CURSOR_NEW;
          }
          cursor.style.left = Math.round(camCursorX) + 'px';
          cursor.style.top = Math.round(camCursorY) + 'px';

          // Case 1: No card locked yet — wait for clean PINCH ON (with hysteresis)
          if(!camCard){
            if(!camReadyForPinch){
              if(rawNormGap > PINCH_OFF_NORM) camReadyForPinch = true;
              cursor.classList.remove('pinch');
              return;
            }
            if(rawNormGap < PINCH_ON_NORM){
              const picked = findClosestCard(camCursorX, camCursorY);
              if(picked){
                camCard = picked;
                camBaseH = picked.h;
                pinchStartTime = Date.now();
                lastPinch = true;
                camReadyForPinch = false;
                resetPinchSmoothing(rawNormY);
                camCard.el.classList.add('sel');
                cursor.classList.add('pinch');
              }
            } else {
              cursor.classList.remove('pinch');
            }
            return;
          }

          // Case 2: Card is LOCKED — smooth live vertical breathe
          const smoothY = pushSmoothNormY(rawNormY);
          const elapsed = Date.now() - pinchStartTime;
          const rawDelta = smoothY - camStartNormY;

          // Quick pinch + release = TAP (toggle open/close)
          if(!camHasBreathed && elapsed < 320 && rawNormGap > PINCH_OFF_NORM){
            releaseLockedCard(true);
            camReadyForPinch = true;
            cursor.classList.remove('pinch');
            return;
          }

          // Wide open hand held 3 frames = clean release (keeps card at its new height)
          if(rawNormGap > RELEASE_WIDE_NORM){
            camWideFrames++;
            if(camWideFrames >= 3){
              releaseLockedCard(false);
              camReadyForPinch = true;
              cursor.classList.remove('pinch');
              return;
            }
          } else {
            camWideFrames = 0;
          }

          cursor.classList.add('pinch');

          // Dead zone: ignore jitter < 6% of palm size so still hand = 100% still card
          if(Math.abs(rawDelta) <= DEAD_ZONE_NORM){
            return;
          }

          // Smooth vertical breathe past dead zone (zero jump when crossing threshold)
          const effectiveDelta = rawDelta > 0
            ? rawDelta - DEAD_ZONE_NORM
            : rawDelta + DEAD_ZONE_NORM;
          const targetH = Math.max(MIN_H, Math.min(MAX_H, camBaseH + effectiveDelta * BREATHE_GAIN));

          if(Math.abs(targetH - camCard.h) > MIN_PX_STEP){
            camHasBreathed = true;
            camCard.h = targetH;
            updateCardVisual(camCard);
            read.style.display = 'block';
            read.textContent = `📷 ${camCard.data.title} — ${Math.round(camCard.h)}px`;
          }
        });

        const loop = async () => {
          if(!camOn || !camVideo) return;
          if(camVideo.readyState >= 2 && !camBusy){
            camBusy = true;
            try{
              await hands.send({ image: camVideo });
            }catch(err){
              // Ignore single dropped frames during teardown
            }finally{
              camBusy = false;
            }
          }
          if(camOn) camRaf = requestAnimationFrame(loop);
        };
        camRaf = requestAnimationFrame(loop);
      }catch(e){
        stopCamera();
        const msg = cameraErrorMessage(e);
        hint.textContent = msg;
        notify(msg);
      }
    }

    window.addEventListener('pagehide', () => { if(camOn) stopCamera(); });

    btnStatic.onclick = () => setCodexMode('STATIC');
    btnDynamic.onclick = () => setCodexMode('DYNAMIC');
    camBtn.onclick = toggleCamera;

    prevBtn.onclick = () => { if(deckPage > 0){ deckPage--; renderStage(); } };
    nextBtn.onclick = () => {
      const totalPages = Math.ceil(items.length / DYNAMIC_DECK_SIZE);
      if(deckPage < totalPages - 1){ deckPage++; renderStage(); }
    };

    window.addEventListener('resize', () => {
      if(viewMode === 'codex' && codexMode === 'DYNAMIC'){
        cards.forEach(c => {
          const pos = clampDynamicXY(c, c.x, c.y);
          c.x = pos.x; c.y = pos.y;
          c.el.style.left = c.x + 'px';
          c.el.style.top = c.y + 'px';
        });
      }
    });

    function syncViewButtons(){
      document.querySelectorAll('[data-view-toggle]').forEach(btn => {
        btn.classList.toggle('on', btn.dataset.viewToggle === viewMode);
      });
    }

    function setViewMode(next){
      viewMode = next === 'codex' ? 'codex' : 'static';
      try{ localStorage.setItem(storageKey, viewMode); }catch(e){}
      document.body.classList.toggle('codex-mode', viewMode === 'codex');
      syncViewButtons();
      if(viewMode === 'codex'){
        renderStage();
      } else {
        stopCamera();
      }
    }

    document.querySelectorAll('[data-view-toggle]').forEach(btn => {
      btn.addEventListener('click', () => setViewMode(btn.dataset.viewToggle));
    });

    function setItems(nextItems){
      items = Array.isArray(nextItems) ? nextItems : [];
      deckPage = 0;
      if(viewMode === 'codex') renderStage();
    }

    return {
      setItems,
      setViewMode,
      getViewMode: () => viewMode,
      refresh: () => { if(viewMode === 'codex') renderStage(); }
    };
  }

  global.WavelordCodex = { create: createEngine };
})(window);
