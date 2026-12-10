/* 신메뉴 얼리 리뷰 프로토타입 공통 스크립트. 전역 이름: App. 외부 주소 없음, 파일로 열어도 동작.
   쓰는 법은 공통파일안내.md 참고. */
(function (global) {
  'use strict';

  var PHOTO_NOTE = '사진은 참고 이미지예요';
  var TODAY = '2026-12-20';

  /* ---------- 샘플 데이터 (브랜드는 가상 이름만) ---------- */
  var PHOTOS = {
    1: 'amirali mirhashemian', 2: 'Adam Bartoszewicz', 3: 'Giuliana Catachura', 4: 'Máté Dudás',
    5: 'Lukas Bee.', 6: 'Stanley Kustamin', 7: 'LOGAN WEAVER', 8: 'Robert Euro Djojoseputro'
  };
  // status: soon 출시 예정 / on 판매 중 / limited 일부 한정 / ended 판매 끝
  // again, once: 판정 수 (리뷰 수 = again + once). 리뷰 수 0 / 1~4 / 5 이상 사례 모두 있음
  var MENUS = [
    { id: 'm1', name: '예시 해장 버거', brand: '브랜드A', releaseDate: '2026-12-16', status: 'on', statusDate: '2026-12-18', relaunch: false, photo: 1, again: 33, once: 13 },
    { id: 'm2', name: '예시 더블 치즈 버거', brand: '브랜드B', releaseDate: '2026-12-12', status: 'limited', statusDate: '2026-12-18', relaunch: true, photo: 2, again: 2, once: 1 },
    { id: 'm3', name: '예시 매운 새우 버거', brand: '브랜드C', releaseDate: '2026-12-18', status: 'on', statusDate: '2026-12-18', relaunch: false, photo: 3, again: 0, once: 0 },
    { id: 'm4', name: '예시 트러플 버거', brand: '브랜드D', releaseDate: '2026-12-23', status: 'soon', statusDate: '2026-12-18', relaunch: false, photo: 4, again: 0, once: 0 },
    { id: 'm5', name: '예시 숯불 불고기 버거', brand: '브랜드A', releaseDate: '2026-11-20', status: 'ended', statusDate: '2026-12-15', relaunch: false, photo: 5, again: 78, once: 42 },
    { id: 'm6', name: '예시 치킨 와플 버거', brand: '브랜드E', releaseDate: '2026-12-10', status: 'on', statusDate: '2026-12-18', relaunch: false, photo: 6, again: 4, once: 1 },
    { id: 'm7', name: '예시 베이컨 에그 버거', brand: '브랜드B', releaseDate: '2026-12-05', status: 'on', statusDate: '2026-12-18', relaunch: false, photo: 7, again: 5, once: 7 },
    { id: 'm8', name: '예시 체다 머쉬룸 버거', brand: '브랜드C', releaseDate: '2026-12-14', status: 'on', statusDate: '2026-12-18', relaunch: false, photo: 8, again: 3, once: 1 }
  ];
  var STATUS_TEXT = { soon: '출시 예정', on: '판매 중', limited: '일부 한정', ended: '판매 끝' };
  var STATUS_MARK = { soon: '○', on: '●', limited: '◐', ended: '—' };
  var VERDICT_TEXT = { again: '또 먹을래', once: '한 번이면 됨' };
  var REPORT_REASONS = ['브랜드·상표를 함부로 썼어요', '사진이 내 것이에요', '잘못된 정보예요', '그 밖의 권리 침해예요'];

  var SAMPLE_NICKS = ['버거탐험가123', '첫입러', '치즈덕후', '패티장인', '소스파', '출시런너', '감자튀김반', '빵순이', '야식왕', '새우러버', '한입컷', '든든이'];
  function buildSampleReviews() {
    var out = [];
    MENUS.forEach(function (m) {
      var total = m.again + m.once, n = Math.min(total, 12);
      for (var i = 0; i < n; i++) {
        out.push({ id: m.id + '-r' + (i + 1), menuId: m.id, rank: i + 1, nickname: SAMPLE_NICKS[(i + m.photo) % SAMPLE_NICKS.length],
          verdict: i % 3 === 2 ? 'once' : 'again', at: '2026-12-' + String(10 + (i % 9)).padStart(2, '0'), hidden: false });
      }
    });
    return out;
  }

  /* ---------- 저장소 (localStorage). 막히면 메모리로 대신 ---------- */
  var mem = {};
  var KEY = 'elr_';
  var store = {
    get: function (k, d) {
      try { var v = global.localStorage.getItem(KEY + k); return v == null ? d : JSON.parse(v); }
      catch (e) { return k in mem ? mem[k] : d; }
    },
    set: function (k, v) {
      mem[k] = v;
      try { global.localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { /* 메모리만 */ }
    },
    del: function (k) { delete mem[k]; try { global.localStorage.removeItem(KEY + k); } catch (e) { /* */ } }
  };

  /* ---------- 유틸 ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function fmtDate(iso) { var p = iso.split('-'); return Number(p[1]) + '월 ' + Number(p[2]) + '일'; }
  function fmtRank(n) { // 9999 -> 9999, 10000 -> 1만+
    if (n < 10000) return String(n);
    var v = Math.floor(n / 1000) / 10; return (v % 1 === 0 ? v : v.toFixed(1)) + '만+';
  }
  function menuById(id) { return getMenus().filter(function (m) { return m.id === id; })[0] || null; }

  /* ---------- 메뉴 (운영자 고침 반영) ---------- */
  function getMenus() {
    var over = store.get('menuOverrides', {}), added = store.get('menuAdded', []);
    var list = MENUS.map(function (m) { return Object.assign({}, m, over[m.id] || {}); }).concat(added);
    return list.map(withLocalCounts);
  }
  /* 판 숫자 = 샘플 + 내 리뷰 + 탈퇴한 사람 리뷰(누가 남겼는지 뗌) - 운영자가 숨긴 리뷰.
     nextRank = 숨긴 것도 번호는 그대로 두므로, 숨김과 상관없이 지금까지 부여한 순번 + 1 */
  function withLocalCounts(m) {
    var hid = store.get('hiddenReviews', []), c = m.again, o = m.once, given = m.again + m.once;
    function add(v, id) { if (hid.indexOf(id) >= 0) return; if (v === 'again') c += 1; else o += 1; }
    var mine = store.get('myReviews', {})[m.id];
    if (mine) { given += 1; add(mine.verdict, m.id + '-mine'); }
    store.get('leftReviews', []).forEach(function (r) { if (r.menuId === m.id) { given += 1; add(r.verdict, r.id); } });
    buildSampleReviews().forEach(function (r) { // 샘플 리뷰(최대 12개) 중 숨긴 것은 빼기
      if (r.menuId === m.id && hid.indexOf(r.id) >= 0) { if (r.verdict === 'again') c -= 1; else o -= 1; }
    });
    return Object.assign({}, m, { againCount: c, onceCount: o, total: c + o, baseTotal: m.again + m.once, nextRank: given + 1 });
  }
  function saveMenu(menu) { // 운영자 편집 02 저장
    var added = store.get('menuAdded', []), over = store.get('menuOverrides', {});
    if (MENUS.some(function (m) { return m.id === menu.id; })) { over[menu.id] = menu; store.set('menuOverrides', over); }
    else { var i = added.findIndex(function (m) { return m.id === menu.id; }); if (i >= 0) added[i] = menu; else added.push(menu); store.set('menuAdded', added); }
  }
  function percent(m) { return m.total ? Math.round(m.againCount / m.total * 100) : 0; }

  /* ---------- 로그인·리뷰 상태 ---------- */
  var KAKAO_NICK_HINT = '버거탐험가123';
  function user() { return store.get('user', null); } // {nickname, kakaoId, agreedAt} 또는 null
  function isLoggedIn() { return !!user(); }
  function login(nickname) { // 가짜 카카오 로그인 뒤 가입 완료
    var u = { nickname: nickname || KAKAO_NICK_HINT, kakaoId: 'kakao-demo-0001', agreedAt: new Date().toISOString() };
    store.set('user', u);
    // 맛보기를 순번과 함께 이어 저장 (가입 저장 순서로 순번)
    var taste = store.get('taste', {}), mine = store.get('myReviews', {}), moved = [];
    Object.keys(taste).forEach(function (id) {
      if (mine[id]) return;
      var m = menuById(id); if (!m) return;
      mine[id] = { verdict: taste[id].verdict, rank: m.nextRank, at: new Date().toISOString(), fromTaste: true };
      moved.push(id);
    });
    store.set('myReviews', mine); store.del('taste');
    return moved;
  }
  function logout() { store.del('user'); }
  /* 가입 상태(가입 동의를 마친 적 있음). 로그아웃해도 남고 탈퇴하면 지워짐 */
  function isJoined() { return !!store.get('joined', null); }
  function joinedNickname() { var j = store.get('joined', null); return j ? j.nickname : null; }
  function setJoined(nickname) { store.set('joined', { nickname: nickname }); }
  /* 탈퇴: 개인 정보·로그인 정보·맛보기만 지움. 남긴 리뷰는 누가 남겼는지 떼고 판 비율과 순번에는 남김 */
  function withdraw() {
    var mine = store.get('myReviews', {}), left = store.get('leftReviews', []);
    var hid = store.get('hiddenReviews', []);
    Object.keys(mine).forEach(function (id) {
      var lid = id + '-left-' + mine[id].rank;
      left.push({ id: lid, menuId: id, rank: mine[id].rank, verdict: mine[id].verdict, at: mine[id].at });
      var k = hid.indexOf(id + '-mine'); if (k >= 0) hid[k] = lid; // 숨김 상태도 그대로 이어 감
    });
    store.set('leftReviews', left); store.set('hiddenReviews', hid);
    ['user', 'joined', 'draft07', 'myReviews', 'taste', 'hideNotices'].forEach(function (k) { store.del(k); });
  }
  function myReview(menuId) { return store.get('myReviews', {})[menuId] || null; }
  function taste(menuId) { return store.get('taste', {})[menuId] || null; }
  function myReviews() { var mine = store.get('myReviews', {}); return Object.keys(mine).map(function (id) { return Object.assign({ menuId: id }, mine[id]); }); }
  /* 판정 하나만 골라 제출. 회원이면 순번을 바로 받고, 비회원이면 맛보기로 기기에만 담음.
     반환: {kind:'member'|'taste'|'already', rank?, verdict} */
  function submitReview(menuId, verdict) {
    var m = menuById(menuId);
    if (!m || (verdict !== 'again' && verdict !== 'once')) return { kind: 'error' };
    if (isLoggedIn()) {
      var mine = store.get('myReviews', {});
      if (mine[menuId]) return { kind: 'already', rank: mine[menuId].rank, verdict: mine[menuId].verdict };
      mine[menuId] = { verdict: verdict, rank: m.nextRank, at: new Date().toISOString() };
      store.set('myReviews', mine);
      return { kind: 'member', rank: mine[menuId].rank, verdict: verdict };
    }
    var t = store.get('taste', {}); t[menuId] = { verdict: verdict, at: new Date().toISOString() }; store.set('taste', t);
    return { kind: 'taste', verdict: verdict };
  }
  function clearTaste(menuId) { var t = store.get('taste', {}); delete t[menuId]; store.set('taste', t); }

  /* ---------- 운영자 ---------- */
  var ADMIN_DEMO = { id: 'admin', pw: 'admin1234' }; // 프로토타입 시험용 값
  function adminLogin(id, pw) { var ok = id === ADMIN_DEMO.id && pw === ADMIN_DEMO.pw; if (ok) store.set('admin', true); return ok; }
  function adminLogout() { store.del('admin'); }
  function isAdmin() { return !!store.get('admin', false); }
  function requireAdmin() { if (!isAdmin()) { go('18'); return false; } return true; }
  function reviewsOf(menuId) {
    var hid = store.get('hiddenReviews', []), mine = store.get('myReviews', {})[menuId], u = user();
    var list = buildSampleReviews().filter(function (r) { return r.menuId === menuId; });
    if (mine && u) list.push({ id: menuId + '-mine', menuId: menuId, rank: mine.rank, nickname: u.nickname, verdict: mine.verdict, at: mine.at.slice(0, 10), hidden: false });
    store.get('leftReviews', []).forEach(function (r) { if (r.menuId === menuId) list.push({ id: r.id, menuId: menuId, rank: r.rank, nickname: '(탈퇴한 사용자)', verdict: r.verdict, at: r.at.slice(0, 10), hidden: false }); });
    return list.map(function (r) { r.hidden = hid.indexOf(r.id) >= 0; return r; });
  }
  function setReviewHidden(id, hidden) {
    var hid = store.get('hiddenReviews', []).filter(function (x) { return x !== id; });
    if (hidden) hid.push(id); store.set('hiddenReviews', hid);
  }
  function addReport(r) { var l = store.get('reports', []); r.at = new Date().toISOString(); l.push(r); store.set('reports', l); return l.length; }
  function resetAll() { Object.keys(global.localStorage).forEach(function (k) { if (k.indexOf(KEY) === 0) global.localStorage.removeItem(k); }); mem = {}; }

  /* ---------- 화면 이동 ---------- */
  var PAGES = {
    '01': '01-신메뉴리스트.html', '02': '02-신메뉴상세.html', '03': '03-리뷰쓰기.html', '04': '04-리뷰카드.html',
    '05': '05-맛보기결과.html', '06': '06-로그인.html', '07': '07-가입동의.html', '08': '08-약관과개인정보처리방침.html',
    '09': '09-내계정.html', '10': '10-권리침해신고.html', '18': '18-운영자로그인.html', '19': '19-운영자메뉴목록.html',
    '20': '20-운영자메뉴편집.html', '21': '21-운영자리뷰숨기기.html'
  };
  function url(page, params) { // 번호 "02" -> 파일 주소 (한글 파일명은 인코딩)
    var f = PAGES[page]; if (!f) return '#soon'; // 아직 없는 화면: 누르면 "준비 중이에요" 
    var q = params ? '?' + Object.keys(params).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); }).join('&') : '';
    return encodeURI(f) + q;
  }
  function go(page, params) { if (!PAGES[page]) { soon(); return; } global.location.href = url(page, params); }
  function params() { var o = {}; new URLSearchParams(global.location.search).forEach(function (v, k) { o[k] = v; }); return o; }
  function back(fallbackPage) { if (global.history.length > 1) global.history.back(); else go(fallbackPage || '01'); }

  /* ---------- 아이콘·그림 (SVG, 선 2px 둥근 끝) ---------- */
  function svg(inner, size, vb) { return '<svg width="' + size + '" height="' + size + '" viewBox="' + (vb || '0 0 24 24') + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>'; }
  var ICONS = {
    again: function (s) { return svg('<path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/>', s || 24); },
    once: function (s) { return svg('<circle cx="12" cy="12" r="9"/><path d="M10 9.5l2-1.5v8"/>', s || 24); },
    back: function (s) { return svg('<path d="M15 5l-7 7 7 7"/>', s || 24); },
    close: function (s) { return svg('<path d="M6 6l12 12M18 6L6 18"/>', s || 24); },
    user: function (s) { return svg('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>', s || 24); },
    check: function (s) { return svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', s || 24); },
    alert: function (s) { return svg('<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/>', s || 24); },
    // 빈 화면·오류 화면 그림 120 x 120 (납작한 버거)
    empty: function () {
      return '<svg width="120" height="120" viewBox="0 0 120 120" aria-hidden="true" focusable="false"><path d="M24 54a36 28 0 0 1 72 0z" fill="#E8B46A" stroke="#6B3E26" stroke-width="2" stroke-linejoin="round"/><rect x="20" y="58" width="80" height="8" rx="4" fill="#4C9A2A"/><rect x="22" y="68" width="76" height="10" rx="5" fill="#6B3E26"/><path d="M24 80h72v4a8 8 0 0 1-8 8H32a8 8 0 0 1-8-8z" fill="#E8B46A" stroke="#6B3E26" stroke-width="2" stroke-linejoin="round"/></svg>';
    }
  };
  function verdictIcon(v, s) { return v === 'again' ? ICONS.again(s) : ICONS.once(s); }

  /* ---------- 화면 부품 (HTML 문자열을 돌려줌) ---------- */
  function photoHTML(menu, kind) { // kind: card(88x132) | big(240x320) | square
    var p = PHOTOS[menu.photo], src = 'images/burger-0' + menu.photo + '.jpg';
    var label = kind === 'card' ? '참고' : '참고 이미지';
    return '<div class="photo ' + (kind || 'card') + '"><img src="' + src + '" alt="버거 참고 이미지, 실제 메뉴 사진 아님" loading="lazy" width="' + (kind === 'big' ? 240 : 88) + '" height="' + (kind === 'big' ? 320 : 132) + '">' +
      '<span class="ref">' + label + '</span></div>';
  }
  function photoCredit(menu) { return '사진: ' + esc(PHOTOS[menu.photo] || '') + ' / Unsplash'; }
  function ratioSentence(m) {
    var t = m.total; if (!t) return '아직 리뷰가 없어요';
    var p = percent(m);
    return '먼저 먹은 ' + t + '명 중 또 먹을래 ' + m.againCount + '명 ' + p + '퍼센트, 한 번이면 됨 ' + m.onceCount + '명 ' + (100 - p) + '퍼센트';
  }
  /* 판정 비율 막대. size: 'sm'(목록 6px) | 'lg'(상세 16px).
     리뷰 5명 이상 = 막대+퍼센트, 1~4명 = 막대+"아직 N명뿐이에요", 0명 = 안내 글만 */
  function ratioHTML(m, size) {
    var lg = size === 'lg', t = m.total;
    if (t === 0) return '<div class="ratio ' + (lg ? 'lg' : '') + '"><span class="ratio-text">첫 평가자가 되어 보세요</span></div>';
    var p = percent(m), q = 100 - p;
    var bar = '<div class="ratio-bar" role="img" aria-label="' + esc(ratioSentence(m)) + '"><span class="again" style="width:' + p + '%"></span><span class="once" style="width:' + q + '%"></span></div>';
    if (!lg) {
      var txt = t >= 5 ? '<span class="a">↻ 또 먹을래 ' + p + '%</span> · ' + t + '명 중' : '아직 ' + t + '명뿐이에요';
      return '<div class="ratio">' + bar + '<span class="ratio-text">' + txt + '</span></div>';
    }
    var legend = '<div class="ratio-legend"><span class="a">↻ 또 먹을래 ' + p + '% <span class="caption">(' + m.againCount + '명)</span></span>' +
      '<span class="o">1 한 번이면 됨 ' + q + '% <span class="caption">(' + m.onceCount + '명)</span></span></div>';
    var head = t >= 5 ? '' : '<p class="caption muted">아직 ' + t + '명뿐이에요. 숫자는 참고만 해 주세요</p>';
    return '<div class="ratio lg">' + bar + legend + head + '<p class="caption muted3">먼저 먹은 ' + t + '명의 개인 의견이에요</p></div>';
  }
  function statusHTML(m) {
    return '<span class="status ' + m.status + '"><span aria-hidden="true">' + STATUS_MARK[m.status] + '</span>' + STATUS_TEXT[m.status] + ' · ' + fmtDate(m.statusDate) + ' 기준</span>';
  }
  /* 신메뉴 카드: 카드 전체가 02 로 가는 링크. 로그인 상태면 내 리뷰 줄을 붙임 */
  function menuCardHTML(m) {
    var mine = myReview(m.id), t = taste(m.id), line = '';
    if (mine) line = '<span class="my-line">[내 리뷰] ' + mine.rank + '번째 · ' + VERDICT_TEXT[mine.verdict] + '</span>';
    else if (isLoggedIn() && m.status !== 'soon') line = '<span class="caption muted3">아직 안 남긴 메뉴</span>';
    else if (t) line = '<span class="my-line">가입하면 순번을 볼 수 있어요</span>';
    var meta = m.status === 'soon' ? fmtDate(m.releaseDate) + ' 출시 예정' : esc(m.brand) + ' · ' + fmtDate(m.releaseDate) + ' 출시' + (m.relaunch ? ' · 재출시' : '');
    var label = m.name + ', ' + STATUS_TEXT[m.status] + (m.total ? ', ' + percent(m) + '퍼센트 또 먹을래, ' + m.total + '명 중' : '');
    return '<a class="menu-card" href="' + url('02', { id: m.id }) + '" aria-label="' + esc(label) + '">' + photoHTML(m, 'card') +
      '<div class="info">' + statusHTML(m) + '<span class="name">' + esc(m.name) + '</span><span class="sub">' + meta + '</span>' +
      (m.status === 'soon' ? '' : ratioHTML(m, 'sm')) + line + '</div></a>';
  }
  function menuListHTML(menus) { return '<div class="menu-list">' + menus.map(menuCardHTML).join('') + '</div>'; }
  function verdictButtonsHTML(selected) { // 판정 버튼 2개 (둘 중 하나 고르기)
    function b(v, cls) { return '<button type="button" class="verdict ' + cls + '" role="radio" aria-checked="' + (selected === v) + '" data-verdict="' + v + '" aria-label="' + VERDICT_TEXT[v] + ', 고르기">' + verdictIcon(v, 32).replace('<svg', '<svg class="ico"') + '<span>' + VERDICT_TEXT[v] + '</span></button>'; }
    return '<div class="verdicts" role="radiogroup" aria-label="판정 고르기">' + b('again', 'again') + b('once', 'once') + '</div>';
  }
  /* 판정 버튼 묶음에 누름 동작 붙이기. onChange(verdict) 호출. 화살표 키로 이동 */
  function bindVerdicts(root, onChange) {
    var btns = $$('.verdict', root);
    function pick(btn) { btns.forEach(function (b) { b.setAttribute('aria-checked', String(b === btn)); b.tabIndex = b === btn ? 0 : -1; }); if (global.navigator.vibrate) { try { global.navigator.vibrate(10); } catch (e) { /* */ } } onChange(btn.getAttribute('data-verdict')); }
    btns.forEach(function (b, i) {
      b.addEventListener('click', function () { pick(b); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); var n = btns[(i + 1) % btns.length]; n.focus(); pick(n); }
      });
    });
  }
  /* 리뷰 카드(화면용, 280 x 498). review = {verdict, rank}. 글 4가지를 늘 넣음 */
  function proofCardHTML(m, review, nick) {
    var again = review.verdict === 'again';
    var days = Math.max(0, Math.round((new Date(TODAY) - new Date(m.releaseDate)) / 86400000));
    return '<div class="proof-card" aria-label="리뷰 카드: ' + esc(m.name) + ' ' + review.rank + '번째 평가자, ' + VERDICT_TEXT[review.verdict] + '">' + photoHTML(m, 'square') +
      '<div class="pc-name">' + esc(m.name) + '</div><div class="pc-rank' + (fmtRank(review.rank).length >= 4 ? ' long' : '') + '">' + fmtRank(review.rank) + '번째 평가자</div>' +
      '<div class="pc-sub">출시 ' + (days === 0 ? '당일' : days + '일 만') + '</div>' +
      '<div class="pc-verdict" style="color:' + (again ? '#9DBAFB' : '#FDBA8C') + '">' + (again ? '↻ 내 입맛엔 또 먹을래' : '1 내 입맛엔 한 번이면 충분') + '</div>' +
      '<div class="pc-sub">' + esc(nick || '') + '</div>' +
      '<div class="pc-notes">내 입맛 기준 개인 의견<br>브랜드와 관계없는 팬 제작<br>순번은 기록일 뿐 혜택·경품 없음<br>신메뉴 얼리 리뷰 (프로토타입)</div></div>';
  }
  function footerHTML(menu) { // 웹 바닥글. menu 를 주면 그 사진 출처, 없으면 일반 문구
    return '<footer class="web-footer"><div class="ft-in"><div class="ft-notes"><p><b>신메뉴 얼리 리뷰</b> (임시 이름)</p><p>브랜드와 관계없는 팬 제작 서비스예요</p><p>' + PHOTO_NOTE + (menu ? ' (' + photoCredit(menu) + ')' : ' (사진가 / Unsplash, 출처는 images/사진출처.md)') + '</p>' +
      '<p>공개 전 팀·지인 리뷰가 포함돼 있어요</p></div><nav class="ft-links" aria-label="안내 링크"><a href="' + url('08') + '">약관·개인정보 처리방침</a><a href="' + url('10') + '">권리 침해 신고</a></nav></div></footer>';
  }
  function stateHTML(msg, btnText, btnId) { // 빈 화면·오류 안내
    return '<div class="state" role="status">' + ICONS.empty() + '<p>' + esc(msg) + '</p>' + (btnText ? '<button type="button" class="btn btn-sub" id="' + (btnId || 'stateBtn') + '">' + esc(btnText) + '</button>' : '') + '</div>';
  }
  function skeletonHTML(n) { var s = ''; for (var i = 0; i < (n || 3); i++) s += '<div class="skeleton card" aria-hidden="true"></div>'; return '<div class="menu-list" role="status" aria-label="불러오는 중">' + s + '</div>'; }

  /* 웹 머리글 (모든 화면 공통). opts: {title, left:'back'|'close'|'none', right(옛 값은 무시, 로그인/닉네임은 늘 오른쪽에 나옴),
     onLeft, fallback, center(가운데 짧은 소개 글), admin:true(운영자 머리글)}
     머리글 아래에 "뒤로/닫기 + 화면 제목" 줄이 필요하면 머리글 바로 뒤에 붙임 */
  function webHeaderHTML(opts) {
    opts = opts || {};
    var cur = (global.location.pathname.split('/').pop() || '');
    var onList = decodeURIComponent(cur) === PAGES['01'];
    var acct = isLoggedIn() ? '<a class="hd-user" href="' + url('09') + '" aria-label="내 계정, ' + esc(user().nickname) + '">' + ICONS.user(20) + '<span>' + esc(user().nickname) + '</span></a>'
      : '<a class="btn btn-sub btn-inline hd-login" href="' + url('06') + '">로그인</a>';
    var nav = opts.admin ? '<a href="' + url('01') + '">신메뉴 보기</a>' :
      '<a class="hd-new" href="' + url('01') + '"' + (onList ? ' aria-current="page"' : '') + '>신메뉴</a>' +
      '<a href="#soon" data-soon class="hd-recap">2026 돌아보기<span class="hd-tag">준비 중</span></a>';
    return '<div class="hd-in"><a class="hd-brand" href="' + url('01') + '" aria-label="신메뉴 얼리 리뷰 첫 화면"><b>신메뉴 얼리 리뷰</b><span class="hd-temp">임시 이름</span>' + (opts.admin ? '<span class="hd-tag">운영자</span>' : '') + '</a>' +
      (opts.center ? '<p class="hd-center">' + esc(opts.center) + '</p>' : '<span class="hd-center"></span>') +
      '<nav class="hd-nav" aria-label="주요 메뉴">' + nav + (opts.admin ? '' : acct) + '</nav></div>';
  }
  function renderTopbar(el, opts) {
    opts = opts || {};
    el.className = 'web-header'; el.setAttribute('role', 'banner');
    el.innerHTML = webHeaderHTML(opts);
    var old = el.nextElementSibling; if (old && old.classList.contains('page-bar')) old.remove();
    if (opts.left === 'back' || opts.left === 'close' || opts.title) {
      var bar = document.createElement('div'); bar.className = 'page-bar';
      bar.innerHTML = (opts.left === 'close' ? '<button class="pb-btn" type="button" data-act="left" aria-label="닫기">' + ICONS.close(20) + '<span>닫기</span></button>'
        : opts.left === 'back' ? '<button class="pb-btn" type="button" data-act="left" aria-label="뒤로 가기">' + ICONS.back(20) + '<span>뒤로</span></button>' : '') +
        (opts.title ? '<span class="pb-title">' + esc(opts.title) + '</span>' : '');
      el.insertAdjacentElement('afterend', bar);
      var lb = $('[data-act="left"]', bar);
      if (lb) lb.addEventListener('click', function () { if (opts.onLeft) opts.onLeft(); else back(opts.fallback); });
    }
    global.addEventListener('scroll', function () { el.classList.toggle('scrolled', global.scrollY > 4); }, { passive: true });
  }
  // 바닥글이 없는 화면에는 맨 아래에 붙임 (화면 코드가 다 돌고 난 뒤)
  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(function () {
      var app = document.querySelector('.app');
      if (!app || app.querySelector('.web-footer')) return;
      app.insertAdjacentHTML('beforeend', footerHTML());
    }, 0);
  });
  // 운영자 화면(.admin 이 있고 머리글이 없는 화면)은 머리글만 자동으로 붙임
  document.addEventListener('DOMContentLoaded', function () {
    if (document.querySelector('.web-header')) return;
    var admin = document.querySelector('.admin'), login = document.querySelector('.admin-login');
    if (!admin && !login) return;
    var h = document.createElement('header'); h.className = 'web-header'; h.setAttribute('role', 'banner');
    h.innerHTML = webHeaderHTML({ admin: true });
    (admin || login).insertAdjacentElement('beforebegin', h);
    document.body.classList.add('has-web-header');
  });
  /* 운영자 화면 왼쪽 메뉴. active: '19'|'20'|'21' */
  function adminNavHTML(active) {
    var items = [['19', '메뉴 목록'], ['21', '리뷰 숨기기']], later = ['리캡 메뉴 (2차)', '신고 (4차)', '금칙어 (4차)'];
    return '<nav class="admin-nav" aria-label="운영자 메뉴"><div class="brand">운영자</div>' + items.map(function (i) { return '<a href="' + url(i[0]) + '"' + (i[0] === active ? ' aria-current="page"' : '') + '>' + i[1] + '</a>'; }).join('') +
      later.map(function (t) { return '<a href="#soon" data-soon>' + t + '</a>'; }).join('') + '<a href="#" id="adminLogout">나가기</a></nav>';
  }
  function bindAdminNav() { var a = $('#adminLogout'); if (a) a.addEventListener('click', function (e) { e.preventDefault(); adminLogout(); go('18'); }); }

  /* ---------- 짧은 알림, 확인 창, 아래 창, 준비 중 ---------- */
  var toastTimer, toastEl;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.toggle('above-bar', !!$('.bottombar'));
    void toastEl.offsetWidth; toastEl.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 3000);
  }
  function soon() { toast('준비 중이에요'); } // 2차 이후 화면으로 가는 버튼에 씀
  function trapOverlay(ov, onEsc) {
    var prev = document.activeElement;
    ov.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { onEsc(); return; }
      if (e.key === 'Tab') { var f = $$('button,a,input,select,textarea', ov).filter(function (x) { return !x.disabled; }); if (!f.length) return; var first = f[0], last = f[f.length - 1]; if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); } }
    });
    return function () { ov.remove(); if (prev && prev.focus) prev.focus(); };
  }
  /* 확인 창. App.confirm({title, body, ok, cancel, danger}).then(function(yes){...}) */
  function confirmDialog(o) {
    return new Promise(function (resolve) {
      var ov = document.createElement('div'); ov.className = 'overlay';
      ov.innerHTML = '<div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlgT"' + (o.body ? ' aria-describedby="dlgB"' : '') + '><h3 id="dlgT">' + esc(o.title) + '</h3>' + (o.body ? (Array.isArray(o.body) ? '<ul class="dlg-list" id="dlgB">' + o.body.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '<p class="body2 muted" id="dlgB">' + esc(o.body) + '</p>') : '') +
        '<div class="actions"><button type="button" class="btn btn-sub" data-r="0">' + esc(o.cancel || '그만두기') + '</button><button type="button" class="btn ' + (o.danger ? 'btn-red' : '') + '" data-r="1">' + esc(o.ok || '확인') + '</button></div></div>';
      document.body.appendChild(ov);
      var close = trapOverlay(ov, function () { close(); resolve(false); });
      ov.addEventListener('click', function (e) { var r = e.target.getAttribute && e.target.getAttribute('data-r'); if (r != null) { close(); resolve(r === '1'); } else if (e.target === ov) { close(); resolve(false); } });
      $('[data-r="0"]', ov).focus();
    });
  }
  /* 아래에서 올라오는 고르기 창. App.sheet('신고 이유', ['a','b']).then(function(index|-1){...}) */
  function sheet(title, options) {
    return new Promise(function (resolve) {
      var ov = document.createElement('div'); ov.className = 'overlay sheet-wrap';
      ov.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><h3 style="margin-bottom:8px">' + esc(title) + '</h3>' + options.map(function (t, i) { return '<button type="button" class="opt" data-i="' + i + '">' + esc(t) + '</button>'; }).join('') + '<button type="button" class="btn btn-text" data-i="-1" style="margin-top:8px">닫기</button></div>';
      document.body.appendChild(ov);
      var close = trapOverlay(ov, function () { close(); resolve(-1); });
      ov.addEventListener('click', function (e) { var i = e.target.getAttribute && e.target.getAttribute('data-i'); if (i != null) { close(); resolve(Number(i)); } else if (e.target === ov) { close(); resolve(-1); } });
      $('.opt', ov).focus();
    });
  }
  // data-soon 이 붙은 요소를 누르면 "준비 중이에요"
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-soon],a[href="#soon"]');
    if (t) { e.preventDefault(); soon(); }
  });

  /* ---------- 리뷰 카드 그림 저장 (1080 x 1920 PNG) ---------- */
  function wrapText(ctx, text, x, y, maxW, lh) { var line = '', lines = 0; text.split('').forEach(function (ch) { var t = line + ch; if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, y + lines * lh); line = ch; lines++; } else line = t; }); ctx.fillText(line, x, y + lines * lh); return lines + 1; }
  function drawProof(menu, review, nick, img) {
    var c = document.createElement('canvas'); c.width = 1080; c.height = 1920; var x = c.getContext('2d');
    x.fillStyle = '#111418'; x.fillRect(0, 0, 1080, 1920);
    var s = 756, px = (1080 - s) / 2, py = 140;
    if (img) { x.drawImage(img, 0, 0, img.naturalWidth, img.naturalWidth, px, py, s, s); } else { x.fillStyle = '#2A2F36'; x.fillRect(px, py, s, s); x.fillStyle = '#C7CDD4'; x.font = '500 36px sans-serif'; x.fillText('버거 참고 이미지', px + 40, py + 130); }
    x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(px + 12, py + 12, 220, 52); x.fillStyle = '#fff'; x.font = '500 30px sans-serif'; x.fillText('참고 이미지', px + 28, py + 49);
    var F = '"Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",sans-serif', left = 160, y = 1000, again = review.verdict === 'again';
    x.fillStyle = '#fff'; x.font = '700 56px ' + F; wrapText(x, menu.name, left, y, 760, 70);
    x.fillStyle = '#FFB020'; var rt = fmtRank(review.rank) + '번째 평가자', rs = 150; // 긴 순번(1.2만+ 등)은 글자를 줄여 폭 안에 넣음
    do { x.font = '800 ' + rs + 'px ' + F; rs -= 6; } while (x.measureText(rt).width > 760 && rs > 60);
    x.fillText(rt, left, y + 190);
    x.fillStyle = again ? '#9DBAFB' : '#FDBA8C'; x.font = '700 52px ' + F; x.fillText(again ? '↻ 내 입맛엔 또 먹을래' : '1 내 입맛엔 한 번이면 충분', left, y + 290);
    x.fillStyle = '#C7CDD4'; x.font = '500 40px ' + F; x.fillText(nick || '', left, y + 370);
    x.fillRect(left, 1480, 760, 2);
    ['내 입맛 기준 개인 의견', '브랜드와 관계없는 팬 제작', '순번은 기록일 뿐 혜택·경품 없음', '신메뉴 얼리 리뷰 (프로토타입)'].forEach(function (t, i) { x.font = '500 38px ' + F; x.fillText(t, left, 1550 + i * 62); });
    x.font = '500 28px ' + F; x.fillText('사진: ' + (PHOTOS[menu.photo] || '') + ' / Unsplash', left, 1850);
    return c;
  }
  /* 리뷰 카드 그림 파일(PNG)로 내려받기. 반환: Promise<{ok, withPhoto}>.
     파일(file://)로 열면 브라우저 보안 때문에 사진을 못 담을 수 있어 사진 없이 저장함 */
  function saveCardImage(menu, review, nick) {
    return new Promise(function (resolve) {
      var img = new Image();
      function finish(withPhoto, image) {
        var c; try { c = drawProof(menu, review, nick, image); } catch (e) { if (image) { finish(false, null); return; } resolve({ ok: false }); return; }
        try { c.toBlob(function (blob) {
          if (!blob) { if (withPhoto) { finish(false, null); } else resolve({ ok: false }); return; }
          var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = '리뷰카드-' + menu.id + '-' + review.rank + '.png';
          document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
          resolve({ ok: true, withPhoto: withPhoto });
        }, 'image/png'); } catch (e) { if (withPhoto) finish(false, null); else resolve({ ok: false }); }
      }
      img.onload = function () { finish(true, img); };
      img.onerror = function () { finish(false, null); };
      img.src = 'images/burger-0' + menu.photo + '.jpg';
    });
  }

  /* ---------- 공개 ---------- */
  global.App = {
    TODAY: TODAY, STATUS_TEXT: STATUS_TEXT, VERDICT_TEXT: VERDICT_TEXT, REPORT_REASONS: REPORT_REASONS, MENUS: MENUS, PHOTOS: PHOTOS, KAKAO_NICK_HINT: KAKAO_NICK_HINT,
    store: store, $: $, $$: $$, esc: esc, fmtDate: fmtDate, fmtRank: fmtRank,
    getMenus: getMenus, menuById: menuById, saveMenu: saveMenu, percent: percent,
    user: user, isLoggedIn: isLoggedIn, isJoined: isJoined, joinedNickname: joinedNickname, setJoined: setJoined, login: login, logout: logout, withdraw: withdraw,
    myReview: myReview, myReviews: myReviews, taste: taste, submitReview: submitReview, clearTaste: clearTaste,
    adminLogin: adminLogin, adminLogout: adminLogout, isAdmin: isAdmin, requireAdmin: requireAdmin,
    reviewsOf: reviewsOf, setReviewHidden: setReviewHidden, addReport: addReport, resetAll: resetAll,
    url: url, go: go, params: params, back: back,
    icons: ICONS, verdictIcon: verdictIcon,
    photoHTML: photoHTML, photoCredit: photoCredit, ratioHTML: ratioHTML, ratioSentence: ratioSentence, statusHTML: statusHTML,
    menuCardHTML: menuCardHTML, menuListHTML: menuListHTML, verdictButtonsHTML: verdictButtonsHTML, bindVerdicts: bindVerdicts,
    proofCardHTML: proofCardHTML, footerHTML: footerHTML, stateHTML: stateHTML, skeletonHTML: skeletonHTML,
    renderTopbar: renderTopbar, webHeaderHTML: webHeaderHTML, adminNavHTML: adminNavHTML, bindAdminNav: bindAdminNav,
    toast: toast, soon: soon, confirm: confirmDialog, sheet: sheet, saveCardImage: saveCardImage
  };
})(window);
