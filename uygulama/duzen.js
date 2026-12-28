/* Ana sayfa düzeni: kutuları sürükleyip yerini değiştirme ve kilitleme. Uygulamanın gövdesinden bağımsızdır.
   Kaldırmak için: bu dosya, testler/duzen.e2e.cjs, index.html'deki <script src="/duzen.js"> satırı ve sunucu/index.js'teki iki DUZEN kaydı silinir.
   Sıra yalnızca bu cihazda durur (localStorage: pm-duzen); ortak kayıtlara hiçbir şey yazılmaz. */
const M = document.getElementById('main'), AD = 'pm-duzen';
const IC = d => `<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const KILIT = a => IC('<rect x="4.5" y="9" width="11" height="7.5" rx="2"/><path d="M7 9V6.5a3 3 0 0 1 ' + (a ? '5.6-1.5' : '6 0V9') + '"/>'), TUT = IC('<path d="M7.5 5h.01M12.5 5h.01M7.5 10h.01M12.5 10h.01M7.5 15h.01M12.5 15h.01" stroke-width="2.4"/>');
const YUKARI = IC('<path d="M10 15.5v-11M5.5 9 10 4.5 14.5 9"/>'), ASAGI = IC('<path d="M10 4.5v11M5.5 11l4.5 4.5 4.5-4.5"/>');
let acik = false, ilk = [], tut = null;

const oku = () => { try { const x = JSON.parse(localStorage.getItem(AD)); return Array.isArray(x) && x.length ? x.map(String) : null; } catch { return null; } };
const yaz = x => { try { if (x) localStorage.setItem(AD, JSON.stringify(x)); else localStorage.removeItem(AD); } catch { /* saklanamazsa sıra yalnızca bu açılışta geçerlidir */ } };
/* a sırasında olmayanlar, b'deki önceki komşularının ardına girer (o an görünmeyen ya da sonradan eklenen kutu kaybolmaz) */
const birlestir = (a, b) => { const s = [...a]; b.forEach((k, i) => { if (!s.includes(k)) s.splice(i ? s.indexOf(b[i - 1]) + 1 : 0, 0, k); }); return s; };

const kap = () => M.querySelector(':scope>.dz'), kutular = () => [...(kap()?.children || [])];
const adi = e => e.matches('.kpis') ? 'Özet sayılar' : e.matches('.firma') ? 'Firma özeti' : e.querySelector('.panel-h h2')?.textContent.trim() || '';
/* Yan yana duran iki yarım kutu yarım kalır; yanında yarım olmayan bütün satırı kaplar */
const yerlestir = () => { const k = kutular(); for (let i = 0; i < k.length; i++) { const cift = k[i].dataset.dzy && k[i + 1]?.dataset.dzy; k[i].classList.toggle('dz-y', !!cift); if (cift) k[++i].classList.add('dz-y'); } };
const dizi = () => kutular().map(e => e.dataset.dz);

function kapla() {
  if (kap()) return true;
  const l = [...M.children].flatMap(e => e.matches('.grid2') ? [...e.children].map(x => { x.dataset.dzy = 1; return x; }) : e.matches('.panel:not(.onboard),.kpis,.firma') ? [e] : []).filter(adi);
  if (l.length < 2) return false;
  l.forEach(e => { e.dataset.dz = adi(e); });
  ilk = l.map(e => e.dataset.dz);
  const d = document.createElement('div'); d.className = 'dz'; l[0].closest('#main>*').before(d); d.append(...l);
  M.querySelectorAll(':scope>.grid2').forEach(e => e.remove());
  return true;
}
const sirala = s => { const t = birlestir(s, ilk), k = kutular(); t.forEach(ad => { const e = k.find(x => x.dataset.dz === ad); if (e) kap().append(e); }); };

function ciz() {
  const bas = M.querySelector(':scope>.head .actions'), var_ = M.dataset.route === 'panel' && bas && M.querySelector(':scope>:is(.grid2,.dz)');
  if (!var_) { if (M.dataset.route !== 'panel') { acik = false; tut = null; } return; }
  if (!bas.querySelector('.dz-ac')) bas.insertAdjacentHTML('afterbegin', `<button type="button" class="btn dz-ac"></button>`);
  const b = bas.querySelector('.dz-ac'), yazi = acik ? 'Ana sayfa düzenini kilitle' : 'Ana sayfa düzenini değiştir';
  if (b.getAttribute('aria-pressed') !== String(acik)) b.innerHTML = KILIT(acik);
  b.setAttribute('aria-pressed', acik); b.setAttribute('aria-label', yazi); b.title = yazi;
  const s = oku(), yeni = !kap();
  if (!acik && !s && yeni) return;
  if (!kapla()) return;
  if (yeni && s) sirala(s);
  kap().classList.toggle('dz-duz', acik);
  let serit = M.querySelector(':scope>.dz-s');
  if (acik && !serit) { kap().insertAdjacentHTML('beforebegin', '<div class="banner dz-s"><span class="grow" role="status"><b>Düzen açık.</b> Kutuları tutup sürükleyin ya da okları kullanın, bitince kilitleyin.</span><button type="button" class="btn sm" data-dzi="ilk">İlk düzene dön</button><button type="button" class="btn sm pri" data-dzi="kilit">Kilitle</button></div>'); }
  else if (!acik && serit) serit.remove();
  kutular().forEach(e => {
    const h = e.querySelector(':scope>.dz-h');
    if (acik && !h) { [...e.children].forEach(c => { c.inert = true; }); e.insertAdjacentHTML('afterbegin', `<div class="dz-h"><span class="dz-t">${TUT}</span><b></b><button type="button" class="btn sm ghost" data-dzi="-1">${YUKARI}</button><button type="button" class="btn sm ghost" data-dzi="1">${ASAGI}</button></div>`);
      const n = e.firstChild; n.querySelector('b').textContent = e.dataset.dz; n.querySelector('[data-dzi="-1"]').setAttribute('aria-label', e.dataset.dz + ': yukarı taşı'); n.querySelector('[data-dzi="1"]').setAttribute('aria-label', e.dataset.dz + ': aşağı taşı'); }
    else if (!acik && h) { h.remove(); [...e.children].forEach(c => { c.inert = false; }); }
    e.classList.toggle('dz-tut', acik && tut?.ad === e.dataset.dz);
  });
  yerlestir();
}
/* Taşınan kutu yerinden sökülmez, aradakiler öbür yanına geçer: odak ve parmak kutuda kalır */
function tasi(e, hedef) {
  const k = kutular(), a = k.indexOf(e), b = k.indexOf(hedef); if (a < 0 || b < 0 || a === b) return;
  if (a < b) k.slice(a + 1, b + 1).forEach(x => e.before(x)); else k.slice(b, a).reverse().forEach(x => e.after(x));
  yaz(birlestir(dizi(), oku() || ilk)); yerlestir(); gozcu.takeRecords();
}
const gozcu = new MutationObserver(() => uygula());
/* Buradaki bir hata ana sayfayı bozmamalı: en kötü durumda kutular olduğu gibi kalır */
function uygula() { try { ciz(); } catch (e) { console.error(e); } gozcu.takeRecords(); }

M.addEventListener('click', e => {
  const b = e.target.closest('.dz-ac,[data-dzi]'); if (!b) return;
  const i = b.dataset.dzi;
  if (i === '1' || i === '-1') { const k = b.closest('[data-dz]'), l = kutular(), h = l[l.indexOf(k) + +i]; if (h) { tasi(k, h); k.scrollIntoView({ block: 'nearest' }); b.focus({ preventScroll: true }); } return; }
  if (i === 'ilk') { yaz(null); sirala(ilk); uygula(); return; }
  acik = i === 'kilit' ? false : !acik; tut = null; uygula(); if (i) M.querySelector('.dz-ac')?.focus();
});
/* Fareyle kutunun her yerinden, parmakla yalnızca başlığından tutulur (sayfa kaydırılabilsin) */
M.addEventListener('pointerdown', e => {
  if (!acik || e.button || !e.isPrimary || e.target.closest('button')) return;
  const k = e.target.closest('[data-dz]'); if (!k || (e.pointerType !== 'mouse' && !e.target.closest('.dz-h'))) return;
  e.preventDefault(); tut = { ad: k.dataset.dz, id: e.pointerId, x: e.clientX, y: e.clientY, son: null }; k.classList.add('dz-tut'); requestAnimationFrame(kay);
});
function bak() {
  const h = document.elementFromPoint(tut.x, tut.y)?.closest('[data-dz]') || null, k = kutular().find(x => x.dataset.dz === tut.ad);
  if (!h || !k || h === k) { tut.son = null; return; }
  if (h !== tut.son) { tasi(k, h); tut.son = h; } /* boyları farklı kutular aynı noktada gidip gelmesin */
}
/* Kenara gelince sayfa kendiliğinden kayar */
function kay() { if (!tut) return; const v = tut.oyna ? tut.y < 90 ? -9 : tut.y > innerHeight - 110 ? 9 : 0 : 0; if (v) { scrollBy(0, v); bak(); } requestAnimationFrame(kay); }
addEventListener('pointermove', e => { if (!tut || e.pointerId !== tut.id) return; tut.x = e.clientX; tut.y = e.clientY; tut.oyna = true; bak(); });
const birak = e => { if (!tut || (e.pointerId !== undefined && e.pointerId !== tut.id)) return; tut = null; M.querySelector('.dz-tut')?.classList.remove('dz-tut'); };
['pointerup', 'pointercancel', 'blur'].forEach(o => addEventListener(o, birak));

document.head.insertAdjacentHTML('beforeend', `<style>
.dz{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:22px 16px;align-items:start}.dz>*{grid-column:1/-1;min-width:0}
@media (min-width:861px){.dz>.dz-y{grid-column:auto}}
.dz-ac{padding-inline:11px;min-width:40px;justify-content:center}.dz-ac[aria-pressed=true]{background:var(--accent-soft);color:var(--accent)}@media (max-width:860px){.dz-ac{min-width:44px;min-height:44px}}
.dz-duz{gap:12px 16px;user-select:none;-webkit-user-select:none}.dz-duz>*{height:150px;overflow:hidden;outline:1px dashed var(--accent);outline-offset:-1px;border-radius:var(--r-md);cursor:grab}
.dz-duz>:is(.kpis,.firma){padding:12px 20px}.dz-duz>.kpis{align-content:start}.dz-duz>*>:not(.dz-h){opacity:.55}
.dz-h{display:flex;align-items:center;gap:8px;min-height:44px;margin:-6px -8px 0;grid-column:1/-1;touch-action:none}.dz-h>b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dz-t{display:flex;color:var(--accent)}.dz-h>.btn{min-width:44px;min-height:44px;justify-content:center;padding:0}
.dz-duz>.dz-tut{outline:2px solid var(--accent);background:var(--accent-soft);cursor:grabbing}
</style>`);
gozcu.observe(M, { childList: true });
uygula();
