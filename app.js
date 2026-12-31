'use strict';
// 주목 종목 BEST3 — 정적 사이트 (data/index.json, data/days/<날짜>.json 을 읽어 그림)
const LW = window.LightweightCharts;
// 디자인 고르기: 모드(색) × 레이아웃(배치). ?mode=..&lay=.. (고른 값은 이 브라우저에 기억)
const MODES = { light: '라이트', dark: '다크', soft: '소프트' };
const LAYS = { basic: '기본', card: '카드', tab: '탭', dash: '3열', f1: '차트 집중 A', f2: '차트 집중 B', f3: '차트 집중 C' };
const TABBED = ['tab', 'f1', 'f2', 'f3'];
function pick(key, all, def) {
  let v = new URLSearchParams(location.search).get(key);
  try { if (v && all[v]) localStorage.setItem('sjp:' + key, v); else v = localStorage.getItem('sjp:' + key) || localStorage.getItem(key); } catch (e) { }   // 이 브라우저에만 저장
  return all[v] ? v : def;
}
const MODE = pick('mode', MODES, 'light'), LAY = pick('lay', LAYS, 'basic');
const DARK = MODE === 'dark';
// 근거(왜 주목하나) 호버 확대 — 11/10 사용자 선택 B(확대+말풍선). ?zm=a 확대만 · c 바깥 어둡게 · off 끔 (주소로만, 기억 안 함)
const ZMQ = new URLSearchParams(location.search).get('zm'), ZM = ZMQ === 'off' ? '' : ['a', 'b', 'c'].includes(ZMQ) ? ZMQ : 'b';
document.body.classList.add('mode-' + MODE, 'lay-' + LAY);
if (DARK) document.body.classList.add('dk');
if (['tab', 'dash', 'f1', 'f2', 'f3'].includes(LAY)) document.body.classList.add('tb');
if (['f1', 'f2', 'f3'].includes(LAY)) document.body.classList.add('fx');
const THS = {
  light: { bg: '#FFFFFF', txt: '#4B5563', grid: '#F0F1F4', border: '#C9CDD4', up: '#E5202B', dn: '#1A5BD6' },
  dark: { bg: '#0F1318', txt: '#A8B0BD', grid: '#1B2129', border: '#2A313C', up: '#FF4040', dn: '#3D8BFF' },
  soft: { bg: '#FFFFFF', txt: '#8B95A1', grid: '#F2F4F6', border: '#E5E8EB', up: '#F04452', dn: '#3182F6' },
};
const TH = THS[MODE];
const UP = TH.up, DN = TH.dn, RSIC = DARK ? '#C084FC' : '#8E44AD';
const ORG = DARK ? '#FB923C' : '#EA580C';   // 선정 화살표 주황 (밝은 노랑 주황은 흰 바탕에서 잘 안 보여서 진하게)
const ENT = DARK ? '#9DB0E0' : '#2A3858';   // 진입가 선 남색 실선 (현재가 빨강·피보나치 주황 점선과 구분, 11/9 사용자 선택 B)
const MAC = DARK ? { 5: '#F472D0', 20: '#FBBF24', 60: '#34D399', 120: '#9CA3AF' } : { 5: '#D62FD0', 20: '#F08A00', 60: '#13A35B', 120: '#7A8494' };
function fixC(c) {   // 다크에서 너무 어두운 작도 색은 밝게
  if (!DARK || !c || c[0] !== '#') return c;
  const h = c.slice(1), f = h.length === 3 ? h.split('').map(x => x + x).join('') : h, n = parseInt(f, 16);
  return (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255 < 0.35 ? '#D1D5DB' : c;
}
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => n == null || isNaN(n) ? '-' : Math.round(n).toLocaleString('ko-KR');
const pct = (n, d = 2) => n == null || isNaN(n) ? '-' : (n > 0 ? '+' : '') + Number(n).toFixed(d) + '%';
const cls = n => n > 0 ? 'up' : n < 0 ? 'dn' : '';
const tm = d => `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
const WD = '일월화수목금토';
const dname = d => { const x = new Date(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8)); return `${+d.slice(4, 6)}/${+d.slice(6, 8)}(${WD[x.getDay()]})`; };
const md = d => `${+d.slice(4, 6)}/${+d.slice(6, 8)}`;
function alpha(hex, a) {
  const h = hex.replace('#', ''); const f = h.length === 3 ? h.split('').map(c => c + c).join('') : h; const n = parseInt(f, 16);
  return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
}
// 종목 로고: 네이버 증권 → 알파스퀘어 → 첫 글자 배지 (이미지는 저장소에 복사하지 않고 주소로만 불러옴)
const LOGO = [c => `https://ssl.pstatic.net/imgstock/fn/real/logo/stock/Stock${c}.svg`, c => `https://file.alphasquare.co.kr/media/images/stock_logo/kr/${c}.png`];
function logo(code, name, px = 22) {
  return `<span class="logo" style="width:${px}px;height:${px}px;font-size:${Math.round(px * 0.5)}px" data-n="${esc((name || '?').slice(0, 1))}"><img src="${LOGO[0](code)}" data-c="${code}" data-k="0" alt="" loading="lazy" onerror="logoErr(this)"></span>`;
}
window.logoErr = img => {
  const k = +img.dataset.k + 1;
  if (k < LOGO.length) { img.dataset.k = k; img.src = LOGO[k](img.dataset.c); }
  else { const sp = img.parentNode; sp.classList.add('txt'); sp.textContent = sp.dataset.n; }
};
async function getJSON(u) { const r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }

// 12/28 새 규칙: 관심 종목(entry watch)은 산 게 아니므로 예전 성과 통계에서 떼어 INDEX.watch 로
function normIndex(N) { const P = N.perf || []; N.watch = P.filter(p => p.entry === 'watch'); N.perf = P.filter(p => p.entry !== 'watch'); return N; }
const pfOf = (day, code) => { const f = p => p.day === day && p.code === code; return (INDEX.perf || []).find(f) || (INDEX.watch || []).find(f); };
let INDEX = null, CUR = null, CURD = null, CHARTS = [], LIVE = null;

async function init() {
  const sel2 = (id, all, cur, key, pre) => { const el = $(id); el.innerHTML = Object.entries(all).map(([k, v]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${pre}${v}</option>`).join('');
    el.onchange = () => { const q = new URLSearchParams(location.search); q.set(key, el.value); location.search = q.toString(); }; };
  sel2('#modeSel', MODES, MODE, 'mode', '모드: '); sel2('#laySel', LAYS, LAY, 'lay', '배치: ');
  try { INDEX = normIndex(await getJSON('data/index.json')); }
  catch (e) { $('#stocks').innerHTML = `<div class="empty">데이터를 불러오지 못했습니다 (${esc(e.message)})</div>`; return; }
  $('#updated').textContent = '갱신 ' + INDEX.updated;
  const sel = $('#daySel');
  sel.innerHTML = INDEX.days.map(d => `<option value="${d.day}">${dname(d.day)} 마감 · ${d.stocks.map(s => esc(s.name)).join(', ')}</option>`).join('');
  sel.onchange = () => { location.hash = sel.value; };
  window.addEventListener('hashchange', route);
  try { LIVE = await getJSON('data/live.json'); } catch (e) { LIVE = null; }
  loadMkt(); setInterval(loadMkt, 3 * 60 * 1000);      // 시장 날씨 (장중 10분 · 장전 10분 · 저녁 30분 갱신)
  setInterval(async () => { try { const L = await getJSON('data/live.json'); if (!LIVE || L.date !== LIVE.date || L.time !== LIVE.time) { LIVE = L; applyLive(); renderPerfNew(); perfMini(); perfStrat(); renderGainers(); } } catch (e) { } }, 5 * 60 * 1000);
  renderPerf();
  route();
  newPickWatch();
  if (SHOT) setTimeout(() => {   // 설명 이미지 캡처용: 첫 종목 + 점수표 열기
    document.querySelectorAll('.rv').forEach(e => e.classList.add('in')); goTo(0, false);
    const c = document.querySelector('#st0 .scchip'); if (c) c.click();
  }, 1500);
}

// ── 새 종목 알림 (11/12 사용자 B안): 평일 16:00~17:00에만 2분마다 index.json 확인 → 새 선정일이면 오른쪽 위 카드 ──
function newPickWatch() {
  const kst = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return { wd: p.weekday, hm: +p.hour * 100 + +p.minute }; };
  const inWin = () => { const k = kst(); return !['Sat', 'Sun'].includes(k.wd) && k.hm >= 1600 && k.hm <= 1700; };
  let busy = false, shown = '';
  const check = async () => {
    if (busy || !inWin() || !INDEX) return; busy = true;
    try {
      const N = await getJSON(`data/index.json?t=${Date.now()}`);      // 주소 뒤 시각: GitHub Pages 10분 캐시 피하기
      if (N.latest && N.latest > INDEX.latest && N.latest !== shown) { shown = N.latest; await newPickShow(N); }
    } catch (e) { } finally { busy = false; }
  };
  setInterval(check, 2 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  check();
}
async function newPickShow(N) {
  let D = null; try { D = await getJSON(`data/days/${N.latest}.json?t=${Date.now()}`); } catch (e) { }
  const d0 = N.days.find(d => d.day === N.latest) || { stocks: [] };
  const kind = c => { const x = D && D.stocks.find(y => y.code === c); return ({ swing: '미리 담을 종목', lead: '주도주', mid: '중형 주도주' })[x && x.kind] || '급등 후보'; };
  let t = document.querySelector('.ntoast');
  if (!t) { t = document.createElement('div'); t.className = 'ntoast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
  const g = D && D.rg, w = g ? RG.words(D) : null;      // 12/28: 새 규칙은 장세 → 할 일
  t.innerHTML = `<div class="nt-h"><span class="nt-dot"></span>${w ? w.t : '새 종목이 나왔어요'}<button type="button" class="nt-x" aria-label="닫기">×</button></div>`
    + `<div class="nt-s">${dname(N.latest)} 마감 기준 · ${esc((N.updated || '').slice(11))} 업데이트</div>`
    + (w ? `<div class="nt-em">${esc(w.a)}</div>` + g.reb.map(x => `<div class="nt-r"><span>${logo(x.code, x.name, 16)}${esc(x.name)}<i>급락장 종목</i></span><b class="dn">5일 ${pct(x.r5, 1)}</b></div>`).join('') : d0.stocks.map(x => `<div class="nt-r"><span>${logo(x.code, x.name, 16)}${esc(x.name)}<i>${kind(x.code)}</i></span><b class="${cls(x.chg)}">${pct(x.chg, 1)}</b></div>`).join(''))
    + `<div class="nt-b"><button type="button" class="nt-go">보러 가기</button><button type="button" class="nt-later">나중에</button></div>`;
  const hd = document.querySelector('header.top'); t.style.top = ((hd ? hd.getBoundingClientRect().bottom : 0) + 10) + 'px';
  t.classList.add('on');
  const T0 = document.title.replace(/^\(새 종목\) /, ''); document.title = '(새 종목) ' + T0;
  const close = () => { t.classList.remove('on'); document.title = T0; };
  t.querySelector('.nt-x').onclick = close; t.querySelector('.nt-later').onclick = close;
  t.querySelector('.nt-go').onclick = () => { close();
    INDEX = normIndex(N); $('#updated').textContent = '갱신 ' + INDEX.updated;
    $('#daySel').innerHTML = INDEX.days.map(d => `<option value="${d.day}">${dname(d.day)} 마감 · ${d.stocks.map(s => esc(s.name)).join(', ')}</option>`).join('');
    renderPerf(); if (location.hash.slice(1) === N.latest) renderDay(N.latest); else location.hash = N.latest; };
}

function route() {
  const h = location.hash.slice(1);
  if (/^\d{8}$/.test(h)) { if (h !== CUR) renderDay(h); return; }
  if (!CUR && INDEX.latest) renderDay(INDEX.latest, !h);
}

// ───────────────────────── 날짜 페이지 ─────────────────────────
async function renderDay(day, top = true) {
  CUR = day; $('#daySel').value = day;
  CHARTS.forEach(c => c.remove()); CHARTS = [];
  let D;
  try { D = await getJSON(`data/days/${day}.json`); CURD = D; }
  catch (e) { $('#stocks').innerHTML = `<div class="empty">${day} 데이터가 없습니다</div>`; return; }
  const latest = day === INDEX.latest;
  $('#dayhead').innerHTML = `<h1>${dname(day)} 마감 기준${D.rg ? '' : ' 주목 종목 BEST3'}</h1><span class="meta">${latest ? '최신 · ' : '지난 날짜 · '}${D.rg ? '다음 거래일에 할 일' : '다음 거래일 장에서 볼 종목'} · 생성 ${esc(D.made || '')}</span>${D.rg ? '' : mktBox(D)}`; RG.put(D);
  $('#jump').innerHTML = jumpHTML(D);
  $('#jump').querySelectorAll('a').forEach(a => a.onclick = () => goTo(+a.dataset.k));
  $('#summary').innerHTML = summary(D);
  $('#summary').querySelectorAll('tr[data-k]').forEach(tr => tr.onclick = () => goTo(+tr.dataset.k));
  const box = $('#stocks'); box.innerHTML = '';
  D.stocks.forEach((s, i) => { const el = card(s, i); box.appendChild(el); CHARTS.push(buildChart(el, s)); bindScore(el, s); if (TF !== 'D') setTF(el, s, TF); });
  $('#method').innerHTML = D.rg ? RG.method(D) : methodHTML(D);
  if (TABBED.includes(LAY)) goTo(0, false);
  renderArchive(day);
  motion();
  setupSplits();
  if (top) window.scrollTo({ top: 0 });
}

// ── 효과 (컴퓨터에서 '애니메이션 줄이기'를 켜면 자동으로 끔) ──
const SHOT = new URLSearchParams(location.search).has('shot');
if (SHOT) document.body.classList.add('shot');
const CALM = SHOT || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
function countUp(el) {
  const v = +el.dataset.v, p = +el.dataset.p; if (CALM || !v) return;
  const t0 = performance.now();
  const f = t => { const k = Math.max(0, Math.min(1, (t - t0) / 450)), e = 1 - Math.pow(1 - k, 3);
    el.innerHTML = `${fmt(v * e)} <small class="day">(${pct(p * e)})</small>`; if (k < 1) requestAnimationFrame(f); else el.innerHTML = `${fmt(v)} <small class="day">(${pct(p)})</small>`; };
  requestAnimationFrame(f);
}
let IO = null;
function motion() {
  const els = document.querySelectorAll('.card, .box, .jump');
  if (CALM || !('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return; }
  if (IO) IO.disconnect();
  IO = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('in'); IO.unobserve(en.target);
    en.target.querySelectorAll('.px[data-v]').forEach(countUp);
  }), { threshold: 0.06 });
  els.forEach(e => { e.classList.add('rv'); IO.observe(e); });
}
window.addEventListener('scroll', () => document.querySelector('.top').classList.toggle('sm', window.scrollY > 40), { passive: true });
if ('ResizeObserver' in window) new ResizeObserver(() => document.documentElement.style.setProperty('--hdrH', document.querySelector('.top').offsetHeight + 'px')).observe(document.querySelector('.top'));
// 현재가: 장중 10분 간격 live.json → 없으면 성과 기록의 최근 종가
function cur(code, day) {
  const L = LIVE && LIVE.prices && LIVE.prices[code];
  if (L && LIVE.date >= day) return { p: L.p, o: L.o, h: L.h, l: L.l, v: L.v, d: LIVE.date, label: `${md(LIVE.date)} ${LIVE.time}${LIVE.closed ? ' · 장 마감' : ' · 10분 간격'}`, live: true };
  const pf = pfOf(day, code);
  if (pf && pf.last) return { p: pf.last.c, d: pf.last.d, label: `${md(pf.last.d)} 종가` };
  return null;
}
const PW = () => CURD && CURD.rg ? { p: '선정일 종가', a: '선정 후' } : { p: '진입가', a: '진입 후' };   // 12/28: 새 규칙 날의 3종목은 관심 종목
function levelOf(s, k) { return (s.levels || []).find(l => l.kind === k); }
function firstTarget(s, ref) { return (s.levels || []).filter(l => l.kind === '목표' && l.price > ref).sort((a, b) => a.price - b.price)[0] || levelOf(s, '저항2'); }
function nowHTML(s) {
  const c = cur(s.code, CUR);
  if (!c) return `<span class="t">현재가</span><span class="v muted">아직 없음 <small>다음 장부터</small></span>`;
  const r = (c.p / s.close - 1) * 100;
  return `<span class="t">현재가 · ${esc(c.label)}</span><span class="v ${cls(r)}">${fmt(c.p)} <small>${PW().a} ${pct(r)}</small></span>`;
}
function distHTML(s) {
  const c = cur(s.code, CUR), ref = c ? c.p : s.close, stop = levelOf(s, '손절'), r1 = levelOf(s, '저항1');
  const a = []; if (stop) a.push(`손절 ${fmt(stop.price)}까지 <b class="dn">${pct((stop.price / ref - 1) * 100, 1)}</b>`); if (r1) a.push(`저항1 ${fmt(r1.price)}까지 <b class="up">${pct((r1.price / ref - 1) * 100, 1)}</b>`);
  return a.join(' · ') + (c ? ' <small>(현재가 기준)</small>' : '');
}
function retNow(code, day, base) {
  const c = cur(code, day); return c && base ? { r: (c.p / base - 1) * 100, c } : null;
}
// 종목 성격 칩 (11/9부터 days json의 kind: hot = 급등 후보, swing = 미리 담을 종목. 없으면 안 붙임)
function kindChip(s, sm) {
  const K = { lead: ['주도주', '그날 거래대금 상위 — 시장 돈이 가장 많이 몰린 종목 (과열 제외)'], mid: ['중형 주도주', '그날 거래대금 21위 밑에서 가장 큰 종목 — 대형주 말고 돈이 몰린 종목 (과열 제외)'], hot: ['급등 후보', '다음 날 바로 움직일 수 있는 종목'], swing: ['미리 담을 종목', '추세가 좋아 며칠에 걸쳐 미리 모아 가기 좋은 자리: 평행채널 하단 근접·상승 추세 눌림 등'] }[s.kind];
  const ic = s.kind !== 'swing' ? '<polyline points="1.5,10 5,6.5 7.5,9 12.5,3.5"/><polyline points="9,3.5 12.5,3.5 12.5,7"/>' : '<circle cx="7" cy="7" r="5.5"/><polyline points="7,4 7,7 9.2,8.4"/>';
  return (K ? `<span class="kind ${s.kind}${sm ? ' sm' : ''}" title="${K[1]}"><svg viewBox="0 0 14 14" aria-hidden="true">${ic}</svg>${K[0]}</span>` : '') + (s.entry && s.close ? entChip(s, sm) : '');
}
function jumpHTML(D) {
  return D.stocks.map((s, i) => { const x = retNow(s.code, D.day, s.close);
    const pf = D.rg ? null : pfOf(D.day, s.code), se = pf && pf.method === 'tv2' && stopExit(pf);   // 11/23 옛 방식은 손절 칩 대신 최고점 · 11/17 사용자: 손절된 종목은 진입 후 % 앞에 칩
    return `<a href="javascript:void(0)" data-k="${i}" title="${x ? PW().a + ' · ' + esc(x.c.label) : '아직 현재가 없음'}"><span class="r">${i + 1}</span>${logo(s.code, s.name, 18)}${esc(s.name)}${kindChip(s, 1)} ${se ? stopTag(pf, se) : pf && pf.method !== 'tv2' ? oldHiTag(pf) : ''}<span class="pv ${x ? cls(x.r) : ''}">${x ? pct(x.r) : '-'}</span><span class="jl">${PW().a}</span></a>`; }).join('');
}
function applyLive() {
  if (!CURD) return;
  const on = [...document.querySelectorAll('#jump a')].findIndex(a => a.classList.contains('on'));
  $('#jump').innerHTML = jumpHTML(CURD); $('#jump').querySelectorAll('a').forEach(a => a.onclick = () => goTo(+a.dataset.k));
  if (on >= 0) $('#jump').querySelectorAll('a')[on].classList.add('on');
  document.querySelectorAll('[data-now]').forEach(el => { const s = CURD.stocks.find(x => x.code === el.dataset.now); if (s) el.innerHTML = nowHTML(s); });
  document.querySelectorAll('[data-dist]').forEach(el => { const s = CURD.stocks.find(x => x.code === el.dataset.dist); if (s) el.innerHTML = distHTML(s); });
  $('#summary').innerHTML = summary(CURD);
  $('#summary').querySelectorAll('tr[data-k]').forEach(tr => tr.onclick = () => goTo(+tr.dataset.k));
}
// ── 크기 조절: 전체 폭(본문 양쪽 끝) · 박스 사이 경계를 끌기. 두 번 누르면 원래대로. 이 브라우저에 레이아웃별로 기억 ──
const ROOT = document.documentElement, SZK = 'sz:' + LAY;
let SZ = {}; try { SZ = JSON.parse(localStorage.getItem('sjp:' + SZK) || localStorage.getItem(SZK) || '{}'); } catch (e) { }
Object.entries(SZ).forEach(([k, v]) => ROOT.style.setProperty(k, v));
const saveSZ = () => { try { localStorage.setItem('sjp:' + SZK, JSON.stringify(SZ)); } catch (e) { } };
let PLACERS = [];
const placeAll = () => PLACERS.forEach(f => f());
function drag(h, onMove, onEnd) {
  h.onpointerdown = e => {
    e.preventDefault(); h.setPointerCapture(e.pointerId); document.body.classList.add('resizing'); h.classList.add('on');
    const st = onMove(null, e);
    h.onpointermove = ev => onMove(st, ev);
    h.onpointerup = () => { h.onpointermove = null; document.body.classList.remove('resizing'); h.classList.remove('on'); onEnd(); placeAll(); };
  };
}
function frSplit(grid, vars) {
  if (!grid) return;
  const hs = vars.slice(1).map(() => { const h = document.createElement('div'); h.className = 'spl'; h.title = '끌어서 폭 조절 · 두 번 누르면 원래대로'; grid.appendChild(h); return h; });
  const tracks = () => getComputedStyle(grid).gridTemplateColumns.split(' ').map(parseFloat);
  const place = () => {
    const t = tracks(), gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
    if (t.length !== vars.length || !grid.offsetWidth) { hs.forEach(h => h.style.display = 'none'); return; }
    let x = 0; hs.forEach((h, i) => { x += t[i] + (i ? gap : 0); h.style.display = ''; h.style.left = (x + gap / 2) + 'px'; h.style.height = grid.offsetHeight + 'px'; });
  };
  hs.forEach((h, i) => {
    drag(h, (st, e) => {
      if (!st) { const t = tracks(); vars.forEach((v, k) => ROOT.style.setProperty(v, t[k] + 'fr')); return { x0: e.clientX, a0: t[i], b0: t[i + 1] }; }
      const a = Math.max(140, Math.min(st.a0 + st.b0 - 140, st.a0 + e.clientX - st.x0));
      ROOT.style.setProperty(vars[i], a + 'fr'); ROOT.style.setProperty(vars[i + 1], (st.a0 + st.b0 - a) + 'fr'); placeAll(); return st;
    }, () => { vars.forEach(v => SZ[v] = ROOT.style.getPropertyValue(v)); saveSZ(); });
    h.ondblclick = () => { vars.forEach(v => { ROOT.style.removeProperty(v); delete SZ[v]; }); saveSZ(); placeAll(); };
  });
  PLACERS.push(place);
  if ('ResizeObserver' in window) new ResizeObserver(place).observe(grid);
  place();
}
function hSplit(el, vars, min = 160) {
  if (!el) return;
  const h = document.createElement('div'); h.className = 'hspl'; h.title = '끌어서 높이 조절 · 두 번 누르면 원래대로'; el.appendChild(h);
  drag(h, (st, e) => {
    if (!st) return { y0: e.clientY, h0: el.getBoundingClientRect().height };
    const v = Math.max(min, Math.round(st.h0 + e.clientY - st.y0));
    ROOT.style.setProperty(vars[0], v + 'px'); vars.slice(1).forEach(([k, val]) => ROOT.style.setProperty(k, val)); placeAll(); return st;
  }, () => { SZ[vars[0]] = ROOT.style.getPropertyValue(vars[0]); vars.slice(1).forEach(([k]) => SZ[k] = ROOT.style.getPropertyValue(k)); saveSZ(); });
  h.ondblclick = () => { [vars[0], ...vars.slice(1).map(x => x[0])].forEach(k => { ROOT.style.removeProperty(k); delete SZ[k]; }); saveSZ(); placeAll(); };
}
function mainHandles() {
  const m = document.querySelector('main'); if (m.querySelector('.mh')) return;
  ['l', 'r'].forEach(sd => {
    const h = document.createElement('div'); h.className = 'mh ' + sd; h.title = '끌어서 전체 폭 조절 · 두 번 누르면 원래대로'; m.appendChild(h);
    drag(h, (st, e) => {
      if (!st) { const r = m.getBoundingClientRect(); return { cx: r.left + r.width / 2 }; }
      ROOT.style.setProperty('--mainW', Math.max(900, Math.min(window.innerWidth, 2 * Math.abs(e.clientX - st.cx))) + 'px'); return st;
    }, () => { SZ['--mainW'] = ROOT.style.getPropertyValue('--mainW'); saveSZ(); });
    h.ondblclick = () => { ROOT.style.removeProperty('--mainW'); delete SZ['--mainW']; saveSZ(); placeAll(); };
  });
}
function setupSplits() {
  PLACERS = []; document.querySelectorAll('.spl, .hspl').forEach(x => x.remove());
  mainHandles();
  const cards = [...document.querySelectorAll('#stocks .card')];
  cards.forEach(c => {
    if (LAY === 'basic' || LAY === 'card') { frSplit(c.querySelector('.chartrow'), ['--cw', '--sw']); frSplit(c.querySelector('.panels'), ['--p1', '--p2', '--p3', '--p4']); }
    if (LAY === 'tab') frSplit(c, ['--t1', '--t2']);
    if (LAY === 'f1') frSplit(c, ['--a1', '--a2']);
    if (LAY === 'f2') frSplit(c, ['--b1', '--b2', '--b3']);
    if (LAY === 'f3') frSplit(c.querySelector('.pcol.a'), ['--c1', '--c2']);
    if (['f1', 'f2', 'f3'].includes(LAY)) frSplit(c.querySelector('.pcol.b'), ['--m1', '--m2']);
  });
  cards.forEach(c => {
    hSplit(c.querySelector('.chartwrap'), ['--chH', ['--chAR', 'auto']], 240);       // 차트 높이 (차트 집중형은 16:9 대신 정한 높이)
    if (LAY === 'f1') hSplit(c.querySelector('.p-why'), ['--whyH', ['--whyMax', 'none']], 60);   // 오른쪽 열: 왜 주목 | 가격대 사이
    if (LAY === 'f3') hSplit(c.querySelector('.pcol.a'), ['--infoH'], 120);          // 아래 정보 칸 높이
  });
  if (LAY === 'dash') frSplit($('#stocks'), ['--d1', '--d2', '--d3']);
}
window.addEventListener('resize', () => placeAll());
// 경계 가까이(28px) 마우스가 오면 경계선을 파랗게 — 끌 수 있다는 힌트
let nearRAF = 0;
document.addEventListener('mousemove', e => {
  if (nearRAF || document.body.classList.contains('resizing')) return;
  nearRAF = requestAnimationFrame(() => {
    nearRAF = 0;
    document.querySelectorAll('.spl, .mh').forEach(h => {
      if (h.style.display === 'none') return;
      const r = h.getBoundingClientRect(), cx = r.left + r.width / 2;
      const near = Math.abs(e.clientX - cx) < 28 && e.clientY >= r.top - 8 && e.clientY <= r.bottom + 8;
      h.classList.toggle('near', near);
    });
    document.querySelectorAll('.hspl').forEach(h => {
      const r = h.getBoundingClientRect(); if (!r.width) return;
      const cy = r.top + r.height / 2;
      h.classList.toggle('near', Math.abs(e.clientY - cy) < 22 && e.clientX >= r.left - 8 && e.clientX <= r.right + 8);
    });
  });
}, { passive: true });
document.addEventListener('mouseleave', () => document.querySelectorAll('.spl.near, .mh.near, .hspl.near').forEach(h => h.classList.remove('near')));
function goTo(i, scroll = true) {
  if (TABBED.includes(LAY)) {
    document.querySelectorAll('#stocks .card').forEach((c, k) => { c.classList.toggle('hide', k !== i); if (k === i && !c.classList.contains('in')) { c.classList.add('in'); c.querySelectorAll('.px[data-v]').forEach(countUp); } });
    document.querySelectorAll('#jump a').forEach((a, k) => a.classList.toggle('on', k === i));
    placeAll();
    if (scroll && LAY !== 'tab') { const c = document.getElementById('st' + i), h = document.querySelector('.top').offsetHeight + document.querySelector('#jump').offsetHeight; let y = 0; for (let e = c; e; e = e.offsetParent) y += e.offsetTop; window.scrollTo({ top: y - h - 2, behavior: 'auto' }); }   // offsetTop: 등장 효과의 이동값에 안 흔들림
  } else document.getElementById('st' + i).scrollIntoView({ behavior: 'smooth' });
}
// 11/23 시장 필터: 코스닥이 20일 평균 아래거나 당일 -1% 넘게 빠지면 '약세장 · 쉬어가는 날' (종목은 그대로 3개)
// 11/23 시장 필터 + ⑦ 진입 방식: 정상장 = 정상 매수 / 약세장이어도 반등 신호 있으면 '반등 매매(짧게)' / 아니면 미진입
const STAR_TIP = '★ 신고가 강세: 52주 최고가 근처(−5% 안)에서 장 시작부터 2% 넘게 올라 출발한 종목. 과거 이런 자리는 길게 가져갈수록 성적이 좋았어요(백테스트 평균 +8%) → 시장이 약해도 사서 길게(고점에서 10% 빠지면 정리, +10% 넘으면 최소 +5% 확보)';
const ENTM = { long: ['정상 매수', '시장 양호 · 손절 5~6%, 익절 목표 없이 장중 최고가 −10% 추적 · 최고가 +10% 넘으면 최소 +5% 확보, 최대 20거래일'], bounce: ['반등 매매', '약세장이지만 반등 신호 · 손절 −6%, +3% 넘으면 장중 최고가 −4% 추적, 최대 10거래일 (짧게 먹고 나옴)'], skip: ['관망', '약세장이고 반등 신호 없음 · 안 삼'] };
const entOf = s => (s.entry && s.entry.mode) || null;
// 11/23 사용자 3안: 관망 이유는 한 문장으로 — 시장 상태 + 종목 상태
// 12/16 사용자: 코스피 5일선 아래면 정상 매수 대신 관망 — 그 이유는 따로
const kpLine = kp => kp ? `코스피가 5일선 아래라(코스피 ${fmt(Math.round(kp.c))} · 5일선 ${fmt(Math.round(kp.ma5))}) 정상 매수를 쉬어요. 뽑힌 종목이 대부분 코스피 대형주라 코스피 흐름을 따라요.` : '코스피가 5일선 아래라 정상 매수를 쉬어요.';
function whyLine(m20, mchg, dhi) {
  const mk = m20 != null && m20 < 0 ? `코스닥 20일선 ${pct(m20, 0)}` : mchg != null ? `코스닥 당일 ${pct(mchg, 1)}` : '약세장';
  return `시장이 약하고(${mk}) 반등 신호도 없어요.` + (dhi != null ? ` 이 종목도 52주 고점에서 ${Math.abs(dhi).toFixed(0)}% 내려와 있어요.` : '');
}
function skipTip(s) { const m = (CURD && CURD.market) || {};
  const m20 = m.kq && m.ma20 ? (m.kq / m.ma20 - 1) * 100 : null;
  return esc('오늘은 안 사요\n' + (s.entry && s.entry.kpx ? kpLine(m.kospi) : whyLine(m20, m.chg, s.entry && s.entry.dhi))); }
function entChip(s, sm) { if (CURD && CURD.rg) return sm ? '' : '<span class="ent skip" title="그날 돈이 몰린 종목 · 매수 신호 아님">관심 종목</span>'; const m = entOf(s), E = ENTM[m]; if (!E) return '';
  if (m === 'skip') return `<span class="ent skip tip${sm ? ' sm' : ''}" tabindex="0" data-tip="${skipTip(s)}"><svg class="ban" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5.2"/><line x1="3.4" y1="10.6" x2="10.6" y2="3.4"/></svg>${E[0]}</span>`;
  const why = s.entry && s.entry.why && s.entry.why.length ? ' · ' + s.entry.why.join(' · ') : '';
  const star = s.entry && s.entry.star ? `<span class="ent star tip${sm ? ' sm' : ''}" tabindex="0" data-tip="${esc(STAR_TIP)}">★ 신고가 강세</span>` : '';
  return star + `<span class="ent ${m}${sm ? ' sm' : ''}" title="${esc(E[1] + why)}">${E[0]}</span>`; }
// 11/23 사용자: 매수 배너 A안(날씨 3D 이모지) + 진입 수는 이모지 모서리 배지(2번) — 매수 안 하는 날 / 일부만 매수하는 날 / 매수하는 날
function mktBox(D) {
  const m = D.market; if (!m) return '';
  if (D.method !== 'tv2') return m.ok ? `<div class="mflt ok"><b>시장 양호</b><span>코스닥 ${m.kq.toFixed(2)} · 20일 평균 ${m.ma20.toFixed(2)}</span></div>`
    : `<div class="mflt weak"><b>약세장</b><span>${esc(m.why.join(' · '))}</span><small>예전 방식으로 고른 날이에요. 진입 방식(정상 매수·반등 매매·관망)은 11/23 선정분부터 적용해요.</small></div>`;
  const S = D.stocks || [], nA = S.length, ST_ = S.filter(s => s.entry && s.entry.star), B = S.filter(s => entOf(s) === 'bounce'), K = S.filter(s => entOf(s) === 'skip');
  const kw = m.ok && m.kospi && m.kospi.ok5 === false;   // 12/16: 코스닥 양호해도 코스피 5일선 아래면 정상 매수 관망
  const nE = nA - K.length, mk = !m.ok ? '약세장' : kw ? '코스피 5일선 아래' : '시장 양호';
  let st, title, sub, ic;
  if (!nE) { st = 'none'; title = '오늘은 매수 안 하는 날'; ic = 'rain'; sub = `${mk} · ${nA}종목 모두 관망`; }
  else if (nE < nA || !m.ok) {
    st = ST_.length ? 'star' : 'part'; ic = ST_.length ? 'star' : 'part';
    title = nE < nA ? '오늘은 일부만 매수하는 날' : '오늘은 짧게만 매수하는 날';
    const q = []; if (ST_.length) q.push(`★ 신고가 강세 ${ST_.length}종목은 길게`); if (B.length) q.push(`반등 매매 ${B.length}종목은 짧게`);
    const nl = S.filter(s => entOf(s) === 'long' && !(s.entry && s.entry.star)).length; if (nl) q.push(`정상 매수 ${nl}종목`);
    sub = `${mk} · ${q.join(' · ')}${K.length ? ' · 나머지 관망' : ''}`;
  } else { st = 'full'; title = '오늘은 매수하는 날'; ic = 'sun'; sub = `${mk} · ${nA}종목 정상 매수`; }
  const tip = esc(`${m.ok ? '코스닥 양호' : '약세장'}: 코스닥 ${m.kq.toFixed(2)} · 20일 평균 ${m.ma20.toFixed(2)} · 당일 ${pct(m.chg)}` + (m.kospi ? `\n코스피 ${m.kospi.c.toFixed(2)} · 5일선 ${m.kospi.ma5.toFixed(2)}${m.kospi.ok5 ? ' (위)' : ' (아래 → 정상 매수 관망)'}` : '') + (m.sig && m.sig.length ? `\n반등 신호: ${m.sig.join(' · ')}` : m.ok ? '' : '\n반등 신호 없음'));
  return `<div class="bbn ${st}"><span class="bb-ic tip" tabindex="0" data-tip="${tip}"><img src="img/emoji/${ic}.png" alt="" width="52" height="52"><b class="bb-n">${nE}/${nA}</b></span>`
    + `<div class="bb-tx"><b class="bb-t">${title}</b><span class="bb-s">${esc(sub)}</span></div></div>`;
}
// 종목 표 (12/31 사용자 확정 S6 위치바): 핵심·외+기·RSI 뺌, 손절가 ─ 지금 위치 ─ 목표가를 한 막대로
function summary(D) {
  const W = PW(), c0 = D.stocks.length ? cur(D.stocks[0].code, D.day) : null;
  const rows = D.stocks.map((s, i) => {
    const B = s.close, c = cur(s.code, D.day), ref = c ? c.p : B, r = c ? (c.p / B - 1) * 100 : null;
    const stop = levelOf(s, '손절'), tg = firstTarget(s, ref), d = l => pct((l.price / ref - 1) * 100, 1);
    const rr = stop && tg && stop.price < ref && tg.price > ref ? ((tg.price / ref - 1) / (1 - stop.price / ref)).toFixed(1) : '-';   // 손절가 밑이나 목표가 위면 의미 없음
    const pf = D.rg ? null : pfOf(D.day, s.code), se = pf && pf.method === 'tv2' && stopExit(pf);   // 11/23 옛 방식은 손절 칩 대신 최고점 · 11/17 사용자
    const bar = stop && tg ? `<span class="sq-b tip" tabindex="0" style="--x:${Math.max(3, Math.min(97, (ref - stop.price) / (tg.price - stop.price) * 100)).toFixed(1)}%" data-tip="${esc(`${c ? '현재가' : W.p} ${fmt(ref)}\n${ref <= stop.price ? '손절가 아래로 내려왔어요' : `손절가까지 ${d(stop)}`} · ${ref >= tg.price ? '목표가를 넘었어요' : `목표가까지 ${d(tg)}`}`)}"><i></i></span>` : '<span></span>';
    return `<tr data-k="${i}"><td class="nm"><div class="sq-n"><span class="no">${i + 1}</span>${logo(s.code, s.name, 22)}<b>${esc(s.name)}</b><span class="ck">${kindChip(s, 1)}</span></div></td>
      <td data-l="${W.p}"><span class="sq-p"><b>${fmt(B)}</b><small class="${cls(s.chg)}">${pct(s.chg, 1)}</small></span></td><td data-l="현재가"><b>${c ? fmt(c.p) : '-'}</b></td>
      <td data-l="${W.a}" class="${cls(r)}">${se ? stopTag(pf, se) + ' ' : pf && pf.method !== 'tv2' ? oldHiTag(pf) + ' ' : ''}<b>${c ? pct(r, 1) : '-'}</b></td>
      <td class="bar"><div class="sq-r"><b class="dn">${stop ? fmt(stop.price) : '-'}</b>${bar}<b class="up">${tg ? fmt(tg.price) : '-'}</b></div></td><td data-l="손익비"><b>${rr}</b></td></tr>`;
  }).join('');
  return `<h2>${D.rg ? '관심 종목 한눈에 보기 <span class="nosig">매수 신호 아님</span>' : '한눈에 보기'} <small>${c0 ? `현재가 ${esc(c0.label)} · 점 = 지금 위치` : `현재가는 다음 장부터 · 점 = ${W.p} 위치`}</small></h2>
  <div class="tblwrap"><table class="sumt"><tr><th class="l">종목</th><th><span class="sq-p"><span>${W.p}</span><small></small></span></th><th>현재가</th><th>${W.a}</th><th><div class="sq-r"><span>손절가</span><span class="c">지금 위치</span><span>목표가</span></div></th><th>손익비</th></tr>${rows}</table></div>`;
}
// ── 선정 점수: 머리줄 칩 → 차트 위에 떠서 펼치는 항목별 점수표 ──
const scMax = s => (s.items || []).reduce((a, x) => a + (x.max || 0), 0);
function scoreChip(s) {
  if (s.score == null) return '';
  const tv = s.kind === 'lead' || s.kind === 'mid';
  const rk = s.rank && s.ncand ? (tv ? ` · 거래대금 ${s.rank}위` : ` · ${s.ncand}개 중 ${s.rank}위`) : '';
  if (tv) return `<button class="scchip" type="button" aria-expanded="false">거래대금 <b>${s.rank}위</b>${s.tv != null ? ` <small>${fmt(s.tv)}억</small>` : ''} <span class="car">▾</span></button>`;
  return `<button class="scchip" type="button" aria-expanded="false">${tv ? '참고' : '선정'} <b>${s.score}</b>${s.items ? `<small>/${scMax(s)}</small>` : ''}점${rk} <span class="car">▾</span></button>`;
}
function scoreTable(s) {
  if (s.kind === 'lead' || s.kind === 'mid') return `<div class="sph"><b>거래대금 ${s.rank}위</b>로 뽑혔어요</div><table class="spt spt2">${tvRows(s).map(r => `<tr><td>${r[0]}</td><td class="vv">${r[1]}</td></tr>`).join('')}</table>${CURD ? skipList(CURD) : ''}<a class="spm" href="javascript:void(0)">선정 방식 보기 ↓</a>`;
  if (!s.items) return '<div class="hint">이날은 항목별 점수 기록이 없어요</div>';
  const big = Math.max(2, ...s.items.map(x => Math.abs(x.pts)));
  const rows = s.items.map(x => {
    const k = x.pts > 0 ? 'p' : x.pts < 0 ? 'n' : 'z', w = Math.max(4, Math.abs(x.pts || x.max || 0.5) / big * 100);
    return `<tr class="${k}" title="${esc(x.rule)}"><td>${esc(x.label)}</td><td class="vv">${esc(x.val)}</td><td class="bb"><i style="width:${w}%"></i></td><td class="pp">${x.pts > 0 ? '+' : ''}${x.pts}</td></tr>`;
  }).join('');
  const tv = s.kind === 'lead' || s.kind === 'mid';
  const sk = (s.skipped || []).slice(0, 4).map(k => tv ? `<li>거래대금 ${k.rank}위 ${esc(k.name)} — ${esc(k.why)}</li>` : `<li>${k.rank}위 ${esc(k.name)} (${k.score}점) — ${esc(k.why)}</li>`).join('');
  const more = (s.skipped || []).length > 4 ? `<li>외 ${(s.skipped || []).length - 4}개</li>` : '';
  return `<div class="sph">${tv ? `<b>거래대금 ${s.rank}위</b>로 뽑힘 · 참고 점수 ${s.score} / ${scMax(s)}점 <small>(11/23부터 점수는 선정에 안 씀)</small>` : `<b>선정 점수 ${s.score}</b> / ${scMax(s)}점${s.rank ? ` · 후보 ${s.ncand}개 중 ${s.rank}위` : ''}`}</div>
    <table class="spt">${rows}</table>
    ${sk ? `<div class="sps"><b>위 순위인데 안 뽑힌 종목</b><ul>${sk}${more}</ul></div>` : ''}
    ${s.pickNote ? `<div class="spn">${esc(s.pickNote)}</div>` : ''}
    <a class="spm" href="javascript:void(0)">선정 방식 보기 ↓</a>`;
}
let SC_PIN = null;
function bindScore(el, s) {
  const chip = el.querySelector('.scchip'); if (!chip) return;
  const pop = document.createElement('div'); pop.className = 'scpop'; pop.innerHTML = scoreTable(s); el.appendChild(pop);
  const place = () => { const cr = el.getBoundingClientRect(), r = chip.getBoundingClientRect();
    pop.style.top = (r.bottom - cr.top + 4) + 'px'; pop.style.left = Math.max(4, Math.min(cr.width - pop.offsetWidth - 4, r.left - cr.left)) + 'px'; };
  const open = () => { pop.classList.add('show'); place(); };
  const close = () => { if (SC_PIN === pop) return; pop.classList.remove('show'); };
  chip.onmouseenter = open;
  chip.onmouseleave = () => setTimeout(() => { if (!pop.matches(':hover') && !chip.matches(':hover')) close(); }, 120);
  pop.onmouseleave = () => setTimeout(() => { if (!pop.matches(':hover') && !chip.matches(':hover')) close(); }, 120);
  chip.onclick = e => { e.stopPropagation();
    if (SC_PIN === pop) { SC_PIN = null; chip.classList.remove('on'); chip.setAttribute('aria-expanded', 'false'); pop.classList.remove('show'); return; }
    unpin(); SC_PIN = pop; chip.classList.add('on'); chip.setAttribute('aria-expanded', 'true'); open(); };
  pop.onclick = e => e.stopPropagation();
  pop.querySelector('.spm').onclick = () => { unpin(); document.getElementById('method').scrollIntoView({ behavior: 'smooth' }); };
}
function unpin() {
  if (!SC_PIN) return; SC_PIN.classList.remove('show');
  const c = SC_PIN.parentNode.querySelector('.scchip'); if (c) { c.classList.remove('on'); c.setAttribute('aria-expanded', 'false'); }
  SC_PIN = null;
}
document.addEventListener('click', unpin);
document.addEventListener('keydown', e => { if (e.key === 'Escape') unpin(); });

// ── 페이지 아래 '선정 방식': 단계 + 점수표(그날 세 종목 점수를 열로) ──
function methodHTML(D) {      // 11/10 사용자 B: 급등 후보 · 미리 담을 종목 점수표를 좌우로 나란히 (항목이 달라 한 표에 넣으면 빈칸)
  const st = D.stocks.filter(x => x.items);
  const hot = st.filter(x => x.kind !== 'swing'), sw = st.filter(x => x.kind === 'swing');
  const mx = g => g[0] ? +g[0].items.reduce((a, x) => a + x.max, 0).toFixed(1) : 0;
  if (D.method === 'tv2') return methodTV(D, st, mx);
  const steps = `<ol class="msteps">
    <li><b>후보 모으기</b> — 코스피·코스닥 각각 등락률 상위 30 · 거래대금 상위 30 · 거래증가율 상위 30 (순위 조회가 모자라면 최근 후보 목록으로 보충)</li>
    <li><b>제외</b> — ETF·ETN·스팩·리츠·우선주, 일봉 130개 미만, 종가 1,000원 미만, 거래대금 50억 미만</li>
    <li><b>점수</b> — ${sw.length ? `급등 후보 ${sw.length && hot[0] ? hot[0].items.length : 13}개 항목(최고 ${mx(hot)}점) · 미리 담을 종목 ${sw[0].items.length}개 항목(최고 ${mx(sw)}점)을 따로 매김`
      : `아래 ${hot[0] ? hot[0].items.length : 13}개 항목을 더함 (최고 ${hot[0] ? mx(hot) : 14.5}점)`}</li>
    <li><b>최종 3종목</b> — ${sw.length ? `급등 후보 점수 순 ${hot.length}개(당일 +2% 이상, 상한가 제외) + 미리 담을 종목 점수 순 ${sw.length}개(${(D.day || '') >= '20261111' ? '8점 이상의 강한 자리만' : '4점 이상'}, 당일 +8% 이하), 업종이 겹치면 다음 순위. 전날 고른 종목은 다시 뽑지 않음`
      : ((D.day || '') >= '20261111' ? '급등 후보 점수 순 3개(당일 +2% 이상, 상한가 제외, 업종 겹치면 다음 순위, 전날 고른 종목 제외). 미리 담을 종목은 8점 이상의 강한 자리가 있을 때만 넣는데, 오늘은 없어서 급등 후보로 채움'
         : '점수 순으로, 상한가(+29.5% 이상)는 다음 날 진입이 어려워 빼고, 업종이 겹치면 다음 순위')}</li></ol>`;
  if (!st.length) return `<h2>선정 방식</h2>${steps}`;
  const tbl = (g, title) => {
    const base = g[0].items;
    const head = g.map(x => `<th>${logo(x.code, x.name, 16)}${esc(x.name)}</th>`).join('');
    const rows = base.map(it => `<tr><td class="l"><span class="mlb" tabindex="0" data-tip="${esc(it.rule)}">${esc(it.label)}</span></td>${g.map(x => { const v = (x.items || []).find(y => y.k === it.k);
      if (!v) return '<td class="zz">-</td>';
      return `<td class="${v.pts > 0 ? 'up' : v.pts < 0 ? 'dn' : 'zz'}">${v.pts > 0 ? '+' : ''}${v.pts} <small>${esc(v.val)}</small></td>`; }).join('')}</tr>`).join('');
    const tot = `<tr class="tot"><td class="l"><b>합계</b> <small>최고 ${mx(g)}점</small></td>${g.map(x => `<td><b>${x.score}</b>${x.rank ? ` <small>${x.ncand}개 중 ${x.rank}위</small>` : ''}</td>`).join('')}</tr>`;
    return `<div class="mcol">${title ? `<h3 class="msec">${title} <small>${base.length}개 항목</small></h3>` : ''}<div class="tblwrap"><table class="perf mtab"><tr><th class="l">항목 <small>(마우스 → 조건)</small></th>${head}</tr>${rows}${tot}</table></div></div>`;
  };
  const note = st.find(x => x.pickNote);
  const body = sw.length && hot.length
    ? `<div class="mgrid" style="grid-template-columns:minmax(0,${1.6 + hot.length}fr) minmax(0,${1.6 + sw.length}fr)">${tbl(hot, '급등 후보')}${tbl(sw, '미리 담을 종목')}</div>`
    : tbl(st, '');
  return `<h2>선정 방식 <small>${dname(D.day)} 마감 기준 세 종목 점수를 나란히</small></h2>${steps}
    ${note ? `<div class="spn">${esc(note.pickNote)}</div>` : ''}${body}`;
}
// 11/23부터 선정 방식: 거래대금 주도주 2 + 중형 주도주 1 + 시장 필터 (점수는 참고용 표로만)
// 11/23 사용자 1안: 선정 방식은 지금 기준(거래대금·조건·진입·손절)으로 — 예전 점수표 대신
function tvRows(s) {
  const ok = b => b ? '<i class="ck ok">✓</i>' : '<i class="ck no">✕</i>';
  const st = (s.levels || []).find(l => l.kind === '손절');
  const hot = s.r5 != null && s.r20 != null ? s.r5 < 20 && s.r20 < 40 && s.chg < 16 : null;
  return [
    ['구분', s.kind === 'mid' ? '중형 주도주 <small>거래대금 21위 밑에서 1등</small>' : '주도주 <small>조건 통과 중 거래대금 상위</small>'],
    ['거래대금', `${s.tv != null ? fmt(s.tv) + '억 · ' : ''}<b>${s.rank}위</b>${s.ncand ? ` <small>${s.ncand}개 중</small>` : ''}`],
    ['당일 +2% 이상', `${ok(s.chg >= 2 && s.chg < 29.5)}${pct(s.chg)}`],
    ['과열 아님', hot == null ? '-' : `${ok(hot)}5일 ${pct(s.r5, 0)} · 20일 ${pct(s.r20, 0)}${s.chg >= 16 ? ` · 당일 ${pct(s.chg, 0)}` : ''}`],
    ['52주 고점 · 시가 출발', s.entry && s.entry.dhi != null ? `${pct(s.entry.dhi, 0)} · ${s.entry.gap != null ? pct(s.entry.gap, 1) : '-'}${s.entry.star ? ' <b class="up">★</b>' : ''}` : '-'],
    ...(CURD && CURD.rg ? [] : [['진입', s.entry ? entChip(s, 1) : '-']]),
    ['손절', st ? `${fmt(st.price)} <small>${pct((st.price / s.close - 1) * 100, 1)} · ${esc(String(st.basis || '').replace(/ →.*$/, '').replace(/ 이탈$/, ''))}</small>` : '-'],
  ];
}
function skipList(D) { const k = ((D.stocks.find(x => x.kind === 'lead') || D.stocks[0] || {}).skipped || []).slice(0, 6);
  return k.length ? `<div class="mskip"><b>위 순위인데 안 뽑힌 종목</b> ${k.map(x => `거래대금 ${x.rank}위 ${esc(x.name)} <small>(${esc(x.why.replace(/ — .*$/, ''))})</small>`).join(' · ')}</div>` : ''; }
function methodTV(D, st, mx) {
  const steps = `<ol class="msteps">
    <li><b>후보 모으기</b> — 코스피·코스닥 각각 등락률 상위 30 · 거래대금 상위 30 · 거래증가율 상위 30 (순위 조회가 모자라면 최근 후보 목록으로 보충)</li>
    <li><b>제외</b> — ETF·ETN·스팩·리츠·우선주, 일봉 130개 미만, 종가 1,000원 미만, 거래대금 50억 미만, 전날 고른 종목</li>
    <li><b>조건</b> — 당일 +2% 이상, 상한가 아님, 과열 아님(어제까지 5일 +20% 미만 · 20일 +40% 미만 · 당일 +16% 미만)</li>
    <li><b>최종 3종목</b> — <b>주도주 2</b>: 조건을 지킨 종목 중 그날 거래대금 큰 순 · <b>중형 주도주 1</b>: 거래대금 21위 밑에서 가장 큰 종목</li>
    <li><b>진입 방식</b> — 선정일 종가(당일 시간외)에 삼. 시장 양호(코스닥 20일 평균 위 & 당일 −1% 초과)면 <b>정상 매수</b>(최고가 −10% 추적, +10% 넘으면 최소 +5% 확보, 최대 20일). 약세장이어도 반등 신호(코스닥 5일선 위·당일 안 빠짐 / 코스닥 2일 연속 상승 / 종목 52주 고점 −15% 안)가 있으면 <b>반등 매매</b>(+3% 뒤 최고가 −4% 추적, 최대 10일), 없으면 <b>미진입</b>. <b>코스닥이 양호해도 코스피가 5일선 아래면 정상 매수 대신 관망</b>(12/16~, 뽑히는 종목이 대부분 코스피 대형주라)</li>
    <li><b>★ 신고가 강세</b> — 52주 최고가 근처(−5% 안)에서 장 시작부터 2% 넘게 올라 출발한 종목은 시장이 약해도 사서 길게(고점에서 10% 빠지면 정리). 과거 105종목 평균 +8.2%, 약 6일에 한 번 나옴</li></ol>
    <div class="mwhy">2024.6~2026.11 전 종목 백테스트에서 가장 좋았던 방식이에요(+10% 익절·-6% 손절·10일 기준 종목당 <b class="up">+1.90%</b>). 진입 방식까지 더하면 진입 74%, 안 산 종목 0%로 친 평균 <b class="up">+2.12%</b>. 예전 점수순은 <b class="dn">-0.21%</b>로 무작위로 고른 것보다 나빴어요.</div>`;
  const S = D.stocks || [];
  if (!S.length) return `<h2>선정 방식</h2>${steps}`;
  const R = S.map(tvRows), head = S.map(x => `<th>${logo(x.code, x.name, 16)}${esc(x.name)}</th>`).join('');
  const rows = R[0].map((r, i) => `<tr><td class="l">${r[0]}</td>${R.map(q => `<td>${q[i][1]}</td>`).join('')}</tr>`).join('');
  return `<h2>선정 방식 <small>${dname(D.day)} 마감 기준 · 세 종목이 어떻게 뽑혔는지</small></h2>${steps}
    <div class="tblwrap"><table class="perf mtab mtv"><tr><th class="l">항목</th>${head}</tr>${rows}</table></div>${skipList(D)}`;
}
// 점수표 항목 조건 말풍선 (표가 가로 스크롤 박스 안이라 화면 기준으로 띄움)
(() => { let tp = null;
  const show = e => { const el = e.target.closest && e.target.closest('.mlb, .tip'); if (!el) return;
    if (!tp) { tp = document.createElement('div'); tp.className = 'mtip'; tp.setAttribute('role', 'tooltip'); document.body.appendChild(tp); }
    tp.textContent = el.dataset.tip; tp.style.display = 'block';
    const r = el.getBoundingClientRect(), w = tp.offsetWidth;
    tp.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px'; tp.style.top = (r.bottom + 6) + 'px'; };
  const hide = e => { if (tp && e.target.closest && e.target.closest('.mlb, .tip')) tp.style.display = 'none'; };
  document.addEventListener('mouseover', show); document.addEventListener('focusin', show);
  document.addEventListener('mouseout', hide); document.addEventListener('focusout', hide);
  addEventListener('scroll', () => { if (tp) tp.style.display = 'none'; }, { passive: true });
})();
function card(s, i) {
  const el = document.createElement('section'); el.className = 'card'; el.id = 'st' + i;
  const p = s.price || {};
  const chips = [
    s.vr != null && `<span class="chip">거래량 <b>${s.vr}배</b></span>`,
    s.rsi != null && `<span class="chip">RSI <b>${s.rsi}</b></span>`,
    p.per && `<span class="chip">PER <b>${(+p.per).toFixed(1)}</b></span>`,
    p.pbr && `<span class="chip">PBR <b>${(+p.pbr).toFixed(2)}</b></span>`,
    p.mcap_eok && `<span class="chip">시총 <b>${fmt(p.mcap_eok)}억</b></span>`,
  ].filter(Boolean).join('');
  el.innerHTML = `
  <div class="cardhead"><span class="rank">${i + 1}</span>${logo(s.code, s.name, 30)}<span class="nm">${esc(s.name)}</span>${kindChip(s)}<span class="cd">${s.code} · ${esc(s.sector || '')}</span>
    <div class="pbx base"><span class="t">${CURD && CURD.rg ? `선정일 종가 · ${dname(CUR)}` : `진입가 · ${dname(CUR)} 종가 (분석 시점)`}</span><span class="v px" data-v="${s.close}" data-p="${s.chg}">${fmt(s.close)} <small class="day">(${pct(s.chg)})</small></span></div>
    <span class="parr">→</span><div class="pbx now" data-now="${s.code}">${nowHTML(s)}</div><span class="dist" data-dist="${s.code}">${distHTML(s)}</span>${scoreChip(s)}
    <div class="chips">${chips}</div></div>
  <div class="chartrow"><div class="chartwrap"><div class="ohlc"></div><div class="chart"></div></div><div class="side"></div></div>
  <div class="panels"><div class="pcol a">
    <div class="pn p-why"><h4 class="why">왜 주목하나</h4>${chipList(s.why && s.why.length ? s.why : s.notes || [], true)}</div>
    <div class="pn p-lv"><h4 class="lv">볼 가격대 <small style="color:#6B7280;font-weight:400">(행에 마우스 → 차트 표시)</small></h4>${levelsTable(s)}
      ${s.watch && s.watch.length ? `<h4 class="lv" style="margin-top:10px">체크 포인트</h4>${chipList(s.watch, true)}` : ''}</div>
    </div><div class="pcol b"><div class="pn p-inv"><h4 class="sd">수급 (순매수, 억 원)</h4>${invTable(s.inv || [], s.rows)}</div>
    <div class="pn p-news"><h4 class="nw">재료 · 관련 기사</h4>
      ${matNews(s)}</div></div>
  </div>`;
  return el;
}

const KORD = { '목표': 0, '저항2': 1, '저항1': 2, '현재가': 2.5, '진입가': 2.6, '지지1': 3, '지지2': 4, '손절': 5 };
function kcls(k) { return k === '현재가' ? 'cur' : k === '진입가' ? 'base' : k.startsWith('저항') ? 'res' : k.startsWith('지지') ? 'sup' : k === '손절' ? 'stop' : 'tgt'; }
function levelsTable(s) {
  if (!(s.levels || []).length) return '<div class="hint">계산된 가격대 없음</div>';
  const C = s.close;
  const cn = cur(s.code, CUR);
  const extra = [{ kind: '진입가', price: C, basis: `${dname(CUR)} 종가 = 분석 시점 — 위는 저항·목표, 아래는 지지·손절` }];
  if (cn) extra.push({ kind: '현재가', price: cn.p, basis: cn.label });
  const lv = (s.levels || []).concat(extra)
    .sort((a, b) => b.price - a.price || (KORD[a.kind] ?? 9) - (KORD[b.kind] ?? 9));
  const rows = lv.map((l, j) => l.kind === '진입가' || l.kind === '현재가'
    ? `<tr data-j="${j}" class="${l.kind === '진입가' ? 'baserow' : 'currow'}"><td><span class="k ${kcls(l.kind)}">${l.kind === '진입가' ? PW().p : l.kind}</span></td><td><b>${fmt(l.price)}</b></td><td class="${cls(l.price - C)}">${l.kind === '진입가' ? '0.0%' : pct((l.price / C - 1) * 100, 1)}</td><td class="b">${esc(l.basis)}</td></tr>`
    : `<tr data-j="${j}"><td><span class="k ${kcls(l.kind)}">${esc(l.kind)}</span></td><td>${fmt(l.price)}</td><td class="${cls(l.price - C)}">${pct((l.price / C - 1) * 100, 1)}</td><td class="b">${esc(l.basis)}</td></tr>`).join('');
  const stop = lv.find(l => l.kind === '손절'); const r1 = lv.filter(l => l.kind === '저항1')[0]; const tg = lv.filter(l => l.kind === '목표').sort((a, b) => a.price - b.price)[0];
  let rr = '';
  if (stop && (r1 || tg)) {
    const risk = (1 - stop.price / C) * 100;
    rr = `<div class="rr"><small>${PW().p} 기준</small> 손절까지 <b class="dn">-${risk.toFixed(1)}%</b>${r1 ? ` · 저항1까지 <b class="up">${pct((r1.price / C - 1) * 100, 1)}</b>` : ''}${tg ? ` · 첫 목표까지 <b class="up">${pct((tg.price / C - 1) * 100, 1)}</b> (손익비 ${((tg.price / C - 1) * 100 / risk).toFixed(1)})` : ''}</div>`;
  }
  return `<table class="lvt" data-lv='${esc(JSON.stringify(lv))}'><tr><th>구분</th><th>가격</th><th>${PW().p} 대비</th><th style="text-align:left">근거</th></tr>${rows}</table>${rr}`;
}
function invTable(inv, rows) {
  if (!inv.length) return '<div class="hint">수급 데이터 없음</div>';
  const r = inv.slice(0, 7);
  const sum = k => r.slice(0, 5).reduce((a, x) => a + (x[k] || 0), 0);
  const c = v => `<td class="${cls(v)}">${v > 0 ? '+' : ''}${fmt(v)}</td>`;
  return `<table class="inv"><tr><th>날짜</th><th>외국인</th><th>기관</th><th>개인</th></tr>
    ${r.map(x => `<tr><td>${md(x.d)}</td>${c(x.frgn)}${c(x.orgn)}${c(x.prsn)}</tr>`).join('')}
    <tr><td><b>5일 합</b></td>${c(sum('frgn'))}${c(sum('orgn'))}${c(sum('prsn'))}</tr></table>${invRead(inv, rows)}`;
}
// 수급 쉽게 읽기 — 표의 숫자만으로 규칙대로 풀이 (지어내지 않음)
function streak(inv, k) {
  const sg = Math.sign(inv[0][k] || 0); if (!sg) return [0, 0];
  let n = 0; for (const x of inv) { if (Math.sign(x[k] || 0) === sg) n++; else break; }
  return [sg, n];
}
function invRead(inv, rows) {
  if (!inv.length) return '';
  const t = inv[0], f = t.frgn || 0, o = t.orgn || 0, p = t.prsn || 0, both = f + o;
  const r5 = inv.slice(0, 5), s5 = k => r5.reduce((a, x) => a + (x[k] || 0), 0);
  const last = rows && rows.length ? rows[rows.length - 1] : null;
  const tv = last && last.d === t.d ? last.c * last.v / 1e8 : null;      // 그날 거래대금(억, 종가×거래량 근사)
  const who = k => k === 'frgn' ? '외국인' : '기관';
  const out = [];
  let head, tone;
  if (f > 0 && o > 0) { head = `외국인·기관 <b class="up">동시 순매수</b> (${'+' + fmt(both)}억)`; tone = '큰손 둘 다 샀다 = 수급상 가장 좋은 그림'; }
  else if (f < 0 && o < 0) { head = `외국인·기관 <b class="dn">동시 순매도</b> (${fmt(both)}억)`; tone = '큰손 둘 다 팔았다 = 오른 날이어도 반등이 짧을 수 있음, 조심'; }
  else if (both > 0) { const k = f > o ? 'frgn' : 'orgn'; head = `${who(k)} 주도 순매수 (외+기 ${'+' + fmt(both)}억)`; tone = `${who(k === 'frgn' ? 'orgn' : 'frgn')}은 팔았지만 합치면 사는 쪽이 많음 = 무난`; }
  else { head = `외+기 합계 <b class="dn">순매도</b> (${fmt(both)}억)`; tone = '큰손 쪽이 파는 쪽이 많음 = 수급은 약한 편'; }
  out.push(`<b>당일(${md(t.d)})</b> ${head} → ${tone}`);
  if (p > 0 && both < 0) out.push('개인만 샀다 = 큰손이 판 물량을 개인이 받는 중, 단기 고점 신호일 때가 많음');
  else if (p < 0 && both > 0) out.push('개인이 판 물량을 외국인·기관이 받아감 = 손바뀜이 좋은 쪽');
  if (tv && tv > 0) { const r = both / tv * 100; out.push(`외+기 순매수가 당일 거래대금(약 ${fmt(tv)}억)의 <b>${r > 0 ? '+' : ''}${r.toFixed(1)}%</b> — 5% 넘으면 꽤 큰 매수, 1% 안쪽이면 의미 작음`); }
  for (const k of ['frgn', 'orgn']) {
    const [sg, n] = streak(inv, k);
    if (n >= 2) out.push(`${who(k)} <b class="${sg > 0 ? 'up' : 'dn'}">${n}일 연속 ${sg > 0 ? '순매수' : '순매도'}</b> (5일 합 ${s5(k) > 0 ? '+' : ''}${fmt(s5(k))}억)`);
  }
  return `<div class="invread"><ul>${out.map(x => `<li>${x}</li>`).join('')}</ul>
    <div class="legend">읽는 법: <span class="up">+ 빨강 = 순매수(산 돈)</span>, <span class="dn">− 파랑 = 순매도(판 돈)</span>, 단위 억 원. 외국인·기관이 <b>같이, 여러 날 연속</b> 사면 강한 신호이고, 개인만 사면 주의.</div></div>`;
}
// 항목 앞 색깔 칩: 문장 종류(엘리엇·피보나치·RSI·수급…)를 칩으로, 뒤에 내용
const CAT = [
  [/다이버전스/, '다이버전스', '#16A085'], [/평행채널|채널/, '채널', '#0E7490'], [/A-B-C|ABC 조정/, 'A-B-C', '#7C3AED'], [/엘리엇|[0-9]파(?![가-힣])|파동/, '엘리엇', '#2156E8'],
  [/피보나치|되돌림/, '피보나치', '#2980B9'], [/추세선/, '추세선', '#1E2329'], [/큰 추세|추세는|하락 추세|상승 추세/, '추세', '#374151'], [/52주|신고가|신저가/, '52주', '#6B7280'], [/이중바닥|쌍바닥|W자|넥라인/, '이중바닥', '#7C3AED'],
  [/RSI|과매도|과열/, 'RSI', '#8E44AD'], [/외국인|기관|순매수|순매도|수급/, '수급', '#0E9F6E'], [/거래량/, '거래량', '#F08A00'],
  [/\d+일선|정배열|이평/, '이평선', '#13A35B'], [/돌파/, '돌파', '#E5202B'], [/공시|공급계약|수주/, '공시', '#475569'],
  [/실적|분기|영업이익|매출/, '실적', '#B45309'], [/리포트|목표가|증권사/, '리포트', '#6D28D9'], [/자사주|소각|배당/, '주주환원', '#0369A1'],
  [/분할|합병|상장|연기/, '이벤트', '#0E7490'], [/출시|허가|승인|진출/, '사업', '#0F766E'], [/윗꼬리|아랫꼬리|양봉|음봉|캔들/, '캔들', '#BE185D'],
  [/손절|이탈|무효/, '손절', '#111111'], [/지지|버티/, '지지', DN], [/저항/, '저항', UP], [/PER|PBR|밸류|저평가|고평가/, '밸류', '#6B7280'],
];
function cats(t, n = 2) { const out = []; for (const [re, lab, col] of CAT) { if (re.test(t) && !out.some(x => x[0] === lab)) out.push([lab, col]); if (out.length >= n) break; } return out; }
function chipOf(text) {
  const m = String(text).match(/^([^:：]{2,14})[:：]\s*(.+)$/);
  if (m) { const c = cats(m[1], 1)[0] || cats(m[2], 1)[0] || ['', '#6B7280']; return { chips: [[m[1].trim(), c[1]]], body: m[2] }; }
  const cs = cats(text, 1); return { chips: cs.length ? cs : [['메모', '#9CA3AF']], body: text };   // 칩은 하나만 (두 개면 줄바꿈돼서)
}
function chipList(items, hl) {
  if (!items || !items.length) return '<div class="hint">없음</div>';
  return `<ul class="cl${hl ? ' hl' : ''}">${items.map(x => { const c = chipOf(x);
    return `<li${hl ? ` data-hl="${esc(x)}"` : ''}><span class="ccs">${c.chips.map(([l, col]) => `<span class="cc" style="--c:${fixC(col)}">${esc(l)}</span>`).join('')}</span><span class="ct">${esc(c.body)}</span></li>`; }).join('')}</ul>`;
}
// 같은 사건 기사 빼기: 제목 낱말이 절반 넘게 겹치면 중복
function dedupeNews(n, name) {
  const tok = t => new Set(String(t).replace(/[^\w가-힣]+/g, ' ').split(' ').filter(w => w.length >= 2 && w !== name));
  const kept = [];
  for (const x of n) {
    const a = tok(x.title);
    if (kept.some(k => { const b = tok(k.title); let i = 0; a.forEach(w => { if (b.has(w)) i++; }); const long = [...a].some(w => w.length >= 4 && b.has(w)); return long || i / Math.max(1, Math.min(a.size, b.size)) >= 0.5; })) continue;
    kept.push(x);
  }
  return kept;
}
const EXT = '<svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true"><path fill="currentColor" d="M14 3h7v7h-2V6.41l-9.29 9.3-1.42-1.42 9.3-9.29H14V3zM5 5h6v2H7v10h10v-4h2v6H5V5z"/></svg>';
function matNews(s) {
  const news = dedupeNews(s.news || [], s.name);
  const mat = s.material && s.material.length ? s.material : news.map(x => x.summary).filter(Boolean);
  const body = mat.length ? chipList(mat, false) : '<div class="hint">기사 요약 준비 중</div>';
  const src = news.length ? `<div class="srcs"><span class="srclab">원문</span>${news.map(x => `<a class="srcchip" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer" title="${esc(x.title + (x.summary ? '\n\n' + x.summary : ''))}"><span class="sn">${esc(x.type === 'dart' ? 'DART' : x.type === 'search' ? '제목검색' : x.source || '기사')}</span><span class="st">${esc(x.title)}</span>${EXT}</a>`).join('')}</div>` : '';
  return body + src;
}

// ───────────────────────── 차트 ─────────────────────────
function sma(c, n) { return c.map((_, i) => i >= n - 1 ? c.slice(i - n + 1, i + 1).reduce((a, b) => a + b, 0) / n : null); }
function rsi(c, n = 14) {
  let ag = 0, al = 0; const out = c.map(() => null);
  for (let i = 1; i < c.length; i++) {
    const d = c[i] - c[i - 1], g = Math.max(d, 0), l = Math.max(-d, 0);
    if (i === 1) { ag = g; al = l; } else { ag = (ag * (n - 1) + g) / n; al = (al * (n - 1) + l) / n; }
    out[i] = 100 - 100 / (1 + ag / (al || 1e-9));
  }
  return out;
}
const POS = { above: 'aboveBar', below: 'belowBar' };

// ── 분봉: data/min/<코드>.json(30분봉, 아침 갱신) + live.json m30(오늘 봉, 장중 10분) → 30M·1H·4H ──
const MIN = {}, TFS = [['30', '30M'], ['60', '1H'], ['240', '4H'], ['D', '1D']], TFPD = { 30: 13, 60: 7, 240: 2 };
let TF = 'D'; try { TF = localStorage.getItem('sjp:tf') || 'D'; } catch (e) { }
async function minRows(code, tf) {
  if (!(code in MIN)) { try { MIN[code] = (await getJSON(`data/min/${code}.json`)).bars; } catch (e) { MIN[code] = null; } }
  let b = MIN[code]; if (!b || !b.length) return null;
  const lt = LIVE && LIVE.m30 && LIVE.m30[code];
  if (lt && lt.length) { const last = b[b.length - 1][0]; b = b.concat(lt.filter(x => x[0] > last)); }
  const key = t => { if (tf === '30') return t; if (tf === '60') return t - t % 3600; const d = t - t % 86400; return d + (t - d >= 13 * 3600 ? 13 : 9) * 3600; };
  const m = new Map();
  for (const [t, o, h, l, c, v] of b) {
    const k = key(t), x = m.get(k);
    if (!x) m.set(k, { t: k, o, h, l, c, v }); else { x.h = Math.max(x.h, h); x.l = Math.min(x.l, l); x.c = c; x.v += v; }
  }
  return [...m.values()].sort((a, b2) => a.t - b2.t);
}
async function setTF(el, s, tf) {
  const k = CHARTS.findIndex(c => c._el === el); if (k < 0) return;
  let m = null;
  if (tf !== 'D') { m = await minRows(s.code, tf); if (!m) { const o = el.querySelector('.ohlc'); if (o) o.innerHTML = '<b>분봉 없음</b> — 분봉은 최근 3일 종목과 추적 중인 종목만 있어요'; return; } }
  TF = tf; try { localStorage.setItem('sjp:tf', tf); } catch (e) { }
  CHARTS[k].remove(); el.querySelector('.chart').innerHTML = '';
  CHARTS[k] = buildChart(el, s, tf, m);
}
const pad2 = n => String(n).padStart(2, '0');
const tlab = t => { const d = new Date(t * 1000); return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())} ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`; };

function buildChart(el, s, tf = 'D', mrows = null) {
  const box = el.querySelector('.chart'), side = el.querySelector('.side'), ohlc = el.querySelector('.ohlc');
  (s.groups || []).forEach(g => { if (g.id === 'vol') g.id = 'volx'; });      // 작도 '거래량 급증'과 지표 '거래량' 분리
  if (DARK) (s.groups || []).forEach(g => { g.color = fixC(g.color); (g.items || []).forEach(it => { it.color = fixC(it.color); (it.marks || []).forEach(m => m.color = fixC(m.color)); }); });
  const ID = tf !== 'D' && mrows && mrows.length;      // 분봉 차트
  if (!ID) tf = 'D';
  let pickI = s.rows.length - 1, rows;
  if (ID) {
    rows = mrows;
    const pd = s.rows[pickI].d, end = Date.UTC(+pd.slice(0, 4), +pd.slice(4, 6) - 1, +pd.slice(6, 8) + 1) / 1000;
    pickI = rows.reduce((k, r, i) => r.t < end ? i : k, -1);
  } else {
    rows = s.rows.concat((s.after || []).filter(r => r.d > s.rows[pickI].d));
    const lc = cur(s.code, CUR);
    if (lc && lc.live && lc.d > rows[rows.length - 1].d && lc.o) rows.push({ d: lc.d, o: lc.o, h: lc.h, l: lc.l, c: lc.p, v: lc.v, live: true });
  }
  const T = rows.map(r => ID ? r.t : tm(r.d)), C = rows.map(r => r.c), N = rows.length;
  const idx = new Map(T.map((t, i) => [t, i]));
  const chart = LW.createChart(box, {
    autoSize: true,
    layout: { background: { type: 'solid', color: TH.bg }, textColor: TH.txt, fontSize: 11, fontFamily: 'Malgun Gothic, Apple SD Gothic Neo, sans-serif',
      panes: { separatorColor: TH.border, separatorHoverColor: 'rgba(33,86,232,.12)', enableResize: true } },
    grid: { vertLines: { color: TH.grid }, horzLines: { color: TH.grid } },
    crosshair: { mode: LW.CrosshairMode.Normal },
    rightPriceScale: { borderColor: TH.border },
    timeScale: { borderColor: TH.border, rightOffset: 6, barSpacing: 7, minBarSpacing: 1.5, timeVisible: !!ID },
    localization: { locale: 'ko-KR', dateFormat: 'yyyy-MM-dd' },
  });
  const pxFmt = { type: 'custom', minMove: 1, formatter: p => Math.round(p).toLocaleString('ko-KR') };
  const reg = [];   // {g, item, kind, series|pl, base, ...}
  const add = (e) => { reg.push(e); return e; };

  // 캔들
  if (N - 1 > pickI) {      // 선정 후 구간 옅은 배경
    const bg = chart.addSeries(LW.AreaSeries, { priceScaleId: 'bgband', lineColor: 'rgba(0,0,0,0)', lineWidth: 1, topColor: DARK ? 'rgba(251,146,60,.10)' : 'rgba(234,88,12,.08)', bottomColor: DARK ? 'rgba(251,146,60,.10)' : 'rgba(234,88,12,.08)',
      priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }, 0);
    chart.priceScale('bgband').applyOptions({ scaleMargins: { top: 0, bottom: 0 }, visible: false });
    bg.setData(rows.map((r, i) => i >= pickI ? { time: T[i], value: 1 } : { time: T[i] }));
  }
  const candle = chart.addSeries(LW.CandlestickSeries, { upColor: UP, downColor: DN, borderUpColor: UP, borderDownColor: DN, wickUpColor: UP, wickDownColor: DN, priceLineColor: UP, priceFormat: pxFmt }, 0);
  candle.setData(rows.map((r, i) => ({ time: T[i], open: r.o, high: r.h, low: r.l, close: r.c })));
  const baseMk = pickI >= 0 ? [{ time: T[pickI], position: 'aboveBar', shape: 'arrowDown', color: ORG, text: '선정', size: 1.6 }] : [];
  const candleMk = LW.createSeriesMarkers(candle, baseMk);
  const ENTPL = candle.createPriceLine({ price: s.close, color: ENT, lineWidth: 2, lineStyle: LW.LineStyle.Solid, axisLabelVisible: true, title: PW().p });
  const stopLv = levelOf(s, '손절');      // 축에는 현재가·진입가·손절만 상시 표시
  const STOPPL = stopLv ? candle.createPriceLine({ price: stopLv.price, color: DARK ? '#E5E7EB' : '#111111', lineWidth: 1, lineStyle: LW.LineStyle.SparseDotted, axisLabelVisible: true, title: '손절' }) : null;
  add({ g: 'candle', kind: 'candle', series: candle });
  // 이동평균
  const maVal = {};
  for (const n of [5, 20, 60, 120]) {
    const v = sma(C, n); maVal[n] = v;
    const sr = chart.addSeries(LW.LineSeries, { color: MAC[n], lineWidth: n >= 60 ? 2 : 1, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false, priceFormat: pxFmt }, 0);
    sr.setData(v.map((x, i) => x == null ? { time: T[i] } : { time: T[i], value: x }));
    add({ g: 'ma' + n, kind: 'line', series: sr, color: MAC[n], w: n >= 60 ? 2 : 1 });
  }
  // 거래량 + 20일 평균
  const volFmt = { type: 'custom', minMove: 1, formatter: v => v >= 1e4 ? Math.round(v / 1e4).toLocaleString('ko-KR') + '만' : Math.round(v).toString() };
  const vol = chart.addSeries(LW.HistogramSeries, { priceFormat: volFmt, priceLineVisible: false, lastValueVisible: false }, 1);
  const volData = a => rows.map((r, i) => ({ time: T[i], value: r.v, color: alpha(r.c >= r.o ? UP : DN, a) }));
  vol.setData(volData(0.75));
  add({ g: 'vol', kind: 'vol', series: vol, volData, pane: 1 });
  const v20 = rows.map((_, i) => i >= 20 ? rows.slice(i - 20, i).reduce((a, x) => a + x.v, 0) / 20 : null);
  const vma = chart.addSeries(LW.LineSeries, { color: '#F08A00', lineWidth: 1, priceFormat: volFmt, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }, 1);
  vma.setData(v20.map((x, i) => x == null ? { time: T[i] } : { time: T[i], value: x }));
  add({ g: 'vol', kind: 'line', series: vma, color: '#F08A00', w: 1, pane: 1 });
  // RSI
  const rsFmt = { type: 'custom', minMove: 0.1, formatter: v => v.toFixed(1) };
  const rv = rsi(C);
  const rs = chart.addSeries(LW.LineSeries, { color: RSIC, lineWidth: 2, priceFormat: rsFmt, priceLineVisible: false, lastValueVisible: true }, 2);
  rs.setData(rv.map((x, i) => x == null ? { time: T[i] } : { time: T[i], value: x }));
  for (const y of [70, 30]) rs.createPriceLine({ price: y, color: '#9CA3AF', lineWidth: 1, lineStyle: LW.LineStyle.Dashed, axisLabelVisible: true, title: '' });
  add({ g: 'rsi', kind: 'line', series: rs, color: RSIC, w: 2, pane: 2 });
  try { const ps = chart.panes(); ps[0].setStretchFactor(4); ps[1].setStretchFactor(1); ps[2].setStretchFactor(1.1); } catch (e) { /* 이전 버전 호환 */ }

  // 작도
  // 분봉에서는 가로선 작도(피보나치·넥라인·목표선 등)만 화면 전체 폭으로 — 날짜로 찍은 사선·표시는 1D에서만
  const flat = it => it.k === 'line' && !(it.pane > 0) && (it.pts || []).length > 1 && it.pts.every(q => q[1] === it.pts[0][1]);
  const groups = !ID ? (s.groups || []) : (s.groups || []).map(g => ({ ...g, items: (g.items || []).filter(flat).map(it => ({ ...it, marks: null, pts: [[T[0], it.pts[0][1]], [T[N - 1], it.pts[0][1]]] })) })).filter(g => g.items.length);
  groups.forEach(g => (g.items || []).forEach((it, k) => {
    const key = g.id + ':' + k;
    const pts = dedupe((it.pts || []).map(([d, v]) => ({ time: ID ? d : tm(d), value: v })));
    let sr;
    if (it.k === 'hist') {
      sr = chart.addSeries(LW.HistogramSeries, { color: it.color, priceFormat: volFmt, priceLineVisible: false, lastValueVisible: false }, it.pane || 1);
      sr.setData(pts);
      add({ g: g.id, item: key, kind: 'hist', series: sr, color: it.color, marks: it.marks, pane: it.pane || 1 });
    } else {
      sr = chart.addSeries(LW.LineSeries, {
        color: it.color, lineWidth: it.w || 1, lineStyle: it.dash ? LW.LineStyle.Dashed : LW.LineStyle.Solid, priceLineVisible: false,
        lastValueVisible: false, title: '', crosshairMarkerVisible: false, pointMarkersVisible: false,
        priceFormat: it.pane === 2 ? rsFmt : pxFmt,
      }, it.pane || 0);
      sr.setData(pts);
      add({ g: g.id, item: key, kind: 'line', series: sr, color: it.color, w: it.w || 1, marks: it.marks, pane: it.pane || 0,
        axis: !!it.axis && !(it.pane > 0), label: String(it.label || ''), pts });
    }
    const e = reg[reg.length - 1];
    if (it.marks && it.marks.length) {
      e.mk = it.marks.filter(m => idx.has(tm(m.d))).map(m => ({ time: tm(m.d), position: POS[m.pos] || 'aboveBar', shape: m.shape || 'circle', color: m.color || it.color, text: m.text || '', size: 1 }))
        .sort((a, b) => a.time < b.time ? -1 : 1);
      e.mkApi = LW.createSeriesMarkers(sr, e.mk);
    }
  }));

  // 상태 바꾸기
  function paint(e, st) {      // st: norm | dim | hi
    if (e.hidden) return;
    if (e.kind === 'candle') {
      const a = st === 'dim' ? 0.28 : 1;
      e.series.applyOptions({ upColor: alpha(UP, a), downColor: alpha(DN, a), borderUpColor: alpha(UP, a), borderDownColor: alpha(DN, a), wickUpColor: alpha(UP, a), wickDownColor: alpha(DN, a) });
    } else if (e.kind === 'vol') {
      e.series.setData(e.volData(st === 'dim' ? 0.18 : 0.75));
    } else if (e.kind === 'hist') {
      e.series.applyOptions({ color: st === 'dim' ? alpha(e.color, 0.15) : e.color });
    } else if (e.kind === 'line') {
      e.series.applyOptions({ color: st === 'dim' ? alpha(e.color, 0.12) : e.color, lineWidth: st === 'hi' ? Math.min(4, e.w + 2) : e.w });
    }
    if (e.mkApi) e.mkApi.setMarkers(st === 'dim' ? e.mk.map(m => ({ ...m, color: alpha(m.color, 0.15) })) : e.mk);
    if (e.lab) e.lab.style.opacity = st === 'dim' ? 0.15 : 1;
    if (e.axis) { const ax = st === 'hi' && !ZON; e.series.applyOptions({ lastValueVisible: ax, title: ax ? e.label : '' }); }   // 강조한 작도만 축에 (근거 확대 중엔 큰 가격표가 대신)
  }
  const focus = pred => reg.forEach(e => paint(e, pred(e) ? 'hi' : 'dim'));
  const unfocus = () => reg.forEach(e => paint(e, 'norm'));
  function show(g, on) {
    reg.filter(e => e.g === g).forEach(e => {
      e.hidden = !on; e.series.applyOptions({ visible: on });
      if (e.mkApi) e.mkApi.setMarkers(on ? e.mk : []);
      if (e.lab) e.lab.style.display = on ? '' : 'none';
      if (on) paint(e, 'norm');
    });
    fitPanes(); sched();
  }
  // 지표(거래량·RSI)를 끄면 그 칸을 통째로 접어 캔들 칸을 넓힘 (급증·다이버전스 작도만으로는 칸을 남기지 않음)
  const PSF = [4, 1, 1.1];
  function fitPanes() {
    try {
      chart.panes().forEach((p, i) => { if (i) p.setStretchFactor(reg.some(e => e.pane === i && !e.item && !e.hidden) ? PSF[i] : 0.0001); });
    } catch (e) { /* 이전 버전 */ }
  }

  // 작도 이름표: 축 대신 선 위에 작게 (피보나치는 선 왼쪽, 나머지는 선 오른쪽 끝 바깥 빈 곳 — 캔들과 안 겹치게)
  const ovl = document.createElement('div'); ovl.className = 'ovl'; box.appendChild(ovl);
  const labs = reg.filter(e => e.axis && e.pts && e.pts.length);
  labs.forEach(e => {
    e.side = e.g === 'fib' ? 'l' : 'r';
    const v = e.pts[e.pts.length - 1].value;
    e.lab = document.createElement('span'); e.lab.className = e.side;
    e.lab.style.color = e.color; e.lab.textContent = `${e.label} ${fmt(Math.round(v))}`;
    ovl.appendChild(e.lab);
  });
  ovl.style.setProperty('--halo', TH.bg);
  if (labs.some(e => e.side === 'r')) chart.timeScale().applyOptions({ rightOffset: 16 });   // 오른쪽 이름표 자리
  let rafP = 0, zoomDraw = null, ZON = null;
  function sched() { if (!rafP) rafP = requestAnimationFrame(() => { rafP = 0; place(); }); }
  function place() {
    const ts = chart.timeScale(), W = ts.width();
    let H = box.clientHeight; try { H = chart.panes()[0].getHeight(); } catch (e) { /* 이전 버전 */ }
    ovl.style.width = W + 'px'; ovl.style.height = H + 'px';
    const side = { l: [], r: [] };
    labs.forEach(e => {
      if (e.hidden) return;
      const p = e.side === 'l' ? e.pts[0] : e.pts[e.pts.length - 1];
      const y = e.series.priceToCoordinate(p.value);
      let x = ts.timeToCoordinate(p.time);
      if (x == null) x = e.side === 'l' ? 0 : W;
      let out = false;
      if (e.side === 'l') x = Math.max(4, x + 2);
      else { out = x + 6 + e.lab.offsetWidth <= W - 2; x = out ? x + 6 : Math.min(W - 4, x - 2); }   // 선 끝 오른쪽 빈 곳에 자리가 있으면 거기, 없으면 선 위
      e.lab.classList.toggle('o', out);
      if (y == null || y < 0 || y > H) { e.lab.style.visibility = 'hidden'; return; }
      e.lab.style.visibility = ''; side[e.side].push({ e, x, y });
    });
    for (const a of Object.values(side)) {      // 같은 쪽끼리 겹치면 살짝 아래로
      a.sort((p, q) => p.y - q.y);
      a.forEach((o, i) => { if (i && o.y < a[i - 1].y + 12) o.y = a[i - 1].y + 12; o.e.lab.style.left = o.x + 'px'; o.e.lab.style.top = o.y + 'px'; });
    }
    if (zoomDraw) zoomDraw(ts, W, H);
  }
  chart.timeScale().subscribeVisibleLogicalRangeChange(sched);
  chart.timeScale().subscribeSizeChange(sched);
  box.addEventListener('wheel', sched, { passive: true });
  box.addEventListener('pointermove', ev => { if (ev.buttons) sched(); });
  ['pointerup', 'dblclick'].forEach(t => box.addEventListener(t, () => setTimeout(sched, 30)));
  if (window.ResizeObserver) new ResizeObserver(sched).observe(box);

  // 옆 패널 (토글 + 강조)
  const subsHtml = g => (g.items || []).length > 1 ? `<div class="subs">${g.items.map((it, k) => `<span class="sub" data-i="${g.id}:${k}" style="border-color:${it.color}">${esc(it.sub || it.label || '')}</span>`).join('')}</div>` : '';
  const ml = n => ID ? `MA${n}` : `${n}일선`;
  const base = [['ma5', ml(5), MAC[5]], ['ma20', ml(20), MAC[20]], ['ma60', ml(60), MAC[60]], ['ma120', ml(120), MAC[120]], ['vol', ID ? '거래량 · 20봉 평균' : '거래량 · 20일 평균', '#F08A00'], ['rsi', 'RSI(14) · 30/70', RSIC]];
  side.innerHTML = `
    <div class="mt">${[['draw', '작도'], ['ind', '지표']].map(([k, t]) => `<button type="button" class="msw on" data-sec="${k}" role="switch" aria-checked="true" title="${t} 전부 켜기/끄기">${t}<span class="tr"></span></button>`).join('')}</div>
    <h3>작도 — 마우스 올리면 강조</h3>
    ${groups.length ? groups.map(g => `<div class="grp" data-sec="draw" data-g="${g.id}" title="${esc(g.note || '')}"><label class="row"><input type="checkbox" checked data-g="${g.id}"><span class="sw" style="background:${g.color}"></span><span class="lab">${esc(g.label)}</span></label>
      <div class="note">${esc(g.note || '')}</div>${subsHtml(g)}</div>`).join('') : '<div class="hint">이날 유효한 작도 없음</div>'}
    <h3>지표</h3>
    ${base.map(([id, lab, col]) => `<div class="grp" data-sec="ind" data-g="${id}"><label class="row"><input type="checkbox" checked data-g="${id}"><span class="sw" style="background:${col}"></span><span class="lab">${lab}</span></label></div>`).join('')}
    <div class="grp" data-g="levels"><label class="row"><input type="checkbox" data-lv="1"><span class="sw" style="background:#111"></span><span class="lab">볼 가격대 선 (지지·저항·손절·목표)</span></label></div>
    <h3>보기</h3>
    <div class="hint">드래그 = 좌우 이동 · 휠 = 확대/축소 · 가격축 드래그 = 세로 확대<br>
      <span class="tfs">${TFS.map(([k, t]) => `<button data-tf="${k}" class="${k === tf ? 'on' : ''}">${t}</button>`).join('')}</span>
      <span class="tfs rng">${(ID ? [['1주', 5], ['1달', 21], ['3달', 60]].map(([t, d]) => [t, d * TFPD[tf]]) : [['3개월', 66], ['6개월', 130], ['1년', 260]]).map(([t, n]) => `<button data-r="${n}">${t}</button>`).join('')}</span></div>`;
  const secCbs = sec => [...side.querySelectorAll(`.grp[data-sec="${sec}"] input[data-g]`)];
  const syncSw = () => side.querySelectorAll('.msw').forEach(b => {      // 하나라도 켜져 있으면 켬
    const on = secCbs(b.dataset.sec).some(cb => cb.checked);
    b.classList.toggle('on', on); b.setAttribute('aria-checked', on);
  });
  side.querySelectorAll('input[data-g]').forEach(cb => cb.onchange = () => { show(cb.dataset.g, cb.checked); syncSw(); });
  side.querySelectorAll('.msw').forEach(b => b.onclick = () => {      // 작도·지표 전체 스위치
    const on = !b.classList.contains('on');
    secCbs(b.dataset.sec).forEach(cb => { if (cb.checked !== on) { cb.checked = on; show(cb.dataset.g, on); } });
    syncSw();
  });
  syncSw();
  side.querySelectorAll('.grp[data-g]').forEach(div => {
    const g = div.dataset.g; if (g === 'levels') return;
    div.onmouseenter = () => { if (!div.querySelector('input').checked) return; focus(e => e.g === g); };
    div.onmouseleave = unfocus;
  });
  side.querySelectorAll('.sub[data-i]').forEach(sp => {
    sp.onmouseenter = ev => { ev.stopPropagation(); const k = sp.dataset.i; focus(e => e.item === k); };
    sp.onmouseleave = () => { const g = sp.dataset.i.split(':')[0]; focus(e => e.g === g); };
  });
  side.querySelectorAll('button[data-tf]').forEach(b => b.onclick = () => { if (b.dataset.tf !== tf) setTF(el, s, b.dataset.tf); });
  const RLAB = labs.some(e => e.side === 'r');
  const range = n => chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, N - n), to: N + (RLAB ? Math.max(8, Math.round(n * .14)) : 5) });   // 오른쪽 작도 이름표 자리 (보이는 봉 수의 14%)
  side.querySelectorAll('button[data-r]').forEach(b => b.onclick = () => range(+b.dataset.r));

  // 볼 가격대: 토글(전부) + 행 마우스 오버(하나 강조)
  const tbl = el.querySelector('.lvt'); const lv = tbl ? JSON.parse(tbl.dataset.lv) : [];
  const lvColor = k => ({ res: UP, sup: DN, stop: DARK ? '#E5E7EB' : '#111111', tgt: '#13A35B', cur: ORG, base: ENT }[kcls(k)]);
  let allPL = [], hovPL = null;
  side.querySelector('input[data-lv]').onchange = ev => {
    allPL.forEach(p => candle.removePriceLine(p)); allPL = [];
    if (ev.target.checked) allPL = lv.filter(l => l.kind !== '현재가' && l.kind !== '진입가' && l.kind !== '손절').map(l => candle.createPriceLine({ price: l.price, color: lvColor(l.kind), lineWidth: 1, lineStyle: LW.LineStyle.SparseDotted, axisLabelVisible: true, title: l.kind }));
  };
  if (tbl) tbl.querySelectorAll('tr[data-j]').forEach(tr => {
    tr.onmouseenter = () => {
      const l = lv[+tr.dataset.j];
      hovPL = candle.createPriceLine({ price: l.price, color: lvColor(l.kind), lineWidth: 2, lineStyle: LW.LineStyle.Dashed, axisLabelVisible: !ZM, title: ZM ? '' : `${l.kind} ${l.basis}`.slice(0, 22) });
      if (ZM) {      // 왜 주목하나와 같게: 확대 + 말풍선 + 가격축 큰 가격표 (11/10 사용자)
        const z = zoneOf({ g: new Set(), items: new Set(), prices: [[l.price, l.kind]], wick: null }, '');
        if (z) { z.tags = [[l.price, lvColor(l.kind), l.kind]]; z.note = `${l.kind} ${fmt(l.price)}${l.basis ? ' · ' + String(l.basis).split(/ = | — /)[0] : ''}`; zoomIn(z); }      // 근거는 앞부분만 (말풍선 짧게)
      }
      focus(e => e.g === 'candle');
    };
    tr.onmouseleave = () => { if (hovPL) candle.removePriceLine(hovPL); hovPL = null; if (ZM) zoomOut(); unfocus(); };
  });

  // 왜 주목하나 · 체크 포인트 → 문장이 가리키는 작도·가격을 강조
  const RR = ID ? s.rows : rows, NR = RR.length;      // 20일 고점·52주 최저 등은 늘 일봉 기준
  const hiN = Math.max(...RR.slice(NR - 21, NR - 1).map(r => r.h)), loAll = Math.min(...RR.map(r => r.l)), hiAll = Math.max(...RR.map(r => r.h));
  const has = g => reg.some(e => e.g === g);
  function targets(txt) {
    const g = new Set(), items = new Set(), prices = []; let wick = null, inv = false;
    const fibItems = reg.filter(e => e.g === 'fib' && e.item);
    const lvs = [...txt.matchAll(/(?<![\d.])(0\.236|0\.382|0\.5|0\.618|0\.786)(?!\d)/g)].map(m => m[1]);
    if (/피보나치|되돌림/.test(txt) || lvs.length) {
      const fg = groups.find(x => x.id === 'fib');
      if (fg && lvs.length) fg.items.forEach((it, k) => { if (lvs.includes(String(it.label))) items.add('fib:' + k); });
      else if (fibItems.length) g.add('fib');
    }
    if (/엘리엇|[0-9]파|A-B-C|ABC|조정/.test(txt) && has('elliott')) g.add('elliott');
    if (/채널/.test(txt) && has('channel')) {      // 상단·중단·하단 중 문장이 말하는 선만
      const cg = groups.find(x => x.id === 'channel'), w = (txt.match(/상단|중단|하단/) || [])[0];
      const k = w && cg ? cg.items.findIndex(it => String(it.label).includes(w)) : -1;
      if (k >= 0) items.add('channel:' + k); else g.add('channel');
    }
    if (/윗꼬리|아랫꼬리/.test(txt) && pickI >= 0) wick = /아랫꼬리/.test(txt) ? 'lo' : 'hi';
    const room = (s.items || []).find(i => i.k === 'room');
    if (/저항/.test(txt) && room && parseFloat(room.val)) prices.push([Math.round(s.close * (1 + parseFloat(room.val) / 100)), `위 저항 ${room.val}`]);
    if (/외국인|기관|순매수|순매도|수급/.test(txt)) inv = true;
    if (/추세선/.test(txt) && has('trend')) g.add('trend');
    if (/이중바닥|쌍바닥|W자|넥라인|바닥/.test(txt) && has('dbottom')) g.add('dbottom');
    if (/다이버전스/.test(txt) && has('div')) g.add('div');
    if (/RSI|과매도|과열/.test(txt)) g.add('rsi');
    if (/거래량/.test(txt)) { g.add('vol'); if (has('volx')) g.add('volx'); }
    for (const m of txt.matchAll(/(5|20|60|120)일선/g)) { g.add('ma' + m[1]); if (m[1] === '60' && has('ma60')) g.add('ma60'); }
    if (/정배열/.test(txt)) ['ma5', 'ma20', 'ma60'].forEach(x => g.add(x));
    if (/20일 고점/.test(txt)) prices.push([hiN, '20일 고점']);
    if (/52주 최저|1년 저점/.test(txt)) prices.push([loAll, '52주 최저']);
    if (/1년 고점|52주 최고/.test(txt)) prices.push([hiAll, '1년 고점']);
    for (const m of txt.matchAll(/(\d{1,3}(?:,\d{3})+|\d{4,7})(?!\s*(?:억|%|배|만|주|일|년|원 규모|개))/g)) {
      const v = +m[1].replace(/,/g, '');
      if (v >= loAll * 0.6 && v <= hiAll * 1.4 && !/^20[0-9]{2}$/.test(m[1])) prices.push([v, m[1]]);
    }
    return { g, items, prices, wick, inv };
  }
  // 선정일 캔들(분봉이면 그날 고가·저가가 나온 봉)과 꼬리 가격
  const pd = s.rows[s.rows.length - 1], pdBody = [Math.max(pd.o, pd.c), Math.min(pd.o, pd.c)];
  const pdBar = w => {
    if (!ID) return pickI;
    const d0 = Date.UTC(+pd.d.slice(0, 4), +pd.d.slice(4, 6) - 1, +pd.d.slice(6, 8)) / 1000;
    let b = pickI; rows.forEach((r, i) => { if (r.t >= d0 && i <= pickI && (w === 'lo' ? r.l < rows[b].l : r.h > rows[b].h)) b = i; });
    return b;
  };
  const CDL = DARK ? '#F472B6' : '#BE185D';      // 캔들 칩 색
  const invPn = el.querySelector('.p-inv');

  // ── 근거 확대 시안 (?zm=a 확대만 · b 확대+말풍선 · c 확대+말풍선+바깥 어둡게) ──
  function zoneOf(tg, txt) {
    let a = Infinity, b = -Infinity, c0 = Infinity, c1 = -Infinity, anchor = null, note = '';
    const tags = [], ps = [], P = pickI >= 0 ? pickI : N - 1;
    const span = (i, j, k0 = i, k1 = j) => { a = Math.min(a, i); b = Math.max(b, j); c0 = Math.min(c0, k0); c1 = Math.max(c1, k1); };   // 보여 줄 구간 · 핵심 구간
    if (tg.wick) {
      const i = pdBar(tg.wick), hi = tg.wick === 'hi', wv = (s.items || []).find(x => x.k === 'wick');
      span(i - 16, i + 3, i, i); ps.push(pd.h, pd.l); tags.push([hi ? pd.h : pd.l, CDL, hi ? '고가' : '저가'], [hi ? pdBody[0] : pdBody[1], CDL, '몸통']);
      anchor = [i, hi ? pd.h : pd.l];
      note = `${hi ? '윗' : '아랫'}꼬리 ${fmt(hi ? pd.h - pdBody[0] : pdBody[1] - pd.l)}원${hi && wv ? ` · 하루 폭의 ${wv.val}` : ''}`;
    }
    reg.forEach(e => {
      if (!e.pts || !(tg.g.has(e.g) || tg.items.has(e.item))) return;
      const is = e.pts.map(p => idx.get(p.time)).filter(i => i != null); if (!is.length) return;
      span(Math.min(...is), Math.max(P, ...is));
      if (!(e.pane > 0) && e.label && e.axis) tags.push([e.pts[e.pts.length - 1].value, e.color, e.label]);
      if (!anchor && !(e.pane > 0) && e.label) { const p = e.pts[e.pts.length - 1]; anchor = [Math.min(N - 1, idx.get(p.time) ?? P), p.value]; note = `${e.label} ${fmt(Math.round(p.value))}${e.g === 'channel' ? ` · 종가 ${fmt(rows[P].c)}` : ''}`; }
    });
    for (const gk of tg.g) {
      const m = /^ma(\d+)$/.exec(gk);
      if (m) { const v = maVal[m[1]][P]; if (v == null) continue; span(P - 40, P + 2, P - 2, P); ps.push(v); tags.push([v, MAC[m[1]], ml(m[1])]); if (!anchor) { anchor = [P, v]; note = `${ml(m[1])} ${fmt(Math.round(v))} → 종가 ${fmt(rows[P].c)}`; } }
      else if (gk === 'vol' || gk === 'rsi') span(P - 40, P + 2, P - 1, P);
    }
    tg.prices.forEach(([v, t]) => { span(P - 30, N - 1, P - 30, N - 1); ps.push(v); tags.push([v, ORG, t]); if (!anchor) { anchor = [N - 1, v]; note = `${t} ${fmt(v)}`; } });
    if (a === Infinity) return null;
    const MIN = ID ? 26 : 24;
    if (b - a < MIN) { const c = (a + b) / 2; a = c - MIN / 2; b = c + MIN / 2; }
    a = Math.max(0, Math.round(a)); b = Math.min(N - 1, Math.round(b));
    if (!anchor) anchor = [P, rows[P].h];
    // 세로: 보여 줄 구간의 봉 + 꼭 넣을 가격, 위아래 여유
    let lo = Math.min(...ps, anchor[1]), hi = Math.max(...ps, anchor[1]);
    for (let i = a; i <= b; i++) { lo = Math.min(lo, rows[i].l); hi = Math.max(hi, rows[i].h); }
    const pv = (hi - lo) || hi * .02;
    return { a, b, c0: Math.max(a, c0), c1: Math.min(b, c1), lo: lo - pv * .1, hi: hi + pv * .22, anchor, tags, note: note || chipOf(txt).body };
  }
  let tw = 0, saved = null, leaveT = 0;
  const ease = t => 1 - Math.pow(1 - t, 3);      // 처음에 빠르게 붙고 끝에 살짝 감속 (굼뜨지 않게)
  const PS = chart.priceScale('right');
  function tween(to, py, ms = 240, done) {      // 가로(봉 구간)·세로(가격 범위)를 같이 부드럽게
    cancelAnimationFrame(tw);
    const ts = chart.timeScale(), fr = ts.getVisibleLogicalRange(); if (!fr) return;
    const fp = py && PS.getVisibleRange ? PS.getVisibleRange() : null;
    if (fp) PS.setAutoScale(false);
    const t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / ms), q = ease(k);
      ts.setVisibleLogicalRange({ from: fr.from + (to.from - fr.from) * q, to: fr.to + (to.to - fr.to) * q });
      if (fp) PS.setVisibleRange({ from: fp.from + (py.from - fp.from) * q, to: fp.to + (py.to - fp.to) * q });
      sched();      // 세로 범위만 바뀌어도 큰 가격표·말풍선이 따라가게 (차트가 그린 다음 프레임에 자리 잡음)
      if (k < 1) tw = requestAnimationFrame(step); else { setTimeout(sched, 40); if (done) done(); } };
    tw = requestAnimationFrame(step);
  }
  const zd = document.createElement('div'), zc = document.createElement('div'), zl = document.createElement('div'), zr = document.createElement('div');
  zd.className = 'zd'; zc.className = 'zc'; zl.className = zr.className = 'zsh';
  if (ZM) ovl.prepend(zl, zr), ovl.append(zd, zc);
  const axo = document.createElement('div'); axo.className = 'axo'; if (ZM) box.appendChild(axo);   // 가격축 위 큰 가격표 (1.5배)
  zoomDraw = (ts, W, H) => {
    const on = !!ZON;
    axo.style.left = W + 'px'; axo.style.height = H + 'px'; axo.style.width = PS.width() + 'px';
    let py = -99;      // 큰 가격표끼리 겹치면 아래 것을 살짝 내림
    [...axo.children].map(d => ({ d, y: candle.priceToCoordinate(+d.dataset.p) })).sort((p, q) => (p.y ?? 1e9) - (q.y ?? 1e9)).forEach(o => {
      if (o.y == null || o.y < 0 || o.y > H) { o.d.style.visibility = 'hidden'; return; }
      const y = Math.max(o.y, py + 23); py = y; o.d.style.top = y + 'px'; o.d.style.visibility = '';
    });
    zd.classList.toggle('on', on && ZM !== 'a'); zc.classList.toggle('on', on && ZM !== 'a');
    zl.classList.toggle('on', on && ZM === 'c'); zr.classList.toggle('on', on && ZM === 'c');
    if (!on) return;
    if (ZM !== 'a') {
      const x = ts.logicalToCoordinate(ZON.anchor[0]), y = candle.priceToCoordinate(ZON.anchor[1]);
      if (x == null || y == null || y < 0 || y > H) { zd.classList.remove('on'); zc.classList.remove('on'); }
      else {
        zd.style.left = zc.style.left = x + 'px'; zd.style.top = zc.style.top = y + 'px';
        const cw = zc.offsetWidth; let lf = x > W * .6; if (lf && x - cw - 14 < 0) lf = false; else if (!lf && x + cw + 14 > W) lf = x - cw - 14 >= 0;      // 차트 밖으로 안 나가게
        zc.style.setProperty('--tx', lf ? 'calc(-100% - 14px)' : '14px');
        zc.style.setProperty('--ty', y < 56 ? '10px' : 'calc(-100% - 10px)');
      }
    }
    if (ZM === 'c') {
      const x0 = ts.logicalToCoordinate(ZON.c0), x1 = ts.logicalToCoordinate(ZON.c1), sp = ts.logicalToCoordinate(ZON.c0 + 1) - x0 || 6;   // 정수 칸만 됨
      const xa = x0 == null ? null : x0 - sp * 1.2, xb = x1 == null ? null : x1 + sp * 1.2;   // 핵심 구간 바깥만 어둡게
      zl.style.width = Math.max(0, xa ?? 0) + 'px';
      zr.style.left = Math.min(W, xb ?? W) + 'px'; zr.style.width = Math.max(0, W - (xb ?? W)) + 'px';
    }
  };
  // 큰 가격표와 같은 가격에 있는 기본 축 라벨(진입가·손절·현재가)은 잠깐 숨김 — 두 개로 겹쳐 보이지 않게
  const near = (a, b) => Math.abs(a - b) <= Math.abs(b) * 0.002;
  function axHide(ps) {
    const lastC = rows[N - 1].c;
    ENTPL.applyOptions({ axisLabelVisible: !ps.some(p => near(p, s.close)), title: ps.some(p => near(p, s.close)) ? '' : PW().p });
    if (STOPPL) STOPPL.applyOptions({ axisLabelVisible: !ps.some(p => near(p, stopLv.price)), title: ps.some(p => near(p, stopLv.price)) ? '' : '손절' });
    candle.applyOptions({ lastValueVisible: !ps.some(p => near(p, lastC)) });
  }
  function zoomIn(z) {
    clearTimeout(leaveT);      // 바로 시작 (11/10 사용자: 대기 없이) — 다른 항목으로 옮기면 지금 화면에서 곧장 다음 구간으로
    if (!saved) saved = { t: chart.timeScale().getVisibleLogicalRange(), p: PS.getVisibleRange ? PS.getVisibleRange() : null };
    const w = z.b - z.a, pad = Math.max(3, w * .12);
    ZON = z; zc.innerHTML = `<b>${esc(z.note)}</b>`;
    axHide(z.tags.map(t => t[0]));
    axo.innerHTML = z.tags.map(([v, c, n]) => `<div data-p="${v}" style="background:${c}">${n ? `<small>${esc(n)}</small>` : ''}${fmt(Math.round(v))}</div>`).join('');
    tween({ from: z.a - pad, to: z.b + pad + (RLAB ? Math.max(6, w * .14) : 3) }, { from: z.lo, to: z.hi }, 300); place();
  }
  function zoomOut() {
    ZON = null; axo.innerHTML = ''; axHide([]); sched();
    leaveT = setTimeout(() => {      // 항목 사이를 옮겨 다닐 땐 원래 화면으로 안 돌아감
      if (!saved) return; const sv = saved; saved = null;
      tween(sv.t, sv.p, 300, () => { if (!saved) PS.setAutoScale(true); });
    }, 120);
  }

  let hlPL = [];
  el.querySelectorAll('[data-hl]').forEach(li => {
    const tg = targets(li.dataset.hl);
    if (!tg.g.size && !tg.items.size && !tg.prices.length && !tg.wick && !(tg.inv && invPn)) return;
    li.classList.add('can');
    const zn = ZM ? zoneOf(tg, li.dataset.hl) : null;
    li._zm = zn ? [() => zoomIn(zn), zoomOut] : null;      // 차트를 다시 그리면(30M↔1D) 새 차트 것으로 바뀜
    if (!li._zb) { li._zb = 1; li.addEventListener('mouseenter', () => li._zm && li._zm[0]()); li.addEventListener('mouseleave', () => li._zm && li._zm[1]()); }
    li.onmouseenter = () => {
      hlPL = tg.prices.map(([v, t]) => candle.createPriceLine({ price: v, color: ORG, lineWidth: 2, lineStyle: LW.LineStyle.Dashed, axisLabelVisible: !ZM, title: ZM ? '' : t }));      // 근거 확대 중엔 축에 큰 가격표(이름 포함)가 대신
      if (tg.wick) {      // 꼬리 끝 ~ 몸통 사이를 두 선으로 + 그 봉에 표시
        const hi = tg.wick === 'hi';
        hlPL.push(candle.createPriceLine({ price: hi ? pd.h : pd.l, color: CDL, lineWidth: 2, lineStyle: LW.LineStyle.Dashed, axisLabelVisible: !ZM, title: ZM ? '' : hi ? '고가(꼬리 끝)' : '저가(꼬리 끝)' }));
        hlPL.push(candle.createPriceLine({ price: hi ? pdBody[0] : pdBody[1], color: CDL, lineWidth: 1, lineStyle: LW.LineStyle.Dotted, axisLabelVisible: !ZM, title: ZM ? '' : '몸통' }));
        candleMk.setMarkers(baseMk.concat({ time: T[pdBar(tg.wick)], position: hi ? 'aboveBar' : 'belowBar', shape: 'circle', color: CDL, text: hi ? '윗꼬리' : '아랫꼬리', size: 1.3 }).sort((a, b) => a.time < b.time ? -1 : a.time > b.time ? 1 : 0));
      }
      if (tg.inv && invPn) invPn.classList.add('flash');
      focus(e => e.g === 'candle' || tg.g.has(e.g) || tg.items.has(e.item));
    };
    li.onmouseleave = () => { hlPL.forEach(p => candle.removePriceLine(p)); hlPL = []; candleMk.setMarkers(baseMk); if (invPn) invPn.classList.remove('flash'); unfocus(); };
  });

  // 시고저종 표시
  function legend(i) {
    const r = rows[i], p = i > 0 ? rows[i - 1].c : r.o, ch = (r.c / p - 1) * 100;
    const mv = [5, 20, 60, 120].map(n => maVal[n][i] != null ? `<span class="mav" style="color:${MAC[n]}">${n} ${fmt(maVal[n][i])}</span>` : '').join('');
    ohlc.innerHTML = `<b>${ID ? tlab(r.t) : tm(r.d)}</b>${ID ? (i > pickI ? ' <span class="pk2">선정 후</span>' : '') : i === pickI ? ' <span class="pk">선정일</span>' : i > pickI ? ` <span class="pk2">선정 +${i - pickI}일${r.live ? ' · 진행 중' : ''}</span>` : ''} 시 ${fmt(r.o)} 고 <span class="up">${fmt(r.h)}</span> 저 <span class="dn">${fmt(r.l)}</span> 종 <b class="${cls(ch)}">${fmt(r.c)} (${pct(ch)})</b> · 거래량 ${fmt(r.v)}${mv}<span class="mav" style="color:${RSIC}">RSI ${rv[i] != null ? rv[i].toFixed(1) : '-'}</span>`;
  }
  legend(N - 1);
  chart.subscribeCrosshairMove(p => { const i = p && p.time ? idx.get(typeof p.time === 'number' || typeof p.time === 'string' ? p.time : `${p.time.year}-${String(p.time.month).padStart(2, '0')}-${String(p.time.day).padStart(2, '0')}`) : null; legend(i == null ? N - 1 : i); });
  range(130); sched();
  chart._el = el;
  return chart;
}
function dedupe(pts) {
  const m = new Map(); pts.forEach(p => m.set(p.time, p));
  return [...m.values()].sort((a, b) => a.time < b.time ? -1 : 1);
}

// ───────────────────────── 시장 날씨 (종목 탭 아래 독립된 한 줄 박스, 11/10 사용자 선택: 디자인 2) ─────────────────────────
let MKT = null, SPK = 0;
async function loadMkt() { try { MKT = await getJSON('data/mkt.json?t=' + Math.floor(Date.now() / 6e4)); } catch (e) { } renderMkt(); }
const FLAG = {      // 국기 이모지는 윈도 크롬에서 'KR'·'US' 글자로만 나와서 작은 그림으로
  kr: '<svg class="flag" viewBox="0 0 30 20" role="img" aria-label="한국"><rect width="30" height="20" fill="#fff"/><path d="M11.3 8.1a4.2 4.2 0 0 1 7.4 3.8 2.1 2.1 0 0 0-3.7-1.9 2.1 2.1 0 0 1-3.7-1.9z" fill="#CD2E3A"/><path d="M11.3 8.1a2.1 2.1 0 0 0 3.7 1.9 2.1 2.1 0 0 1 3.7 1.9 4.2 4.2 0 0 1-7.4-3.8z" fill="#0047A0"/><g fill="#111"><rect x="3.5" y="3" width="4.5" height="1" transform="rotate(34 5.7 3.5)"/><rect x="3.5" y="4.6" width="4.5" height="1" transform="rotate(34 5.7 5.1)"/><rect x="22" y="3" width="4.5" height="1" transform="rotate(-34 24.3 3.5)"/><rect x="22" y="4.6" width="4.5" height="1" transform="rotate(-34 24.3 5.1)"/><rect x="3.5" y="14.4" width="4.5" height="1" transform="rotate(-34 5.7 14.9)"/><rect x="3.5" y="16" width="4.5" height="1" transform="rotate(-34 5.7 16.5)"/><rect x="22" y="14.4" width="4.5" height="1" transform="rotate(34 24.3 14.9)"/><rect x="22" y="16" width="4.5" height="1" transform="rotate(34 24.3 16.5)"/></g></svg>',
  us: '<svg class="flag" viewBox="0 0 30 20" role="img" aria-label="미국"><rect width="30" height="20" fill="#fff"/><g fill="#B22234">' + [0, 1, 2, 3, 4, 5, 6].map(i => `<rect y="${(i * 3.08).toFixed(2)}" width="30" height="1.54"/>`).join('') + '</g><rect width="13" height="10.8" fill="#3C3B6E"/><g fill="#fff">' + [[2, 2], [5, 2], [8, 2], [11, 2], [3.5, 4.2], [6.5, 4.2], [9.5, 4.2], [2, 6.4], [5, 6.4], [8, 6.4], [11, 6.4], [3.5, 8.6], [6.5, 8.6], [9.5, 8.6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".55"/>`).join('') + '</g></svg>',
};
const WIC = {      // 날씨 그림 (맑음·흐림·비·폭풍 · 밤엔 초승달)
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>',
  cloud: '<path d="M7 18h10a4 4 0 0 0 .6-8A5.5 5.5 0 0 0 7 9.5 4.3 4.3 0 0 0 7 18z"/>',
  rain: '<path d="M7 15h10a4 4 0 0 0 .6-8A5.5 5.5 0 0 0 7 6.5 4.3 4.3 0 0 0 7 15z"/><path d="M9 18l-1 2.5M13 18l-1 2.5M17 18l-1 2.5"/>',
  storm: '<path d="M7 14h10a4 4 0 0 0 .6-8A5.5 5.5 0 0 0 7 5.5 4.3 4.3 0 0 0 7 14z"/><path d="M12.5 14.5l-2 3.5h3l-2 3.5"/>',
  moon: '<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"/>',
};
const WEM = { sun: '☀️', cloud: '☁️', rain: '🌧️', storm: '⛈️' };      // 날씨는 이모지 (11/10 사용자)
const wic = (k, c = '') => `<svg class="wi ${c}" viewBox="0 0 24 24" aria-hidden="true">${WIC[k]}</svg>`;
function renderMkt() {
  const el = $('#mkt'); if (!el) return;
  const M = MKT && MKT.items; if (!M || !Object.keys(M).length) { el.hidden = true; return; }
  const now = new Date(), hm = now.getHours() * 60 + now.getMinutes();
  const [hh, mm] = String(MKT.time || '0:0').split(':').map(Number), today = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}`;
  let age = MKT.date === today ? hm - (hh * 60 + mm) : 9999; if (age < 0) age += 1440;
  const fresh = age <= 35;      // 마지막 갱신이 35분 안일 때만 '실시간' 깜빡임
  const ph = MKT.phase, pre = ph === 'pre' || ph === 'night';
  const base = (pre ? [M.night, M.nq] : [M.kospi, M.kosdaq]).filter(Boolean).map(x => x.r);
  if (!base.length) { el.hidden = true; return; }
  const w = Math.min(...base);      // 둘 중 나쁜 쪽 기준
  const lv = w >= 0.5 ? 'sun' : w > -0.5 ? 'cloud' : w > -1.5 ? 'rain' : 'storm';
  const word = { sun: '맑음', cloud: '흐림', rain: '비', storm: '폭풍' }[lv];
  const msg = pre ? { sun: '야간·미국 선물 강세 → 갭 상승 출발 가능', cloud: '보합 출발 예상', rain: '약세 출발 예상 — 장전 시간외는 시가 보고', storm: '갭 하락 예상 — 진입은 시가 확인 후' }[lv]
    : ph === 'after' ? '장 마감' : { sun: '시장 강세', cloud: '보합권', rain: '시장 약세 — 손절선 확인', storm: '시장 급락 — 손절선 확인' }[lv];      // 코스피 수치는 오른쪽에 있으니 중복 안 함
  // 호버 설명: 무엇인지(쉬운 말) + 지금 값이 뜻하는 것 + 출처
  // 호버 설명: 명사 위주 짧은 항목 (11/10 사용자) — [제목, [[항목, 내용]...], 지금, 출처]
  const mv = r => r >= 1.5 ? '큰 상승' : r >= 0.5 ? '상승' : r > -0.5 ? '보합' : r > -1.5 ? '하락' : '큰 하락';
  const now1 = x => `${pct(x.r)} · ${mv(x.r)}`;
  const CB = ['거래 중단', '지수 −8% · −15% · −20% 하락 시 (서킷브레이커)'];
  const limBar = r => { const p = (Math.max(-8, Math.min(8, r)) + 8) / 16 * 100;      // 가격 제한 ±8% 안의 위치 (11/10 사용자 선택 C: 색 그라데이션 + 삼각 포인터)
    return `<span class="lim"><i style="left:${p.toFixed(1)}%"></i><b></b><span><em>하한 −8%</em><em>0</em><em>상한 +8%</em></span></span>`; };
  const TIP = {
    night: x => ['코스피 야간 · 코스피200 야간선물', [['시간', '18:00 ~ 다음 날 06:00'], ['기준', '전날 정규장 종가'], ['가격 제한', `±8%${limBar(x.r)}`], ['의미', '다음 날 코스피 시초가 방향']],
      `${ph === 'night' ? '지금' : '지난밤'} ${now1(x)} → ${x.r >= 0.5 ? '갭 상승 신호' : x.r <= -0.5 ? '갭 하락 신호' : '보합 출발 신호'}`, `한국투자증권 · ${x.code || ''} 최근월물`],
    nq: x => ['나스닥 선물 · 나스닥100 (NQ)', [['대상', '미국 기술주 100개'], ['시간', '평일 거의 24시간'], ['의미', '미국 증시 실시간 분위기'], ['연관', '반도체·IT → 코스피·코스닥']],
      `지금 ${now1(x)}`, `Yahoo Finance${x.at ? ' · ' + x.at : ''}`],
    kospi: x => ['코스피', [['대상', '유가증권시장 전체 (대형주 중심)'], ['상·하한가', '종목별 ±30%'], CB],
      `${ph === 'day' ? '지금' : '오늘'} ${now1(x)}${ph === 'after' ? ' · 마감' : ''}`, '한국투자증권'],
    kosdaq: x => ['코스닥', [['대상', '중소형·성장주 시장'], ['연관', '급등 후보 다수 · 약세 땐 급등주도 약화'], ['상·하한가', '종목별 ±30%'], CB],
      `${ph === 'day' ? '지금' : '오늘'} ${now1(x)}${ph === 'after' ? ' · 마감' : ''}`, '한국투자증권'],
  };
  const spark = x => {      // 하루 흐름 미니차트 (11/10 사용자 선택 B: 선 + 전일 종가 점선 + 연한 면적)
    const c = x.s, pc = x.pc; if (!c || c.length < 2 || !pc) return '';
    const W = 52, H = 18, lo = Math.min(pc, ...c), hi = Math.max(pc, ...c), y = v => (H - 2 - (v - lo) / (hi - lo || 1) * (H - 4)).toFixed(1), X = i => (1 + i * (W - 2) / (c.length - 1)).toFixed(1);
    const last = c[c.length - 1], col = last >= pc ? UP : DN, pts = c.map((v, i) => X(i) + ',' + y(v)).join(' '), id = 'msg' + (++SPK);
    return `<svg class="spk" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".18"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>`
      + `<polygon points="${X(0)},${H} ${pts} ${X(c.length - 1)},${H}" fill="url(#${id})"/><line x1="0" x2="${W}" y1="${y(pc)}" y2="${y(pc)}" class="spb"/>`
      + `<polyline points="${pts}" fill="none" stroke="${col}" stroke-width="1.4" stroke-linejoin="round"/><circle cx="${X(c.length - 1)}" cy="${y(last)}" r="1.8" fill="${col}"/></svg>`;
  };
  const it = (k, flag, name, dig, right) => { const x = M[k]; if (!x) return ''; const [t, rows, n, src] = TIP[k](x);
    return `<span class="mi" tabindex="0">${x.live && fresh ? '<i class="blink" aria-label="실시간 갱신 중"></i>' : ''}${flag ? FLAG[flag] : ''}<span class="mk">${name}</span><b>${x.p.toLocaleString('ko-KR', { minimumFractionDigits: dig, maximumFractionDigits: dig })}</b><span class="${cls(x.r)}">${pct(x.r)}</span>${spark(x)}`
      + `<span class="tip${right ? ' r' : ''}" role="tooltip"><b class="tt">${t}</b>${rows.map(([a, b]) => `<span class="tr"><i>${a}</i><span>${b}</span></span>`).join('')}`
      + `<span class="tr tn ${cls(x.r)}"><i>${n.split(' ')[0]}</i><span>${n.slice(n.indexOf(' ') + 1)}</span></span><span class="ts">${x.live && fresh ? '● 실시간 갱신 중 · ' : ''}${src}</span></span></span>`; };
  el.className = `mkt w-${lv}`; el.hidden = false;
  el.innerHTML = `<span class="mw"><span class="we" aria-hidden="true">${WEM[lv]}</span><b>${word}</b><span class="mm">(${esc(msg)})</span></span>`
    + it('night', '', `${wic('moon', 'sm')}코스피 야간`, 2)      // 야간은 국기 없이 초승달만
    + it('nq', 'us', '나스닥 선물', 0)
    + it('kospi', 'kr', '코스피', 2, 1)
    + it('kosdaq', 'kr', '코스닥', 2, 1)
    + `<span class="mt">업데이트 시간: ${MKT.date === today ? '' : md(MKT.date) + ' '}${MKT.time}${fresh ? '' : ' (지난 값)'}</span>`;
}
setInterval(renderMkt, 60 * 1000);      // 시간이 지나면 깜빡임 끄기

// ───────────────────────── 성과 · 아카이브 ─────────────────────────
// ── 진입 후 달리는 중 (11/12 사용자 A안 1번): 시장 날씨 아래 한 줄. 지난 추천 중 진입가 대비 +5% 넘는 종목, 큰 순 ──
// 값은 live.json 현재가 그대로 → 현재가 갱신(장중 10분)과 같이 다시 그림. 따로 조회 없음
const GAIN_MIN = 5;
// 칩 속 미니 차트 (11/12 A안): 진입가 = 0 점선, 진입 뒤 종가 흐름 + 지금 값 점
function gnSpark(x) {
  const ld = LIVE && LIVE.date ? LIVE.date.replace(/-/g, '') : '';
  const rows = (x.p.path || []).filter(r => r[0] > x.p.day).map(r => r[4]);
  const last = (x.p.path || []).length ? x.p.path[x.p.path.length - 1][0] : '';
  if (ld > last) rows.push(x.l.p); else if (rows.length) rows[rows.length - 1] = x.l.p;
  const a = [0, ...rows.map(v => (v / x.p.base - 1) * 100)], W = 42, H = 16;
  const mx = Math.max(...a, 1), mn = Math.min(...a, 0), X = i => a.length < 2 ? W : i / (a.length - 1) * W, Y = v => H - 1.5 - (v - mn) / ((mx - mn) || 1) * (H - 3);
  return `<svg class="gn-s" viewBox="0 0 ${W} ${H}" aria-hidden="true"><line x1="0" x2="${W}" y1="${Y(0).toFixed(1)}" y2="${Y(0).toFixed(1)}" class="b"/><path d="${a.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('')}"/><circle cx="${X(a.length - 1).toFixed(1)}" cy="${Y(a[a.length - 1]).toFixed(1)}" r="2"/></svg>`;
}
function renderGainers() {
  const el = $('#gainers'); if (!el || !INDEX) return;
  const pr = LIVE && LIVE.prices || {};
  // 11/12 사용자: 최근 들어간 종목에 가중치 '더 세게' — 점수 = 진입 후 % × 배수. 1일째 ×2 · 2일째 ×1.6 · 3일째 ×1.3 · 4일째부터 ×1
  // 점수 5 이상만 → 1일째 +2.5% · 2일째 +3.1% · 3일째 +3.8% · 4일째부터 +5%
  const GAIN_W = [2, 1.6, 1.3];
  const ld = LIVE && LIVE.date ? LIVE.date.replace(/-/g, '') : '';
  const G = (INDEX.perf || []).map(p => { const l = pr[p.code]; if (!l || !l.p || !p.base) return null;
      const ds = new Set((p.path || []).map(r => r[0]).filter(d => d > p.day)); if (ld > p.day) ds.add(ld);
      const n = Math.max(ds.size, 1), ent = (l.p / p.base - 1) * 100;
      return { p, l, ent, n, sc: ent * (GAIN_W[n - 1] || 1) }; })
    .filter(x => x && x.ent > 0 && x.sc >= GAIN_MIN).sort((a, b) => b.sc - a.sc);
  if (!G.length) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  el.innerHTML = `<span class="gn-t"><span class="gn-e" aria-hidden="true">🔥</span>진입 후 달리는 중</span><span class="gn-c">`
    + G.map(x => `<button type="button" class="gn" data-d="${x.p.day}" data-c="${x.p.code}" title="${esc(x.p.name)} · ${md(x.p.day)} 종가 ${fmt(x.p.base)}원에 진입 → 지금 ${fmt(x.l.p)}원${x.l.chg != null ? ` · 오늘 ${pct(x.l.chg, 1)}` : ''}">${logo(x.p.code, x.p.name, 18)}${esc(x.p.name)} <b class="${cls(x.ent)}">${pct(x.ent, 1)}</b>${gnSpark(x)}<small class="${x.n <= 2 ? 'nw' : ''}">${x.n}일차(${md(x.p.day)})${noEntry(x.p) ? ' · 약세장 미진입' : x.p.entry === 'bounce' ? ' · 반등 매매' : ''}</small></button>`).join('')
    + `</span>`;
  el.onclick = async e => { const b = e.target.closest('.gn'); if (!b) return; const d = b.dataset.d, c = b.dataset.c;
    if (CUR !== d) { await renderDay(d); location.hash = d; }
    const i = CURD && CURD.stocks ? CURD.stocks.findIndex(s => s.code === c) : -1; if (i >= 0) goTo(i); };
}
// 11/23 사용자: 성과·전략 통계는 새 선정 방식(tv2, 11/23 선정분)부터. 옛 방식(점수순) 종목은 기록·카드에만 남김
const NEWM = p => p.method === 'tv2';
const OLDN = () => (INDEX.perf || []).filter(p => !NEWM(p)).length;
function renderPerfNew() { const e = $('#perfNew'); if (e) e.innerHTML = RG.perf(); }
function renderPerf() {
  renderPerfNew();
  const PA = INDEX.perf || [], P = PA.filter(NEWM);
  const H = ['1', '3', '5', '10'];
  // 11/23 사용자: 미진입(약세장·갭하락) 종목은 통계에서 빼고 진입한 종목만 평균
  const NE = P.map(noEntry), E = P.filter((p, i) => !NE[i]);
  const nw = NE.filter(x => x && x.k === 'weak').length, ng = NE.filter(x => x && x.k === 'gap').length;
  const all = h => { const v = P.map(p => p.perf && p.perf[h]).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const nb = E.filter(p => p.entry === 'bounce').length;
  const head = (OLDN() ? `<div class="stat old">새 방식부터 집계 <small>옛 방식 ${OLDN()}종목은 통계 제외 · 아래 기록엔 그대로</small></div>` : '') + `<div class="stat">진입 <b>${E.length}</b>/${P.length}${nb ? ` <small>정상 ${E.length - nb} · 반등 매매 ${nb}</small>` : ''}${nw + ng ? ` <small>· 관망 ${nw ? `${nw}` : ''}${nw && ng ? ' · ' : ''}${ng ? `갭하락 ${ng}` : ''}</small>` : ''}</div>`;
  $('#perfStats').innerHTML = head + (E.length ? H.map(h => {
    const v = E.map(p => p.perf && p.perf[h]).filter(x => x != null);
    if (!v.length) return `<div class="stat">${h}거래일 뒤 <b>-</b> <small>아직 없음</small></div>`;
    const avg = v.reduce((a, b) => a + b, 0) / v.length, win = v.filter(x => x > 0).length;
    return `<div class="stat">${h}거래일 뒤 평균 <b class="${cls(avg)}">${pct(avg)}</b> · 상승 ${win}/${v.length}</div>`;
  }).join('') + `<div class="stat">손절 <b>${E.filter(p => stopExit(p)).length}</b>/${E.length}</div>`
    : !P.length ? `<div class="stat nent-all">새 방식 종목은 11/23 선정분부터 쌓여요 <small>(진입 뒤 시세가 생기면 여기 평균이 나와요)</small></div>`
    : `<div class="stat nent-all">진입한 종목 없음 — 전부 약세장 날 골라서 안 삼 <small>(샀다면 10거래일 뒤 평균 ${all('10') != null ? pct(all('10')) : '-'} · 손절 ${P.filter(p => { const se = stopExit(p); return se && !se.gap; }).length}/${P.length})</small></div>`);
  const c = v => `<td class="${cls(v)}">${pct(v)}</td>`;
  $('#perfTbl').innerHTML = `<tr><th class="l">선정일</th><th class="l">종목</th><th>진입가</th><th>+1일</th><th>+3일</th><th>+5일</th><th>+10일</th><th>최고(10일)</th><th>최저(10일)</th><th>최근 종가</th><th>손절선</th><th class="l">상태</th></tr>` +
    (PA.length ? PA.map(p => {
      const se = p.method === 'tv2' ? stopExit(p) : null, st = p.method !== 'tv2' ? oldHiTag(p) : noEntry(p) ? weakTag(p) : se ? stopTag(p, se) : p.done ? '<span class="tag end">10일 완료</span>' : `<span class="tag run">진행 ${p.last ? p.last.n : 0}일</span>`;
      const hot = (p.last && p.last.ret >= 10 ? ' <span class="tag hot">급등</span>' : '') + (p.entry === 'bounce' ? ' <span class="ent bounce sm">반등 매매</span>' : '') + (p.star ? ' <span class="ent star sm">★ 신고가 강세</span>' : '') + (NEWM(p) ? '' : ' <span class="pm-old" title="11/20까지 예전 점수 방식으로 고른 종목 · 성과·전략 통계에서 뺌">옛 방식</span>');
      const pf = p.perf || {};
      return `<tr class="${noEntry(p) ? 'nent' : se ? 'hit' : ''}"><td class="l"><a href="#${p.day}">${dname(p.day)}</a></td><td class="l nmcell">${logo(p.code, p.name, 18)}<b>${esc(p.name)}</b></td><td>${fmt(p.base)}</td>${c(pf['1'])}${c(pf['3'])}${c(pf['5'])}${c(pf['10'])}${c(p.max_up)}${c(p.max_dn)}
        <td>${p.last ? `${fmt(p.last.c)} <small class="${cls(p.last.ret)}">${pct(p.last.ret, 1)}</small>` : '-'}</td><td title="추천 ${fmt(p.stop)}">${fmt(effStop(p))}</td><td class="l">${st}${hot}</td></tr>`;
    }).join('') : '<tr><td class="l" colspan="12">아직 기록 없음</td></tr>');
  perfMini(); perfStrat(); renderGainers();
}
// 11/17 사용자: 성과(지난 관심종목)에선 손절을 짧게 — 추천 손절선이 진입가 −6%보다 멀면 −6%(호가 단위로 올림)에서 끊음 (아리바이오랩 추천 손절 −18%)
const STOP_CAP = .06;
const tickUp = v => { const t = v < 2000 ? 1 : v < 5000 ? 5 : v < 20000 ? 10 : v < 50000 ? 50 : v < 200000 ? 100 : v < 500000 ? 500 : 1000; return Math.ceil(v / t) * t; };
const tickDn = v => { const t = v < 2000 ? 1 : v < 5000 ? 5 : v < 20000 ? 10 : v < 50000 ? 50 : v < 200000 ? 100 : v < 500000 ? 500 : 1000; return Math.floor(v / t) * t; };
const effStop = p => { const s = Math.max(p.stop || 0, tickUp(p.base * (1 - STOP_CAP)));   // 11/23 사용자: 새 방식은 손절 5~6% 범위 (−5%보다 가까우면 −5%)
  return p.method === 'tv2' ? Math.min(s, tickDn(p.base * .95)) : s; };
// 장중 저가가 손절선에 처음 닿은 날 → 손절선 가격(시가가 이미 아래면 시가)에 판 걸로. 오늘 장중(live.json) 포함
function stopExit(p) {
  const s = effStop(p), rows = (p.path || []).filter(r => r[0] > p.day).map(([d, o, h, l]) => ({ d, o, l }));
  const lv = LIVE && LIVE.prices && LIVE.prices[p.code], ld = LIVE && LIVE.date ? LIVE.date.replace(/-/g, '') : '';
  if (lv && ld > (rows.length ? rows[rows.length - 1].d : p.day)) rows.push({ d: ld, o: lv.o || lv.p, l: lv.l || lv.p });
  const r = rows.find(x => x.l <= s);   // gap: 다음날 시가부터 손절선 아래 (11/17 사용자: '갭하락 미진입' — 장전 시간외에서 안 샀다고 봄)
  return r ? { r: (Math.min(r.o, s) / p.base - 1) * 100, d: r.d, s, gap: false, og: r.o <= s, o: (r.o / p.base - 1) * 100 }   /* 11/23 사용자: 당일(선정일 종가) 진입이라 '갭하락 미진입' 없앰 → 시가가 손절선 아래면 시가에 손절 */ : null;
}
// 11/23 사용자: 미진입 규칙을 지난 종목에도 적용해 구분 — ① 약세장 미진입(선정일 16:00 시장 판정이 약세장이면 안 삼) ② 갭하락 미진입(다음날 시가가 손절선 아래)
const noEntry = p => p.method === 'tv2' && (p.entry ? p.entry === 'skip' : p.mkt_ok === false) ? { k: 'weak' } : null;   // 11/23: 옛 방식 종목엔 진입 규칙 안 씀(가장 좋았던 전략으로 표시)   // ⑦: 약세장이어도 반등 매매는 진입   // 11/23: 미진입은 약세장 하나만 (갭하락 미진입 없앰)
const weakTag = (p, sh) => `<span class="tag nent tip" tabindex="0" data-tip="${esc(`${md(p.day)} 선정 · 오늘은 안 사요(관망)\n` + (p.kpx ? kpLine(p.kp) : whyLine(p.m20, p.mchg, p.dhi)))}"><svg class="ban" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5.2"/><line x1="3.4" y1="10.6" x2="10.6" y2="3.4"/></svg>관망</span>`;
const stopTag = (p, se, sh) => se.gap ? `<span class="tag stop gap" title="${md(se.d)} 시가 ${pct(se.o, 1)} — 손절선 ${fmt(se.s)} 아래로 출발해서 안 샀다고 봄 · 전략 통계엔 0%">${sh ? '' : pct(se.o, 1) + ' '}갭하락 미진입</span>` : `<span class="tag stop" title="손절 ${md(se.d)}${se.og ? ` · 시가 ${pct(se.o, 1)}부터 손절선 아래라 시가에 팖` : ''} · 손절선 ${fmt(se.s)}${se.s !== p.stop ? ` (추천 ${fmt(p.stop)} → 진입가 −${STOP_CAP * 100}%로 짧게)` : ''}">${pct(se.r, 1)} 손절</span>`;
// 전략별 비교 (11/11 사용자 통계 B): 종목마다 100만원, 선정일 종가 매수 → 규칙대로 팔았으면 지금 얼마
const DAYC = {};
// 11/13 사용자: 성과 카드 꼬리표를 고른 전략 결과대로 → 판 종목은 '+n.n% 익절'(이익) / '−n.n% 매도'(손해), 손절은 '손절 M/D', 아직 들고 있으면 진행 중
let STRAT_SEL = null, OLD_SEL = null; const PMP = {};
// 11/23 사용자: 옛 방식 종목은 통계에 안 쓰니 손절·매도 대신 '진입 뒤 최고점' (+n.n% 최고점) — 실제 있었던 가격
function oldHi(p) {
  let v = null, d = '';
  (p.path20 || p.path || []).filter(r => r[0] > p.day).forEach(r => { if (v == null || r[2] > v) { v = r[2]; d = r[0]; } });
  const lv = LIVE && LIVE.prices && LIVE.prices[p.code], ld = LIVE && LIVE.date ? LIVE.date.replace(/-/g, '') : '';
  if (lv && ld > p.day && (lv.h || lv.p) && (v == null || (lv.h || lv.p) > v)) { v = lv.h || lv.p; d = ld; }
  return v == null ? null : { r: (v / p.base - 1) * 100, px: v, d };
}
function oldHiTag(p) { const h = oldHi(p); if (!h) return '<span class="tag run"><i></i>진행 중</span>';
  return `<span class="tag hi tip" tabindex="0" data-tip="${esc(`옛 방식 종목 · 통계 제외\n진입가 ${fmt(p.base)} (${md(p.day)} 종가) → 최고 ${fmt(h.px)} (${md(h.d)})`)}">${pct(h.r, 1)} 최고점</span>`; }
const hiTier = v => v == null ? '' : v >= 30 ? 'r4' : v >= 20 ? 'r3' : v >= 10 ? 'r2' : v >= 5 ? 'r1' : '';
function pmTag(p) {
  if (p.method !== 'tv2') return oldHiTag(p);
  const y = (STRAT_SEL && STRAT_SEL[p.day + p.code]) || (OLD_SEL && OLD_SEL[p.day + p.code]), w = y ? y.w : '';
  // 11/16 사용자: 손절 칩은 날짜 말고 퍼센트로 통일 (날짜는 마우스 올리면) · 서버 손절 기록은 그날 종가 기준
  const se = stopExit(p);
  if (noEntry(p) && (!y || /^(약세장 쉼|보유 중|진행 중|9:30 전)$/.test(w))) return weakTag(p, 1);
  const base = () => se ? stopTag(p, se, 1) : p.done ? '<span class="tag end">✓ 10일 완료</span>' : '<span class="tag run"><i></i>진행 중</span>';
  if (!y || /^(보유 중|진행 중|9:30 전)$/.test(w)) return base();
  if (se && se.gap) return stopTag(p, se, 1);   // 11/17 사용자: 성과 카드는 % 빼고 짧게
  if (w === '약세장 쉼') return `<span class="tag end" title="선정일이 약세장(코스닥 20일 평균 아래 또는 당일 −1% 이하)이라 이 전략에선 안 삼">약세장 쉼</span>`;
  if (/^\+\d+% 확보 /.test(w)) return `<span class="tag tp" title="${esc(w)} — 최고가 +10%를 넘어 손절선을 올려 둔 자리에서 팖">${pct(y.r, 1)} 확보</span>`;
  if (/^손절 /.test(w)) return `<span class="tag stop" title="${esc(w)}">${pct(y.r, 1)} 손절</span>`;
  if (/^반 익절 [^·]+ · 보유 중$/.test(w)) return `<span class="tag tp" title="${esc(w)} · 나머지 절반은 들고 있음">${pct(y.r, 1)} 반 익절</span>`;
  if (/종가 매도$/.test(w)) return `<span class="tag ${y.r >= 0 ? 'tp' : 'tl'}" title="${esc(w)}">${pct(y.r, 1)} 매도</span>`;   // 11/17: 기한 끝나 종가에 판 건 익절·손절 말고 '매도'
  return y.r >= 0 ? `<span class="tag tp" title="${esc(w)}">${pct(y.r, 1)} 익절</span>` : `<span class="tag tl" title="${esc(w)}">${pct(y.r, 1)} 손절</span>`;
}
function pmTags() { document.querySelectorAll('#perfMini .pm-c[data-k]').forEach(a => { const p = PMP[a.dataset.k], t = a.querySelector('.pm-f > .tag'); if (p && t) t.outerHTML = pmTag(p); }); }
async function perfStrat() {
  const el = $('#perfStrat'); if (!el) return;
  // 11/13 사용자: 어제 고른 종목은 일봉 기록(path)이 아직 없어도 오늘 현재가(live.json)로 전략 계산에 넣음 (전엔 빠져서 '진행 중'으로만 보였음)
  const LD = LIVE && LIVE.date ? LIVE.date.replace(/-/g, '') : '';
  const PALL = (INDEX.perf || []).filter(p => (p.path && p.path.length) || (LD > p.day && LIVE.prices && LIVE.prices[p.code])).map(p => ({ ...p, stop: effStop(p) }));
  const P = PALL.filter(NEWM), PO = PALL.filter(p => !NEWM(p));
  const lvs = await Promise.all(PALL.map(async p => {   // 11/17: 전략도 짧은 손절선(PALL 에서 effStop)
    try { const D = DAYC[p.day] || (DAYC[p.day] = await getJSON(`data/days/${p.day}.json`)); const st = D.stocks.find(x => x.code === p.code) || {};
      const o = {}; (st.levels || []).filter(l => l.price > p.base).sort((a, b) => a.price - b.price).forEach(l => { if (!o[l.kind]) o[l.kind] = l.price; }); return o; } catch (e) { return {}; }
  }));
  // 한 종목을 규칙대로: 익절가에 장중 닿으면 그 가격(시가가 이미 넘었으면 시가)
  // 11/16 사용자: 손절 = 장중에 추천 손절선 닿으면 손절선 가격에 팖(시가가 이미 아래면 시가) · 오늘 장중도 바로 반영 · '그냥 보유' 빼고 모든 전략에
  //   같은 날 익절가·손절선 둘 다 닿았으면 30분봉으로 먼저 닿은 쪽 (같은 봉이거나 분봉이 없으면 손절 먼저)
  // 다음날 9:30 매도 (11/12 사용자). 30분봉 시각은 한국 시각을 UTC처럼 저장 → 선정일 다음 날 9:00 봉의 종가
  const M30 = await Promise.all(PALL.map(p => minRows(p.code, '30').catch(() => null)));
  const ymd = t => { const d = new Date(t * 1000); return `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}`; };
  const MB = new Map(PALL.map((p, i) => [p, M30[i] || []]));
  const first = (p, d, up, dn, o) => { if (up && o >= up) return 'up'; if (dn && o <= dn) return 'dn';
    for (const b of MB.get(p)) { if (ymd(b.t) !== d) continue; if (dn && b.l <= dn) return 'dn'; if (up && b.h >= up) return 'up'; }
    return 'dn'; };
  const rowsOf = p => { const rows = (p.path20 || p.path || []).map(([d, o, h, l, c]) => ({ d, o, h, l, c, live: false }));   // 11/23: 최대 20거래일 전략용 path20
    const lv = LIVE && LIVE.prices && LIVE.prices[p.code];
    if (lv && LD && LD > (rows.length ? rows[rows.length - 1].d : p.day)) rows.push({ d: LD, o: lv.o || lv.p, h: lv.h || lv.p, l: lv.l || lv.p, c: lv.p, live: !LIVE.closed });
    return rows.filter(r => r.d > p.day); };
  const SL = (p, r) => ({ r: (Math.min(r.o, p.stop) / p.base - 1) * 100, w: `손절 ${md(r.d)}` });
  const at930 = (p, i) => {
    const b = MB.get(p).find(x => ymd(x.t) > p.day && x.t % 86400 === 9 * 3600);
    if (b) { if (p.stop && b.l <= p.stop) return SL(p, { o: b.o, d: ymd(b.t) });
      const now = LIVE && LIVE.date && LIVE.time ? `${LD}${String(LIVE.time).replace(/\D/g, '').slice(0, 4)}` : '';
      const done = !now || now >= ymd(b.t) + '0930';
      return { r: (b.c / p.base - 1) * 100, w: done ? `9:30 매도 ${md(ymd(b.t))}` : '9:30 전' }; }
    const nx = rowsOf(p)[0];   // 분봉이 없으면 다음날 종가로 대신
    if (!nx) return run(p, 0, false);
    if (p.stop && nx.l <= p.stop) return SL(p, nx);
    return { r: (nx.c / p.base - 1) * 100, w: nx.live ? '9:30 전' : `분봉 없음 · ${md(nx.d)} 종가` };
  };
  // 다음날 하루만: 장중 tgt배 닿으면 그 가격, 손절선 닿으면 손절, 둘 다 아니면 다음날 종가 · 다음날이 오늘이고 장 중이면 '진행 중'
  const nextDay = (p, k) => {
    const r = rowsOf(p)[0]; if (!r) return run(p, 0, false);
    const t = p.base * k, s = p.stop || 0;
    let hu = r.h >= t, hd = s && r.l <= s;
    if (hu && hd) { hu = first(p, r.d, t, s, r.o) === 'up'; hd = !hu; }
    if (hd) return SL(p, r);
    if (hu) return { r: (Math.max(r.o, t) / p.base - 1) * 100, w: `익절 ${md(r.d)}` };
    return { r: (r.c / p.base - 1) * 100, w: r.live ? '진행 중' : `${md(r.d)} 종가` };
  };
  // half: 그 가격에 닿으면 절반만 먼저 팔고 나머지 절반은 같은 규칙으로 계속 · trail: +5% 넘은 뒤 종가가 고점보다 trail만큼 내려오면 그 종가에 팖
  // days: N번째 거래일 종가까지만 들고 있다가 팖 (11/17)
  const run = (p, tgt, useStop, half, trail, days) => {
    const rows = rowsOf(p), s = useStop && p.stop ? p.stop : 0;
    if (!rows.length) return { r: 0, w: '보유 중' };
    let wt = 1, got = 0, pre = '', hi = p.base, n = 0;
    const fin = (px, w) => ({ r: (got + wt * (px / p.base - 1)) * 100, w: pre + w });
    for (const r of rows) {
      n++;
      const up = half && wt === 1 ? half : tgt;
      let hu = up && r.h >= up, hd = s && r.l <= s;
      if (hu && hd) { hu = first(p, r.d, up, s, r.o) === 'up'; hd = !hu; }
      if (hd) return fin(Math.min(r.o, s), `손절 ${md(r.d)}`);
      if (hu) {
        if (!(half && wt === 1)) return fin(Math.max(r.o, tgt), `익절 ${md(r.d)}`);
        got += .5 * (Math.max(r.o, half) / p.base - 1); wt = .5; pre = `반 익절 ${md(r.d)} · `;
        if (tgt && r.h >= tgt) return fin(Math.max(r.o, tgt), `익절 ${md(r.d)}`);
      }
      if (trail && !r.live) { hi = Math.max(hi, r.h); if (hi >= p.base * 1.05 && r.c <= hi * (1 - trail)) return fin(r.c, `고점 대비 −${trail * 100}% ${md(r.d)}`); }
      if (days && n >= days) return fin(r.c, r.live ? '진행 중' : `${md(r.d)} 종가 매도`);
    }
    return fin(rows[rows.length - 1].c, '보유 중');
  };
  // 11/23 사용자: '대표 전략 좋은 것들로' → 2024.6~2026.11 새 선정 방식 백테스트(앞 기간으로 고르고 뒤 기간으로 검증)에서 좋았던 규칙으로 교체. 6개 유지
  //   추적 손절: 장중 최고가에서 t만큼 내려온 가격에 닿으면 팖(시가가 이미 아래면 시가). 최고가는 전날까지 + 오늘 고가 (닿았는지는 먼저 판단)
  // lad: 수익 잠금 [(최고가가 +a 넘으면, 손절선을 +b로)] — 12/7 사용자: 높이 올랐다가 손절로 끝나는 종목 막기
  const runT = (p, t, on, days, lad = []) => {
    const rows = rowsOf(p), s0 = p.stop || 0;
    if (!rows.length) return { r: 0, w: '보유 중' };
    let s = s0, hi = p.base, n = 0, lk = null;
    for (const r of rows) {
      n++;
      if (s && r.l <= s) { const L = lk != null && s <= p.base * (1 + lk) + 1e-6;   // 시가가 이미 확보선 아래면 '확보선 아래 시가'
        return { r: (Math.min(r.o, s) / p.base - 1) * 100, w: `${L ? (r.o < s ? `+${lk * 100}% 확보선 아래 시가` : `+${lk * 100}% 확보`) : s > s0 ? `고점 대비 −${t * 100}%` : '손절'} ${md(r.d)}` }; }
      hi = Math.max(hi, r.h);
      if (hi >= p.base * (1 + on)) s = Math.max(s, hi * (1 - t));
      for (const [a, b] of lad) if (hi >= p.base * (1 + a) && p.base * (1 + b) > s) { s = p.base * (1 + b); lk = b; }
      if (days && n >= days) return { r: (r.c / p.base - 1) * 100, w: r.live ? '진행 중' : `${md(r.d)} 종가 매도` };
    }
    return { r: (rows[rows.length - 1].c / p.base - 1) * 100, w: '보유 중' };
  };
  const isWeak = p => !!noEntry(p);   // ⑦: 미진입(약세장 & 반등 신호 없음)만 통계에서 뺌
  const SKIP = { r: 0, w: '약세장 쉼' };
  const NOENT = w => w === '약세장 쉼' || w === '갭하락 미진입';   // 11/23 사용자: 말풍선·종목 목록엔 안 산 종목 줄을 안 보임
  // 11/23 사용자: 모든 전략에 미진입 규칙 공통 적용(선정일 종가 = 당일 시간외 진입, 약세장 날 고른 종목은 안 삼) → 매도 방식만 다른 6개 (백테스트 정상장 기준 상위)
  // 11/23 사용자 ⑦: 진입은 모든 전략 공통(정상 매수 + 반등 매매, 미진입 제외). 추천 = 진입 방식별 매도(정상 = 최고가 −10% 추적 20일, 반등 매매 = +3% 뒤 −4% 10일)
  const SHORT = p => runT(p, .04, .03, 10);
  // 12/7 사용자: 낮았던 전략(모두 짧게 · 고점 −7% · +10% 익절 예전 기본) 빼고 수익 잠금 전략으로 교체. 추천 = +10% 넘으면 +5% 확보
  const L5 = [[.10, .05]], LAD = [[.10, .03], [.20, .10]], LADW = [[.07, 0], [.12, .05], [.20, .10]];
  const ST = [
    ['추천: +10% 넘으면 +5% 확보', '정상 매수는 손절선, 익절 목표 없이 장중 최고가에서 10% 내려오면 팖 + 최고가가 +10%를 넘으면 손절선을 +5%로 올림(최소 +5% 확보), 최대 20거래일 · 반등 매매는 +3% 넘으면 최고가에서 4% 내려오면 팖(최대 10일) · 백테스트: 올랐다가 본전 이하로 끝나는 경우 8% → 2%, 승률 43% → 46%', p => p.entry === 'bounce' ? SHORT(p) : runT(p, .10, 0, 20, L5)],
    ['사다리: +10→+3% · +20→+10%', '정상 매수: 최고가 −10% 추적 + 최고가 +10% 넘으면 손절선 +3%, +20% 넘으면 +10%로 · 반등 매매는 짧게', p => p.entry === 'bounce' ? SHORT(p) : runT(p, .10, 0, 20, LAD)],
    ['사다리 약하게: +7→0 · +12→+5 · +20→+10', '정상 매수: 최고가 −10% 추적 + 최고가 +7%면 본전, +12%면 +5%, +20%면 +10%로 손절선을 올림 · 반등 매매는 짧게', p => p.entry === 'bounce' ? SHORT(p) : runT(p, .10, 0, 20, LADW)],
    ['정상 −10% 추적 · 반등 짧게 (12/7까지 추천)', '정상 매수는 손절선, 익절 없이 장중 최고가에서 10% 내려오면 팖(최대 20거래일) · 반등 매매는 +3% 넘으면 최고가에서 4% 내려오면 팖(최대 10일) · 수익 잠금 없음 (비교용)', p => p.entry === 'bounce' ? SHORT(p) : runT(p, .10, 0, 20)],
    ['모두 고점 −10% 추적', '반등 매매도 똑같이: 손절선 닿으면 손절, 장중 최고가에서 10% 내려오면 팖, 최대 20거래일', p => runT(p, .10, 0, 20)],
    ['손절만 · 20일', '손절선 닿으면 손절, 아니면 20거래일째 종가에 팖', p => run(p, 0, true, 0, 0, 20)],
  ];
  const man = v => `${v >= 0 ? '+' : '−'}${Math.abs(v / 1e4).toFixed(1)}만원`;
  // 11/23 사용자: 옛 방식 종목은 '성적 가장 좋았던 전략' 기준으로 카드에 표시 (진입 규칙 없이 모두 산 걸로) — 지금 전략 + 예전에 쓰던 전략 중 합계 1등
  OLD_SEL = null; let oldLine = '';
  if (PO.length) {
    const OST = [...ST,
      ['다음날 +10% · 아니면 종가', '', p => run(p, p.base * 1.1, true, 0, 0, 1)], ['반 +5% · 반 +10%', '', p => run(p, p.base * 1.1, true, p.base * 1.05, 0, 10)],
      ['+10% 익절 · 이틀까지', '', p => run(p, p.base * 1.1, true, 0, 0, 2)], ['반 +10% · 반 고점 −5%', '', p => run(p, 0, true, p.base * 1.1, .05, 10)],
      ['다음날 9:30 매도', '', (p, i) => at930(p, i)]];
    const best = OST.map(([nm, , f]) => { const rs = PO.map(p => ({ p, ...f(p) })); return { nm, rs, g: rs.reduce((a, x) => a + 1e6 * x.r / 100, 0) }; }).sort((a, b) => b.g - a.g)[0];
    OLD_SEL = {}; best.rs.forEach(y => { OLD_SEL[y.p.day + y.p.code] = y; });
    const ndo = new Set(PO.map(p => p.day)).size || 1;
    oldLine = `<div class="sc">옛 방식 ${PO.length}종목(11/20까지)은 통계에 넣지 않고, 카드엔 진입 뒤 최고점(+n.n% 최고점)만 표시 · 참고로 가장 나았던 전략은 '${esc(best.nm.replace(/^추천: /, ''))}' 하루 평균 <b class="${cls(best.g)}">${man(best.g / ndo)}</b></div>`;
  }
  if (!P.length) { el.innerHTML = `<div class="pa"><div class="sh">전략별 비교 <small>새 선정 방식(11/23 선정분)부터 집계</small></div><div class="scd">새 방식 종목의 진입 뒤 시세가 아직 없어요. 다음 거래일 장이 열리면 여기부터 쌓여요.</div>${oldLine}</div>`; STRAT_SEL = null; pmTags(); return; }
  // 11/12 사용자: 누적 합계는 날이 쌓일수록 커지기만 해서 → 선정일 하루(3종목 × 100만원) 평균 수익으로. 전략은 수익 높은 순
  let n, R, mx, tot, nd;
  // 통계는 항상 전 종목 (NHN 빼기는 전략 고를 때만 썼음, 11/12 사용자)
  // 최고 종목(진입 뒤 최고점이 가장 높은 종목, 지금 NHN): 막대 말풍선에 '빼면 얼마'만 보여줌. 순서·숫자는 전 종목 (11/12 사용자)
  const top = P.length > 2 ? P.reduce((a, b) => ((b.max_up || 0) > (a.max_up || 0) ? b : a)) : null;
  const GAP = P.map(p => { const se = stopExit(p); return !!(se && se.gap); });
  const calc = () => { const idx = P.map((p, i) => i); n = idx.length; tot = n * 1e6;
    nd = new Set(idx.map(i => P[i].day)).size || 1;
    R = ST.map(([nm, rule, f]) => { const rs = idx.map(i => ({ p: P[i], ...(isWeak(P[i]) ? SKIP : f(P[i], i)) }));   /* 11/23: 약세장 미진입은 모든 전략에서 0원(통계 제외) */   /* 11/17 사용자: 갭하락 미진입은 통계에 0% */ const g =rs.reduce((a, x) => a + 1e6 * x.r / 100, 0);
      const dm = {}; rs.forEach(x => { const d = dm[x.p.day] || (dm[x.p.day] = { d: x.p.day, g: 0, k: 0 }); d.g += 1e6 * x.r / 100; d.k++; });
      const days = Object.values(dm).sort((a, b) => a.d < b.d ? -1 : 1);
      const gx = rs.reduce((a, x) => a + (x.p === top ? 0 : 1e6 * x.r / 100), 0);
      return { nm, rule, rs, g, gx, da: g / nd, days, wd: days.filter(d => d.g > 0).length, win: rs.filter(x => x.r > 0).length, nb: rs.filter(x => !NOENT(x.w)).length }; })
      .sort((a, b) => b.g - a.g);   // 항상 화면 숫자(하루 평균) 큰 순 (11/12 사용자)
    mx = Math.max(...R.map(x => Math.abs(x.da)), 1); };
  calc();
  let sel = '추천: +10% 넘으면 +5% 확보'; try { const s0 = localStorage.getItem('sjStrat'); if (s0 && ST.some(x => x[0] === s0)) sel = s0; } catch (e) { }
  const m1 = v => `${v >= 0 ? '+' : '−'}${Math.abs(v / 1e4).toFixed(1)}`;
  const A = () => { const x = R.find(y => y.nm === sel) || R[0], dd = x.days.slice(-8);
    return `<div class="sh">매일 3종목 × 100만원씩 샀다면 <small>선정일 ${nd}일 · ${n}종목 · 지금까지</small></div>`
      + `<div class="sa"><span class="sx">하루 평균</span><b class="big ${cls(x.g)}">${man(x.da)}</b><b class="${cls(x.g)}">(${pct(x.g / tot * 100, 1)})</b><span class="sx">100만원당 ${man(x.g / n)} · 이긴 종목 ${x.win}/${x.nb}${x.nb < n ? ` (산 종목 · 미진입 ${n - x.nb})` : ''}</span></div>`
      + `<div class="sdy">${x.days.length > dd.length ? '<span class="sx">최근 8일</span>' : ''}${dd.map(d => `<span title="${md(d.d)} 고른 ${d.k}종목 합계">${md(d.d)} <b class="${cls(d.g)}">${m1(d.g)}</b></span>`).join('')}<span class="wd">이긴 날 ${x.wd}/${x.days.length}</span></div>`
      + `<div class="sbt">${R.map(y => `<button type="button" data-j="${esc(y.nm)}" class="${y.nm === x.nm ? 'on' : ''}">${y.nm}</button>`).join('')}</div>`
      + `<div class="scd"><b>조건</b> 선정일 종가(당일 시간외)에 삼 · 미진입(약세장 & 반등 신호 없음)은 안 삼 · ${x.rule} · 수수료·세금 제외</div>`
      + `<div class="sst">${x.rs.filter(y => !NOENT(y.w)).map(y => `<span class="${cls(y.r)}" title="${esc(y.w)}">${esc(y.p.name)} ${pct(y.r, 1)}${y.w === '보유 중' ? '' : ` <small>${y.w}</small>`}</span>`).join('')}</div>`; };
  const B = () => { const cur = (R.find(y => y.nm === sel) || R[0]).nm;
    return `<div class="sh">전략별 하루 평균 <small>선정일 하루(3종목)당 · 수익 높은 순 · 누르면 왼쪽에 자세히</small></div>`
    + R.map(x => `<div class="sr${x.nm === cur ? ' on' : ''}" data-j="${esc(x.nm)}" tabindex="0""><span class="sn">${x.nm}</span><span class="sb"><i class="${x.g >= 0 ? 'u' : 'd'}" style="width:${(Math.abs(x.da) / mx * 100).toFixed(1)}%"></i></span>`
      + `<span class="sv ${cls(x.g)}"><b>${man(x.da)}</b> <small>(${pct(x.g / tot * 100, 1)})</small></span></div>`).join('')
    + `<div class="sc">하루 평균 = 고른 날마다 3종목 손익을 더한 뒤 날 수로 나눔 · % = 100만원당 평균 · 손절 = 장중에 추천 손절선 닿으면 그 가격(시가가 이미 아래면 시가, 모든 전략) · 익절 = 장중에 닿은 가격(시가가 이미 넘었으면 시가) · 같은 날 둘 다 닿으면 30분봉으로 먼저 닿은 쪽 · 모든 전략 공통: 선정일 종가(당일)에 삼, 미진입(약세장이고 반등 신호 없음)은 안 삼(0원·목록 제외), 반등 매매는 진입 · 시가가 손절선 아래로 시작하면 시가에 손절 · 고점 −N% = 장중 최고가에서 N% 내려온 가격에 팖</div>` + oldLine; };
  const draw = () => { el.innerHTML = `<div class="pa">${A()}</div><div class="pb">${B()}</div>`;
    const x = R.find(y => y.nm === sel) || R[0]; STRAT_SEL = {}; x.rs.forEach(y => { STRAT_SEL[y.p.day + y.p.code] = y; }); pmTags(); };
  // 막대 말풍선 (11/12 사용자 A안 라이트): 기다림 없이 바로 · 숫자 3칸 + 종목별 0 기준 미니 막대
  let tip = document.querySelector('.stip');
  if (!tip) { tip = document.createElement('div'); tip.className = 'stip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
  const tipHTML = x => {
    const rs = x.rs.filter(y => !NOENT(y.w)).sort((a, b) => b.r - a.r), lo = Math.min(0, ...rs.map(y => y.r)), hi = Math.max(0, ...rs.map(y => y.r)), sp = (hi - lo) || 1;
    const P0 = v => (v - lo) / sp * 100, z = P0(0);
    return `<div class="st-h">${esc(x.nm)}</div><div class="st-r">${esc(x.rule)}</div>`
      + `<div class="st-k"><span>하루 평균 <b class="${cls(x.g)}">${man(x.da)}</b></span><span>이긴 종목 <b>${x.win}/${x.nb}</b>${x.nb < n ? ` <small>(산 종목)</small>` : ''}</span>${top ? `<span>${esc(top.name)} 빼면 <b class="${cls(x.gx)}">${man(x.gx / nd)}</b></span>` : ''}</div>`
      + rs.map(y => { const a = Math.min(P0(y.r), z), w = Math.abs(P0(y.r) - z);
        return `<div class="st-row"><span class="st-n">${esc(y.p.name)}</span><span class="st-t" style="--z:${z.toFixed(1)}%"><i class="${y.r >= 0 ? 'u' : 'd'}" style="left:${a.toFixed(1)}%;width:${Math.max(w, .6).toFixed(1)}%"></i></span><span class="st-v ${cls(y.r)}">${pct(y.r, 1)}</span><span class="st-w">${esc(y.w)}</span></div>`; }).join('') + (rs.length ? '' : '<div class="st-r">산 종목 없음</div>');
  };
  const tipShow = row => { const x = R.find(y => y.nm === row.dataset.j); if (!x) return;
    tip.innerHTML = tipHTML(x); tip.style.display = 'block';
    const r = row.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    let left = Math.min(Math.max(8, r.left + 150), innerWidth - w - 8), top0 = r.bottom + 6;
    if (top0 + h > innerHeight - 8) top0 = Math.max(8, r.top - h - 6);
    tip.style.left = left + 'px'; tip.style.top = top0 + 'px'; };
  const tipHide = () => { tip.style.display = 'none'; };
  el.onmouseover = e => { const row = e.target.closest('.sr'); if (row) tipShow(row); };
  el.onmouseout = e => { const row = e.target.closest('.sr'); if (row && !row.contains(e.relatedTarget)) tipHide(); };
  el.onfocusin = e => { const row = e.target.closest('.sr'); if (row) tipShow(row); };
  el.onfocusout = tipHide;
  if (!window._stipScroll) { window._stipScroll = 1; addEventListener('scroll', () => { const t = document.querySelector('.stip'); if (t) t.style.display = 'none'; }, { passive: true }); }
  el.onclick = e => {
    const t = e.target.closest('[data-j]'); if (!t) return; sel = t.dataset.j; try { localStorage.setItem('sjStrat', sel); } catch (er) { } draw(); };
  draw();
}
// 성과 칸 미니 차트: 진입 뒤 경로 (30분봉 있으면 30분봉, 없으면 일봉 종가) + 진입가·손절선·최고점
// 11/23 사용자: 옛 방식 종목 미니 차트는 최고점을 찍은 날까지만 (그 날의 나머지 봉까지)
function cutAtPeak(P) {
  if (!P || !P.pts.length) return P;
  let k = 0; P.pts.forEach((q, i) => { if (q.h > P.pts[k].h) k = i; });
  let e = k; while (e + 1 < P.pts.length && P.pts[e + 1].d === P.pts[k].d) e++;
  return { ...P, pts: P.pts.slice(0, e + 1), cut: true };
}
async function perfPath(p) {
  const end = Date.UTC(+p.day.slice(0, 4), +p.day.slice(4, 6) - 1, +p.day.slice(6, 8), 23) / 1000;
  const m = await minRows(p.code, '30');
  const lb30 = t => { const d = new Date(t * 1000); return `${d.getUTCMonth() + 1}/${d.getUTCDate()} ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`; };   // 30분봉 시각 = 한국 시각(UTC처럼 저장)
  if (m) { const b = m.filter(x => x.t > end); if (b.length) return { src: '30분봉', pts: b.map(x => ({ d: new Date(x.t * 1000).getUTCDate(), lb: lb30(x.t), c: x.c, h: x.h, l: x.l })) }; }
  const pts = (p.path || []).map(([d, o, h, l, c]) => ({ d: d, lb: md(d), c, h, l }));
  const lv = LIVE && LIVE.prices && LIVE.prices[p.code], last = pts.length ? pts[pts.length - 1].d : p.day;
  if (lv && LIVE.date && LIVE.date.replace(/-/g, '') > last) pts.push({ d: LIVE.date, lb: `${md(LIVE.date.replace(/-/g, ''))} 지금`, c: lv.p, h: lv.h, l: lv.l });
  return pts.length ? { src: '일봉', pts } : null;
}
// 11/23 사용자: 미니 차트에 마우스 올리면 그 지점 날짜(30분봉은 시각까지)와 진입가 대비 % — 세로 안내선
const MINI = {};
(() => { let tp = null;
  const hide = () => { if (tp) tp.style.display = 'none'; document.querySelectorAll('.ms-hv').forEach(l => l.style.display = 'none'); };
  document.addEventListener('mousemove', e => {
    const sv = e.target.closest && e.target.closest('.pm-c svg'); if (!sv) { if (tp && tp.style.display === 'block') hide(); return; }
    const c = sv.closest('.pm-c'), M = c && MINI[c.dataset.k]; if (!M) return;
    const r = sv.getBoundingClientRect(), vx = (e.clientX - r.left) / r.width * 240;
    let i = 0; M.xs.forEach((x, j) => { if (Math.abs(x - vx) < Math.abs(M.xs[i] - vx)) i = j; });
    const ln = sv.querySelector('.ms-hv'); if (ln) { ln.setAttribute('x1', M.xs[i]); ln.setAttribute('x2', M.xs[i]); ln.style.display = ''; }
    if (!tp) { tp = document.createElement('div'); tp.className = 'mtip mstip'; document.body.appendChild(tp); }
    tp.innerHTML = `<b>${esc(M.lb[i])}</b> · 종가 <span class="${cls(M.v[i])}">${pct(M.v[i], 1)}</span>${i && M.hv[i] != null ? ` <small>고가 ${pct(M.hv[i], 1)}</small>` : ''}`;
    tp.style.display = 'block'; tp.style.left = Math.min(e.clientX + 12, innerWidth - tp.offsetWidth - 8) + 'px'; tp.style.top = (e.clientY - 34) + 'px';
  });
  addEventListener('scroll', hide, { passive: true });
})();
function miniSVG(p, P) {
  const W = 240, H = 100, R = 44, b = p.base, r = v => (v / b - 1) * 100;
  const cs = [0, ...P.pts.map(x => r(x.c))], hs = P.pts.map(x => r(x.h)), st = p.stop ? r(effStop(p)) : null;
  const lo = Math.min(...cs, ...P.pts.map(x => r(x.l)), st ?? 0) - 1, hi0 = Math.max(...hs, 0), hi = hi0 + Math.max(2.5, (hi0 - lo) * .22);
  const y = v => (H - 5 - (v - lo) / (hi - lo) * (H - 12)).toFixed(1), n = cs.length - 1, x = i => (3 + i * (W - R - 6) / Math.max(n, 1)).toFixed(1);
  let g = '';
  const now = cs[n], up = now >= 0, gid = `pmg${p.code}${p.day}`, pts = cs.map((v, i) => x(i) + ',' + y(v)).join(' ');
  g += `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${up ? UP : DN}" stop-opacity=".06"/><stop offset="1" stop-color="${up ? UP : DN}" stop-opacity="0"/></linearGradient></defs>`;
  g += `<polygon points="${x(0)},${H} ${pts} ${x(n)},${H}" fill="url(#${gid})" stroke="none"/>`;      // 선 아래 옅은 그라데이션
  if (P.src === '30분봉') P.pts.forEach((q, i) => { if (i && q.d !== P.pts[i - 1].d) g += `<line x1="${x(i + .5)}" x2="${x(i + .5)}" y1="0" y2="${H}" class="ms-d"/>`; });
  g += `<line x1="0" x2="${W - R}" y1="${y(0)}" y2="${y(0)}" class="ms-0"/>`;
  if (st != null && st > lo) g += `<line x1="0" x2="${W - R}" y1="${y(st)}" y2="${y(st)}" class="ms-st"/>`;
  g += `<polyline points="${pts}" class="ms-l ${up ? 'u' : 'd'}"/>`;
  const mx = Math.max(...hs), k = hs.indexOf(mx);
  if (mx > 0) { const X = +x(k + 1), lab = pct(mx, 1); const an = X < 34 ? 'start' : X > W - R - 34 ? 'end' : 'middle'; g += `<circle cx="${X}" cy="${y(mx)}" r="3.5" class="ms-pk"/><text x="${an === 'start' ? X - 3 : an === 'end' ? X + 3 : X}" y="${+y(mx) - 7}" text-anchor="${an}" class="ms-pt">최고 ${lab}</text>`; }
  g += `<circle cx="${x(n)}" cy="${y(now)}" r="3" class="ms-e ${up ? 'u' : 'd'}"/><text x="${+x(n) + 6}" y="${+y(now) + 4}" class="ms-nt ${up ? 'u' : 'd'}">${pct(now, 1)}</text>`;
  g += `<line class="ms-hv" x1="0" x2="0" y1="0" y2="${H}" style="display:none"/>`;   // 11/23 사용자: 호버 안내선
  MINI[p.day + p.code] = { W, xs: cs.map((v, i) => +x(i)), v: cs, lb: [`${md(p.day)} 진입(종가)`, ...P.pts.map(q => q.lb || '')], hv: [0, ...hs] };
  return { svg: `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(p.name)} 진입 뒤 경로">${g}</svg>`, now, mx };
}
// 최고 상승 사다리 칩: +5·+10·+20·+30 네 칸을 같은 폭으로, 칸 안에서도 비율대로 이어서 칠함 (11/11 사용자)
const ladPos = v => v <= 0 ? 0 : v <= 5 ? v / 5 * 25 : v <= 10 ? 25 + (v - 5) / 5 * 25 : v <= 20 ? 50 + (v - 10) / 10 * 25 : v <= 30 ? 75 + (v - 20) / 10 * 25 : 100;
function ladder(mx) {
  const w = ladPos(mx);
  return `<span class="lad" title="진입 뒤 최고 ${pct(mx, 1)}"><span class="lf" style="width:${w.toFixed(1)}%;background-size:${(10000 / Math.max(w, .1)).toFixed(1)}% 100%"></span>`
    + ['+5', '+10', '+20', '+30'].map((t, j) => `<i class="${w >= (j + 1) * 25 - 7 ? 'on' : ''}">${t}</i>`).join('') + `</span><b class="lv ${cls(mx)}">${pct(mx, 1)}</b>`;
}
// 11/13 사용자: 카드 테두리 단계 = 지금 수익 기준. 빨강 +5·+10·+20·+30, 파랑 0~−2·−2~−4·−4 이하, 손절 이탈은 가장 진한 파랑
const pmTier = (p, now) => p.method !== 'tv2' ? 'oh' : noEntry(p) ? 'ne' : stopExit(p) ? 'b4' : now == null ? '' : now >= 30 ? 'r4' : now >= 20 ? 'r3' : now >= 10 ? 'r2' : now >= 5 ? 'r1' : now <= -4 ? 'b3' : now <= -2 ? 'b2' : now < 0 ? 'b1' : '';
let PMQ = 0;
let OLD_OPEN = false;
async function perfMini() {
  const el = $('#perfMini'); if (!el) return; const P = INDEX.perf || [], q = ++PMQ;
  if (!P.length) { el.innerHTML = ''; return; }
  const cards = await Promise.all(P.map(async p => {
    const path = p.method === 'tv2' ? await perfPath(p) : cutAtPeak(await perfPath(p));
    PMP[p.day + p.code] = p; const st = pmTag(p);
    const head = `<div class="pm-h">${logo(p.code, p.name, 18)}<b>${p.star ? '<span class="pm-star" title="★ 신고가 강세: 52주 최고가 근처에서 강하게 출발한 종목">★</span>' : ''}${esc(p.name)}</b>${NEWM(p) ? '' : '<span class="pm-old" title="11/20까지 예전 점수 방식으로 고른 종목 · 통계 제외">옛 방식</span>'}<span class="pm-s" title="진입가">${md(p.day)} · ${fmt(p.base)}</span></div>`;
    if (!path) return `<a class="pm-c ${pmTier(p, null)}" data-k="${p.day}${p.code}" href="#${p.day}">${head}<div class="pm-none">아직 진입 뒤 시세 없음</div><div class="pm-f">${st}</div></a>`;
    const S = miniSVG(p, path), days = new Set(path.pts.map(x => x.d)).size;
    return `<a class="pm-c ${pmTier(p, S.now)}" data-k="${p.day}${p.code}" href="#${p.day}" title="${esc(p.name)} · ${path.src} 기준 · 남색 선 = 진입가, 파란 점선 = 손절 ${fmt(effStop(p))}">${head}${S.svg}<div class="pm-f">${st}${ladder(S.mx)}<span class="pm-s">${days}일</span></div></a>`;
  }));
  if (q !== PMQ) return;
  // 11/23 사용자: 새 종목만 바로 보이게, 옛 방식 종목은 접어서 아래로 (펼친 상태는 다시 그려도 유지)
  const nw = cards.filter((c, i) => NEWM(P[i])), od = cards.filter((c, i) => !NEWM(P[i]));
  el.innerHTML = (nw.length ? nw.join('') : '<div class="pm-empty">새 방식 종목은 11/23 선정분부터 여기에 쌓여요</div>')
    + (od.length ? `<details class="pm-olds"${OLD_OPEN ? ' open' : ''}><summary>옛 방식 종목 ${od.length}개 보기 <small>11/20까지 점수 방식으로 고른 종목 · 통계 제외 · 진입 뒤 최고점 표시</small></summary><div class="pmini">${od.join('')}</div></details>` : '');
  const dt = el.querySelector('.pm-olds'); if (dt) dt.addEventListener('toggle', () => { OLD_OPEN = dt.open; });
}
function renderArchive(day) {
  $('#archList').innerHTML = INDEX.days.map(d => `<a href="#${d.day}" class="${d.day === day ? 'cur' : ''}"><span class="d">${dname(d.day)} 마감</span>${d.stocks.map(s => { const pf = pfOf(d.day, s.code), x = pf ? retNow(s.code, d.day, pf.base) : null;
    return `<span class="as">${logo(s.code, s.name, 15)}${esc(s.name)} <span class="${x ? cls(x.r) : ''}">${x ? pct(x.r) : '-'}</span></span>`; }).join('')}</a>`).join('');   // 11/13 사용자: 종목마다 한 줄, '진입 후 지금 등락' 문구 뺌
}

init();
