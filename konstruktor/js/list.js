// «Лист для клиента» — один лист A3 (альбом): 2 изометрии (закрытая и открытая) с выносками,
// стены спереди с размерами, план с размерами, материалы, фурнитура и цена «от – до».
// Скачать PDF — печать браузера «Сохранить как PDF» (размер A3 задан в стилях печати).
import { renderPlan, renderWall } from './plan2d.js';
import { wallsOf, runOf, SHAPES, WALL_NAMES } from './model.js';
import { rub, computePrice } from './price.js';
import { KUPE, priceKupe } from './items/kupe.js';
import { renderKupeWall, renderKupePlan } from './items/kupe2d.js';
// шапка листа по виду изделия
const titleOf = k => k.kind === 'kupe' ? 'Дизайн-проект шкафа-купе' : 'Дизайн-проект кухни';
const subOf = (k, ws, W) => k.kind === 'kupe' ? `${KUPE.mounts[k.item.mount]} · ${k.item.doors.n} двери · ${k.item.w} × ${k.item.h} × ${k.item.d} мм`
  : `${SHAPES[k.shape]} · ${ws.filter(w => w !== 'I').map(w => `${WALL_NAMES[w].toLowerCase()} ${W[w]}`).join(' · ')}${ws.includes('I') ? ` · остров ${k.room.island.len}` : ''} · потолок ${k.room.ceiling} мм`;
const thumbOf = d => d.tex ? `assets/thumbs/${d.tex}.jpg` : (d.thumbUrl || d.img);
const cssUrl = u => String(u || '').replace(/["'()\\\s<>]/g, c => encodeURIComponent(c));
// цен нет (фирма не показывает) — для списка фурнитуры считаем только количество
const ONE = new Proxy({}, { get: (t, key) => key === 'razbros' ? { ot: 1, do: 1 } : key === 'stoleshnica_ostrov_k' ? 1 : new Proxy({}, { get: () => 1 }) });
export const ONE_P = { korpus_m2: ONE.x, fasad_m2: ONE.x, stoleshnica_mp: ONE.x, fartuk_mp: ONE.x, zadnyaya_m2: 1, cokol_mp: 1, furnitura: ONE.x, sborka_procent: 0, dostavka: 0 };

const NS = 'http://www.w3.org/2000/svg';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// выноски: подписи уходят к краям картинки, линии — к точкам на кухне
function calloutSvg(w, h, items, fs) {
  const L = items.filter(c => c.x < w / 2).sort((a, b) => a.y - b.y), R = items.filter(c => c.x >= w / 2).sort((a, b) => a.y - b.y);
  const step = fs * 2.1; let out = '';
  for (const [list, left] of [[L, true], [R, false]]) {
    let prev = -1e9;
    const ys = list.map(c => { const y = Math.max(c.y, prev + step, fs * 1.4); prev = y; return y; });
    const over = ys.length ? ys[ys.length - 1] - (h - fs * 1.2) : 0; // если вылезли вниз — сдвигаем вверх
    if (over > 0) for (let i = ys.length - 1, lim = h - fs * 1.2; i >= 0; i--) { ys[i] = Math.min(ys[i], lim); lim = ys[i] - step; }
    list.forEach((c, i) => {
      const ty = ys[i], tw = c.text.length * fs * 0.56 + fs, tx = left ? fs * 0.6 : w - fs * 0.6 - tw;
      const ex = left ? tx + tw : tx;
      out += `<line x1="${c.x}" y1="${c.y}" x2="${ex}" y2="${ty}" stroke="#1d2a3a" stroke-width="${fs / 11}"/>` +
        `<circle cx="${c.x}" cy="${c.y}" r="${fs / 4}" fill="#f5b400" stroke="#1d2a3a" stroke-width="${fs / 14}"/>` +
        `<rect x="${tx}" y="${ty - fs * 0.8}" width="${tw}" height="${fs * 1.6}" rx="${fs * 0.3}" fill="#fff" stroke="#1d2a3a" stroke-width="${fs / 14}"/>` +
        `<text x="${tx + fs / 2}" y="${ty + fs * 0.35}" font-size="${fs}" font-family="Arial, sans-serif" fill="#1d1d1f">${esc(c.text)}</text>`;
    });
  }
  return `<svg xmlns="${NS}" viewBox="0 0 ${w} ${h}" class="callouts">${out}</svg>`;
}

export async function buildList(root, { k, lay, price, decors, ks }) {
  const D = id => decors[id] || { name: id };
  const names = Object.fromEntries(Object.entries(k.materials).map(([s, id]) => [s, D(id).name]));
  const open = await ks.renderShot(1800, 1080, { open: true }, names);
  const closed = await ks.renderShot(1200, 760, { open: false }, names);
  const W = k.room.walls, ws = wallsOf(k);
  const date = new Date(k.project?.date || Date.now()).toLocaleDateString('ru-RU');
  const sw = (slot, label) => { const d = D(k.materials[slot]);
    return `<div class="lsw"><span style="${thumbOf(d) ? `background-image:url(${cssUrl(thumbOf(d))});filter:saturate(${+d.sat || 1}) brightness(${+d.bright || 1})` : `background:${/^#[0-9a-f]{3,8}$/i.test(d.color || '') ? d.color : '#ccc'}`}"></span><div><small>${label}</small>${esc(d.name)}</div></div>`; };
  const counts = price || (k.kind === 'kupe' ? priceKupe(k, lay, ONE_P, decors) : computePrice(k, lay, ONE_P, decors));
  const hw = counts.lines.filter(l => l.unit === 'шт').map(l => `<li>${esc(l.name)} — ${esc(l.qty)} шт</li>`).join('');
  root.innerHTML = `
  <div class="lbar"><b>Лист для клиента</b><span>A3, альбом</span><button id="lPrint">Скачать PDF</button><button id="lClose">Закрыть</button></div>
  <div class="lwrap"><div class="page">
    <header><div><h1>${titleOf(k)}</h1><p>${esc(subOf(k, ws, W))}</p></div>
      <div class="firm"><b>${esc(k.firm?.name || 'Мебельная фирма')}</b><span>${esc([k.firm?.phone, k.firm?.site].filter(Boolean).join(' · '))}</span>${k.firm?.inn || k.firm?.addr ? `<span>${esc([k.firm.inn ? 'ИНН ' + k.firm.inn : '', k.firm.addr].filter(Boolean).join(' · '))}</span>` : ''}<span>Проект № ${esc(k.project?.no || '—')} · ${date}</span></div></header>
    <section class="iso big"><img src="${open.url}">${calloutSvg(1800, 1080, open.callouts, 26)}<div class="cap">Фасады открыты — видно наполнение</div></section>
    <section class="iso small"><img src="${closed.url}">${calloutSvg(1200, 760, closed.callouts, 21)}<div class="cap">Общий вид</div></section>
    <section class="plan"><div class="cap">План, мм</div><svg class="lsvg" id="lPlan"></svg></section>
    <section class="walls">${k.kind === 'kupe' ? '<div class="wv"><div class="cap">Двери</div><svg class="lsvg" data-km="doors"></svg></div><div class="wv"><div class="cap">Внутри</div><svg class="lsvg" data-km="inside"></svg></div>' : ws.map(w => `<div class="wv"><div class="cap">${WALL_NAMES[w]} · ${esc(runOf(k, w).len)} мм</div><svg class="lsvg" data-w="${w}"></svg></div>`).join('')}</section>
    <section class="info">
      <div class="mats">${sw('facadeLow', 'Фасады низа')}${sw('facadeUp', 'Фасады верха')}${sw('corpus', 'Корпус')}${sw('top', 'Столешница')}${sw('apron', 'Фартук')}</div>
      <div class="hw"><small>Фурнитура</small><ul>${hw}</ul></div>
      <div class="pr"><small>Примерная стоимость</small>${price ? `<strong>от ${rub(price.ot)}<br>до ${rub(price.do)}</strong><p>Ориентир. Точная цена — после замера.<br>Не входит: ${esc(price.neVhodit)}.${price.missing.length ? '<br>Уточнит мастер: ' + esc(price.missing.join(', ')) + '.' : ''}</p>` : '<strong>Стоимость рассчитает мастер</strong><p>после замера, по ценам фирмы.</p>'}</div>
    </section>
  </div></div>`;
  if (k.kind === 'kupe') { renderKupePlan(root.querySelector('#lPlan'), k, lay); root.querySelectorAll('svg[data-km]').forEach(s => renderKupeWall(s, k, lay, decors, { mode: s.dataset.km, dims: true })); }
  else { renderPlan(root.querySelector('#lPlan'), k, lay, { row: 'low', dims: true });
    root.querySelectorAll('svg[data-w]').forEach(s => renderWall(s, k, lay, s.dataset.w, { dims: true, decors })); }
  const fit = () => { const p = root.querySelector('.page'), wr = root.querySelector('.lwrap'); const sc = Math.min(1, (wr.clientWidth - 16) / p.offsetWidth);
    p.style.transform = `scale(${sc})`; wr.style.height = p.offsetHeight * sc + 24 + 'px'; };
  fit(); addEventListener('resize', fit);
  root.querySelector('#lPrint').onclick = () => window.print();
  root.querySelector('#lClose').onclick = () => { root.hidden = true; document.body.classList.remove('listing'); };
}

const SVG_CSS = `.bg{fill:#fff}.wall{stroke:#2a2a2a;stroke-width:60}.win{stroke:#9cc8ef;stroke-width:64}.top{fill:#e9e6e0;stroke:#bdb8b0;stroke-width:6}
.mod rect{fill:#dcd9d3;stroke:#6d6d6d;stroke-width:8}.mt{fill:#1d1d1f;font-family:Arial,sans-serif}.mw,.wl{fill:#55555a;font-family:Arial,sans-serif}
.wallface{fill:#fbfaf8;stroke:#cfcac2;stroke-width:6}.ctop{fill:#9b9790}.plinth{fill:#bdb9b2}.corner{fill:none;stroke:#aaa;stroke-width:8;stroke-dasharray:30 24}
.floor{stroke:#444;stroke-width:10}.dimline{stroke:#777;stroke-width:5}.dimg line{stroke:#1d2a3a;stroke-width:5}.dimg text{fill:#1d2a3a;font-family:Arial,sans-serif}
.facf{stroke:#555;stroke-width:4;fill:#d9cdb9}.ovenf{fill:#222}.ceil{stroke:#999;stroke-width:5;stroke-dasharray:30 20}`;
const loadImg = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
const svgImg = (svg, w, h) => { const c = svg.cloneNode(true); c.setAttribute('xmlns', NS); c.setAttribute('width', w); c.setAttribute('height', h);
  const st = document.createElementNS(NS, 'style'); st.textContent = SVG_CSS; c.insertBefore(st, c.firstChild);
  c.querySelectorAll('pattern').forEach(p => p.remove()); c.querySelectorAll('[style*="url(#"]').forEach(e => e.removeAttribute('style'));
  return loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c))); };
export async function makeSheetJpeg({ k, lay, price, decors, ks }, maxBytes = 600 * 1024) {
  const D = id => decors[id] || { name: id };
  const names = Object.fromEntries(Object.entries(k.materials).map(([sl, id]) => [sl, D(id).name]));
  const open = await ks.renderShot(1200, 720, { open: true }, names), closed = await ks.renderShot(800, 500, { open: false }, names);
  const W = 1754, H = 1240, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#1d1d1f'; g.textBaseline = 'alphabetic';
  const F = (sz, b) => { g.font = (b ? 'bold ' : '') + sz + 'px Arial, sans-serif'; };
  const ws = wallsOf(k), Wl = k.room.walls;
  F(38, 1); g.fillText(titleOf(k), 50, 66);
  F(19); g.fillStyle = '#555'; g.fillText(subOf(k, ws, Wl), 50, 96);
  g.textAlign = 'right'; g.fillStyle = '#1d1d1f'; F(22, 1); g.fillText(String(k.firm?.name || 'Мебельная фирма').slice(0, 60), W - 50, 56);
  F(17); g.fillStyle = '#555'; g.fillText(String(k.firm?.phone || ''), W - 50, 80);
  g.fillText('Проект № ' + (k.project?.no || '—') + ' · ' + new Date(k.project?.date || Date.now()).toLocaleDateString('ru-RU'), W - 50, 102);
  g.textAlign = 'left'; g.fillStyle = '#1d1d1f'; g.fillRect(50, 114, W - 100, 3);
  const pic = async (shot, x, y, w, h, fs, sw, sh) => { g.drawImage(await loadImg(shot.url), x, y, w, h);
    g.drawImage(await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(calloutSvg(sw, sh, shot.callouts, fs).replace('<svg ', '<svg width="' + w + '" height="' + h + '" '))), x, y, w, h); };
  await pic(open, 50, 132, 1100, 660, 26, 1200, 720);
  await pic(closed, 1180, 132, 524, 328, 24, 800, 500);
  const tmp = document.createElementNS(NS, 'svg');
  if (k.kind === 'kupe') renderKupePlan(tmp, k, lay); else renderPlan(tmp, k, lay, { row: 'low', dims: true });
  g.drawImage(await svgImg(tmp, 524, 300), 1180, 476, 524, 300);
  const views = k.kind === 'kupe' ? ['doors', 'inside'] : ws;
  const n = views.length, cw = (1100 - (n - 1) * 16) / n;
  for (let i = 0; i < n; i++) { const t2 = document.createElementNS(NS, 'svg');
    if (k.kind === 'kupe') renderKupeWall(t2, k, lay, decors, { mode: views[i], dims: true }); else renderWall(t2, k, lay, views[i], { dims: true });
    F(16); g.fillStyle = '#555'; g.fillText(k.kind === 'kupe' ? (views[i] === 'doors' ? 'Двери' : 'Внутри') : WALL_NAMES[views[i]] + ' · ' + runOf(k, views[i]).len + ' мм', 50 + i * (cw + 16), 822);
    g.drawImage(await svgImg(t2, cw, 380), 50 + i * (cw + 16), 832, cw, 380); }
  let y = 812; g.fillStyle = '#1d1d1f';
  for (const [slot, lab] of [['facadeLow', 'Фасады низа'], ['facadeUp', 'Фасады верха'], ['corpus', 'Корпус'], ['top', 'Столешница'], ['apron', 'Фартук']]) {
    F(14); g.fillStyle = '#777'; g.fillText(lab.toUpperCase(), 1180, y); F(18); g.fillStyle = '#1d1d1f'; g.fillText(String(names[slot] || '').slice(0, 40), 1180, y + 22); y += 52; }
  y += 14; F(14); g.fillStyle = '#777'; g.fillText('ПРИМЕРНАЯ СТОИМОСТЬ', 1180, y); g.fillStyle = '#1d1d1f';
  if (price) { F(30, 1); g.fillText('от ' + rub(price.ot), 1180, y + 38); g.fillText('до ' + rub(price.do), 1180, y + 76); F(14); g.fillStyle = '#666'; g.fillText('Ориентир. Точная цена — после замера.', 1180, y + 100); }
  else { F(24, 1); g.fillText('Рассчитает мастер', 1180, y + 34); }
  // JPEG не больше maxBytes
  let q = 0.85, url = c.toDataURL('image/jpeg', q);
  while (url.length * 0.75 > maxBytes && q > 0.35) { q -= 0.1; url = c.toDataURL('image/jpeg', q); }
  if (url.length * 0.75 > maxBytes) { const c2 = document.createElement('canvas'); c2.width = W * 0.7; c2.height = H * 0.7; c2.getContext('2d').drawImage(c, 0, 0, c2.width, c2.height); url = c2.toDataURL('image/jpeg', 0.6); }
  return url.split(',')[1];
}
