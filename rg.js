'use strict';
// 장세별 매매 화면 (12/28 사용자 확정: 칩 3 스위치 + 그래프 1 두 색 + 설명 1 한 줄). 자료 = days json 의 rg, 기록 = index.json 의 rb (kis/regime.py)
// app.js 보다 먼저 불러오고, 그리기는 app.js 의 도구(esc·fmt·pct·md·logo·cls·LIVE·INDEX)를 씀
const RG = (() => {
  const C2 = [{ a: '#F2808C', b: '#C81E37', v: '--rg-r' }, { a: '#6FD0A6', b: '#12875B', v: '--rg-g' }];
  const pc = (v, n = 1) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(n) + '%';
  const n0 = v => Math.round(v).toLocaleString('ko-KR');
  const won = v => (+v).toLocaleString('ko-KR');
  const isFri = d => new Date(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6)).getDay() === 5;
  const RES = { tp: '익절', sl: '손절', time: '20일 정리', gap: '안 삼', miss: '체결 안 됨', full: '자리 없음', dup: '이미 보유', hold: '보유 중', wait: '매수 대기' };
  const WHY = { gap: '다음 날 시가가 종가보다 3% 넘게 높거나 10% 넘게 낮아서 사지 않았어요', miss: '다음 날 주문 가격까지 내려오지 않았어요', full: '이미 5종목을 들고 있어서 사지 않았어요', dup: '같은 종목을 이미 들고 있어서 사지 않았어요', wait: '다음 거래일에 나눠 살 종목이에요' };
  const rb = () => (INDEX && INDEX.rb) || { reb: [], etf: [], days: {} };
  const recOf = (day, code) => rb().reb.find(x => x.day === day && x.code === code);
  const heldOn = day => rb().reb.filter(x => { const r = x.res || {}; return r.buy_d && r.buy_d <= day && !(r.end && r.end <= day); });
  const liveP = (code, after) => { const L = LIVE && LIVE.prices && LIVE.prices[code]; return L && LIVE.date && LIVE.date.replace(/-/g, '') >= after ? L.p : null; };
  const kind = g => g.panic ? 0 : g.trend ? 1 : 2;

  // 제목·할 일·한 줄 설명
  function words(D) {
    const g = D.rg, nx = isFri(D.day) ? '다음 거래일에' : '내일', n = (g.reb || []).length, held = heldOn(D.day).length, free = Math.max(0, 5 - held), x = g.kx, s = x.since;
    const etf = g.flip ? (g.trend ? `${nx} 남는 돈의 절반으로 KODEX 200도 사요.` : `상승 추세가 꺼져서 ${nx} KODEX 200을 팔아요.`) : g.trend ? '상승 추세도 켜져 있어 남는 돈의 절반은 KODEX 200에 둬요.' : '';
    if (g.panic) {
      const m = Math.min(n, free);
      return { t: '급락장이에요', a: g.err ? '종목을 아직 못 골랐어요' : !n ? '조건에 맞는 종목이 없어요' : !m ? '이미 5종목을 들고 있어 사지 않아요' : `${nx} ${m}종목을 나눠 사요`,
        s: g.err ? '다시 계산이 필요해요' : m && m < n ? `이미 ${held}종목을 들고 있어 위에서부터 ${m}종목만` : m ? '한 종목에 계좌의 20%까지' : '',
        n: '급락장 반등 매매', l: '시장이 급하게 빠질 때 같이 과하게 떨어진 종목을 사서, 짧게 튀어 오를 때 팔아요.', x: etf };
    }
    if (g.trend) return { t: '상승 추세예요', a: g.flip ? `${nx} 남는 돈의 절반을 지수에 넣어요` : '남는 돈의 절반은 지수에 둬요',
      s: s && s.ret != null ? `${md(s.buy_d)}에 샀다면 KODEX 200 ${pc(s.ret)}` : `KODEX 200 ${won(x.c)}원`, n: '추세 따라가기', l: '지수가 뚜렷하게 오를 때는 종목을 고르지 않고 지수를 그대로 들고 가요.', x: `KODEX 200이 ${won(x.off)}원 아래로 마감하면 다음 날 팔아요.` };
    const left = (g.ks.c / g.ks.line - 1) * 100;
    return { t: '오늘은 쉬어요', a: g.flip ? `${nx} KODEX 200을 팔아요` : '살 종목이 없어요', s: g.flip ? '상승 추세가 꺼졌어요' : `급락장 기준까지 코스피 ${left.toFixed(1)}% 남았어요`,
      n: '현금으로 기다리기', l: '급락도 추세도 아닌 날이에요. 기댈 신호가 없어서 사지 않아요.', x: '' };
  }

  // 켜짐·꺼짐 표시 (누르는 버튼 아님)
  const sw = (on, j) => `<span class="rg-sw ${on ? 'on c' + j : ''}"><i aria-hidden="true"></i>${on ? '켜짐' : '꺼짐'}</span>`;
  function head(g, j) {
    const on = j ? g.trend : g.panic, k = g.ks;
    const [cap, v] = j ? ['KODEX 200 · 60일선 대비', g.kx.gap] : k.by === '5' ? ['코스피 · 5일 등락', k.r5] : ['코스피 · 20일 고점 대비', k.dd];
    const tip = j ? '종가가 60일 평균보다 3% 넘게 위로 마감하면 켜지고, 3% 넘게 아래로 마감하면 꺼져요.' : '코스피가 20일 고점보다 7% 넘게 빠지거나, 5거래일 동안 4% 넘게 빠지면 켜져요.';
    return `<div class="rg-hd"><b class="tip" tabindex="0" data-tip="${esc(tip)}">${j ? '상승 추세 신호' : '급락장 신호'}</b>${sw(on, j)}<span class="cap">${cap}</span><b class="v ${on ? 'c' + j : ''}">${pc(v)}</b></div>`;
  }

  // 두 색 그래프: 평소엔 회색, 기준을 넘은 구간만 색
  function graph(D, j, W) {
    const g = D.rg, S = g.s60, p = j ? S.kx : S.ks, t = j ? S.kxl : S.ksl, H = 150, RM = 100, top = 12, bot = 14, R = W - RM, n = p.length, on = j ? g.trend : g.panic;
    const lo = Math.min(...p, ...t), hi = Math.max(...p, ...t), X = i => i * R / (n - 1), Y = v => top + (hi - v) / ((hi - lo) || 1) * (H - top - bot), u = `${D.day}${j}`;
    const P = p.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`), Q = t.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`), c = C2[j], e = j ? 0 : H, L = p[n - 1], T = t[n - 1];
    let yp = Y(L), yt = Y(T); if (Math.abs(yp - yt) < 20) { const m = (yp + yt) / 2, k = yp <= yt ? -1 : 1; yp = m + k * 10; yt = m - k * 10; }
    const cl = v => Math.min(Math.max(v, 10), H - 8), ln = 'fill="none" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"', ec = on ? `var(${c.v})` : 'var(--rg-e)';
    return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${j ? 'KODEX 200' : '코스피'} 최근 ${n}거래일, 지금 ${n0(L)}, 기준 ${n0(T)}">
      <defs><linearGradient id="rga${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--rg-l)" stop-opacity=".34"/><stop offset="1" stop-color="var(--rg-l)" stop-opacity="0"/></linearGradient>
      <linearGradient id="rgz${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${j ? c.a : c.b}" stop-opacity=".6"/><stop offset="1" stop-color="${j ? c.b : c.a}" stop-opacity=".16"/></linearGradient>
      <clipPath id="rgc${u}"><polygon points="0,${e} ${Q.join(' ')} ${R},${e}"/></clipPath></defs>
      <polygon points="0,${H} ${P.join(' ')} ${R},${H}" fill="url(#rga${u})"/><polygon points="${P.join(' ')} ${[...Q].reverse().join(' ')}" fill="url(#rgz${u})" clip-path="url(#rgc${u})"/>
      <polyline points="${Q.join(' ')}" fill="none" stroke="var(${c.v})" stroke-width="1.5" stroke-dasharray="1 5" stroke-linecap="round"/>
      <polyline points="${P.join(' ')}" ${ln} stroke="var(--rg-l)"/><g clip-path="url(#rgc${u})"><polyline points="${P.join(' ')}" ${ln} stroke="var(${c.v})"/></g>
      <circle cx="${R}" cy="${Y(L).toFixed(1)}" r="9" fill="${ec}" opacity=".2"/><circle cx="${R}" cy="${Y(L).toFixed(1)}" r="4.6" fill="${ec}" stroke="var(--panel)" stroke-width="2"/>
      <text x="${R + 15}" y="${(cl(yp) + 5).toFixed(1)}" class="now">${n0(L)}</text><text x="${R + 15}" y="${(cl(yt) + 5).toFixed(1)}" class="thr" fill="var(${c.v})">${j && on ? '켜짐' : '기준'} ${n0(T)}</text>
      <line class="hv" y1="0" y2="${H}" style="display:none"/></svg>`;
  }

  function card(D, s) {
    const x = recOf(D.day, s.code), r = (x && x.res) || {}, st = r.st, lp = st === 'hold' ? liveP(s.code, r.last_d) : null, ret = lp ? (lp / r.avg - 1) * 100 : r.ret;
    const chip = st && st !== 'wait' ? `<span class="rg-st ${ret == null ? '' : cls(ret)}"${WHY[st] ? ` title="${WHY[st]}"` : ''}>${RES[st]}${ret == null ? '' : ' ' + pc(ret)}</span>` : `<span class="dn r5">5일 ${pc(s.r5)}</span>`;
    const tip = `높은 가격부터 40% · 30% · 30%로 나눠 주문\n${s.lim.map((v, i) => `${won(v)}원 ${[40, 30, 30][i]}%`).join('\n')}`;
    return `<div class="rg-c"><div class="h">${logo(s.code, s.name, 30)}<b>${esc(s.name)}</b>${chip}</div>
      <div class="r"><span class="tip" tabindex="0" data-tip="${esc(tip)}">나눠 살 가격</span><b>${won(s.lim[2])} ~ ${won(s.lim[0])}</b></div><div class="r"><span>익절</span><b class="up">${won(s.tp)}</b></div><div class="r"><span>손절</span><b class="dn">${won(s.sl)}</b></div></div>`;
  }

  // 지금 들고 있는 급락장 종목 (최신 날짜에서만)
  function holding(D) {
    if (D.day !== INDEX.latest) return '';
    const L = rb().reb.filter(x => x.res && x.res.st === 'hold' && x.day < D.day); if (!L.length) return '';
    return `<div class="rg-hold"><span class="cap">들고 있는 종목</span>${L.map(x => { const r = x.res, lp = liveP(x.code, r.last_d) || r.last, v = (lp / r.avg - 1) * 100;
      return `<span class="it">${logo(x.code, x.name, 22)}<b>${esc(x.name)}</b><b class="${cls(v)}">${pc(v)}</b><small>익절 ${won(r.tp)} · 손절 ${won(r.sl)} · ${r.n}일째</small></span>`; }).join('')}</div>`;
  }

  function html(D) {
    const g = D.rg, i = kind(g), w = words(D), b = g.bt, n = (g.reb || []).length;
    const bt = i === 0 && b ? `<span class="bt tip" tabindex="0" data-tip="${esc(`${b.from}~${b.to} 백테스트 ${b.n}번\n이길 때 평균 ${pc(b.w)} · 질 때 평균 ${pc(b.l)}\n수수료·세금 0.25% 뺀 값`)}">백테스트 ${b.n}번 중 <b class="c0">${b.win}%</b> 수익 · 평균 <b class="c0">${pc(b.avg)}</b></span>` : '';
    return `<section class="rg k${i}"><div class="rg-t"><b class="tt">${w.t}</b><span class="aa">${esc(w.a)}</span><span class="ss">${esc(w.s)}</span></div>
      <div class="rg-l"><b>${w.n}</b><span>${esc(w.l)}${w.x ? ` <em>${esc(w.x)}</em>` : ''}</span>${bt}</div>
      <div class="rg-gs">${[0, 1].map(j => `<div>${head(g, j)}<div class="rg-g" data-j="${j}"></div></div>`).join('')}</div>
      ${n ? `<div class="rg-cs">${g.reb.map(s => card(D, s)).join('')}</div><div class="rg-nt">시가가 전날 종가보다 3% 넘게 높거나 10% 넘게 낮게 시작하면 사지 않아요. 익절은 산 다음 날부터, 길어도 20거래일 안에 정리해요. 익절·손절가는 세 가격이 모두 체결됐을 때 값이에요.</div>` : ''}
      ${holding(D)}
      <div class="rg-w"><span class="cap">관심 종목 · 매수 신호 아님</span>${D.stocks.map((s, k) => `<a href="javascript:void(0)" data-k="${k}">${logo(s.code, s.name, 21)}${esc(s.name)}</a>`).join('')}</div></section>`;
  }

  let CD = null;
  function draw(D) {
    if (D) CD = D; if (!CD || !CD.rg) return;
    document.querySelectorAll('.rg-g').forEach(el => { const W = Math.floor(el.clientWidth); if (W < 160 || el.dataset.w === CD.day + W) return; el.dataset.w = CD.day + W; el.innerHTML = graph(CD, +el.dataset.j, W); });
    document.querySelectorAll('.rg-w a').forEach(a => a.onclick = () => goTo(+a.dataset.k));
  }
  addEventListener('resize', () => draw());
  // 그래프에 마우스(손가락)를 올리면 날짜와 값
  let tp = null;
  document.addEventListener('pointermove', e => {
    const el = e.target.closest && e.target.closest('.rg-g'), sv = el && el.querySelector('svg');
    if (!sv || !CD) { if (tp && tp.style.display !== 'none') { tp.style.display = 'none'; document.querySelectorAll('.rg-g .hv').forEach(l => l.style.display = 'none'); } return; }
    const j = +el.dataset.j, S = CD.rg.s60, p = j ? S.kx : S.ks, t = j ? S.kxl : S.ksl, r = sv.getBoundingClientRect(), W = sv.viewBox.baseVal.width, R = W - 100;
    const i = Math.max(0, Math.min(p.length - 1, Math.round((e.clientX - r.left) / r.width * W / R * (p.length - 1)))), x = i * R / (p.length - 1), ln = sv.querySelector('.hv');
    ln.setAttribute('x1', x); ln.setAttribute('x2', x); ln.style.display = '';
    if (!tp) { tp = document.createElement('div'); tp.className = 'mtip'; document.body.appendChild(tp); }
    tp.innerHTML = `<b>${md(S.d[i])}</b> · ${j ? 'KODEX 200' : '코스피'} ${n0(p[i])} <small>기준 ${n0(t[i])}</small>`;
    tp.style.display = 'block'; tp.style.left = Math.max(8, Math.min(r.left + x + 12, innerWidth - tp.offsetWidth - 8)) + 'px'; tp.style.top = (r.top - 8) + 'px';
  });

  // 성과 칸 맨 위: 새 규칙 성적 (예전 기록과 섞지 않음)
  function perf() {
    const R = rb(); if (!R.start) return '';
    const done = R.reb.filter(x => x.res && ['tp', 'sl', 'time'].includes(x.res.st)), hold = R.reb.filter(x => x.res && x.res.st === 'hold'), wait = R.reb.filter(x => !x.res || x.res.st === 'wait');
    const win = done.filter(x => x.res.ret > 0).length, avg = done.length ? done.reduce((a, x) => a + x.res.ret, 0) / done.length : null, dn = Object.keys(R.days || {}).length;
    const st = [`<div class="stat">기록한 날 <b>${dn}</b>일</div>`, `<div class="stat">끝난 매매 <b>${done.length}</b>${done.length ? ` · 수익 ${win}번(${Math.round(win / done.length * 100)}%) · 평균 <b class="${cls(avg)}">${pc(avg)}</b>` : ''}</div>`,
      hold.length ? `<div class="stat">보유 중 <b>${hold.length}</b></div>` : '', wait.length ? `<div class="stat">매수 대기 <b>${wait.length}</b></div>` : ''].join('');
    const row = x => { const r = x.res || { st: 'wait' }; return `<tr><td class="l"><a href="#${x.day}">${dname(x.day)}</a></td><td class="l nmcell">${logo(x.code, x.name, 18)}<b>${esc(x.name)}</b></td><td>${r.avg ? won(r.avg) : '-'}${r.w && r.w < 1 ? ` <small>${Math.round(r.w * 100)}%만 체결</small>` : ''}</td><td>${r.px ? won(r.px) : r.last ? won(r.last) : '-'}</td><td class="${r.ret == null ? '' : cls(r.ret)}">${r.ret == null ? '-' : pc(r.ret)}</td><td class="l"${WHY[r.st] ? ` title="${WHY[r.st]}"` : ''}>${RES[r.st]}${r.end ? ' ' + md(r.end) : ''}</td></tr>`; };
    const er = x => `<tr><td class="l">${dname(x.buy_d)}</td><td class="l"><b>KODEX 200</b> <small>상승 추세</small></td><td>${won(x.buy)}</td><td>${won(x.px || x.last)}</td><td class="${cls(x.ret)}">${pc(x.ret)}</td><td class="l">${x.st === 'hold' ? '보유 중' : '추세 꺼짐 ' + md(x.end)}</td></tr>`;
    const rows = [...(R.etf || []).map(er), ...R.reb.map(row)];
    const T = L => `<div class="tblwrap"><table class="perf"><tr><th class="l">고른 날</th><th class="l">종목</th><th>산 가격(평균)</th><th>판 가격·지금</th><th>수익률</th><th class="l">상태</th></tr>${L.join('')}</table></div>`;
    return `<div class="rg-pf"><h3>새 규칙 성적 <small>${dname(R.start)}부터 새로 세요</small></h3><div class="stats">${st}</div>`
      + (rows.length ? T(rows.slice(0, 8)) + (rows.length > 8 ? `<details class="pdet"><summary>지난 매매 ${rows.length - 8}개 더 보기</summary>${T(rows.slice(8))}</details>` : '')
        : `<div class="rg-em">아직 산 종목이 없어요. 급락장이나 상승 추세 신호가 켜지면 여기부터 쌓여요.</div>`)
      + `</div><h3 class="rg-old">예전 규칙 기록 <small>11/23부터 ${md(R.start)}까지 고른 종목 · 그때 규칙 그대로 끝까지 계산 · 진입가 = 선정일 종가 · 남색 선 = 진입가 · 파란 점선 = 손절 · 빨간 점 = 최고</small></h3>`;
  }

  function method(D) {
    return `<h2>선정 방식 <small>12/28부터 새 규칙</small></h2><ol class="msteps">
      <li><b>급락장 신호</b> — 코스피가 20일 고점보다 7% 넘게 빠지거나, 5거래일 동안 4% 넘게 빠지면 켜져요.</li>
      <li><b>급락장 종목</b> — 5거래일 동안 15% 넘게 빠지고 RSI(14)가 30 아래인 종목 중 그날 거래대금이 큰 순서로 하루 3개까지. 20일 평균 거래대금 50억 이상, 1,000원 이상만 봐요. 거래량이 3배로 터지며 하루 8% 넘게 무너진 종목과 5거래일 안에 고른 종목은 빼요.</li>
      <li><b>사기</b> — 다음 날 종가보다 3·6·10호가 아래에 40%·30%·30%로 나눠 주문해요. 한 종목에 계좌의 20%까지, 동시에 5종목까지예요. 시가가 3% 넘게 높거나 10% 넘게 낮게 시작하면 사지 않아요.</li>
      <li><b>팔기</b> — 산 다음 날부터 평균 매수가보다 <b class="up">3%</b> 오르면 익절, <b class="dn">10%</b> 내리면 손절, 길어도 20거래일 안에 정리해요.</li>
      <li><b>상승 추세 신호</b> — KODEX 200이 60일 평균보다 3% 넘게 위로 마감하면 켜지고, 3% 넘게 아래로 마감하면 꺼져요. 켜져 있는 동안 남는 돈의 절반을 KODEX 200에 두고, 꺼지면 다음 날 팔아요.</li>
      <li><b>관심 종목</b> — 그날 돈이 몰린 종목이에요(주도주 2 + 중형 주도주 1). 흐름만 지켜보고, <b>매수 신호가 아니에요.</b></li></ol>
      <div class="mwhy">2024.7~2026.12 전 종목 백테스트: 급락장 매매 159번 중 <b class="up">83%</b> 수익, 1회 평균 <b class="up">+2.1%</b>(이길 때 +4.6%, 질 때 −10.3%). 상승 추세까지 더한 계좌는 <b class="up">+152%</b>, 가장 많이 내려갔을 때 <b class="dn">−13%</b>였어요. 같은 기간 예전 규칙은 +39%에 −31%, 코스피는 +79%에 −48%예요.</div>`;
  }
  return { html, draw, perf, method, words, kind };
})();
