/* 효과음 — Web Audio로 직접 합성(파일 없음). 기본은 꺼짐, 설정은 localStorage에 기억 */
(function () {
  'use strict';
  var KEY = 'hoching.sound';
  var ctx = null;
  var enabled = false;
  try { enabled = localStorage.getItem(KEY) === 'on'; } catch (e) {}

  function ac() {
    if (!ctx) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, start, dur, type, vol, freqEnd) {
    var c = ac(); if (!c) return;
    var t = c.currentTime + start;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (freqEnd) o.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(start, dur, filterType, filterFreq, vol) {
    var c = ac(); if (!c) return;
    var len = Math.max(1, Math.floor(c.sampleRate * dur));
    var buf = c.createBuffer(1, len, c.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    var src = c.createBufferSource();
    src.buffer = buf;
    var f = c.createBiquadFilter();
    f.type = filterType; f.frequency.value = filterFreq;
    var g = c.createGain(); g.gain.value = vol;
    src.connect(f).connect(g).connect(c.destination);
    src.start(c.currentTime + start);
  }

  var sounds = {
    // 메시지 도착: 맑은 두 음
    message: function () { tone(988, 0, 0.14, 'sine', 0.18); tone(1319, 0.11, 0.22, 'sine', 0.16); },
    // 도장: 둔탁한 쿵
    stamp: function () { tone(140, 0, 0.18, 'triangle', 0.35, 60); noise(0, 0.08, 'lowpass', 900, 0.5); },
    // 타자: 짧은 딸깍
    type: function () { noise(0, 0.035, 'highpass', 2500, 0.35); tone(1800 + Math.random() * 400, 0, 0.02, 'square', 0.04); },
    // 펜 체크: 사각
    pen: function () { noise(0, 0.12, 'bandpass', 3800, 0.25); },
    // 켜짐 확인음
    on: function () { tone(660, 0, 0.08, 'sine', 0.15); tone(880, 0.07, 0.1, 'sine', 0.15); }
  };

  window.HochingSound = {
    isOn: function () { return enabled; },
    set: function (v) {
      enabled = !!v;
      try { localStorage.setItem(KEY, enabled ? 'on' : 'off'); } catch (e) {}
      if (enabled) sounds.on();
    },
    play: function (name) {
      if (!enabled || !sounds[name]) return;
      try { sounds[name](); } catch (e) {}
    }
  };
})();
