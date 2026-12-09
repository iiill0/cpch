/* 호칭 체크 리스트 — 답변 파서
 * 브라우저(window.HochingParser)와 Node(module.exports) 양쪽에서 쓴다.
 * 결과는 순수 데이터(문자열)만 돌려주고, 화면에는 textContent로만 넣는다.
 */
(function (root) {
  'use strict';

  var CHECKED_IN_BRACKET = /^[vVxXoO✓✔√✅●■]$/;
  // [v] [ V ] [] [ ] 같은 괄호형 + ☑ ☐ 같은 단독 기호
  var MARK_RE = /\[\s*([^\[\]\s]?)\s*\]|[☑☒✅☐□⬜]/g;
  var SOLO_CHECKED = { '☑': 1, '☒': 1, '✅': 1 };

  /* 전각·꾸밈 기호를 반각/평문으로 */
  function normalize(text) {
    return String(text == null ? '' : text)
      .replace(/\r\n?/g, '\n')
      .replace(/[​-‍﻿]/g, '')
      .replace(/　| /g, ' ')
      .replace(/［|【|〔/g, '[')
      .replace(/］|】|〕/g, ']')
      .replace(/｜|│|┃|¦/g, '|')
      .replace(/：|∶/g, ':')
      .replace(/－|―|─|━/g, '-')
      .replace(/ｖ/g, 'v').replace(/Ｖ/g, 'V').replace(/ｘ/g, 'x').replace(/Ｘ/g, 'X')
      .replace(/ｏ/g, 'o').replace(/Ｏ/g, 'O');
  }

  /* 한 줄의 마크다운·지문 정리 */
  function cleanLine(line) {
    var s = line;
    s = s.replace(/`+/g, '');
    s = s.replace(/\*\*|__/g, '');            // 굵게
    s = s.replace(/\*[^*\n]*\*/g, ' ');        // *지문*
    s = s.replace(/\*/g, '');                  // 남은 별표
    s = s.replace(/^\s*>+\s?/, '');            // 인용
    s = s.replace(/^\s*#{1,6}\s+/, '');        // 제목
    s = s.replace(/^\s*(?:[-+•·]|\d+[.)])\s+(?=\S)/, function (m) {
      return '';                               // 목록 기호 (단, '---' 같은 구분선은 그대로)
    });
    return s.replace(/\s+$/, '').replace(/^\s+/, '');
  }

  function stripEdgeSeparators(s) {
    return s.replace(/^[\s,，、;；|·:\-~/]+/, '').replace(/[\s,，、;；|·:\-~/]+$/, '').trim();
  }

  function keyOf(s) {
    return String(s).replace(/[\s()（）'"“”‘’.,!?~·_\-]/g, '').toLowerCase();
  }

  /* 체크박스 줄 → {key, options:[{label, checked}]} 또는 null */
  function parseCheckboxLine(line) {
    var marks = [];
    var m;
    MARK_RE.lastIndex = 0;
    while ((m = MARK_RE.exec(line)) !== null) {
      var raw = m[0];
      var checked;
      if (raw.charAt(0) === '[') {
        var inner = m[1] || '';
        if (inner === '') checked = false;
        else if (CHECKED_IN_BRACKET.test(inner)) checked = true;
        else continue; // [1], [가] 같은 건 체크 표시가 아님
      } else {
        checked = !!SOLO_CHECKED[raw];
      }
      marks.push({ start: m.index, end: m.index + raw.length, checked: checked });
    }
    if (!marks.length) return null;
    var key = stripEdgeSeparators(line.slice(0, marks[0].start));
    var options = [];
    for (var i = 0; i < marks.length; i++) {
      var stop = i + 1 < marks.length ? marks[i + 1].start : line.length;
      var label = stripEdgeSeparators(line.slice(marks[i].end, stop));
      if (!label) continue;
      options.push({ label: label, checked: marks[i].checked });
    }
    if (!options.length) return null;
    // OOC의 규칙 문장을 그대로 따라 쓴 줄(긴 문장)은 체크박스 묶음이 아님
    if (options.some(function (o) { return o.label.length > 28; })) return null;
    return { key: key, options: options };
  }

  function isSeparatorRow(line) {
    return /^[\s|:\-–—=]+$/.test(line) && /-{2,}|={2,}|—|–/.test(line);
  }

  function splitRow(line) {
    var s = line.trim();
    if (s.charAt(0) === '|') s = s.slice(1);
    if (s.charAt(s.length - 1) === '|') s = s.slice(0, -1);
    return s.split('|').map(function (c) { return c.replace(/\s+/g, ' ').trim(); });
  }

  var COLS = ['name', 'freq', 'time', 'query', 'thought', 'reason'];
  var HEADER_WORDS = {
    name: /호칭|애칭|부르는\s*말/,
    freq: /빈도|횟수|얼마나|자주/,
    time: /시각|시간|언제|때/,
    query: /검색/,
    thought: /생각|느낌|한마디|마음/,
    reason: /이유|왜|사유/
  };

  function mapHeader(cells) {
    var map = {};
    var hits = 0;
    cells.forEach(function (c, i) {
      for (var k in HEADER_WORDS) {
        if (map[k] === undefined && HEADER_WORDS[k].test(c)) { map[k] = i; hits++; break; }
      }
    });
    return hits >= 2 ? map : null;
  }

  function defaultMap() {
    var map = {};
    COLS.forEach(function (k, i) { map[k] = i; });
    return map;
  }

  function looksPlaceholder(v) {
    return /^[\s\-–—_.·~x×/]*$/.test(v) || /^(없음|없다|해당\s*없음|n\/?a|null|비움|공란)$/i.test(v.trim());
  }

  /* 시각 문자열 → 정렬용 분(0~1439, 어제는 음수) */
  function timeToMinutes(t) {
    if (!t) return null;
    var s = String(t);
    var dayOffset = /어제|전날/.test(s) ? -1440 : (/그저께|그제/.test(s) ? -2880 : 0);
    var m = s.match(/(\d{1,2})\s*[:시]\s*(\d{1,2})?/);
    if (!m) return null;
    var h = parseInt(m[1], 10);
    var min = m[2] ? parseInt(m[2], 10) : 0;
    if (/오후|저녁|밤|pm/i.test(s) && h < 12) h += 12;
    if (/오전|새벽|am/i.test(s) && h === 12) h = 0;
    if (h > 23 || min > 59) return null;
    // 새벽(0~5시)은 같은 밤의 연장으로 보고 더 늦은 기록으로 친다
    if (dayOffset === 0 && h < 6) h += 24;
    return dayOffset + h * 60 + min;
  }

  function classify(groupKey) {
    if (/생각|느낌|어떻게/.test(groupKey)) return 'thought';
    if (/듣고|좋아|최애|원하는|하나/.test(groupKey)) return 'favorite';
    if (/평소|쓰는|사용|호칭/.test(groupKey)) return 'used';
    return '';
  }

  function sameName(a, b) {
    var x = keyOf(a), y = keyOf(b);
    if (!x || !y) return false;
    if (x === y) return true;
    // "공주님/왕자님" ↔ "공주님", "오빠/누나" ↔ "오빠"
    var parts = String(a).split(/[\/,]/).map(keyOf).filter(Boolean);
    var parts2 = String(b).split(/[\/,]/).map(keyOf).filter(Boolean);
    return parts.indexOf(y) >= 0 || parts2.indexOf(x) >= 0 ||
      (x.length >= 2 && y.indexOf(x) >= 0) || (y.length >= 2 && x.indexOf(y) >= 0);
  }

  /* "기타: 꼬맹이, 바보" → 꼬맹이 / 바보 로 나누고, 비어 있는 "기타:"는 버린다 */
  function expandEtc(options) {
    var out = [];
    options.forEach(function (o) {
      var m = o.label.match(/^(?:기타|그\s*외|추가)\s*[:)\]]?\s*(.*)$/);
      if (!m) { out.push(o); return; }
      var rest = m[1].replace(/^[(（]|[)）]$/g, '').trim();
      if (!rest || /^_+$/.test(rest)) return;
      rest.split(/\s*[,，、]\s*/).forEach(function (lbl) {
        lbl = stripEdgeSeparators(lbl);
        if (lbl) out.push({ label: lbl.slice(0, 30), checked: o.checked, extra: true });
      });
    });
    return out;
  }

  function parse(text) {
    var lines = normalize(text).split('\n');
    var author = '';
    var target = '';
    var groups = [];
    var current = null;
    var tableLines = [];
    var prevWasCheckbox = false;

    lines.forEach(function (rawLine) {
      var line = cleanLine(rawLine);
      if (!line) { prevWasCheckbox = false; return; }

      var am = line.match(/^(?:설문\s*)?(?:작성자|작성|응답자|이름)\s*(?:\(.*?\))?\s*:\s*(.+)$/);
      if (am && !author && line.indexOf('|') < 0 && !parseCheckboxLine(line)) {
        author = stripEdgeSeparators(am[1]).replace(/\s*\(.*?\)\s*$/, '').replace(/\s+/g, ' ').slice(0, 40);
        prevWasCheckbox = false;
        return;
      }

      var tm = line.match(/^(?:대상|상대|받는\s*사람)\s*(?:\(.*?\))?\s*:\s*(.+)$/);
      if (tm && !target && line.indexOf('|') < 0 && !parseCheckboxLine(line)) {
        target = stripEdgeSeparators(tm[1]).replace(/\s*\(.*?\)\s*$/, '').replace(/\s+/g, ' ').slice(0, 40);
        prevWasCheckbox = false;
        return;
      }

      var cb = parseCheckboxLine(line);
      if (cb) {
        if (cb.key || !prevWasCheckbox || !current) {
          current = { key: cb.key, options: [] };
          groups.push(current);
        }
        current.options = current.options.concat(cb.options);
        prevWasCheckbox = true;
        return;
      }
      prevWasCheckbox = false;

      if (line.indexOf('|') >= 0) {
        if (isSeparatorRow(line)) { tableLines.push({ sep: true }); return; }
        var cells = splitRow(line);
        if (cells.length >= 2) tableLines.push({ cells: cells });
      }
    });

    /* 체크박스 묶음 분류 */
    var used = null, favorite = null, thought = null;
    var leftovers = [];
    groups.forEach(function (g) {
      var type = classify(g.key);
      if (type === 'used' && !used) used = g;
      else if (type === 'favorite' && !favorite) favorite = g;
      else if (type === 'thought' && !thought) thought = g;
      else leftovers.push(g);
    });
    leftovers.forEach(function (g) {
      if (!used) used = g;
      else if (!favorite) favorite = g;
      else if (!thought) thought = g;
    });

    function firstChecked(g) {
      if (!g) return '';
      for (var i = 0; i < g.options.length; i++) if (g.options[i].checked) return g.options[i].label;
      return '';
    }

    /* 표 */
    var rows = [];
    var map = null;
    var headerSeen = false;
    tableLines.forEach(function (t) {
      if (t.sep) return;
      var hm = mapHeader(t.cells);
      if (hm && !headerSeen) { map = hm; headerSeen = true; return; }
      if (hm) return; // 머리줄이 두 번 나오면 무시
      var m = map || defaultMap();
      var width = Math.max(COLS.length, t.cells.length);
      while (t.cells.length < width) t.cells.push(''); // 모자란 열은 빈칸
      var row = {};
      COLS.forEach(function (k) {
        var idx = m[k];
        var v = idx === undefined ? '' : (t.cells[idx] || '');
        row[k] = looksPlaceholder(v) ? '' : v.slice(0, 120);
      });
      if (!row.name) return;
      rows.push(row);
    });

    /* 합치기: 표의 행 + 체크했는데 표에 없는 호칭 */
    var options = expandEtc(used ? used.options : []);
    var entries = rows.map(function (r, i) {
      var opt = null;
      for (var j = 0; j < options.length; j++) if (sameName(options[j].label, r.name)) { opt = options[j]; break; }
      var isUsed;
      if (opt) isUsed = opt.checked;
      else if (/안\s*(씀|써|쓴|불러|함)|사용\s*안|없음|^0|안\s*부름|못\s*(씀|써)/.test(r.freq)) isUsed = false;
      else if (r.reason && !r.query) isUsed = false;
      else isUsed = true;
      if (isUsed && /안\s*(씀|써|부름)|^0\s*(번|회)?$/.test(r.freq)) isUsed = false;
      return {
        name: r.name, freq: r.freq, time: r.time, query: r.query, thought: r.thought, reason: r.reason,
        used: isUsed, order: i, minutes: timeToMinutes(r.time)
      };
    });
    options.forEach(function (o) {
      // "기타: 없음"은 호칭이 아니므로 검색 기록을 만들지 않는다
      if (!o.checked || /^(딱히\s*)?(없음|없다|없어)$|해당\s*없음/.test(o.label)) return;
      var exists = entries.some(function (e) { return sameName(e.name, o.label); });
      if (!exists) entries.push({ name: o.label, freq: '', time: '', query: '', thought: '', reason: '', used: true, order: entries.length, minutes: null });
    });

    /* 최근 기록이 위로. 시각이 없으면 원래 순서대로 뒤에 */
    var history = entries.slice().sort(function (a, b) {
      if (a.minutes !== null && b.minutes !== null) return b.minutes - a.minutes || a.order - b.order;
      if (a.minutes !== null) return -1;
      if (b.minutes !== null) return 1;
      return a.order - b.order;
    });

    var problems = [];
    if (!groups.length) problems.push('체크박스([v] 이름 [ ] 자기 같은 줄)를 찾지 못했어요.');
    if (!rows.length) problems.push('표(| 호칭 | 빈도 | … | 줄)를 찾지 못했어요.');
    if (!author) problems.push('"작성자:" 줄이 없어요.');

    return {
      ok: groups.length > 0 || rows.length > 0,
      author: /^\{\{.*\}\}$/.test(author) ? '' : author,
      target: /^\{\{.*\}\}$/.test(target) ? '' : target,
      checklist: options.map(function (o) { return { label: o.label, checked: o.checked, extra: !!o.extra }; }),
      favorite: firstChecked(favorite ? { options: expandEtc(favorite.options) } : null),
      favoriteOptions: favorite ? expandEtc(favorite.options).map(function (o) { return o.label; }) : [],
      thought: firstChecked(thought ? { options: expandEtc(thought.options) } : null),
      thoughtOptions: thought ? expandEtc(thought.options).map(function (o) { return o.label; }) : [],
      history: history,
      problems: problems
    };
  }

  var api = { parse: parse, normalize: normalize, parseCheckboxLine: parseCheckboxLine, timeToMinutes: timeToMinutes };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HochingParser = api;
})(typeof window !== 'undefined' ? window : this);
