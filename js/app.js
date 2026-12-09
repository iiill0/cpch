/* 호칭 체크 리스트 — 화면 로직
 * 붙여넣은 글은 모두 textContent로만 화면에 넣는다(innerHTML 사용 안 함).
 */
(function () {
  'use strict';

  var SITE = '호칭 체크 리스트';
  var STORE = { names: 'hoching.names', answer: 'hoching.answer', theme: 'hoching.theme' };
  var THEMES = ['exam', 'official', 'news', 'typewriter'];

  var OOC_TEMPLATE =
    "(OOC: RP 종료. {{char}}가 {{user}}를 부르는 호칭에 대해 '호칭 체크 리스트'를 직접 작성해. {{char}}의 말투·성격·설정을 유지하고, 아래 형식 그대로만 출력해. 형식 외의 말은 하지 마.\n" +
    "\n" +
    "작성자: {{char}}\n" +
    "대상: {{user}}\n" +
    "평소 쓰는 호칭: [v] 이름 [ ] 자기 [ ] 여보 [ ] 애기 [ ] 오빠/누나 [ ] 공주님/왕자님 [ ] 허니 [ ] 마누라/서방 [ ] 강아지/고양이/돼지 [ ] 저기/그 [ ] 뭐야 [ ] 얘 [ ] 야 [ ] 기타:\n" +
    "듣고 싶은 호칭(하나만): [v] 자기 [ ] 여보 [ ] 애기 [ ] 이름 [ ] 기타:\n" +
    "호칭에 대한 생각(하나만): [ ] 꼭 필요 [v] 설렘 [ ] 쑥스러움 [ ] 상관없음 [ ] 기타:\n" +
    "| 호칭 | 빈도 | 시각 | 검색어 | 생각 | 안 쓰는 이유 |\n" +
    "|---|---|---|---|---|---|\n" +
    "| 이름 | 하루 열 번 | 23:41 | 이름 다정하게 부르는 법 | 부를 때마다 설렘 | |\n" +
    "| 여보 | 안 씀 | 02:13 | 여보 언제부터 불러도 돼 | 아껴 두는 말 | 아직 일러서 |\n" +
    "\n" +
    "규칙\n" +
    "- 쓰는 호칭에만 [v]. 보기에 없거나 해당 없으면 \"[v] 기타: 꼬맹이, 바보\" \"[v] 기타: 없음\"처럼 직접 적기.\n" +
    "- 듣고 싶은 호칭·생각은 하나만 [v]. 보기에 없으면 기타에 직접 적기.\n" +
    "- 표: 체크한 호칭 전부+안 쓰는 호칭 몇 개, 5~10행.\n" +
    "- 생각: 그 호칭에 대한 솔직한 마음 한 줄. 안 쓰는 이유: 안 쓰는 호칭만.\n" +
    "- 시각: 폰에 그 검색어를 친 시각.)";

  var SAMPLE = "*볼펜을 딸깍거리다가 결국 종이를 끌어당긴다*\n\n**작성자：** 서윤호\n대상: 하늘\n평소 쓰는 호칭: ［✓］이름　[ ] 자기 [v] 애기 [ ] 여보 [V] 야 ☐ 오빠/누나 ☐ 공주님/왕자님 [ ] 허니 [ ] 마누라/서방 [ ] 강아지/고양이/돼지 [ ] 저기/그 [ ] 뭐야 [ ] 얘 [v] 기타: 꼬맹이\n듣고 싶은 호칭(하나만)： [v] 자기 [x] 여보 [ ] 애기 [ ] 이름 [ ] 기타:\n호칭에 대한 생각(하나만): [ ] 꼭 필요 ☑ 설렘 [ ] 쑥스러움 [ ] 상관없음 [ ] 기타:\n\n| 호칭 | 빈도 | 시각 | 검색어 | 생각 | 안 쓰는 이유 |\n|---|---|---|---|---|---|\n| **이름** | 하루 열 번 | 23:41 | 하늘 이름 다정하게 부르는 법 | 부를 때마다 내 거 같아서 좋다 | |\n| 애기 | 졸릴 때만 | 오전 2:30 | 애기라고 불렀다가 <b>굵게</b> 혼나면 | 졸린 목소리로만 나오는 말 | |\n| 꼬맹이 | 놀릴 때 | 20:17 | 꼬맹이라고 부르면 삐지나 | 삐진 얼굴 보려고 부름 | |\n| 야 | 장난칠 때 | 18:05 | 야 라고 부르면 서운한가요 | 친구 같아서 편해 | |\n| 자기 | 안 씀 | 01:12 | 자기야 처음 부를 때 타이밍 | 들으면 하루 종일 웃을 듯 | 부르려다 매번 *귀가 빨개진다* 삼켰어 |\n| 여보 | 안 씀 | 03:47 | 여보 언제부터 불러도 돼 | 제일 아껴 두는 말 | 아직은 아껴 두는 중 |\n| 허니 | 안 씀 | 22:10 | | 오글거려 | 나랑 안 어울려 |\n\n*종이를 반으로 접어 슬쩍 내민다* 됐지?";

  var $ = function (id) { return document.getElementById(id); };
  var els = {
    ooc: $('oocText'), count: $('oocCount'),
    answer: $('answer'), parse: $('parseBtn'), paste: $('pasteBtn'), sample: $('sampleBtn'),
    errorBox: $('errorBox'), errorList: $('errorList'), resultBox: $('resultBox'), warn: $('warnBox'),
    sheet: $('result'), save: $('saveBtn'), gif: $('gifBtn'), replay: $('replayBtn'), clear: $('clearBtn'),
    sound: $('soundBtn'), toast: $('toast'), modal: $('imgModal'), img: $('imgOut'),
    imgDownload: $('imgDownload'), imgClose: $('imgClose'), modalTitle: $('imgModalTitle')
  };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var state = { data: null, theme: 'exam', timers: [] };

  /* ---------- 저장소 ---------- */
  function load(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function store(key, v) { try { localStorage.setItem(key, v); } catch (e) {} }
  function unstore(key) { try { localStorage.removeItem(key); } catch (e) {} }

  /* ---------- 이름 ---------- */
  function fill(tpl) { return tpl; }
  function oocText() { return fill(OOC_TEMPLATE); }
  function updateOoc() {
    var t = oocText();
    els.ooc.value = t;
    els.count.textContent = t.length + '자';
  }

  /* ---------- 토스트 ---------- */
  var toastTimer;
  function toast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { els.toast.classList.remove('show'); }, 2200);
  }

  /* ---------- 복사 (모바일 대비 예비 방법 포함) ---------- */
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('aria-hidden', 'true');
    ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
    return ok;
  }
  function copyOoc() {
    var text = oocText();
    var done = function () { toast('OOC를 복사했어요. 채팅창에 붙여넣어 보내세요!'); window.HochingSound.play('type'); };
    var fail = function () {
      if (fallbackCopy(text)) return done();
      els.ooc.focus(); els.ooc.select();
      toast('자동 복사가 막혔어요. 선택된 글을 길게 눌러 복사해 주세요.');
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, fail);
    } else fail();
  }

  /* ---------- 요소 만들기 (텍스트는 항상 textContent) ---------- */
  var SVGNS = 'http://www.w3.org/2000/svg';
  function h(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  }
  function svg(viewBox, w, hgt, cls) {
    var s = document.createElementNS(SVGNS, 'svg');
    s.setAttribute('viewBox', viewBox);
    s.setAttribute('width', w); s.setAttribute('height', hgt);
    s.setAttribute('aria-hidden', 'true');
    if (cls) s.setAttribute('class', cls);
    return s;
  }
  function path(d, attrs) {
    var p = document.createElementNS(SVGNS, 'path');
    p.setAttribute('d', d);
    for (var k in attrs) p.setAttribute(k, attrs[k]);
    return p;
  }
  function circle(cx, cy, r, attrs) {
    var c = document.createElementNS(SVGNS, 'circle');
    c.setAttribute('cx', cx); c.setAttribute('cy', cy); c.setAttribute('r', r);
    for (var k in attrs) c.setAttribute(k, attrs[k]);
    return c;
  }
  var NONE = '기록 없음';

  var THEME_INK = {
    exam: { box: '#3a3a3a', check: '#1f4fb8', clock: '#6b6b6b' },
    official: { box: '#111', check: '#111', clock: '#333' },
    news: { box: '#1a1a1a', check: '#1a1a1a', clock: '#444' },
    typewriter: { box: '#2b2b2b', check: '#b0262c', clock: '#555' }
  };

  function checkBox(checked, ink) {
    var s = svg('0 0 24 24', 24, 24, 'cbox');
    s.appendChild(path('M3.5 4.5h17v15h-17z', { fill: 'none', stroke: ink.box, 'stroke-width': '1.6' }));
    if (checked) {
      // 펜 체크 (pathLength=1 → CSS에서 dashoffset 1→0으로 그려짐)
      s.appendChild(path('M6 12.5c1.6 1.2 3 3 4 4.6C12.4 12 15.8 7.4 21.5 3', {
        fill: 'none', stroke: ink.check, 'stroke-width': '2.6', 'stroke-linecap': 'round',
        'stroke-linejoin': 'round', pathLength: '1', 'class': 'pen'
      }));
    }
    return s;
  }
  function clockIcon(ink) {
    var s = svg('0 0 24 24', 20, 20, 'clock');
    s.appendChild(circle(12, 12, 9, { fill: 'none', stroke: ink.clock, 'stroke-width': '1.8' }));
    s.appendChild(path('M12 7v5.2l3.4 2', { fill: 'none', stroke: ink.clock, 'stroke-width': '1.8', 'stroke-linecap': 'round' }));
    return s;
  }
  function searchIcon(color) {
    var s = svg('0 0 24 24', 20, 20, 'sicon');
    s.appendChild(circle(10.5, 10.5, 6.5, { fill: 'none', stroke: color, 'stroke-width': '2' }));
    s.appendChild(path('M15.5 15.5L21 21', { fill: 'none', stroke: color, 'stroke-width': '2.2', 'stroke-linecap': 'round' }));
    return s;
  }

  function todayStr() {
    var d = new Date();
    var days = ['일', '월', '화', '수', '목', '금', '토'];
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), w: days[d.getDay()],
      full: d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + days[d.getDay()] + '요일',
      dot: d.getFullYear() + '. ' + (d.getMonth() + 1) + '. ' + d.getDate() + '.' };
  }

  /* ---------- 연출 타임라인 ---------- */
  var timeline;
  function at(el, sec) { el.style.setProperty('--d', sec.toFixed(2) + 's'); }
  function cue(sec, sound) { timeline.sounds.push({ t: sec, s: sound }); }

  /* ---------- 결과 화면 ---------- */
  function render(data, theme, animate) {
    var sheet = els.sheet;
    clearTimers();
    sheet.textContent = '';
    sheet.className = 'sheet theme-' + theme + (animate && !reduceMotion ? ' play' : ' done');
    timeline = { t: 0.35, sounds: [] };
    var ink = THEME_INK[theme];
    var who = data.author || NONE;
    var you = data.target || '당신';
    var date = todayStr();
    var fav = data.favorite;
    var withThought = data.history.slice().sort(function (a, b) { return a.order - b.order; }).filter(function (e) { return e.thought; });
    var favEntry = withThought.filter(function (e) { return fav && e.name === fav; })[0];
    var oneLine = data.thought || (favEntry || withThought[0] || {}).thought || '';
    var qn = 0;
    var nextNo = function () { qn += 1; return String(qn); };

    var paper = h('div', 'paper');
    sheet.appendChild(paper);

    /* 테마별 머리 */
    if (theme === 'exam') {
      paper.appendChild(h('p', 'exam-sub', date.y + '학년도 2학기 · 청춘 연애 영역'));
      paper.appendChild(h('h3', 'doc-title', SITE));
      var info = h('div', 'exam-info');
      [['학년', '2'], ['반', '7'], ['번호', '14'], ['이름', who]].forEach(function (p, i) {
        var cell = h('div', 'ei-cell' + (i === 3 ? ' ei-name' : ''));
        cell.appendChild(h('span', 'ei-k', p[0]));
        var v = h('span', 'ei-v hand', p[1]);
        cell.appendChild(v);
        info.appendChild(cell);
      });
      paper.appendChild(info);
      var score = h('div', 'score hand', '♡');
      at(score, 0); paper.appendChild(score);
    } else if (theme === 'official') {
      var top = h('div', 'off-top');
      var docno = h('div', 'off-docno');
      docno.appendChild(h('p', '', '문서번호 호칭-' + date.y + '-' + ('0' + date.m).slice(-2) + ('0' + date.d).slice(-2)));
      docno.appendChild(h('p', '', '시행일자 ' + date.dot));
      docno.appendChild(h('p', '', '공개구분 비공개(설렘)'));
      top.appendChild(docno);
      var appr = h('table', 'approval');
      var tb = h('tbody');
      var r1 = h('tr'), r2 = h('tr');
      r1.appendChild(h('th', 'appr-side', '결재'));
      r1.firstChild.setAttribute('rowspan', '2');
      [['담당', who.slice(0, 3)], ['팀장', '확인'], ['국장', '승인']].forEach(function (p) {
        r1.appendChild(h('th', '', p[0]));
        var td = h('td');
        var st = h('span', 'seal-sm', p[1]);
        td.appendChild(st);
        r2.appendChild(td);
      });
      tb.appendChild(r1); tb.appendChild(r2); appr.appendChild(tb);
      top.appendChild(appr);
      paper.appendChild(top);
      paper.appendChild(h('h3', 'doc-title', '호칭 사용 실태 조사서'));
    } else if (theme === 'news') {
      var mast = h('div', 'masthead');
      mast.appendChild(h('p', 'mast-small', '설렘과 따뜻함을 전하는 청춘 신문'));
      mast.appendChild(h('h3', 'mast-name', '호칭일보'));
      var dl = h('p', 'mast-date');
      dl.appendChild(h('span', '', date.full));
      dl.appendChild(h('span', '', '제' + date.m + date.d + '호'));
      dl.appendChild(h('span', '', '1면'));
      mast.appendChild(dl);
      paper.appendChild(mast);
      var head = fav ? '“' + fav + '”라고 불리고 싶은 ' + who : who + ', 호칭 체크 리스트 단독 공개';
      paper.appendChild(h('h3', 'headline', head));
      var deck = oneLine ? '호칭에 대해 묻자 “' + oneLine + '”… 새벽 검색 기록 단독 입수' : '새벽마다 남긴 검색 기록 단독 입수';
      paper.appendChild(h('p', 'deck', deck));
      var cols = h('div', 'news-cols');
      var photo = h('figure', 'photo');
      var ph = h('div', 'photo-box');
      ph.appendChild(h('span', '', '사진'));
      photo.appendChild(ph);
      photo.appendChild(h('figcaption', '', '▲ 검색 기록이 남은 ' + who + '의 휴대폰. (자료 사진)'));
      cols.appendChild(photo);
      var usedNames = data.checklist.filter(function (o) { return o.checked; }).map(function (o) { return o.label; });
      var unusedCount = data.history.filter(function (e) { return !e.used; }).length;
      cols.appendChild(h('p', 'body-text',
        '【청춘 기자】 ' + who + '가 ' + you + '에게 쓰는 호칭이 처음 공개됐다. ' +
        (usedNames.length ? '평소에는 ' + usedNames.join(', ') + ' 등을 쓰는 것으로 확인됐다. ' : '평소 쓰는 호칭은 확인되지 않았다. ') +
        (fav ? '가장 듣고 싶은 호칭으로는 “' + fav + '”를 꼽았다. ' : '') +
        (unusedCount ? '한편 휴대폰 검색 기록 가운데 ' + unusedCount + '건은 지워진 채 발견돼 궁금증을 더했다.' : '검색 기록은 지워진 것 없이 그대로 남아 있었다.')));
      cols.appendChild(h('p', 'body-text',
        '측근은 “' + you + ' 이야기만 나오면 표정이 달라진다”고 전했다. 자세한 내용은 아래 표와 검색 기록에 실었다.'));
      paper.appendChild(cols);
    } else if (theme === 'typewriter') {
      paper.appendChild(h('div', 'clip'));
      paper.appendChild(h('p', 'tw-file', 'FILE NO. ' + date.y + '-' + ('0' + date.m).slice(-2) + ' / 호칭 조사 기록'));
      paper.appendChild(h('h3', 'doc-title', SITE));
      var stampTop = h('div', 'stamp tw-stamp', '대외비');
      at(stampTop, 0.1); paper.appendChild(stampTop);
    }

    /* 공통: 작성자 */
    var meta = h('dl', 'meta');
    [['설문 작성자', who], ['대상', you], ['작성일', date.dot]].forEach(function (p) {
      var row = h('div', 'meta-row');
      row.appendChild(h('dt', '', p[0]));
      var dd = h('dd', p[0] === '설문 작성자' ? 'ans' : '', p[1]);
      if (who === NONE && p[0] === '설문 작성자') dd.classList.add('none');
      row.appendChild(dd);
      meta.appendChild(row);
    });
    paper.appendChild(meta);

    /* 1. 평소 쓰는 호칭 체크 */
    var q1 = qa(paper, nextNo(), '평소 ' + you + '에게 쓰는 호칭에 모두 체크하시오. (보기에 없으면 직접 추가)');
    if (data.checklist.length) {
      var ul = h('ul', 'checks');
      data.checklist.forEach(function (o) {
        var li = h('li', (o.checked ? 'on' : 'off') + (o.extra ? ' extra' : ''));
        li.appendChild(checkBox(o.checked, ink));
        li.appendChild(h('span', 'lbl', o.label));
        if (o.checked) {
          at(li, timeline.t);
          cue(timeline.t, 'pen');
          timeline.t += 0.15;
        }
        ul.appendChild(li);
      });
      q1.appendChild(ul);
      timeline.t += 0.2;
    } else q1.appendChild(h('p', 'none', NONE));

    /* 2·3. 하나만 고르는 질문 */
    pickQuestion(paper, nextNo(), '가장 듣고 싶은 호칭을 하나 고르시오.', data.favoriteOptions, fav);
    if (data.thoughtOptions.length) pickQuestion(paper, nextNo(), '호칭에 대한 나의 생각은?', data.thoughtOptions, data.thought);

    /* 호칭마다 한마디 (서술형: 밑줄이 먼저 그어지고 글씨가 나타남) */
    var qt = qa(paper, nextNo(), '각 호칭에 대한 나의 생각을 쓰시오.');
    var rows = data.history.slice().sort(function (a, b) { return a.order - b.order; });
    if (rows.length) {
      var tl = h('ul', 'thoughts');
      rows.forEach(function (e) {
        var li = h('li', e.used ? '' : 'unused');
        li.appendChild(h('span', 'chip', e.name));
        var v = h('span', 'r-v' + (e.thought ? '' : ' none'));
        v.appendChild(h('span', 'r-ink', e.thought || NONE));
        if (e.thought) {
          at(v, timeline.t);
          cue(timeline.t, 'pen');
          timeline.t += 0.3;
        }
        li.appendChild(v);
        tl.appendChild(li);
      });
      qt.appendChild(tl);
      timeline.t += 0.2;
    } else qt.appendChild(h('p', 'none', NONE));

    /* 4. 검색 기록 */
    var q4 = qa(paper, nextNo(), who + '의 휴대폰 검색 기록');
    var browser = h('div', 'browser');
    var bar = h('div', 'searchbar');
    bar.appendChild(searchIcon(theme === 'exam' ? '#888' : '#555'));
    var typed = h('span', 'typed', '호칭');
    at(typed, timeline.t);
    bar.appendChild(typed);
    bar.appendChild(h('span', 'caret'));
    browser.appendChild(bar);
    var ht = h('div', 'hist-head');
    ht.appendChild(h('span', '', '검색 기록'));
    ht.appendChild(h('span', 'hist-edit', '편집'));
    browser.appendChild(ht);
    timeline.t += 0.4;
    if (data.history.length) {
      var list = h('ol', 'history');
      data.history.forEach(function (e) {
        var li = h('li', 'entry' + (e.used ? '' : ' deleted'));
        at(li, timeline.t);
        cue(timeline.t, theme === 'typewriter' ? 'type' : 'pen');
        li.appendChild(clockIcon(ink));
        var main = h('div', 'e-main');
        var q = h('p', 'e-q', e.query || (e.used ? e.name : NONE));
        if (!e.query) q.classList.add('none');
        main.appendChild(q);
        var tags = h('p', 'e-tags');
        tags.appendChild(h('span', 'chip', e.name));
        tags.appendChild(h('span', 'freq' + (e.freq ? '' : ' none'), e.freq || '빈도 ' + NONE));
        if (!e.used) tags.appendChild(h('span', 'del-badge', '삭제됨'));
        main.appendChild(tags);
        if (!e.used) {
          var rs = h('p', 'reason');
          rs.appendChild(h('span', 'r-k', '안 쓰는 이유'));
          var rv = h('span', 'r-v' + (e.reason ? '' : ' none'));
          var ink2 = h('span', 'r-ink', e.reason || '(공란)');
          rv.appendChild(ink2);
          at(rv, timeline.t + 0.25);
          rs.appendChild(rv);
          main.appendChild(rs);
          timeline.t += 0.45;
        }
        li.appendChild(main);
        li.appendChild(h('time', 'e-time' + (e.time ? '' : ' none'), e.time || NONE));
        list.appendChild(li);
        timeline.t += 0.15;
      });
      browser.appendChild(list);
    } else browser.appendChild(h('p', 'none pad', '검색 ' + NONE));
    q4.appendChild(browser);

    /* 테마별 꼬리 */
    timeline.t += 0.2;
    if (theme === 'exam') {
      var memo = h('p', 'teacher hand', fav ? '“' + fav + '” 꼭 불러 주기! ♡' : '참 잘했어요 ♡');
      at(memo, timeline.t); paper.appendChild(memo);
      cue(timeline.t, 'pen');
    } else if (theme === 'official') {
      var foot = h('div', 'off-foot');
      foot.appendChild(h('p', 'off-org', '청춘호칭관리청장'));
      var seal = h('span', 'stamp seal-big', '청춘호칭관리청장인');
      at(seal, timeline.t);
      foot.appendChild(seal);
      paper.appendChild(foot);
      cue(timeline.t, 'stamp');
      paper.querySelectorAll('.seal-sm').forEach(function (s, i) { at(s, timeline.t + 0.25 + i * 0.2); cue(timeline.t + 0.25 + i * 0.2, 'stamp'); });
      timeline.t += 0.9;
    } else if (theme === 'news') {
      var nf = h('p', 'news-foot', '호칭일보 · 무단 전재 및 재배포 금지 · 독자 제보 ' + you);
      paper.appendChild(nf);
    } else if (theme === 'typewriter') {
      var note = h('div', 'note hand', oneLine ? '한마디 → “' + oneLine + '”' : '부를 때마다 설렘 주의');
      at(note, timeline.t); paper.appendChild(note);
      var st2 = h('div', 'stamp tw-ok', '확인');
      at(st2, timeline.t + 0.3); paper.appendChild(st2);
      cue(timeline.t + 0.3, 'stamp');
      timeline.t += 0.6;
    }
    paper.querySelector('.tw-stamp') && cue(0.1, 'stamp');

    if (animate && !reduceMotion) scheduleSounds();
    sheet.setAttribute('data-total', timeline.t.toFixed(2));
    fitSheet();
    if (animate && !reduceMotion) {
      state.timers.push(setTimeout(finish, (timeline.t + 1.2) * 1000));
    }
  }

  /* 폰에서는 520px 종이를 화면 폭에 맞춰 축소 (배치는 웹과 똑같이) */
  var DESIGN_W = 520;
  function fitSheet() {
    var sheet = els.sheet, stage = sheet.parentNode;
    var avail = stage.clientWidth;
    if (!avail) return;
    if (avail >= DESIGN_W) {
      sheet.classList.remove('fit');
      sheet.style.transform = '';
      stage.style.height = '';
      return;
    }
    var k = avail / DESIGN_W;
    sheet.classList.add('fit');
    sheet.style.transform = 'scale(' + k + ')';
    stage.style.height = Math.ceil(sheet.offsetHeight * k) + 'px';
  }
  function sheetScale() {
    return els.sheet.getBoundingClientRect().width / (els.sheet.offsetWidth || 1);
  }

  function qa(parent, num, text) {
    var sec = h('section', 'qa');
    var q = h('h4', 'q');
    q.appendChild(h('span', 'qn', num + '.'));
    q.appendChild(document.createTextNode(' ' + text));
    sec.appendChild(q);
    var a = h('div', 'a');
    sec.appendChild(a);
    parent.appendChild(sec);
    return a;
  }

  function pickQuestion(paper, num, text, options, picked) {
    var a = qa(paper, num, text);
    if (!options.length) { a.appendChild(h('p', 'none', NONE)); return; }
    var ul = h('ul', 'picks');
    options.forEach(function (label) {
      var li = h('li', label === picked ? 'picked' : '');
      li.appendChild(h('span', 'pk', label));
      if (label === picked) {
        at(li, timeline.t);
        cue(timeline.t, 'pen');
        timeline.t += 0.3;
      }
      ul.appendChild(li);
    });
    a.appendChild(ul);
    if (!picked) a.appendChild(h('p', 'none', '고른 답 ' + NONE));
  }

  function scheduleSounds() {
    timeline.sounds.forEach(function (c) {
      state.timers.push(setTimeout(function () { window.HochingSound.play(c.s); }, c.t * 1000 + 120));
    });
  }
  function clearTimers() {
    state.timers.forEach(clearTimeout);
    state.timers = [];
  }
  function finish() {
    clearTimers();
    els.sheet.classList.remove('play');
    els.sheet.classList.add('done');
  }

  /* ---------- 해석 ---------- */
  function run(animate) {
    var raw = els.answer.value;
    if (!raw.trim()) {
      toast('캐릭터의 답을 먼저 붙여넣어 주세요.');
      els.answer.focus();
      return;
    }
    var data = window.HochingParser.parse(raw);
    if (!data.ok) {
      state.data = null;
      els.resultBox.hidden = true;
      els.errorList.textContent = '';
      data.problems.forEach(function (p) { els.errorList.appendChild(h('li', '', p)); });
      if (/<[a-z][\s\S]*>/i.test(raw)) els.errorList.appendChild(h('li', '', 'HTML 같은 글자가 섞여 있어도 괜찮아요. 글자 그대로만 읽어요.'));
      els.errorBox.hidden = false;
      els.errorBox.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      return;
    }
    els.errorBox.hidden = true;
    state.data = data;
    var warn = data.problems.slice();
    els.warn.textContent = warn.length ? '일부만 읽었어요: ' + warn.join(' ') + ' 빠진 곳은 “기록 없음”으로 표시했어요.' : '';
    els.warn.hidden = !warn.length;
    els.resultBox.hidden = false;
    setThemeButtons();
    render(data, state.theme, animate);
    window.HochingSound.play('message');
    els.resultBox.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }

  function setThemeButtons() {
    document.querySelectorAll('.theme-pick button').forEach(function (b) {
      var on = b.getAttribute('data-theme') === state.theme;
      b.setAttribute('aria-checked', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
  }

  /* ---------- 이미지 저장 ---------- */
  function isMobile() {
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
      (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  }
  function waitFonts(text) {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var fams = ['Gaegu', 'Nanum Myeongjo', 'Nanum Gothic Coding', 'Gowun Dodum'];
    var loads = [];
    fams.forEach(function (f) {
      ['400', '700'].forEach(function (w) {
        loads.push(document.fonts.load(w + ' 16px "' + f + '"', text).catch(function () {}));
      });
    });
    loads.push(document.fonts.load('800 16px "Nanum Myeongjo"', text).catch(function () {}));
    return Promise.all(loads).then(function () { return document.fonts.ready; });
  }
  function capture(scale, extraClass) {
    return window.html2canvas(els.sheet, {
      scale: scale,
      backgroundColor: null,
      logging: false,
      useCORS: true,
      onclone: function (doc) {
        var s = doc.getElementById('result');
        s.classList.add('done', 'capture');
        s.style.transform = 'none'; // 저장본은 축소 없이 원래 크기로
        if (extraClass) s.classList.add(extraClass);
        if (extraClass === 'gif-empty') {
          // html2canvas는 SVG 안쪽과 ::after에 CSS visibility를 적용하지 않으므로 복제본에서 직접 지운다
          Array.prototype.forEach.call(s.querySelectorAll('.pen'), function (n) { n.parentNode.removeChild(n); });
          Array.prototype.forEach.call(s.querySelectorAll('.picked'), function (n) {
            n.classList.remove('picked');
            Array.prototype.forEach.call(n.children, function (c) { if (!c.classList.contains('pk')) c.style.display = 'none'; });
          });
        }
        var wm = doc.createElement('div');
        wm.className = 'watermark';
        wm.textContent = SITE;
        s.appendChild(wm);
      }
    });
  }

  function showOutput(url, fname, title) {
    if (els.img.src && els.img.src.indexOf('blob:') === 0) URL.revokeObjectURL(els.img.src);
    els.img.src = url;
    els.imgDownload.href = url;
    els.imgDownload.setAttribute('download', fname);
    els.modalTitle.textContent = title;
    els.modal.hidden = false;
    els.imgClose.focus();
    window.HochingSound.play('stamp');
  }

  function busy(btn, on, label) {
    if (on) { btn.dataset.label = btn.dataset.label || btn.textContent; btn.textContent = label; btn.disabled = true; }
    else { btn.textContent = btn.dataset.label || btn.textContent; btn.disabled = false; }
  }
  function ready() {
    if (!state.data) return false;
    if (typeof window.html2canvas !== 'function') { toast('저장 도구를 불러오지 못했어요. 새로고침해 주세요.'); return false; }
    return true;
  }

  function saveImage() {
    if (!ready()) return;
    finish();
    busy(els.save, true, '글꼴 불러오는 중…');
    waitFonts(els.sheet.textContent + SITE + '0123456789').then(function () {
      els.save.textContent = '그리는 중…';
      return capture(Math.min(3, Math.max(2, window.devicePixelRatio || 1)));
    }).then(function (canvas) {
      showOutput(canvas.toDataURL('image/png'), 'hoching-checklist-' + Date.now() + '.png',
        isMobile() ? '이미지를 길게 눌러 저장하세요' : '이미지가 준비됐어요');
    }).catch(function (err) {
      console.error(err);
      toast('이미지 저장에 실패했어요. 화면 캡처를 이용해 주세요.');
    }).then(function () { busy(els.save, false); });
  }

  /* ---------- GIF 저장: 빈 종이와 완성된 종이를 한 번씩 찍고, 연출 순서대로 칸을 채워 프레임을 만든다 ---------- */
  function tick() { return new Promise(function (r) { setTimeout(r, 0); }); }

  function saveGif() {
    if (!ready()) return;
    if (!window.gifenc) { toast('GIF 도구를 불러오지 못했어요. 새로고침해 주세요.'); return; }
    finish();
    var G = window.gifenc;
    var sheet = els.sheet;
    var sw = sheet.offsetWidth, sh = sheet.offsetHeight;
    var scale = Math.min(2, 720 / sw);
    if (sw * sh * scale * scale > 4200000) scale = Math.sqrt(4200000 / (sw * sh));

    // 연출 순서 (--d 값 순)
    var base = sheet.getBoundingClientRect();
    var k = sheetScale();
    var steps = Array.prototype.slice.call(sheet.querySelectorAll('[style*="--d"]')).map(function (el) {
      var r = el.getBoundingClientRect();
      var wipe = !!(el.closest('.checks') || el.classList.contains('r-v') || el.classList.contains('typed'));
      return {
        d: parseFloat(el.style.getPropertyValue('--d')) || 0,
        x: (r.left - base.left) / k, y: (r.top - base.top) / k, w: r.width / k, h: r.height / k, wipe: wipe
      };
    }).filter(function (s) { return s.w > 0 && s.h > 0; }).sort(function (a, b) { return a.d - b.d; });

    var full, empty, W, H;
    busy(els.gif, true, '글꼴 불러오는 중…');
    waitFonts(sheet.textContent + SITE + '0123456789').then(function () {
      els.gif.textContent = '찍는 중… 1/2';
      return capture(scale);
    }).then(function (c) {
      full = c;
      els.gif.textContent = '찍는 중… 2/2';
      return capture(scale, 'gif-empty');
    }).then(function (c) {
      empty = c;
      W = Math.min(full.width, empty.width); H = Math.min(full.height, empty.height);
      els.gif.textContent = 'GIF 만드는 중…';
      return tick();
    }).then(function () {
      var fullData = full.getContext('2d').getImageData(0, 0, W, H).data;
      var emptyData = empty.getContext('2d').getImageData(0, 0, W, H).data;
      var palette = G.quantize(fullData, 256, { format: 'rgb565' });
      var fullIdx = G.applyPalette(fullData, palette, 'rgb565');
      var emptyIdx = G.applyPalette(emptyData, palette, 'rgb565');
      var gif = G.GIFEncoder();
      gif.writeFrame(emptyIdx, W, H, { palette: palette, delay: 900, repeat: 0, dispose: 1 });

      function sub(x, y, w, h) {
        var out = new Uint8Array(w * h);
        for (var row = 0; row < h; row++) {
          var from = (y + row) * W + x;
          out.set(fullIdx.subarray(from, from + w), row * w);
        }
        return out;
      }
      function put(x, y, w, h, delay) {
        x = Math.max(0, Math.floor(x)); y = Math.max(0, Math.floor(y));
        w = Math.min(W - x, Math.ceil(w)); h = Math.min(H - y, Math.ceil(h));
        if (w <= 0 || h <= 0) return;
        gif.writeFrame(sub(x, y, w, h), w, h, { x: x, y: y, delay: delay, dispose: 1 });
      }
      var pad = 3;
      steps.forEach(function (s) {
        var x = (s.x - pad) * scale, y = (s.y - pad) * scale, w = (s.w + pad * 2) * scale, h = (s.h + pad * 2) * scale;
        if (s.wipe) {
          // 펜으로 긋듯 4조각으로 나눠 천천히, 마지막 조각 뒤에 잠깐 쉼
          var parts = 4;
          for (var i = 0; i < parts; i++) put(x + w * i / parts, y, w / parts + 1, h, i === parts - 1 ? 320 : 110);
        } else {
          put(x, y, w, h, 380);
        }
      });
      // 마지막: 전체를 완성본으로 맞추고 7초 동안 멈춘 뒤 처음으로
      gif.writeFrame(fullIdx, W, H, { delay: 7000, dispose: 1 });
      gif.finish();
      var blob = new Blob([gif.bytes()], { type: 'image/gif' });
      showOutput(URL.createObjectURL(blob), 'hoching-checklist-' + Date.now() + '.gif',
        isMobile() ? 'GIF를 길게 눌러 저장하세요' : 'GIF가 준비됐어요');
    }).catch(function (err) {
      console.error(err);
      toast('GIF 만들기에 실패했어요. 이미지 저장을 이용해 주세요.');
    }).then(function () { busy(els.gif, false); });
  }

  /* ---------- 소리 버튼 ---------- */
  function syncSoundBtn() {
    var on = window.HochingSound.isOn();
    els.sound.setAttribute('aria-pressed', on ? 'true' : 'false');
    els.sound.setAttribute('aria-label', on ? '효과음 끄기' : '효과음 켜기');
    els.sound.classList.toggle('on', on);
  }

  /* ---------- 초기화 ---------- */
  function init() {
    unstore(STORE.names); // 이전 버전의 이름 저장값 정리
    els.answer.value = load(STORE.answer) || '';
    var th = load(STORE.theme);
    if (THEMES.indexOf(th) >= 0) state.theme = th;
    updateOoc();
    syncSoundBtn();

    var t;
    els.answer.addEventListener('input', function () {
      clearTimeout(t);
      t = setTimeout(function () { store(STORE.answer, els.answer.value); }, 300);
    });

    // 결과가 화면에 보이는 동안은 떠 있는 '결과 보기' 버튼을 숨긴다
    if ('IntersectionObserver' in window) {
      var dock = document.querySelector('.dock');
      var seen = { result: false, answer: true };
      var dockIo = new IntersectionObserver(function (es) {
        es.forEach(function (e) { seen[e.target === els.answer ? 'answer' : 'result'] = e.isIntersecting; });
        dock.classList.toggle('away', seen.result && !seen.answer && !els.resultBox.hidden);
      }, { threshold: 0.15 });
      dockIo.observe(els.resultBox);
      dockIo.observe(els.answer);
    }

    document.querySelectorAll('.copy-ooc').forEach(function (b) { b.addEventListener('click', copyOoc); });
    els.parse.addEventListener('click', function () { store(STORE.answer, els.answer.value); run(true); });

    els.paste.addEventListener('click', function () {
      if (navigator.clipboard && navigator.clipboard.readText) {
        navigator.clipboard.readText().then(function (txt) {
          if (!txt) { toast('클립보드가 비어 있어요.'); return; }
          els.answer.value = txt;
          store(STORE.answer, txt);
          toast('붙여넣었어요. 아래 “결과 보기”를 눌러 주세요.');
        }, function () { els.answer.focus(); toast('입력칸을 길게 눌러 “붙여넣기” 해 주세요.'); });
      } else { els.answer.focus(); toast('입력칸을 길게 눌러 “붙여넣기” 해 주세요.'); }
    });
    els.sample.addEventListener('click', function () {
      els.answer.value = fill(SAMPLE);
      store(STORE.answer, els.answer.value);
      run(true);
    });

    document.querySelectorAll('.theme-pick button').forEach(function (b) {
      b.addEventListener('click', function () {
        state.theme = b.getAttribute('data-theme');
        store(STORE.theme, state.theme);
        setThemeButtons();
        if (state.data) render(state.data, state.theme, true);
      });
    });
    document.querySelector('.theme-pick').addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var i = THEMES.indexOf(state.theme) + (e.key === 'ArrowRight' ? 1 : -1);
      var b = document.querySelector('.theme-pick [data-theme="' + THEMES[(i + THEMES.length) % THEMES.length] + '"]');
      b.click(); b.focus(); e.preventDefault();
    });

    // 화면 크기·글꼴 로딩으로 종이 높이가 바뀌면 다시 맞춤
    window.addEventListener('resize', fitSheet);
    if ('ResizeObserver' in window) { var sheetRo = new ResizeObserver(fitSheet); sheetRo.observe(els.sheet); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitSheet);

    // 결과를 누르면 연출 건너뛰기
    els.sheet.addEventListener('click', finish);
    els.sheet.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { finish(); e.preventDefault(); } });
    els.replay.addEventListener('click', function () { if (state.data) render(state.data, state.theme, true); });
    els.save.addEventListener('click', saveImage);
    els.gif.addEventListener('click', saveGif);

    var armTimer;
    els.clear.addEventListener('click', function () {
      if (!els.clear.classList.contains('armed')) {
        els.clear.classList.add('armed');
        els.clear.textContent = '한 번 더 누르면 모두 지워요';
        clearTimeout(armTimer);
        armTimer = setTimeout(function () { els.clear.classList.remove('armed'); els.clear.textContent = '입력 지우기'; }, 3000);
        return;
      }
      clearTimeout(armTimer);
      els.clear.classList.remove('armed');
      els.clear.textContent = '입력 지우기';
      unstore(STORE.names); unstore(STORE.answer); unstore(STORE.theme);
      els.answer.value = '';
      state.data = null; state.theme = 'exam';
      clearTimers();
      els.resultBox.hidden = true; els.errorBox.hidden = true;
      els.sheet.textContent = '';
      updateOoc();
      toast('모두 지웠어요.');
    });

    els.sound.addEventListener('click', function () {
      window.HochingSound.set(!window.HochingSound.isOn());
      syncSoundBtn();
      toast(window.HochingSound.isOn() ? '효과음을 켰어요.' : '효과음을 껐어요.');
    });

    function closeModal() {
      els.modal.hidden = true;
      if (els.img.src.indexOf('blob:') === 0) URL.revokeObjectURL(els.img.src);
      els.img.removeAttribute('src');
      els.save.focus();
    }
    els.imgClose.addEventListener('click', closeModal);
    els.modal.addEventListener('click', function (e) { if (e.target === els.modal) closeModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !els.modal.hidden) closeModal(); });
  }

  init();
})();
