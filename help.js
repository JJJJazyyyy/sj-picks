/* 화면 사용법 — 왼쪽 아래 「?」 → 기능 하나씩 비추며 설명 (12/1, 라운지 예약 사이트 방식)
   ── 문구를 바꿀 때는 STEPS만 고치면 됩니다.
   ── 각 단계: sels(비출 곳, 여러 개면 묶음) · all(같은 것 모두) · max(all일 때 앞에서 몇 개만)
      대상이 화면에 안 보이면(배치·날짜에 따라 없는 칸) 그 단계는 건너뜁니다. */
(() => {
  const STEPS = [
    { sels: ['#daySel'], t: '날짜 고르기',
      d: '날짜를 고르면 그날 장 마감 기준으로 뽑은 종목 3개를 볼 수 있어요. 맨 위가 가장 최근이에요.<br>왼쪽 위 <b>종목 Pick</b> 글자를 누르면 언제든 최신 날짜로 돌아와요.' },
    { sels: ['#modeSel', '#laySel'], t: '화면 색 · 배치',
      d: '<b>모드</b>는 화면 색(라이트·다크·소프트), <b>배치</b>는 종목 카드를 늘어놓는 방식(기본·카드·탭·3열·차트 집중)이에요.<br>고른 설정은 이 브라우저에 기억돼요.' },
    { sels: ['.navlink'], all: true, t: '바로가기',
      d: '선정 방식 · 지난 종목 성과 · 아카이브로 한 번에 내려가요.' },
    { sels: ['#mkt'], t: '시장 날씨',
      d: '코스피 야간선물 · 나스닥 선물 · 코스피 · 코스닥으로 지금 시장을 <b>맑음 · 흐림 · 비 · 폭풍</b>으로 보여 줘요.<br>장 전에는 시초가 방향, 장중에는 시장 분위기를 봐요. 숫자에 마우스를 올리면(휴대폰은 누르면) 뜻과 기준이 나와요.' },
    { sels: ['.pfb'], t: '회원 포트폴리오 생성',
      d: '보유 종목 · 평단 · 수량을 편하게 적으면 AI가 오늘 시장에 맞춘 <b>포트폴리오 브리핑 이미지</b>를 만들어 줘요.<br>휴대폰용 PNG와 인쇄용 A4 PDF로 저장할 수 있고, 보통 1분 안팎 걸려요.' },
    { sels: ['#gainers'], t: '진입 후 달리는 중',
      d: '지난 선정 종목 중 진입가(선정일 종가)보다 <b>지금 많이 오른 종목</b>이에요. 최근에 들어간 종목일수록 작게 올라도 보여요(1일차 +2.5%부터).<br>누르면 그 날짜 · 종목으로 바로 이동해요.' },
    { sels: ['.bbn', '.mflt'], t: '오늘 매수 판단',
      d: '시장 상태를 보고 <b>오늘 사는 날인지, 쉬어가는 날인지</b> 알려 줘요. 숫자(예: 3/3)는 세 종목 중 몇 개를 사는지예요.<br>그림에 마우스를 올리면 판단 근거(코스닥 · 20일 평균)가 나와요.' },
    { sels: ['#summary'], t: '한눈에 보기',
      d: '세 종목의 진입가 · 현재가 · 손절과 첫 목표까지 거리 · 손익비 · 수급을 표 하나로 비교해요. 줄을 누르면 그 종목으로 이동해요.' },
    { sels: ['#jump'], t: '종목 바로가기',
      d: '번호를 누르면 그 종목 카드로 이동해요. 오른쪽 %는 <b>진입가 대비 지금 수익률</b>이고, 손절선을 건드린 종목엔 <b>손절</b> 표시가 붙어요.' },
    { sels: ['.card .cardhead'], t: '종목 카드 머리',
      d: '<b>주도주 · 중형 주도주</b>는 종목 성격, <b>정상 매수 · 반등 매매 · 관망</b>은 진입 방식이에요(정상 매수는 길게, 반등 매매는 짧게, 관망은 안 삼). 칩에 마우스를 올리면 설명이 나와요.<br>진입가(선정일 종가) → 현재가(장중 10분마다 갱신)와 손절 · 저항까지 남은 거리도 여기서 봐요.' },
    { sels: ['.card .scchip'], t: '뽑힌 이유 펼치기',
      d: '누르면 왜 뽑혔는지 펼쳐져요. 거래대금 순위, 52주 고점과의 거리, 위 순위인데 안 뽑힌 종목과 그 이유까지 볼 수 있어요.' },
    { sels: ['.card .chartwrap'], t: '차트',
      d: '추세선 · 피보나치 · 지지/저항 같은 작도가 <b>자동으로 그려진</b> 일봉 차트예요.<br>드래그 = 좌우 이동, 휠 = 확대/축소, 오른쪽 가격축을 끌면 세로로 늘어나요.' },
    { sels: ['.card .side'], t: '작도 · 지표 목록',
      d: '항목에 마우스를 올리면 차트에서 그 선만 강조되고, 체크를 끄면 숨겨져요.<br>아래 <b>30M · 1H · 4H · 1D</b>로 분봉/일봉을, 3개월 · 6개월 · 1년으로 보는 기간을 바꿔요.' },
    { sels: ['.card .p-why'], t: '왜 주목하나',
      d: '뽑은 이유를 수급 · 저항 · 재료 같은 칩으로 정리했어요. 줄에 마우스를 올리면 차트가 그 자리로 확대돼 근거를 보여 줘요.' },
    { sels: ['.card .p-lv'], t: '볼 가격대',
      d: '저항 · 지지 · 손절 · 목표 가격과 진입가 대비 거리, 그 근거예요. 줄에 마우스를 올리면 차트에 그 가격선이 그려져요.<br>아래 줄에서 손절까지 · 첫 목표까지 거리와 <b>손익비</b>를 봐요.' },
    { sels: ['.card .p-inv'], t: '수급',
      d: '최근 며칠 외국인 · 기관 · 개인이 산 돈(억 원)이에요. <span style="color:#E5202B">빨강 = 순매수</span>, <span style="color:#1A5BD6">파랑 = 순매도</span>.<br>외국인 · 기관이 <b>같이, 여러 날 연속</b> 사면 강한 신호예요.' },
    { sels: ['.card .p-news'], t: '재료 · 관련 기사',
      d: '주가를 움직인 재료를 요약했어요. 아래 <b>원문</b> 칩을 누르면 기사 · 공시가 새 창으로 열려요.' },
    { sels: ['#method'], t: '선정 방식',
      d: '그날 세 종목을 어떤 기준 · 순서로 골랐는지, 후보 중 왜 빠졌는지 보여 줘요.' },
    { sels: ['#perf h2', '#perfStats', '#perfStrat'], t: '지난 종목 성과',
      d: '지금까지 뽑은 종목이 N거래일 뒤 평균 얼마였는지, <b>매일 3종목에 100만원씩 샀다면</b> 전략별로 얼마였는지 비교해요.' },
    { sels: ['#perfMini .pm-c'], all: true, max: 6, t: '종목별 흐름',
      d: '선정 종목마다 진입 뒤 흐름을 작은 차트로 보여 줘요. 남색 선 = 진입가, 파란 점선 = 손절, 빨간 점 = 최고.<br>누르면 그날 페이지로 이동해요.' },
    { sels: ['#archive'], t: '아카이브',
      d: '지금까지 선정한 날짜 · 종목과 진입 후 수익률이 모두 쌓여 있어요. 누르면 그날로 이동해요.' },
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
  transition:left .3s cubic-bezier(.2,.8,.2,1),top .3s cubic-bezier(.2,.8,.2,1),width .3s cubic-bezier(.2,.8,.2,1),height .3s cubic-bezier(.2,.8,.2,1)}
.ht-card,.ht-card *,.ht-bar,.ht-bar *{font-family:var(--font);box-sizing:border-box}
.ht-card{position:fixed;z-index:9602;width:340px;max-width:calc(100vw - 24px);background:#F4F6FA;color:#1E2329;border-radius:16px;padding:16px 18px 15px;
  box-shadow:0 1px 0 rgba(255,255,255,.9) inset,0 22px 50px rgba(5,10,25,.45);transition:left .3s cubic-bezier(.2,.8,.2,1),top .3s cubic-bezier(.2,.8,.2,1)}
.ht-card::before{content:"";position:absolute;left:var(--ax,40px);width:14px;height:14px;background:#F4F6FA;transform:rotate(45deg)}
.ht-card.below::before{top:-7px}
.ht-card.above::before{bottom:-7px}
.ht-card.right::before,.ht-card.left::before{display:none}
.ht-card .st{font-size:11.5px;font-weight:700;color:#C26A00;letter-spacing:.03em}
.ht-card h5{margin:3px 0 6px;font-size:17px;font-weight:800;color:#1F2B47;letter-spacing:-.3px}
.ht-card p{margin:0;font-size:13px;color:#4a5263;line-height:1.65;word-break:keep-all}
.ht-card p b{color:#1F2B47}
.ht-bar{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:9603;display:flex;align-items:center;gap:8px;padding:8px 8px 8px 16px;border-radius:14px;
  background:#F4F6FA;box-shadow:0 1px 0 rgba(255,255,255,.9) inset,0 18px 40px rgba(5,10,25,.45);white-space:nowrap}
.ht-bar .x{border:0;background:none;font-size:12.5px;color:#8A93A3;cursor:pointer;margin-right:6px;padding:6px 0}
.ht-bar .pg{font-size:12.5px;font-weight:700;color:#C26A00;min-width:44px;text-align:center}
.ht-bar .pv{height:36px;padding:0 14px;border:1px solid #DCE2EA;border-radius:10px;background:transparent;color:#5b6475;font-size:13px;font-weight:600;cursor:pointer}
.ht-bar .pv:disabled{opacity:.35;cursor:default}
.ht-bar .nx{min-width:72px;height:36px;padding:0 20px;border:0;border-radius:10px;color:#fff;font-weight:600;font-size:13px;cursor:pointer;
  background:linear-gradient(180deg,#3B4C74,#1F2B47);box-shadow:0 1px 0 rgba(255,255,255,.18) inset,0 6px 14px rgba(31,43,71,.3)}
@media (max-width:640px){.ht-bar{bottom:12px}.ht-card{padding:14px 15px 13px}.ht-card h5{font-size:16px}.ht-card p{font-size:12.5px}}`;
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
    const s = steps[idx]; let r = target(s); if (!r) { go(1); return; }
    // 대상이 화면 밖이면 한 번만 옮겨 둠 (머리 메뉴 아래 · 너무 크면 위쪽부터)
    const vh = window.innerHeight, top0 = headH() + 16;
    if (r.top < top0 || r.bottom > vh - 90) {
      const room = vh - top0 - 260;
      const y = window.scrollY + r.top - (r.height < room ? top0 + Math.max(0, (room - r.height) / 3) : top0);
      window.scrollTo({ top: Math.max(0, y), behavior: 'auto' });
    }
    const last = idx === steps.length - 1;
    document.querySelector('.ht-card').innerHTML = `<div class="st">화면 사용법 · ${idx + 1} / ${steps.length}</div><h5>${s.t}</h5><p>${s.d}</p>`;
    const bar = document.querySelector('.ht-bar');
    bar.innerHTML = `<button class="x" type="button">닫기</button><span class="pg">${idx + 1} / ${steps.length}</span><button class="pv" type="button" ${idx ? '' : 'disabled'}>이전</button><button class="nx" type="button">${last ? '끝' : '다음'}</button>`;
    bar.querySelector('.x').onclick = end;
    bar.querySelector('.nx').onclick = () => go(1);
    bar.querySelector('.pv').onclick = () => go(-1);
    place();
  }
  function place() {
    const s = steps[idx]; if (!s) return; const t = target(s); if (!t) return;
    const hole = document.querySelector('.ht-hole'), card = document.querySelector('.ht-card'), bar = document.querySelector('.ht-bar');
    if (!hole || !card) return;
    const pad = 6, vw = window.innerWidth, vh = window.innerHeight, cw = card.offsetWidth, ch = card.offsetHeight;
    const floor = vh - (bar ? bar.offsetHeight + 34 : 20);      // 아래 조작바 위까지만 씀
    const r = { ...t };
    // 너무 큰 대상(차트 카드 등)은 보이는 위쪽만 비추고, 카드가 아래에 들어갈 자리를 남김
    const narrow = vw < 700;
    if (r.bottom + 16 + ch > floor && r.top - 16 - ch < 8 && (narrow || r.right + 16 + cw > vw - 8 && r.left - 16 - cw < 8)) {
      r.bottom = Math.max(r.top + 40, floor - ch - 22); r.height = r.bottom - r.top;
    }
    r.top = Math.max(r.top, 4); r.bottom = Math.min(r.bottom, floor - 4); r.height = r.bottom - r.top;
    Object.assign(hole.style, { left: (r.left - pad) + 'px', top: (r.top - pad) + 'px', width: (r.width + pad * 2) + 'px', height: (r.height + pad * 2) + 'px' });
    // 아래 → 위 → 오른쪽 → 왼쪽 순서로 자리 찾기
    let side = 'below', left, top;
    if (r.bottom + 16 + ch <= floor) top = r.bottom + 16;
    else if (r.top - 16 - ch >= 8) { side = 'above'; top = r.top - 16 - ch; }
    else if (r.right + 16 + cw <= vw - 8) { side = 'right'; left = r.right + 16; top = Math.min(floor - ch, Math.max(8, r.top)); }
    else if (r.left - 16 - cw >= 8) { side = 'left'; left = r.left - 16 - cw; top = Math.min(floor - ch, Math.max(8, r.top)); }
    else { side = 'below'; top = Math.max(8, floor - ch); }
    if (side === 'below' || side === 'above') left = Math.min(vw - cw - 12, Math.max(12, r.left + Math.min(r.width, 200) / 2 - 44));
    card.className = 'ht-card ' + side;
    card.style.left = left + 'px'; card.style.top = top + 'px';
    card.style.setProperty('--ax', Math.min(cw - 30, Math.max(16, r.left + Math.min(r.width, 200) / 2 - left - 7)) + 'px');
  }
  function end() {
    document.querySelectorAll('.ht-block,.ht-hole,.ht-card,.ht-bar').forEach(e => e.remove());
    document.removeEventListener('keydown', key);
    window.removeEventListener('wheel', block); window.removeEventListener('touchmove', block);
    window.removeEventListener('keydown', blockKeys); window.removeEventListener('resize', place);
    steps = [];
  }
})();
