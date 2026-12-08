// Чертёж спереди (плоско) и жесты: провёл в ячейке сверху вниз — перегородка, слева направо — полка; тащишь линию — двигается;
// нажал линию — выбрана; нажал размер — правка числом. Только тонкие линии (Z06), размеры от низа и цепочкой внизу (Z21, Z07), без чёрных заливок (Z22).
import { layout, minSize, snapA, inner } from './model.js';

const NS = 'http://www.w3.org/2000/svg';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const PAD = { l: 52, r: 18, t: 18, b: 70 };
const TOL = 22;          // касание линии: ±22 пикс. (палец 44)
const START = 12;        // жест начинается после 12 пикс.
const DRAG = 10;         // тащить плиту — взяв за саму плиту (±10 пикс.)

export class Drawing {
  constructor(host, app) {
    this.host = host; this.app = app; this.sel = null; this.g = null; this.preview = null;
    this.svg = document.createElementNS(NS, 'svg'); this.svg.id = 'svg2d'; this.svg.setAttribute('role', 'img');
    this.svg.setAttribute('aria-label', 'Чертёж шкафа спереди: проведите пальцем в ячейке, чтобы поставить перегородку или полку');
    host.appendChild(this.svg);
    new ResizeObserver(() => this.render()).observe(host);
    this.svg.addEventListener('pointerdown', e => this.down(e));
    this.svg.addEventListener('pointermove', e => this.move(e));
    this.svg.addEventListener('pointerup', e => this.up(e, false));
    this.svg.addEventListener('pointercancel', e => this.up(e, true));
    this.svg.addEventListener('lostpointercapture', e => { if (this.g && this.g.id === e.pointerId) this.up(e, true); });
  }

  // ---------- геометрия ----------
  frame(m) {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    const s = Math.max(0.02, Math.min((w - PAD.l - PAD.r) / m.W, (h - PAD.t - PAD.b) / m.H));
    const ox = PAD.l + Math.max(0, (w - PAD.l - PAD.r - m.W * s) / 2), oy = PAD.t + m.H * s + Math.max(0, (h - PAD.t - PAD.b - m.H * s) / 2);
    return { w, h, s, ox, oy, X: x => ox + x * s, Y: y => oy - y * s, mx: px => (px - ox) / s, my: py => (oy - py) / s };
  }
  pt(e) { const r = this.svg.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

  // ---------- рисование ----------
  render() {
    const m = this.app.model(); if (!m) return;
    const F = this.F = this.frame(m), L = this.L = layout(this.preview ? this.preview.m : m), { X, Y, s } = F;
    this.svg.setAttribute('viewBox', `0 0 ${F.w} ${F.h}`); this.svg.setAttribute('width', F.w); this.svg.setAttribute('height', F.h);
    const out = [], sel = this.sel, pv = this.preview;
    // ячейки (выбранная — мягкая подсветка), подсказка в пустом шкафу
    for (const c of L.cells) {
      const on = sel && sel.type === 'cell' && sel.id === c.id;
      out.push(`<rect class="cell${on ? ' on' : ''}" data-cell="${c.id}" x="${X(c.x)}" y="${Y(c.y + c.h)}" width="${c.w * s}" height="${c.h * s}"/>`);
    }
    // плиты: контур тонкой линией, мягкая заливка цветом плиты
    for (const b of L.boards) {
      const on = sel && sel.type === 'line' && b.node === sel.node && b.i === sel.i;
      const hot = pv && pv.board && b.node === pv.board.node && b.i === pv.board.i;
      const warn = b.kind === 'shelf' && b.len > 1000;
      out.push(`<rect class="bd ${b.kind}${on || hot ? ' on' : ''}${warn ? ' warn' : ''}" x="${X(b.x)}" y="${Y(b.y + b.h)}" width="${Math.max(1, b.w * s)}" height="${Math.max(1, b.h * s)}"/>`);
    }
    // новая линия во время жеста
    if (pv && pv.line) out.push(this.ghost(pv.line, m));
    // размеры ячеек: высота — у своей ячейки слева (от низа вверх), ширина вложенных — у низа ячейки
    if (!pv || !pv.line) for (const c of L.cells) { if ((sel && sel.type === 'line' && !pv && c.path.some(p => p[0] === sel.node && (p[2] === sel.i || p[2] === sel.i + 1))) || (pv && pv.board && c.path.some(p => p[0] === pv.board.node && (p[2] === pv.board.i || p[2] === pv.board.i + 1)))) continue; out.push(this.cellDims(c, m)); }
    out.push(this.chain(m, L));
    if (sel && sel.type === 'line' && !pv) out.push(this.lineLabels(m, L, sel));
    if (pv && pv.board) out.push(this.lineLabels(pv.m, L, pv.board, true));
    if (!L.cells.length || (L.cells.length === 1 && !pv)) {
      const c = L.cells[0];
      if (c && c.w * s > 150 && c.h * s > 120) out.push(`<text class="tip" x="${X(c.x + c.w / 2)}" y="${Y(c.y + c.h * 0.62)}">проведите здесь</text>`
        + `<path class="tiparr" d="M${X(c.x + c.w * 0.5)} ${Y(c.y + c.h * 0.56)} v${Math.min(60, c.h * s * 0.2)} m-6 -8 l6 8 l6 -8"/>`);
    }
    this.svg.innerHTML = out.join('');
  }
  ghost(ln, m) {
    const { X, Y, s } = this.F, c = ln.cell, T = m.T;
    if (ln.dir === 'v') { const x = c.x + ln.a; return `<rect class="bd ghost" x="${X(x)}" y="${Y(c.y + c.h)}" width="${T * s}" height="${c.h * s}"/>` + this.pvLabels(ln, m); }
    const y = c.y + ln.a; return `<rect class="bd ghost" x="${X(c.x)}" y="${Y(y + T)}" width="${c.w * s}" height="${T * s}"/>` + this.pvLabels(ln, m);
  }
  pvLabels(ln, m) {
    const { X, Y } = this.F, c = ln.cell, T = m.T, b = (ln.dir === 'v' ? c.w : c.h) - ln.a - T, why = ln.why ? ` · ${ln.why}` : '';
    if (ln.dir === 'v') {
      const y = Y(c.y + c.h / 2);
      return this.tag(X(c.x + ln.a / 2), y, `${ln.a}`, null, 'pv') + this.tag(X(c.x + ln.a + T + b / 2), y, `${b}`, null, 'pv')
        + (why ? `<text class="why" x="${X(c.x + ln.a + T / 2)}" y="${Y(c.y + c.h) - 6}">перегородка${why}</text>` : '');
    }
    const x = X(c.x + c.w / 2);
    return this.tag(x, Y(c.y + ln.a / 2), `${ln.a}`, null, 'pv') + this.tag(x, Y(c.y + ln.a + T + b / 2), `${b}`, null, 'pv')
      + (why ? `<text class="why" x="${x}" y="${Y(c.y + ln.a + T) - 6}">полка${why}</text>` : '');
  }
  // подпись-кнопка размера: ref — какой размер правится (узел, номер ребёнка, кто забирает разницу)
  tag(x, y, txt, ref, cls = '') {
    const w = Math.max(44, txt.length * 8.6 + 14), h = 26, d = ref ? ` data-ref="${esc(JSON.stringify(ref))}"` : '';
    return `<g class="tag ${cls}${ref ? ' ed' : ''}"${d}><rect class="tagbg" x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="6"/>`
      + `<text x="${x}" y="${y + 5}">${esc(txt)}</text>${ref ? `<rect class="hit" x="${x - Math.max(w, 48) / 2}" y="${y - 22}" width="${Math.max(w, 48)}" height="44"/>` : ''}</g>`;
  }
  refOf(c, dir) { // ближайшее деление нужного направления над ячейкой
    for (let k = c.path.length - 1; k >= 0; k--) if (c.path[k][1] === dir) return { node: c.path[k][0], i: c.path[k][2] };
    return null;
  }
  cellDims(c, m) {
    const { X, Y, s } = this.F, wp = c.w * s, hp = c.h * s, o = [];
    if (hp >= 34 && wp >= 56) {
      const x = X(c.x) + 9, y1 = Y(c.y) - 2, y2 = Y(c.y + c.h) + 2, r = this.refOf(c, 'h');
      o.push(`<path class="dim" d="M${x} ${y1} V${y2} M${x - 4} ${y1} h8 M${x - 4} ${y2} h8"/>`);
      o.push(this.tag(x + Math.max(44, String(c.h).length * 8.6 + 14) / 2 + 4, (y1 + y2) / 2, String(c.h), r ? { ...r, ax: 'h' } : { box: 'H', inner: 1 }));
    }
    const nested = c.path.some((p, k) => p[1] === 'v' && !(k === 0 && this.app.model().root.split === 'v'));
    if (nested && wp >= 60 && hp >= 70) {
      const y = Y(c.y) - 10, x1 = X(c.x) + 2, x2 = X(c.x + c.w) - 2, r = this.refOf(c, 'v');
      o.push(`<path class="dim" d="M${x1} ${y} H${x2} M${x1} ${y - 4} v8 M${x2} ${y - 4} v8"/>`);
      o.push(this.tag((x1 + x2) / 2 + (wp > 130 ? 12 : 0), y - 16, String(c.w), r ? { ...r, ax: 'v' } : null));
    }
    return o.join('');
  }
  // внизу: цепочка чистых ширин секций и общая ширина; слева — общая высота (от пола вверх, «0» внизу)
  chain(m, L) {
    const { X, Y } = this.F, o = [], y1 = Y(0) + 26, y2 = Y(0) + 56, T = m.T;
    const cols = m.root.split === 'v' ? m.root.kids.map((k, i) => ({ x: L.nodes[k.id].x, w: k.size, ref: { node: m.root.id, i, ax: 'v' } })) : [{ x: T, w: inner(m).w, ref: { box: 'W', inner: 1 } }];
    const xs = [0, T]; cols.forEach(c => xs.push(c.x + c.w, c.x + c.w + T));
    o.push(`<path class="dim" d="M${X(0)} ${y1} H${X(m.W)} ${xs.map(x => `M${X(x)} ${y1 - 5} v10`).join(' ')}"/>`);
    for (const c of cols) if (c.w * this.F.s > 30) o.push(this.tag(X(c.x + c.w / 2), y1 - 1, String(c.w), c.ref, 'ch'));
    o.push(`<path class="dim" d="M${X(0)} ${y2} H${X(m.W)} M${X(0)} ${y2 - 5} v10 M${X(m.W)} ${y2 - 5} v10"/>`);
    o.push(this.tag(X(m.W / 2), y2 - 1, String(m.W), { box: 'W' }, 'ch'));
    o.push(`<text class="zero" x="${X(0) - 12}" y="${y2 + 5}">0</text>`);
    const x = X(0) - 30;
    o.push(`<path class="dim" d="M${x} ${Y(0)} V${Y(m.H)} M${x - 5} ${Y(0)} h10 M${x - 5} ${Y(m.H)} h10 ${m.plinth ? `M${x - 5} ${Y(m.plinth)} h10` : ''}"/>`);
    o.push(`<g class="tag ed rot" data-ref="${esc(JSON.stringify({ box: 'H' }))}" transform="translate(${x} ${Y(m.H / 2)}) rotate(-90)"><rect class="tagbg" x="-26" y="-13" width="52" height="26" rx="6"/><text x="0" y="5">${m.H}</text><rect class="hit" x="-30" y="-22" width="60" height="44"/></g>`);
    o.push(`<text class="zero" x="${x}" y="${Y(0) + 18}">0</text>`);
    return o.join('');
  }
  lineLabels(m, L, sel, live) {
    const b = L.boards.find(q => q.node === sel.node && q.i === sel.i); if (!b) return '';
    const { X, Y, s } = this.F, nd = L.nodes[sel.node], n = findIn(m.root, sel.node); if (!n || !nd) return '';
    const A = n.kids[sel.i], B = n.kids[sel.i + 1], o = [];
    if (b.kind === 'shelf') {
      const x = X(b.x + b.w / 2), yb = Y(b.y), yt = Y(b.y + b.h);
      o.push(this.tag(x, yb + 22, `↓ ${A.size}`, live ? null : { node: sel.node, i: sel.i, j: sel.i + 1, ax: 'h' }, 'big'));
      o.push(this.tag(x, yt - 22, `↑ ${B.size}`, live ? null : { node: sel.node, i: sel.i + 1, j: sel.i, ax: 'h' }, 'big'));
      if (!live) o.push(`<circle class="handle" cx="${X(b.x + b.w) - 18}" cy="${(yb + yt) / 2}" r="9"/>`);
    } else {
      const y = Y(b.y + b.h / 2), xl = X(b.x), xr = X(b.x + b.w);
      o.push(this.tag(xl - 36, y, `← ${A.size}`, live ? null : { node: sel.node, i: sel.i, j: sel.i + 1, ax: 'v' }, 'big'));
      o.push(this.tag(xr + 36, y, `${B.size} →`, live ? null : { node: sel.node, i: sel.i + 1, j: sel.i, ax: 'v' }, 'big'));
      if (!live) o.push(`<circle class="handle" cx="${(xl + xr) / 2}" cy="${Y(b.y + b.h) + 18}" r="9"/>`);
    }
    return o.join('');
  }

  // ---------- поиск под пальцем ----------
  boardAt(p, tolPx = TOL) {
    // в узкой ячейке «взять плиту» можно только у самой плиты (≤ 30 % ячейки), иначе там нельзя было бы провести линию
    const { mx, my, s } = this.F, x = mx(p.x), y = my(p.y), cell = this.cellAt(p); let best = null;
    for (const b of this.L.boards) {
      if (b.kind !== 'part' && b.kind !== 'shelf') continue;
      const dx = Math.max(b.x - x, 0, x - (b.x + b.w)), dy = Math.max(b.y - y, 0, y - (b.y + b.h));
      const along = b.kind === 'part' ? dy : dx, across = b.kind === 'part' ? dx : dy;
      const tol = Math.min(tolPx, cell ? (b.kind === 'part' ? cell.w : cell.h) * s * 0.3 : TOL) / s;
      if (along > 0 || across > tol) continue;
      if (!best || across < best.d) best = { b, d: across };
    }
    return best && best.b;
  }
  cellAt(p) { const x = this.F.mx(p.x), y = this.F.my(p.y); return this.L.cells.find(c => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h); }

  // ---------- жесты ----------
  down(e) {
    if (this.g || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const p = this.pt(e), tg = e.target.closest && e.target.closest('[data-ref]');
    this.g = { id: e.pointerId, p0: p, t0: performance.now(), mode: 'wait', ref: tg ? JSON.parse(tg.dataset.ref) : null, tagRect: tg ? tg.getBoundingClientRect() : null, L0: layout(this.app.model()) };
    // по размеру можно начать жест: короткое нажатие — правка числом, провёл — рисует в ячейке под пальцем
    // нажатие — выбрать плиту в пределах ±22 пикс.; тащить — только взяв за саму плиту (±10 пикс.); иначе провёл — рисуешь в ячейке
    const b = this.g.ref ? null : this.boardAt(p);
    this.g.tapBoard = b; this.g.board = b && this.boardAt(p, DRAG) === b ? b : null; this.g.cell = this.cellAt(p);
    try { this.svg.setPointerCapture(e.pointerId); } catch (_) { }
    e.preventDefault();
  }
  move(e) {
    const g = this.g; if (!g || g.id !== e.pointerId) return;
    const p = this.pt(e), dx = p.x - g.p0.x, dy = p.y - g.p0.y;
    if (g.mode === 'wait') {
      if (Math.hypot(dx, dy) < START) return;
      if (g.board) g.mode = 'drag';
      else if (g.cell) { g.mode = 'draw'; g.dir = Math.abs(dy) > Math.abs(dx) ? 'v' : 'h'; }
      else { g.mode = 'none'; return; }
      this.app.select(null, true);
    }
    if (g.mode === 'draw') this.drawMove(p); else if (g.mode === 'drag') this.dragMove(p);
  }
  abs(dir, cell, except) { // координаты других плит того же направления внутри ячейки — для «вровень»
    const r = [];
    for (const b of (this.g && this.g.L0 || this.L).boards) {
      if (except && b.node === except.node && b.i === except.i) continue;
      if (dir === 'h' && (b.kind === 'shelf' || b.kind === 'bottom')) r.push(b.y - cell.y);
      if (dir === 'v' && b.kind === 'part') r.push(b.x - cell.x);
    }
    return r;
  }
  drawMove(p) {
    const g = this.g, m = this.app.model(), c = g.cell, len = g.dir === 'v' ? c.w : c.h, T = m.T;
    const raw = g.dir === 'v' ? this.F.mx(p.x) - c.x - T / 2 : this.F.my(p.y) - c.y - T / 2;
    const sn = snapA(m, len, raw, 1 / this.F.s, this.abs(g.dir, c));
    if (!sn) { this.preview = { m, line: null, bad: true }; g.bad = `Ячейка ${len} мм — мало места: нужно не меньше ${2 * m.minCell + T} мм`; this.render(); this.app.hint(g.bad, true); return; }
    g.bad = null; g.a = sn.a;
    const r = this.app.tryAdd(c.id, g.dir, sn.a);
    this.preview = { m: r.m || m, line: { cell: c, dir: g.dir, a: sn.a, why: sn.why } };
    this.app.live(this.preview.m); this.render();
  }
  dragMove(p) {
    const g = this.g, m = this.app.model(), b = g.board, n = findIn(m.root, b.node), nd = this.L0 || layout(m).nodes[b.node];
    if (!n) return;
    const A = n.kids[b.i], B = n.kids[b.i + 1], ax = b.kind === 'part' ? 'x' : 'y', T = m.T, len = A.size + B.size + T;
    const L0 = layout(m), start = ax === 'x' ? L0.nodes[A.id].x : L0.nodes[A.id].y;
    const raw = (ax === 'x' ? this.F.mx(p.x) : this.F.my(p.y)) - start - T / 2;
    const cellLike = ax === 'x' ? { x: start, y: 0 } : { x: 0, y: start };
    const sn = snapA(m, len, raw, 1 / this.F.s, this.abs(ax === 'x' ? 'v' : 'h', cellLike, b), minSize(m, A, ax), len - T - minSize(m, B, ax));
    if (!sn) return;
    const r = this.app.tryMove(b.node, b.i, sn.a);
    if (r.m) { g.a = sn.a; this.preview = { m: r.m, board: { node: b.node, i: b.i } }; this.app.live(r.m); this.render(); }
    void nd;
  }
  up(e, cancel) {
    const g = this.g; if (!g || (e.pointerId != null && g.id !== e.pointerId)) return;
    this.g = null; try { this.svg.releasePointerCapture(g.id); } catch (_) { }
    const pv = this.preview; this.preview = null;
    if (g.mode === 'wait' && !cancel) {
      if (g.ref) this.app.edit(g.ref, g.tagRect);
      else if (g.tapBoard) this.app.select({ type: 'line', node: g.tapBoard.node, i: g.tapBoard.i });
      else if (g.cell) this.app.select({ type: 'cell', id: g.cell.id });
      else this.app.select(null);
      return;
    }
    // жест доводится до конца (Z31): отпустил или браузер отменил касание — ставим то, что было видно
    if (g.mode === 'draw') { if (g.a != null && !g.bad) this.app.commitAdd(g.cell.id, g.dir, g.a); else { this.app.live(null); this.render(); if (g.bad) this.app.toast(g.bad); } return; }
    if (g.mode === 'drag') { if (pv && g.a != null) this.app.commitMove(g.board.node, g.board.i, g.a, { type: 'line', node: g.board.node, i: g.board.i }); else { this.app.live(null); this.render(); } return; }
    this.render();
  }
}

export function findIn(n, id) { if (n.id === id) return n; if (n.kids) for (const k of n.kids) { const r = findIn(k, id); if (r) return r; } return null; }
