/* 화면 사용법 — 왼쪽 아래 「?」 → 기능 하나씩 비추며 설명 (12/1, 라운지 예약 사이트 방식)
   ── 12/1 사용자: 설명은 아주 짧게 · 시선이 자연스럽게(위→아래, 왼→오 순서, 좌우 왔다 갔다 최소)
      · 단계는 화면 읽는 순서대로 · 설명 카드는 항상 비춘 곳 바로 아래(자리 없으면 위), 비춘 곳과 같은 쪽 끝에 맞춤
      · 이전/다음 버튼은 화면 아래 가운데 막대에 고정 (12/1 사용자: 카드 따라 움직이면 누르기 힘듦)
   ── 문구를 바꿀 때는 STEPS만 고치면 됩니다. d = 한 줄 설명, ex = 회색 예시 한 줄(없어도 됨) — 12/1 사용자: 이 B 방식 확정
   ── 각 단계: sels(비출 곳, 여러 개면 묶음) · all(같은 것 모두) · max(all일 때 앞에서 몇 개만)
      대상이 화면에 안 보이면(배치·날짜에 따라 없는 칸) 그 단계는 건너뜁니다. */
(() => {
  const STEPS = [
    { sels: ['header.top'], t: '맨 위 메뉴', d: '화면 색 · 날짜를 바꾸고, 아래 메뉴로 바로 가요.', ex: '날짜를 고르면 그날 뽑은 종목이 나와요.' },
    { sels: ['#mkt'], t: '시장 날씨', d: '오늘 시장 분위기를 날씨로 보여 줘요.', ex: '맑음 = 좋은 날 · 비 · 폭풍 = 조심하는 날' },
    { sels: ['.pfb'], t: '회원 포트폴리오 생성', d: '보유 종목을 적으면 AI가 브리핑을 만들어 줘요.', ex: '예) 삼전 30주, 하닉 10주 → 1분 뒤 이미지 완성' },
    { sels: ['#gainers'], t: '진입 후 달리는 중', d: '지난 추천 중 지금 잘 오르는 종목이에요.', ex: '누르면 그 종목으로 바로 가요.' },
    { sels: ['.rg-t', '.rg-l'], t: '오늘 할 일', d: '급락장인지, 상승 추세인지, 쉬는 날인지 알려 줘요.', ex: '바로 아래 줄이 그날 쓰는 전략이에요.' },
    { sels: ['.rg-gs'], t: '두 가지 신호', d: '점선이 기준이에요. 켜지기까지 얼마나 남았는지 보여 줘요.', ex: '켜지면 색이 들어와요. 빨강 = 하락 추세 · 초록 = 상승 추세' },
    { sels: ['.rg-cs'], t: '급락장 종목', d: '나눠 살 가격과 팔 가격이에요.', ex: '‘나눠 살 가격’에 마우스를 올리면 비중이 나와요.' },
    { sels: ['.rg-w'], t: '관심 종목', d: '돈이 몰린 종목이에요. 매수 신호는 아니에요.', ex: '누르면 그 종목 차트로 가요.' },
    { sels: ['.bbn', '.mflt'], t: '오늘 매수 판단', d: '오늘 사는 날인지, 쉬는 날인지 알려 줘요.', ex: '3/3 = 세 종목 모두 사는 날' },
    { sels: ['#summary'], t: '한눈에 보기', d: '왼쪽이 손절가, 오른쪽이 목표가, 점이 지금 위치예요.', ex: '줄을 누르면 그 종목으로 가요.' },
    { sels: ['#jump'], t: '종목 바로가기', d: '누르면 그 종목으로 이동해요.', ex: '% = 추천 뒤 지금까지 수익률' },
    { sels: ['.card .cardhead'], t: '종목 카드', d: '추천한 날 가격과 지금 가격을 비교해요.', ex: '‘거래대금 1위’ 칩을 누르면 뽑힌 이유가 나와요.' },
    { sels: ['.card .chartrow'], t: '차트', d: '지지선 · 저항선이 자동으로 그려진 차트예요.', ex: '오른쪽 목록에서 선을 끄고 켤 수 있어요.' },
    { sels: ['.card .p-why'], t: '왜 주목하나', d: '이 종목을 고른 이유예요.', ex: '줄에 마우스를 올리면 차트에 표시돼요.' },
    { sels: ['.card .p-lv'], t: '볼 가격대', d: '손절가와 목표가예요.', ex: '손절가 = 이 아래로 빠지면 정리하는 가격' },
    { sels: ['.card .p-inv'], t: '수급', d: '외국인 · 기관이 사고판 금액이에요.', ex: '빨강 = 샀다 · 파랑 = 팔았다' },
    { sels: ['.card .p-news'], t: '재료 · 관련 기사', d: '주가를 움직인 뉴스예요.', ex: '아래 칩을 누르면 기사 원문이 열려요.' },
    { sels: ['#method'], t: '선정 방식', d: '세 종목을 어떻게 골랐는지 보여 줘요.' },
    { sels: ['#perf h2', '#perfStats', '#perfStrat'], t: '지난 종목 성과', d: '지난 추천 종목의 성적표예요.', ex: '매일 100만원씩 샀다면 얼마인지도 나와요.' },
    { sels: ['#archive'], t: '아카이브', d: '지난 날짜 추천을 모두 모아 뒀어요.' },
  ];

  const css = `
.hf{position:fixed;left:22px;bottom:22px;z-index:150;width:46px;height:46px;border-radius:50%;border:0;cursor:pointer;display:flex;padding:0;
  align-items:center;justify-content:center;color:#fff;background:linear-gradient(180deg,#3B4C74,#1F2B47);
  box-shadow:0 1px 0 rgba(255,255,255,.18) inset,0 -2px 0 rgba(0,0,0,.18) inset,0 10px 22px rgba(31,43,71,.32);transition:transform .15s,filter .15s}
.hf:hover{filter:brightness(1.12);transform:translateY(-2px)}
.hf svg{width:22px;height:22px}
.hf .hf-tip{position:absolute;left:56px;top:50%;transform:translateY(-50%) translateX(-4px);white-space:nowrap;background:#1d2433;color:#fff;font:600 12px var(--font);
  padding:6px 10px;border-radius:8px;opacity:0;pointer-events:none;transition:all .15s}
.hf:hover .hf-tip{opacity:1;transform:translateY(-50%)}
@media (max-width:640px){.hf{left:14px;bottom:14px;width:42px;height:42px}.hf .hf-tip{display:none}}
@media print{.hf{display:none}}
.ht-block{position:fixed;inset:0;z-index:9600}
.ht-hole{position:fixed;z-index:9601;border-radius:10px;pointer-events:none;box-shadow:0 0 0 9999px rgba(10,16,32,.55),0 0 0 3px rgba(240,138,0,.95);
  transition:left .35s cubic-bezier(.2,.8,.2,1),top .35s cubic-bezier(.2,.8,.2,1),width .35s cubic-bezier(.2,.8,.2,1),height .35s cubic-bezier(.2,.8,.2,1)}
.ht-card,.ht-card *{font-family:var(--font);box-sizing:border-box}
.ht-card{position:fixed;z-index:9602;width:300px;max-width:calc(100vw - 24px);background:#F4F6FA;color:#1E2329;border-radius:14px;padding:13px 15px 12px;
  box-shadow:0 1px 0 rgba(255,255,255,.9) inset,0 18px 44px rgba(5,10,25,.45);transition:left .35s cubic-bezier(.2,.8,.2,1),top .35s cubic-bezier(.2,.8,.2,1)}
.ht-card::before{content:"";position:absolute;left:var(--ax,30px);width:12px;height:12px;background:#F4F6FA;transform:rotate(45deg)}
.ht-card.below::before{top:-6px}
.ht-card.above::before{bottom:-6px}
.ht-card .hd{display:flex;align-items:baseline;gap:8px}
.ht-card h5{margin:0;font-size:15.5px;font-weight:800;color:#1F2B47;letter-spacing:-.3px}
.ht-card .st{margin-left:auto;font-size:11.5px;font-weight:700;color:#C26A00}
.ht-card p{margin:5px 0 0;font-size:13.5px;color:#2F3746;line-height:1.55;word-break:keep-all}
.ht-card .ex{margin-top:3px;font-size:12px;color:#7A8394;line-height:1.5;word-break:keep-all}
.ht-hole.mv{transition:none}
.ht-card{opacity:1;transition:left .35s cubic-bezier(.2,.8,.2,1),top .35s cubic-bezier(.2,.8,.2,1),opacity .2s}
.ht-card.mv{opacity:0;transition:opacity .12s;pointer-events:none}
.ht-bar,.ht-bar *{font-family:var(--font);box-sizing:border-box}
.ht-bar{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:9603;display:flex;align-items:center;gap:8px;padding:8px 8px 8px 16px;border-radius:14px;
  background:#F4F6FA;box-shadow:0 1px 0 rgba(255,255,255,.9) inset,0 18px 40px rgba(5,10,25,.45);white-space:nowrap}
.ht-bar .x{border:0;background:none;font-size:12.5px;color:#8A93A3;cursor:pointer;margin-right:6px;padding:6px 0}
.ht-bar .pg{font-size:12.5px;font-weight:700;color:#C26A00;min-width:44px;text-align:center}
.ht-bar .pv{height:36px;padding:0 14px;border:1px solid #DCE2EA;border-radius:10px;background:transparent;color:#5b6475;font-size:13px;font-weight:600;cursor:pointer}
.ht-bar .pv:disabled{opacity:.35;cursor:default}
.ht-bar .nx{min-width:72px;height:36px;padding:0 20px;border:0;border-radius:10px;color:#fff;font-weight:600;font-size:13px;cursor:pointer;
  background:linear-gradient(180deg,#3B4C74,#1F2B47);box-shadow:0 1px 0 rgba(255,255,255,.18) inset,0 6px 14px rgba(31,43,71,.3)}
@media (max-width:640px){.ht-bar{bottom:12px}}`;
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5" stroke-width="1.6"/><path d="M9.3 9.2a2.8 2.8 0 1 1 4 2.5c-.9.5-1.3 1-1.3 1.9v.4"/><circle cx="12" cy="17" r=".6" fill="currentColor"/></svg>';

  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const fab = document.createElement('button');
  fab.type = 'button'; fab.className = 'hf'; fab.setAttribute('aria-label', '이 화면 사용법');
  fab.innerHTML = ICON + '<span class="hf-tip">이 화면 사용법</span>';
  fab.addEventListener('click', start);
  document.body.appendChild(fab);

  let steps = [], idx = 0;
  const shown = e => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden'; };
  function target(s) {
    const els = [];
    s.sels.forEach(q => {
      const vis = [...document.querySelectorAll(q)].filter(shown);
      if (s.all) els.push(...vis.slice(0, s.max || 99)); else if (vis[0]) els.push(vis[0]);
    });
    if (!els.length) return null;
    let L = 1e9, T = 1e9, R = -1e9, B = -1e9;
    els.forEach(e => { const r = e.getBoundingClientRect(); L = Math.min(L, r.left); T = Math.min(T, r.top); R = Math.max(R, r.right); B = Math.max(B, r.bottom); });
    return { left: L, top: T, right: R, bottom: B, width: R - L, height: B - T };
  }
  const headH = () => { const h = document.querySelector('header.top'); return h ? h.getBoundingClientRect().height : 0; };
  // 둘러보기 중에는 화면이 움직이지 않게 (설명 카드가 대상에서 벗어나지 않도록)
  const block = e => e.preventDefault();
  const blockKeys = e => { if ([' ', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault(); };
  function key(e) { if (e.key === 'Escape') end(); if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') go(-1); }
  function start() {
    steps = STEPS.filter(target); if (!steps.length) return;
    idx = 0;
    ['ht-block', 'ht-hole', 'ht-card', 'ht-bar'].forEach(c => { const e = document.createElement('div'); e.className = c; document.body.appendChild(e); });
    document.querySelector('.ht-block').addEventListener('click', end);
    document.addEventListener('keydown', key);
    window.addEventListener('wheel', block, { passive: false });
    window.addEventListener('touchmove', block, { passive: false });
    window.addEventListener('keydown', blockKeys, { passive: false });
    window.addEventListener('resize', place);
    show();
  }
  function go(d) { const n = idx + d; if (n < 0) return; if (n >= steps.length) { end(); return; } idx = n; show(); }
  function show() {
    const s = steps[idx], card = document.querySelector('.ht-card'), last = idx === steps.length - 1;
    card.innerHTML = `<div class="hd"><h5>${s.t}</h5><span class="st">${idx + 1} / ${steps.length}</span></div><p>${s.d}</p>${s.ex ? `<div class="ex">${s.ex}</div>` : ''}`;
    const bar = document.querySelector('.ht-bar');      // 버튼은 늘 같은 자리 (화면 아래 가운데)
    bar.innerHTML = `<button class="x" type="button">닫기</button><span class="pg">${idx + 1} / ${steps.length}</span><button class="pv" type="button" ${idx ? '' : 'disabled'}>이전</button><button class="nx" type="button">${last ? '끝' : '다음'}</button>`;
    bar.querySelector('.x').onclick = end;
    bar.querySelector('.nx').onclick = () => go(1);
    bar.querySelector('.pv').onclick = () => go(-1);
    // 대상 + 그 아래 카드가 같이 보이게 옮김: 대상 위쪽을 머리 메뉴 바로 아래 가까이
    const r = target(s); if (!r) { go(1); return; }
    const vh = window.innerHeight, top0 = headH() + 14, need = Math.min(r.height, vh * .55) + card.offsetHeight + 40 + floorGap();
    if (r.top < top0 || r.top + need > vh) {
      const y = window.scrollY + r.top - (s.sels[0] === 'header.top' ? 0 : Math.max(top0, Math.min(vh * .22, vh - need)));
      glide(Math.max(0, Math.min(y, document.documentElement.scrollHeight - vh)));
    } else place();
  }
  // 12/1 사용자: 아래로 내려갈 때 뚝 끊기지 않고 자연스럽게 — 천천히 시작해 천천히 멈추는 스크롤.
  // 움직이는 동안 비추는 테두리는 대상을 따라가고, 설명 카드는 잠깐 숨겼다가 도착하면 다시 보임
  let anim = 0;
  function glide(y) {
    const y0 = window.scrollY, dy = y - y0, id = ++anim;
    if (Math.abs(dy) < 3) { place(); return; }
    const T = Math.min(750, 320 + Math.abs(dy) * .3), t0 = performance.now();
    const hole = document.querySelector('.ht-hole'), card = document.querySelector('.ht-card');
    hole.classList.add('mv'); card.classList.add('mv');
    const f = now => {
      if (id !== anim || !steps.length) return;
      const k = Math.min(1, (now - t0) / T), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      window.scrollTo({ top: y0 + dy * e, behavior: 'instant' });
      place(true);
      if (k < 1) requestAnimationFrame(f);
      else { place(); void card.offsetWidth; hole.classList.remove('mv'); card.classList.remove('mv'); }   // 숨긴 채 제자리에 놓고 나서 보이게 (옆으로 미끄러지지 않게)
    };
    requestAnimationFrame(f);
  }
  // 아래 버튼 막대 위까지만 카드를 둠
  const floorGap = () => { const b = document.querySelector('.ht-bar'); return b ? b.offsetHeight + 34 : 10; };
  function place(holeOnly) {
    const s = steps[idx]; if (!s) return; const t = target(s); if (!t) return;
    const hole = document.querySelector('.ht-hole'), card = document.querySelector('.ht-card');
    if (!hole || !card) return;
    const pad = 6, gap = 14, vw = window.innerWidth, vh = window.innerHeight, cw = card.offsetWidth, ch = card.offsetHeight;
    const r = { ...t };
    // 카드는 늘 아래가 기본. 대상이 커서 아래 자리가 없으면 보이는 위쪽만 비추고 그 바로 아래에 카드
    // (페이지 끝이라 대상 위쪽이 화면 아래에 있을 때만 카드를 위로)
    const fl = vh - floorGap(), room = fl - ch - gap - pad;
    if (r.bottom + pad > room && r.top + 60 <= room) r.bottom = room;
    r.top = Math.max(r.top, 4); r.bottom = Math.min(r.bottom, vh - 4); r.height = r.bottom - r.top;
    Object.assign(hole.style, { left: (r.left - pad) + 'px', top: (r.top - pad) + 'px', width: (r.width + pad * 2) + 'px', height: (r.height + pad * 2) + 'px' });
    if (holeOnly) return;
    // 세로: 아래 먼저, 안 되면 위 · 가로: 대상이 화면 오른쪽이면 오른쪽 끝, 아니면 왼쪽 끝에 맞춤 (시선이 대상에서 바로 내려오게)
    let side = 'below', top = r.bottom + pad + gap;
    if (top + ch > fl) { side = 'above'; top = Math.max(8, r.top - pad - gap - ch); }
    const rightSide = (r.left + r.right) / 2 > vw * .6 && r.width < vw * .6;
    let left = rightSide ? r.right + pad - cw : r.left - pad;
    left = Math.min(vw - cw - 12, Math.max(12, left));
    card.className = 'ht-card ' + side + (card.classList.contains('mv') ? ' mv' : '');
    card.style.left = left + 'px'; card.style.top = top + 'px';
    const ax = rightSide ? Math.max(r.left, r.right - 60) + Math.min(r.width, 60) / 2 : r.left + Math.min(r.width, 60) / 2;
    card.style.setProperty('--ax', Math.min(cw - 24, Math.max(14, ax - left - 6)) + 'px');
  }
  function end() {
    document.querySelectorAll('.ht-block,.ht-hole,.ht-card,.ht-bar').forEach(e => e.remove());
    document.removeEventListener('keydown', key);
    window.removeEventListener('wheel', block); window.removeEventListener('touchmove', block);
    window.removeEventListener('keydown', blockKeys); window.removeEventListener('resize', place);
    steps = [];
  }
})();
