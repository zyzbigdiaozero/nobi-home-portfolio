/* ==========================================================================
   大雄的家 · 作品集  —  main.js
   Custom video player (poster, progress, chapters, volume, speed, quality,
   fullscreen), scroll reveal and header state. No dependencies.
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  root.classList.remove('no-js');

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function fmt(t) {
    if (!isFinite(t) || t < 0) t = 0;
    var m = Math.floor(t / 60);
    var s = Math.floor(t % 60);
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function blurOnPointer(e) {
    if (e && e.detail) {
      try { e.currentTarget.blur(); } catch (err) {}
    }
  }

  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ------------------------------ header -------------------------------- */
  var header = $('#siteHeader');
  function onScroll() {
    if (header) header.classList.toggle('is-stuck', (window.scrollY || window.pageYOffset || 0) > 10);
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ------------------------------ reveal -------------------------------- */
  var revealEls = $$('[data-reveal]');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -7% 0px', threshold: 0.06 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ------------------------------ player -------------------------------- */
  var playerWrap = $('#playerWrap');
  var video = $('#video');
  if (!playerWrap || !video) return;

  var CHAPTERS = [
    { start: 0, end: 6.25, title: '街景与外观', note: '午后的街道与野比家住宅' },
    { start: 6.25, end: 18.75, title: 'AI 辅助建模', note: 'Python 建模脚本节选与模型分层演示' },
    { start: 18.75, end: 26.25, title: '从街道走进玄关', note: '走到正门，推开红门进入玄关' },
    { start: 26.25, end: 38.75, title: '一楼空间与电视交互', note: '会客厅、餐厨、和室与电视' },
    { start: 38.75, end: 55, title: '楼梯、卧室与书桌', note: '转角楼梯、大雄的房间、壁橱与台灯' },
    { start: 55, end: 67.5, title: '昼夜与四种天气', note: '从白天到夜晚：晴、阴、雨、雪' },
    { start: 67.5, end: 80, title: '导览地图与书桌听雨', note: '打开导览地图，夜里在书桌前听雨' },
    { start: 80, end: 90, title: '项目分工', note: '我和 AI 各做了什么' }
  ];

  var SOURCES = {
    '1080': 'assets/video/nobi-home-1080p.mp4',
    '720': 'assets/video/nobi-home-720p.mp4'
  };
  var LABELS = {
    '1080': '1080P · 完整版',
    '720': '720P · 分享版'
  };
  var SPEEDS = [1, 1.25, 1.5, 2];

  var ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19 12z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6.6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="13.4" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>',
    replay: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4.5V10h-5.5"/></svg>',
    vol: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.3v5.4h3.4L12 18.6V5.4L7.4 9.3z"/><path d="M15.4 9a4.3 4.3 0 0 1 0 6"/><path d="M18 6.4a8 8 0 0 1 0 11.2"/></svg>',
    mute: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.3v5.4h3.4L12 18.6V5.4L7.4 9.3z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
    fs: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5V4h5.5M20 9.5V4h-5.5M4 14.5V20h5.5M20 14.5V20h-5.5"/></svg>',
    unfs: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 4v5.5H4M14.5 4v5.5H20M9.5 20v-5.5H4M14.5 20v-5.5H20"/></svg>'
  };

  var bigPlay = $('#bigPlay');
  var bigBtnIcon = bigPlay ? bigPlay.querySelector('.big-btn') : null;
  var bigLabel = $('#bigLabel');
  var playBtn = $('#playBtn');
  var curEl = $('#cur');
  var durEl = $('#dur');
  var speedBtn = $('#speedBtn');
  var qualBtn = $('#qualBtn');
  var muteBtn = $('#muteBtn');
  var volRange = $('#volRange');
  var fsBtn = $('#fsBtn');
  var progress = $('#progress');
  var playedEl = $('#played');
  var bufferedEl = $('#buffered');
  var ticksEl = $('#ticks');
  var tipEl = $('#tip');
  var spinner = $('#spinner');
  var errorBox = $('#playerError');
  var errLink = $('#errLink');
  var badge = $('#playerBadge');
  var chapterList = $('#chapterList');

  var dur = 90;
  var dragging = false;
  var idleTimer = 0;
  var pendingSeek = null;
  var activeIdx = -1;
  var speedIdx = 0;
  var wasIdleAtDown = false;
  var quality = pickQuality();

  function pickQuality() {
    var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (c && c.saveData) return '720';
    if (window.matchMedia && window.matchMedia('(max-width: 760px)').matches) return '720';
    return '1080';
  }

  function isPlaying() { return !video.paused && !video.ended; }

  /* ---- spinner & error ---- */
  function showSpinner(on) {
    if (!spinner) return;
    spinner.hidden = !on;
  }
  function showError() {
    showSpinner(false);
    if (errorBox) errorBox.hidden = false;
    playerWrap.classList.remove('is-playing');
  }
  function hideError() {
    if (errorBox) errorBox.hidden = true;
  }

  /* ---- icons / labels ---- */
  function setQualityLabel() {
    if (qualBtn) {
      qualBtn.textContent = quality + 'P';
      qualBtn.setAttribute('aria-label', '当前画质 ' + quality + 'P，点击切换');
    }
    if (badge) badge.textContent = LABELS[quality];
    if (errLink) {
      errLink.href = SOURCES[quality];
      errLink.textContent = quality === '1080' ? '下载 1080P 影片（约 75 MB）' : '下载 720P 影片（约 24 MB）';
    }
  }

  function syncPlayState() {
    var playing = isPlaying();
    playerWrap.classList.toggle('is-playing', playing);
    if (playBtn) {
      playBtn.innerHTML = playing ? ICON.pause : ICON.play;
      playBtn.setAttribute('aria-label', playing ? '暂停' : '播放');
    }
    if (bigBtnIcon && bigLabel) {
      if (video.ended) {
        bigBtnIcon.innerHTML = ICON.replay;
        bigLabel.textContent = '重新播放';
      } else {
        bigBtnIcon.innerHTML = ICON.play;
        bigLabel.textContent = '播放影片';
      }
    }
  }

  function syncDuration() {
    var d = video.duration;
    if (isFinite(d) && d > 0) {
      dur = d;
      if (durEl) durEl.textContent = fmt(d);
      progress.setAttribute('aria-valuemax', String(Math.round(d * 10) / 10));
    }
    updateBuffered();
  }

  /* ---- controls visibility ---- */
  function wake() {
    playerWrap.classList.remove('is-idle');
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = 0; }
    if (isPlaying() && !dragging && !playerWrap.matches(':focus-within')) {
      idleTimer = setTimeout(function () {
        if (isPlaying() && !dragging && !playerWrap.matches(':focus-within')) {
          playerWrap.classList.add('is-idle');
        }
      }, 2800);
    }
  }
  function restControls() {
    playerWrap.classList.remove('is-idle');
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = 0; }
  }

  /* ---- progress ---- */
  function updateProgressUI(ratio) {
    var r = clamp(isFinite(ratio) ? ratio : 0, 0, 1);
    if (playedEl) playedEl.style.width = (r * 100) + '%';
    progress.setAttribute('aria-valuenow', String(Math.round(r * dur * 10) / 10));
    progress.setAttribute('aria-valuetext', fmt(r * dur) + ' / ' + fmt(dur));
  }
  function updateBuffered() {
    if (!bufferedEl || !dur) return;
    var end = 0;
    try {
      var b = video.buffered;
      for (var i = 0; i < b.length; i++) {
        if (b.start(i) <= video.currentTime + 0.4) end = Math.max(end, b.end(i));
      }
    } catch (err) {}
    bufferedEl.style.width = (clamp(end / dur, 0, 1) * 100) + '%';
  }
  function seekTo(t) {
    var target = clamp(t, 0, Math.max(0, dur - 0.02));
    try { video.currentTime = target; } catch (err) {}
    updateProgressUI(target / dur);
    if (curEl) curEl.textContent = fmt(target);
  }
  function nudge(delta) {
    seekTo((video.currentTime || 0) + delta);
    wake();
  }

  function ratioFromEvent(e) {
    var rect = progress.getBoundingClientRect();
    if (!rect.width) return 0;
    return clamp((e.clientX - rect.left) / rect.width, 0, 1);
  }
  function moveTip(r) {
    if (!tipEl) return;
    tipEl.textContent = fmt(r * dur);
    var w = progress.clientWidth;
    tipEl.style.left = clamp(r * w, 24, Math.max(24, w - 24)) + 'px';
  }

  progress.addEventListener('pointerdown', function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    e.preventDefault();
    dragging = true;
    progress.classList.add('is-dragging');
    try { progress.setPointerCapture(e.pointerId); } catch (err) {}
    wake();
    var r = ratioFromEvent(e);
    moveTip(r);
    seekTo(r * dur);
  });
  progress.addEventListener('pointermove', function (e) {
    var r = ratioFromEvent(e);
    moveTip(r);
    if (dragging) seekTo(r * dur);
  });
  function endDrag(e) {
    if (!dragging) return;
    dragging = false;
    progress.classList.remove('is-dragging');
    try {
      if (e && e.pointerId !== undefined && progress.hasPointerCapture && progress.hasPointerCapture(e.pointerId)) {
        progress.releasePointerCapture(e.pointerId);
      }
    } catch (err) {}
    wake();
  }
  progress.addEventListener('pointerup', endDrag);
  progress.addEventListener('pointercancel', endDrag);
  progress.addEventListener('keydown', function (e) {
    var k = e.key;
    var handled = true;
    if (k === 'ArrowLeft' || k === 'ArrowDown') nudge(-5);
    else if (k === 'ArrowRight' || k === 'ArrowUp') nudge(5);
    else if (k === 'PageDown') nudge(-15);
    else if (k === 'PageUp') nudge(15);
    else if (k === 'Home') { seekTo(0); wake(); }
    else if (k === 'End') { seekTo(dur - 0.1); wake(); }
    else handled = false;
    if (handled) e.preventDefault();
  });

  /* ---- chapters ---- */
  function buildChapters() {
    CHAPTERS.forEach(function (ch, i) {
      var li = document.createElement('li');
      li.className = 'ch-item';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ch-btn';
      btn.dataset.index = String(i);
      btn.setAttribute('aria-label', '跳到第 ' + (i + 1) + ' 章：' + ch.title + '，' + fmt(ch.start));
      var num = (i + 1 < 10 ? '0' : '') + (i + 1);
      btn.innerHTML =
        '<span class="ch-time">' + fmt(ch.start) + '<em>CH ' + num + '</em></span>' +
        '<span class="ch-body"><strong>' + ch.title + '</strong><span>' + ch.note + '</span></span>';
      btn.addEventListener('click', function (e) {
        var target = ch.start + 0.01;
        seekTo(target);
        updateActive(target, true);
        if (video.paused || video.ended) {
          var p = video.play();
          if (p && p.catch) p.catch(function () {});
        }
        wake();
        blurOnPointer(e);
      });
      li.appendChild(btn);
      chapterList.appendChild(li);

      if (i > 0 && ticksEl) {
        var tick = document.createElement('i');
        tick.style.left = (ch.start / 90 * 100) + '%';
        ticksEl.appendChild(tick);
      }
    });
  }

  function updateActive(t, force) {
    var idx = CHAPTERS.length - 1;
    for (var i = 0; i < CHAPTERS.length; i++) {
      if (t < CHAPTERS[i].end) { idx = i; break; }
    }
    if (idx === activeIdx && !force) return;
    activeIdx = idx;
    var btns = chapterList.querySelectorAll('.ch-btn');
    for (var j = 0; j < btns.length; j++) {
      var on = (j === idx);
      btns[j].classList.toggle('is-active', on);
      if (on) btns[j].setAttribute('aria-current', 'true');
      else btns[j].removeAttribute('aria-current');
    }
    /* keep the active chapter visible inside the scrollable list, never scroll the page */
    if (chapterList.scrollHeight > chapterList.clientHeight + 4 && btns[idx]) {
      var br = btns[idx].getBoundingClientRect();
      var lr = chapterList.getBoundingClientRect();
      if (br.top < lr.top + 4) chapterList.scrollTop -= (lr.top - br.top) + 8;
      else if (br.bottom > lr.bottom - 4) chapterList.scrollTop += (br.bottom - lr.bottom) + 8;
    }
  }

  /* ---- play / pause ---- */
  function togglePlay() {
    if (video.ended) {
      try { video.currentTime = 0; } catch (err) {}
    }
    if (video.paused) {
      var p = video.play();
      if (p && p.catch) {
        p.catch(function (err) {
          if (err && err.name === 'NotSupportedError') showError();
        });
      }
    } else {
      video.pause();
    }
  }

  if (bigPlay) {
    bigPlay.addEventListener('click', function (e) {
      togglePlay();
      wake();
      blurOnPointer(e);
    });
  }
  if (playBtn) {
    playBtn.addEventListener('click', function (e) {
      togglePlay();
      wake();
      blurOnPointer(e);
    });
  }
  video.addEventListener('click', function () {
    if (wasIdleAtDown && isPlaying()) { wake(); return; }
    togglePlay();
    wake();
  });
  playerWrap.addEventListener('pointerdown', function () {
    wasIdleAtDown = playerWrap.classList.contains('is-idle');
  });
  playerWrap.addEventListener('pointermove', wake);
  playerWrap.addEventListener('pointerleave', function () {
    if (isPlaying() && !dragging) {
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(function () {
        if (isPlaying() && !dragging && !playerWrap.matches(':focus-within')) playerWrap.classList.add('is-idle');
      }, 900);
    }
  });
  playerWrap.addEventListener('focusin', restControls);
  playerWrap.addEventListener('focusout', function () { if (isPlaying()) wake(); });

  playerWrap.addEventListener('keydown', function (e) {
    if (e.target !== playerWrap) return;
    var k = e.key;
    if (k === ' ' || k === 'Spacebar' || k === 'k' || k === 'K') {
      e.preventDefault(); togglePlay(); wake();
    } else if (k === 'ArrowLeft') {
      e.preventDefault(); nudge(-5);
    } else if (k === 'ArrowRight') {
      e.preventDefault(); nudge(5);
    } else if (k === 'm' || k === 'M') {
      e.preventDefault(); if (muteBtn) muteBtn.click();
    } else if (k === 'f' || k === 'F') {
      e.preventDefault(); toggleFullscreen();
    }
  });

  /* ---- video events ---- */
  video.addEventListener('play', function () { syncPlayState(); wake(); });
  video.addEventListener('pause', function () {
    syncPlayState();
    if (!dragging) restControls();
  });
  video.addEventListener('ended', function () { syncPlayState(); restControls(); });
  video.addEventListener('timeupdate', function () {
    var t = video.currentTime || 0;
    if (!dragging) updateProgressUI(t / dur);
    if (curEl) curEl.textContent = fmt(t);
    updateActive(t);
  });
  video.addEventListener('loadedmetadata', function () {
    syncDuration();
    if (pendingSeek) {
      var target = Math.min(pendingSeek.time, Math.max(0, dur - 0.05));
      try { video.currentTime = target; } catch (err) {}
      updateProgressUI(target / dur);
      if (curEl) curEl.textContent = fmt(target);
      if (pendingSeek.play) {
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      }
      pendingSeek = null;
    }
  });
  video.addEventListener('durationchange', syncDuration);
  video.addEventListener('progress', updateBuffered);
  video.addEventListener('playing', function () { showSpinner(false); updateBuffered(); });
  video.addEventListener('canplay', function () { showSpinner(false); });
  video.addEventListener('waiting', function () { if (!video.paused) showSpinner(true); });
  video.addEventListener('error', function () {
    if (video.getAttribute('src')) showError();
  });

  /* ---- quality ---- */
  function switchQuality() {
    var next = quality === '1080' ? '720' : '1080';
    var t = video.currentTime || 0;
    var wasPlaying = !video.paused && !video.ended;
    quality = next;
    pendingSeek = { time: t, play: wasPlaying };
    hideError();
    showSpinner(true);
    setQualityLabel();
    video.src = SOURCES[quality];
    video.load();
  }
  if (qualBtn) {
    qualBtn.addEventListener('click', function (e) {
      switchQuality();
      wake();
      blurOnPointer(e);
    });
  }

  /* ---- speed ---- */
  if (speedBtn) {
    speedBtn.addEventListener('click', function (e) {
      speedIdx = (speedIdx + 1) % SPEEDS.length;
      var s = SPEEDS[speedIdx];
      video.playbackRate = s;
      speedBtn.textContent = (s === 1 ? '1' : String(s)) + '×';
      speedBtn.setAttribute('aria-label', '播放速度 ' + s + ' 倍，点击切换');
      wake();
      blurOnPointer(e);
    });
  }

  /* ---- volume ---- */
  var STORE_VOL = 'dh-portfolio-vol';
  var STORE_MUTE = 'dh-portfolio-mute';
  function applyVolumeUI() {
    var effective = video.muted ? 0 : video.volume;
    var pct = Math.round(effective * 100);
    if (volRange) {
      volRange.value = String(video.muted ? 0 : video.volume);
      volRange.style.setProperty('--v', pct + '%');
      volRange.setAttribute('aria-valuetext', pct + '%');
    }
    if (muteBtn) {
      muteBtn.innerHTML = (effective <= 0.001) ? ICON.mute : ICON.vol;
      muteBtn.setAttribute('aria-label', (effective <= 0.001) ? '取消静音' : '静音');
      muteBtn.setAttribute('aria-pressed', (effective <= 0.001) ? 'true' : 'false');
    }
  }
  function saveVolume() {
    try {
      localStorage.setItem(STORE_VOL, String(video.volume));
      localStorage.setItem(STORE_MUTE, video.muted ? '1' : '0');
    } catch (err) {}
  }
  function loadVolume() {
    var v = 1;
    var m = false;
    try {
      var sv = localStorage.getItem(STORE_VOL);
      if (sv !== null) { v = parseFloat(sv); if (!isFinite(v)) v = 1; }
      m = localStorage.getItem(STORE_MUTE) === '1';
    } catch (err) {}
    video.volume = clamp(v, 0, 1);
    video.muted = m;
    applyVolumeUI();
  }
  if (muteBtn) {
    muteBtn.addEventListener('click', function (e) {
      if (video.muted || video.volume === 0) {
        video.muted = false;
        if (video.volume === 0) video.volume = 0.6;
      } else {
        video.muted = true;
      }
      saveVolume();
      applyVolumeUI();
      blurOnPointer(e);
    });
  }
  if (volRange) {
    volRange.addEventListener('input', function () {
      var v = clamp(parseFloat(volRange.value) || 0, 0, 1);
      video.volume = v;
      video.muted = (v === 0);
      saveVolume();
      applyVolumeUI();
    });
  }

  /* ---- fullscreen ---- */
  function fullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement || null;
  }
  function syncFs() {
    var on = !!fullscreenElement();
    if (fsBtn) {
      fsBtn.innerHTML = on ? ICON.unfs : ICON.fs;
      fsBtn.setAttribute('aria-label', on ? '退出全屏' : '全屏');
    }
  }
  function toggleFullscreen() {
    if (document.exitFullscreen && document.fullscreenElement) { document.exitFullscreen(); return; }
    if (document.webkitExitFullscreen && document.webkitFullscreenElement) { document.webkitExitFullscreen(); return; }
    var req = playerWrap.requestFullscreen || playerWrap.webkitRequestFullscreen || playerWrap.msRequestFullscreen;
    if (req) {
      try {
        var p = req.call(playerWrap);
        if (p && p.catch) p.catch(function () { fallbackFullscreen(); });
      } catch (err) { fallbackFullscreen(); }
    } else {
      fallbackFullscreen();
    }
  }
  function fallbackFullscreen() {
    /* iPhone Safari: native video fullscreen */
    if (video.webkitEnterFullscreen) {
      try { video.webkitEnterFullscreen(); } catch (err) {}
    }
  }
  if (fsBtn) {
    fsBtn.addEventListener('click', function (e) {
      toggleFullscreen();
      blurOnPointer(e);
    });
  }
  document.addEventListener('fullscreenchange', syncFs);
  document.addEventListener('webkitfullscreenchange', syncFs);

  /* ---- hero play button ---- */
  var heroPlay = $('#heroPlay');
  if (heroPlay) {
    heroPlay.addEventListener('click', function () {
      if (video.ended) {
        try { video.currentTime = 0; } catch (err) {}
      }
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
      if (playerWrap.scrollIntoView) {
        playerWrap.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      }
      wake();
    });
  }

  /* ---- init ---- */
  buildChapters();
  setQualityLabel();
  loadVolume();
  video.playbackRate = 1;
  video.setAttribute('src', SOURCES[quality]);
  video.load();
  syncPlayState();
  updateActive(0, true);
  updateProgressUI(0);
  syncFs();
})();
