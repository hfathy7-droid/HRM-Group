/* «أبطال العقول» — مؤثرات صوتية: نغمات خفيفة + مقاطع تشجيع مسجلة.
   لا يغيّر منطق اللعبة؛ يراقب الواجهة والتقدم فقط.
   الألعاب اللي فيها صوت أصلي (حرف وحيوان/الربط/اكتشف الغلط) ما بنزاحمهاش. */
(function () {
  "use strict";
  var LS_MUTED = "abtal.fx.muted";
  var LS_VOL = "abtal.fx.volume";
  var muted = false;
  var volume = 0.6;
  try {
    muted = localStorage.getItem(LS_MUTED) === "1";
    var v = parseFloat(localStorage.getItem(LS_VOL));
    if (v >= 0 && v <= 1) volume = v;
  } catch (e) {}

  /* ---------- كتم الصوت الأصلي للعبة عند الإيقاف ---------- */
  var OrigAC = window.AudioContext || window.webkitAudioContext;
  if (OrigAC) {
    var WrappedAC = function () {
      var ctx = new OrigAC();
      var zero = null;
      var origCreateOsc = ctx.createOscillator.bind(ctx);
      ctx.createOscillator = function () {
        var osc = origCreateOsc();
        var origConnect = osc.connect.bind(osc);
        osc.connect = function (dest) {
          if (muted && dest === ctx.destination) {
            if (!zero) { zero = ctx.createGain(); zero.gain.value = 0; zero.connect(ctx.destination); }
            return origConnect(zero);
          }
          return origConnect(dest);
        };
        return osc;
      };
      return ctx;
    };
    WrappedAC.prototype = OrigAC.prototype;
    window.AudioContext = WrappedAC;
    if (window.webkitAudioContext) window.webkitAudioContext = WrappedAC;
  }
  if (window.HTMLAudioElement) {
    var origPlay = HTMLAudioElement.prototype.play;
    HTMLAudioElement.prototype.play = function () {
      if (muted) return Promise.resolve();
      return origPlay.apply(this, arguments);
    };
  }

  /* ---------- محرك المؤثرات ---------- */
  var ctx = null, master = null;
  function ensureCtx() {
    if (!OrigAC) return null;
    if (!ctx) {
      ctx = new OrigAC();
      master = ctx.createGain();
      master.gain.value = volume;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume().catch(function () {});
    return ctx;
  }
  function tone(freq, at, dur, gain, type) {
    if (muted || !ensureCtx()) return;
    var t = ctx.currentTime + at;
    var osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  var lastPlayed = {};
  function play(name) {
    if (muted) return;
    var now = Date.now();
    if (lastPlayed[name] && now - lastPlayed[name] < 250) return;
    lastPlayed[name] = now;
    if (name === "tap") tone(620, 0, 0.07, 0.035);
    else if (name === "correct") { tone(660, 0, 0.16, 0.09); tone(880, 0.1, 0.18, 0.09); tone(1175, 0.2, 0.24, 0.07); }
    else if (name === "wrong") { tone(330, 0, 0.22, 0.045); tone(262, 0.14, 0.3, 0.04); }
    else if (name === "star") { tone(1319, 0, 0.14, 0.06); tone(1760, 0.09, 0.2, 0.06); tone(2349, 0.18, 0.26, 0.045); }
    else if (name === "fanfare") {
      [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i * 0.13, 0.34, 0.085, "triangle"); });
      tone(1319, 0.55, 0.5, 0.06, "triangle");
    } else if (name === "complete") {
      [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { tone(f, i * 0.14, 0.36, 0.085, "triangle"); });
      tone(1568, 0.88, 0.6, 0.055, "triangle");
    }
    log(name);
  }

  /* ---------- مقاطع التشجيع المسجلة (طابور، من غير تداخل) ---------- */
  var voiceQueue = [], voiceBusy = false, clipCache = {}, audioLoading = false;
  function loadClips() {
    if (window.__ABTAL_FX__ || audioLoading) return;
    audioLoading = true;
    var s = document.createElement("script");
    s.src = "fx-audio.js";
    s.onload = function () { pumpVoice(); };
    s.onerror = function () { audioLoading = false; };
    document.head.appendChild(s);
  }
  function speak(clip) {
    if (muted) return;
    voiceQueue.push(clip);
    loadClips();
    pumpVoice();
  }
  function pumpVoice() {
    if (voiceBusy || muted || !voiceQueue.length) return;
    if (!window.__ABTAL_FX__) { loadClips(); return; }
    var clip = voiceQueue.shift();
    var data = window.__ABTAL_FX__[clip];
    if (!data || !ensureCtx()) { pumpVoice(); return; }
    voiceBusy = true;
    var done = function () { voiceBusy = false; setTimeout(pumpVoice, 120); };
    var start = function (buf) {
      var src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = buf; g.gain.value = 0.9;
      src.connect(g); g.connect(master);
      src.onended = done;
      src.start();
      log("voice:" + clip);
    };
    if (clipCache[clip]) { start(clipCache[clip]); return; }
    fetch(data).then(function (r) { return r.arrayBuffer(); })
      .then(function (ab) { return ctx.decodeAudioData(ab); })
      .then(function (buf) { clipCache[clip] = buf; start(buf); })
      .catch(done);
  }
  var cheers = ["cheer1", "cheer2", "cheer3", "cheer4", "cheer5"], cheerIdx = -1;
  function cheer() {
    var i;
    do { i = Math.floor(Math.random() * cheers.length); } while (i === cheerIdx);
    cheerIdx = i;
    speak(cheers[i]);
  }

  /* سجل للفحص فقط */
  function log(name) {
    (window.__ABTAL_FX_LOG__ = window.__ABTAL_FX_LOG__ || []).push(name);
  }

  /* ---------- زرار الصوت في الهيدر + مستوى الصوت لولي الأمر ---------- */
  function refreshToggle(btn) {
    btn.textContent = muted ? "🔇" : "🔊";
    btn.setAttribute("aria-label", muted ? "تشغيل الصوت" : "كتم الصوت");
    btn.title = muted ? "تشغيل الصوت" : "كتم الصوت";
  }
  function ensureToggle() {
    var host = document.querySelector(".abtal-chips") || document.querySelector(".abtal-top");
    var existing = document.querySelector(".abtal-fx-toggle");
    if (existing) {
      if (host && existing.parentNode !== host) {
        existing.classList.remove("abtal-fx-toggle--fixed");
        host.appendChild(existing);
      }
      return;
    }
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "abtal-fx-toggle" + (host ? "" : " abtal-fx-toggle--fixed");
    refreshToggle(btn);
    btn.addEventListener("click", function (ev) {
      ev.stopPropagation();
      muted = !muted;
      try { localStorage.setItem(LS_MUTED, muted ? "1" : "0"); } catch (e) {}
      refreshToggle(btn);
      if (!muted) { ensureCtx(); play("tap"); }
    });
    (host || document.body).appendChild(btn);
  }
  function ensureVolume() {
    var sec = document.querySelector(".abtal-parent-sale");
    if (!sec || sec.querySelector(".abtal-fx-volume")) return;
    var wrap = document.createElement("div");
    wrap.className = "abtal-fx-volume";
    wrap.innerHTML = "<label>مستوى صوت المؤثرات والتشجيع " +
      '<input type="range" min="0" max="100" step="5" value="' + Math.round(volume * 100) + '"></label>';
    var input = wrap.querySelector("input");
    input.addEventListener("input", function () {
      volume = Number(input.value) / 100;
      try { localStorage.setItem(LS_VOL, String(volume)); } catch (e) {}
      if (master) master.gain.value = volume;
    });
    input.addEventListener("change", function () { play("correct"); });
    sec.appendChild(wrap);
  }

  /* ---------- أحداث اللمس والإجابات ---------- */
  document.addEventListener("pointerdown", function () { ensureCtx(); loadClips(); }, { passive: true });
  document.addEventListener("click", function (ev) {
    var t = ev.target;
    if (!t.closest) return;
    if (t.closest(".abtal-fx-toggle")) return;
    var opt = t.closest(".abtal-option");
    if (opt) {
      /* الألغاز والحساب: مفيش صوت أصلي، فبنضيف الصح/الغلط + تشجيع */
      setTimeout(function () {
        if (opt.classList.contains("is-right")) { play("correct"); setTimeout(cheer, 380); }
        else if (opt.classList.contains("is-wrong")) play("wrong");
      }, 90);
      return;
    }
    /* ألعاب ليها صوتها الأصلي أو صوت حكاية: ما نزاحمش */
    if (t.closest(".abtal-animal, .abtal-find-item, .abtal-choice, .abtal-story-listen, .abtal-say")) return;
    if (t.closest("button, a, .abtal-card, .abtal-level, .abtal-mode")) play("tap");
  }, true);

  /* ---------- شاشات النتيجة ونهاية الحكاية ---------- */
  var seenResults = new WeakSet(), seenEndings = new WeakSet();
  function scanScreens() {
    document.querySelectorAll(".abtal-result").forEach(function (el) {
      if (seenResults.has(el)) return;
      seenResults.add(el);
      var h = el.querySelector("h2");
      var title = h ? h.textContent : "";
      if (/اتفتح/.test(title)) { play("fanfare"); return; }
      play("complete");
      setTimeout(function () { speak("complete"); }, 700);
    });
    document.querySelectorAll(".abtal-ending").forEach(function (el) {
      if (seenEndings.has(el)) return;
      seenEndings.add(el);
      /* نهاية حكاية: احتفال هادي من غير صوت كلام، احترامًا لصوت الحكاية */
      play("fanfare");
      setTimeout(function () { play("star"); }, 650);
    });
  }

  /* ---------- النجوم والشارات وهدف النهارده من التقدم المحفوظ ---------- */
  function badgesOf(p) {
    var b = [];
    var anyCorrect = (p.logic && p.logic.correct) + (p.math && p.math.correct) +
      ((p.letters && p.letters.correct) || 0) + ((p.link && p.link.correct) || 0) +
      ((p.find && p.find.correct) || 0);
    if (anyCorrect > 0) b.push("first");
    if (p.logic && p.logic.correct >= 10) b.push("logic10");
    if (p.logic && p.logic.solved && p.logic.solved.length >= 15) b.push("logic-hard");
    if (p.math && p.math.best >= 15) b.push("math15");
    if (p.math && p.math.bestStreak >= 5) b.push("streak5");
    if (p.story && p.story.finished >= 1) b.push("story1");
    if (p.story && p.story.endings && p.story.endings.length >= 3) b.push("story3");
    if (p.stars >= 10) b.push("stars10");
    if (p.stars >= 30) b.push("stars30");
    if (p.stars >= 60) b.push("stars60");
    if (p.streak >= 3) b.push("days3");
    if (p.streak >= 7) b.push("days7");
    if (p.letters && p.letters.correct >= 10) b.push("letters10");
    if (p.letters && p.letters.correct >= 25) b.push("letters25");
    if (p.link && p.link.correct >= 10) b.push("link10");
    if (p.link && p.link.correct >= 25) b.push("link25");
    if (p.find && p.find.correct >= 10) b.push("find10");
    if (p.find && p.find.correct >= 25) b.push("find25");
    if (p.logic && p.logic.solved && p.logic.solved.length >= 30) b.push("logic30");
    if (p.story && p.story.endings &&
        new Set(p.story.endings.map(function (x) { return x.split("/")[0]; })).size >= 6) b.push("story6");
    return b;
  }
  var prev = null;
  function readProgress() {
    try {
      var raw = localStorage.getItem("abtal.progress.v1");
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function pollProgress() {
    var p = readProgress();
    if (!p) return;
    var todayStars = (p.today && p.today.stars) || 0;
    var snap = { stars: p.stars || 0, today: todayStars, badges: badgesOf(p) };
    if (prev) {
      var newBadges = snap.badges.filter(function (b) { return prev.badges.indexOf(b) === -1; });
      var goalDone = prev.today < 5 && snap.today >= 5;
      if (snap.stars > prev.stars && snap.stars - prev.stars > 1 && !goalDone && !newBadges.length) {
        setTimeout(function () { play("star"); }, 500);
      }
      if (newBadges.length) {
        setTimeout(function () { play("fanfare"); }, 900);
        setTimeout(function () { speak("badge"); }, 1600);
      }
      if (goalDone) {
        setTimeout(function () { play("complete"); }, newBadges.length ? 3200 : 900);
        setTimeout(function () { speak("goal"); }, newBadges.length ? 3900 : 1600);
      }
    }
    prev = snap;
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(function () {
      scheduled = false;
      ensureToggle();
      ensureVolume();
      scanScreens();
    });
  }
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(pollProgress, 700);
  pollProgress();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", schedule);
  else schedule();
})();
