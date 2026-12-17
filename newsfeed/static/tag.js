/* 뉴보대 카드뉴스 메이커 - 분야 날짜 표식 (2026-12-17)
 *
 * 게시물 첫 장 왼쪽 위에 「정치 12.16」 같은 표식을 그린다. 인스타 프로필 격자에는 여러 장
 * 게시물의 첫 장만 보이므로, 격자만 보고도 분야와 날짜가 읽히게 하는 것이 목적이다.
 *
 * 왜 app.js 보다 먼저 싣나: app.js 의 defaults() 가 처음 불릴 때 TAG.defaults() 가 있어야
 * 옛 상태(localStorage)에도 표식 칸이 생긴다. 반대로 S·render·boxes 는 app.js 의 최상위
 * let/const 라 이 파일에서는 **부를 때** 이름으로 닿는다(stickers.js 와 같은 방식).
 *
 * 자리 기준(예시 페이지에서 정함):
 *   - 왼쪽 60 px: 프로필 격자는 4:5 카드를 3:4 로 잘라 좌우 33.75 px 씩 사라진다.
 *   - 위 96 px: 정기 뉴스 카드 맨 위 68 px 짙은 띠와 겹치지 않는다.
 *   - 오른쪽 위는 비운다: 인스타가 여러 장 게시물 아이콘을 겹쳐 그리는 자리다.
 *   - 사진은 건드리지 않는다(흐림·어둡게 없음, 단색 바탕만). 사진 필터 원칙과 같다.
 */
(function (global) {
  'use strict';

  const W = 1080;
  /* 분야 색. 모두 흰 글자와 명암비 4.5 이상(예시 페이지에서 계산해 확인). */
  const CATS = {
    politics: { name: '정치', color: '#5B3FD9' },
    economy:  { name: '경제', color: '#0F7B4F' },
    society:  { name: '사회', color: '#C2410C' },
    world:    { name: '국제', color: '#0E7490' },
    tech:     { name: 'IT 과학', color: '#1F5FD1' },
    culture:  { name: '문화', color: '#A3246B' },
    campus:   { name: '대학', color: '#04286E' },
    mixed:    { name: '종합', color: '#3F4656' }
  };
  const ORDER = ['politics', 'economy', 'society', 'world', 'tech', 'culture', 'campus', 'mixed'];
  /* 네이버 뉴스 분류 번호(기사 HTML 의 sectionId, 주소의 sid) */
  const SECTION = { '100': 'politics', '101': 'economy', '102': 'society', '103': 'culture', '104': 'world', '105': 'tech' };

  /* 네이버가 아닌 기사는 제목과 본문 앞부분의 낱말로 추정한다. 틀리면 사람이 고른다. */
  const WORDS = {
    politics: ['국회', '대통령', '여당', '야당', '국민의힘', '민주당', '의원', '탄핵', '총리', '장관', '정당', '선거', '청와대', '대통령실', '국정', '법안', '헌재', '대법원장'],
    economy: ['경제', '금리', '주가', '코스피', '환율', '부동산', '집값', '대출', '은행', '기업', '수출', '물가', '증시', '투자', '반도체', '매출', '실적', '세금'],
    society: ['경찰', '검찰', '사건', '사고', '재판', '학교', '교육', '학생', '피해자', '가해자', '병원', '노조', '화재', '수사', '판결', '복지'],
    world: ['미국', '중국', '일본', '북한', '러시아', '우크라이나', '트럼프', '시진핑', '유럽', '외교', '정상회담', '이스라엘', '유엔', '김정은'],
    tech: ['AI', '인공지능', '과학', '우주', '로켓', '발사체', '연구', '스마트폰', '반도체 기술', '플랫폼', '앱', '데이터', '로봇'],
    culture: ['영화', '드라마', '음악', '공연', '전시', '문화', '예술', '방송', '배우', '가수', '여행', '축제'],
    campus: ['대학', '대학생', '총장', '등록금', '학과', '캠퍼스', '시국선언', '수능', '입시']
  };

  function defaults() {
    return { on: true, style: 'split', size: 58, x: 60, y: 96, center: false, cat: '', manual: false, date: '', dfmt: 'dot' };
  }

  function sidFromUrl(url) {
    const m = String(url || '').match(/[?&]sid1?=(\d{3})/);
    return m ? SECTION[m[1]] || '' : '';
  }
  function guess(text) {
    const t = String(text || '');
    let best = '', top = 0;
    Object.keys(WORDS).forEach(k => {
      const n = WORDS[k].reduce((a, w) => a + (t.split(w).length - 1), 0);
      if (n > top) { top = n; best = k; }
    });
    return top >= 2 ? best : '';
  }
  /** 기사 정보로 분야를 정한다. 사람이 고른 분야(manual)는 건드리지 않는다. */
  function fromArticle(T, a) {
    if (!T || T.manual) return T;
    a = a || {};
    T.cat = SECTION[String(a.section || a.section_id || '')]
      || sidFromUrl(a.url)
      || guess((a.title || '') + ' ' + (a.title || '') + ' ' + String(a.body || '').slice(0, 1200));
    return T;
  }
  /** 여러 기사가 든 표지는 가장 많이 나온 분야, 없으면 종합 */
  function majority(list) {
    const n = {};
    (list || []).forEach(a => { const k = SECTION[String(a.section_id || a.section || '')]; if (k) n[k] = (n[k] || 0) + 1; });
    const top = Object.entries(n).sort((x, y) => y[1] - x[1])[0];
    return top ? top[0] : 'mixed';
  }

  const DOW = ['일', '월', '화', '수', '목', '금', '토'];
  function todayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function dateText(T) {
    const iso = (T.date || todayISO()).slice(0, 10);
    const [y, m, d] = iso.split('-').map(Number);
    if (!y || !m || !d) return '';
    if (T.dfmt === 'kor') return `${m}월 ${d}일`;
    const s = `${m}.${String(d).padStart(2, '0')}`;
    return T.dfmt === 'dow' ? `${s} ${DOW[new Date(y, m - 1, d).getDay()]}` : s;
  }

  /* ── 그리기 (1080×1350 좌표) ── */
  const FONT = '"Pretendard","Malgun Gothic",sans-serif';
  function mid(ctx, font) {
    ctx.font = font;
    const m = ctx.measureText('정치12');
    return (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  }

  /** 표식을 그리고 히트테스트 상자를 돌려준다. 꺼졌거나 분야가 없으면 null. */
  function draw(ctx, st) {
    const T = st && st.tag;
    if (!T || !T.on || !CATS[T.cat]) return null;
    const s = Math.max(24, Math.min(120, +T.size || 58));
    const col = CATS[T.cat].color, cat = CATS[T.cat].name, date = dateText(T);
    const fCat = `800 ${s}px ${FONT}`, fDate = `700 ${s}px ${FONT}`;
    ctx.save();
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.letterSpacing = '0px'; ctx.filter = 'none'; ctx.globalAlpha = 1;
    ctx.font = fCat; const wc = ctx.measureText(cat).width;
    ctx.font = fDate; const wd = ctx.measureText(date).width;
    const h = Math.round(s * 1.72), pad = Math.round(s * 0.56);
    const y = Math.round(T.y);
    const place = ww => T.center ? Math.round((W - ww) / 2) : Math.round(T.x);
    let x, w, hh = h;

    if (T.style === 'solid') {                   // 한 색 알약: 분야 | 날짜
      const gap = s * 0.48; w = pad * 2 + wc + gap * 2 + wd; x = place(w);
      ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
      const by = y + h / 2 + mid(ctx, fCat);
      ctx.fillStyle = '#fff'; ctx.font = fCat; ctx.fillText(cat, x + pad, by);
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(x + pad + wc + gap - 1.5, y + h * 0.3, 3, h * 0.4);
      ctx.fillStyle = '#fff'; ctx.font = fDate; ctx.fillText(date, x + pad + wc + gap * 2, by);
    } else if (T.style === 'white') {            // 흰 알약: 색 점 + 분야 + 회색 날짜
      const r = s * 0.2, gap = s * 0.34, gap2 = s * 0.42;
      w = pad * 2 + r * 2 + gap + wc + gap2 + wd; x = place(w);
      ctx.shadowColor = 'rgba(0,0,0,.22)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 4;
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x + pad + r, y + h / 2, r, 0, Math.PI * 2); ctx.fill();
      const by = y + h / 2 + mid(ctx, fCat);
      ctx.font = fCat; ctx.fillText(cat, x + pad + r * 2 + gap, by);
      ctx.fillStyle = '#5b6170'; ctx.font = fDate; ctx.fillText(date, x + pad + r * 2 + gap + wc + gap2, by);
    } else if (T.style === 'block') {            // 위 분야 띠 + 아래 큰 날짜
      const sc = Math.round(s * 0.62), sd = Math.round(s * 1.08), p2 = Math.round(s * 0.42);
      const fc = `800 ${sc}px ${FONT}`, fd = `800 ${sd}px ${FONT}`;
      ctx.font = fc; const wc2 = ctx.measureText(cat).width;
      ctx.font = fd; const wd2 = ctx.measureText(date).width;
      w = Math.max(wc2, wd2) + p2 * 2; x = place(w);
      const h1 = Math.round(sc * 1.75), h2 = Math.round(sd * 1.5); hh = h1 + h2;
      ctx.beginPath(); ctx.roundRect(x, y, w, hh, Math.round(s * 0.22)); ctx.clip();
      ctx.fillStyle = col; ctx.fillRect(x, y, w, h1);
      ctx.fillStyle = 'rgba(17,19,26,.88)'; ctx.fillRect(x, y + h1, w, h2);
      ctx.fillStyle = '#fff';
      ctx.font = fc; ctx.fillText(cat, x + p2, y + h1 / 2 + mid(ctx, fc));
      ctx.font = fd; ctx.fillText(date, x + p2, y + h1 + h2 / 2 + mid(ctx, fd));
    } else {                                     // split (기본): 분야 색 + 짙은 날짜 칸
      const w1 = wc + pad * 2, w2 = wd + pad * 2; w = w1 + w2; x = place(w);
      ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.clip();
      ctx.fillStyle = col; ctx.fillRect(x, y, w1, h);
      ctx.fillStyle = 'rgba(17,19,26,.86)'; ctx.fillRect(x + w1, y, w2, h);
      const by = y + h / 2 + mid(ctx, fCat);
      ctx.fillStyle = '#fff'; ctx.font = fCat; ctx.fillText(cat, x + pad, by);
      ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.font = fDate; ctx.fillText(date, x + w1 + pad, by);
    }
    ctx.restore();
    return { x0: x, y0: y, x1: x + w, y1: y + hh };
  }

  /* ── 오른쪽 칸 (index.html 의 #tagBox) ── */
  let mounted = false;
  const $ = id => document.getElementById(id);
  function cur() { return (typeof S !== 'undefined' && S) ? S : null; }
  function ensure(st) { if (st && !st.tag) st.tag = defaults(); return st && st.tag; }
  function redraw() { if (typeof render === 'function') render(); }

  function sync() {
    if (!mounted) return;
    const T = ensure(cur());
    if (!T) return;
    $('tagOn').checked = !!T.on;
    $('tagCat').value = T.cat || '';
    $('tagDate').value = T.date || '';
    $('tagSize').value = T.size;
    $('tagSizeV').textContent = T.size + ' px';
    document.querySelectorAll('#tagStyle button').forEach(b => b.classList.toggle('on', b.dataset.v === (T.style || 'split')));
    document.querySelectorAll('#tagFmt button').forEach(b => b.classList.toggle('on', b.dataset.v === (T.dfmt || 'dot')));
    const note = $('tagNote');
    if (T.on && !CATS[T.cat]) {
      note.textContent = '분야를 알아내지 못했습니다. 위에서 골라야 표식이 들어갑니다.';
      note.style.color = '#f87171';
    } else {
      note.textContent = (T.date ? '' : '날짜 칸이 비어 있으면 오늘 날짜(올리는 날)를 씁니다. ')
        + (T.manual ? '분야는 직접 고른 값입니다.' : '분야는 기사에서 자동으로 골랐습니다.')
        + ' 카드 위에서 끌어 옮길 수 있습니다.';
      note.style.color = '';
    }
  }

  function mount() {
    if (mounted || !$('tagBox')) return;
    const sel = $('tagCat');
    sel.add(new Option('분야 없음 (표시 안 함)', ''));
    ORDER.forEach(k => sel.add(new Option(CATS[k].name, k)));
    mounted = true;
    const T = () => ensure(cur());
    $('tagOn').addEventListener('change', e => { T().on = e.target.checked; redraw(); sync(); });
    sel.addEventListener('change', e => { const t = T(); t.cat = e.target.value; t.manual = !!t.cat; redraw(); sync(); });
    $('tagDate').addEventListener('change', e => { T().date = e.target.value || ''; redraw(); sync(); });
    $('tagToday').addEventListener('click', () => { T().date = ''; redraw(); sync(); });
    $('tagSize').addEventListener('input', e => { T().size = +e.target.value; redraw(); sync(); });
    $('tagReset').addEventListener('click', () => {
      const t = T(); const d = defaults();
      Object.assign(t, { x: d.x, y: d.y, center: false, size: d.size }); redraw(); sync();
    });
    document.querySelectorAll('#tagStyle button').forEach(b => b.addEventListener('click', () => { T().style = b.dataset.v; redraw(); sync(); }));
    document.querySelectorAll('#tagFmt button').forEach(b => b.addEventListener('click', () => { T().dfmt = b.dataset.v; redraw(); sync(); }));
    sync();
  }

  /** 프리셋·「디자인 전 장 적용」에 실을 모양 값(분야·날짜·켜짐은 장마다 다르므로 뺀다) */
  function design(T) {
    T = T || defaults();
    return { style: T.style, size: T.size, x: T.x, y: T.y, center: T.center, dfmt: T.dfmt };
  }

  global.TAG = { CATS, ORDER, SECTION, defaults, fromArticle, majority, guess, draw, dateText, mount, sync, design };
})(window);
