/* Ana sayfa düzeni: kutuların yerini değiştirme, kaldırma, geri ekleme ve kilitleme. Uygulamanın gövdesinden bağımsızdır.
   Kaldırmak için: bu dosya, testler/duzen.e2e.cjs, index.html'deki <script src="/duzen.js"> satırı ve sunucu/index.js'teki iki DUZEN kaydı silinir.
   Sıra yalnızca bu cihazda durur (localStorage: pm-duzen, kaldırılanlar pm-duzen-gizli); ortak kayıtlara hiçbir şey yazılmaz. */
const M = document.getElementById('main'), AD = 'pm-duzen', GAD = 'pm-duzen-gizli';
const IC = d => `<svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const KILIT = a => IC('<rect x="4.5" y="9" width="11" height="7.5" rx="2"/><path d="M7 9V6.5a3 3 0 0 1 ' + (a ? '5.6-1.5' : '6 0V9') + '"/>'), TUT = IC('<path d="M7.5 5h.01M12.5 5h.01M7.5 10h.01M12.5 10h.01M7.5 15h.01M12.5 15h.01" stroke-width="2.4"/>');
const YUKARI = IC('<path d="M10 15.5v-11M5.5 9 10 4.5 14.5 9"/>'), ASAGI = IC('<path d="M10 4.5v11M5.5 11l4.5 4.5 4.5-4.5"/>'), COP = IC('<path d="M4 5.5h12M8 5.5V4h4v1.5M5.5 5.5l.7 10.5h7.6l.7-10.5M8.5 8.5v4.5M11.5 8.5v4.5"/>'), ARTI = IC('<path d="M10 4.5v11M4.5 10h11"/>');
let acik = false, ilk = [], tut = null, soz = 0;

const oku = (ad = AD) => { try { const x = JSON.parse(localStorage.getItem(ad)); return Array.isArray(x) && x.length ? x.map(String) : null; } catch { return null; } };
const yaz = (x, ad = AD) => { try { if (x && x.length) localStorage.setItem(ad, JSON.stringify(x)); else localStorage.removeItem(ad); } catch { /* saklanamazsa düzen yalnızca bu açılışta geçerlidir */ } };
/* a sırasında olmayanlar, b'deki önceki komşularının ardına girer (o an görünmeyen ya da sonradan eklenen kutu kaybolmaz) */
const birlestir = (a, b) => { const s = [...a]; b.forEach((k, i) => { if (!s.includes(k)) s.splice(i ? s.indexOf(b[i - 1]) + 1 : 0, 0, k); }); return s; };

const kap = () => M.querySelector(':scope>.dz'), kutular = () => [...(kap()?.children || [])], duran = () => kutular().filter(e => !e.classList.contains('dz-g')), bul = ad => kutular().find(e => e.dataset.dz === ad);
const adi = e => e.matches('.kpis') ? 'Özet sayılar' : e.matches('.firma') ? 'Firma özeti' : e.querySelector('.panel-h h2')?.textContent.trim() || '';
/* Yan yana duran iki yarım kutu yarım kalır; yanında yarım olmayan bütün satırı kaplar */
const yerlestir = () => { const k = duran(); for (let i = 0; i < k.length; i++) { const cift = k[i].dataset.dzy && k[i + 1]?.dataset.dzy; k[i].classList.toggle('dz-y', !!cift); if (cift) k[++i].classList.add('dz-y'); } };
const dizi = () => kutular().map(e => e.dataset.dz);
const soyle = t => { clearTimeout(soz); const e = M.querySelector('.dz-soz'); if (!e) return; e.textContent = ''; soz = setTimeout(() => { e.textContent = t; gozcu.takeRecords(); }, 400); };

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
const sirala = s => birlestir(s, ilk).forEach(ad => { const e = bul(ad); if (e) kap().append(e); });

const SATIR = `<div class="dz-h"><span class="dz-t">${TUT}<b></b><i>yan yana</i></span><button type="button" class="btn sm ghost" data-dzi="-1">${YUKARI}</button><button type="button" class="btn sm ghost" data-dzi="1">${ASAGI}</button><button type="button" class="btn sm ghost dz-sil" data-dzi="sil">${COP}<span>Kaldır</span></button></div>`;
function ciz() {
  const bas = M.querySelector(':scope>.head .actions'), var_ = M.dataset.route === 'panel' && bas && M.querySelector(':scope>:is(.grid2,.dz)');
  if (!var_) { if (M.dataset.route !== 'panel') { acik = false; tut = null; } return; }
  if (!bas.querySelector('.dz-ac')) bas.insertAdjacentHTML('afterbegin', `<button type="button" class="btn dz-ac"></button>`);
  const b = bas.querySelector('.dz-ac'), yazi = acik ? 'Ana sayfa düzenini kilitle' : 'Ana sayfa düzenini değiştir';
  if (b.getAttribute('aria-pressed') !== String(acik)) b.innerHTML = KILIT(acik);
  b.setAttribute('aria-pressed', acik); b.setAttribute('aria-label', yazi); b.title = yazi;
  const s = oku(), g = oku(GAD) || [], yeni = !kap();
  if (!acik && !s && !g.length && yeni) return;
  if (!kapla()) return;
  if (yeni && s) sirala(s);
  kap().classList.toggle('dz-duz', acik);
  const serit = M.querySelector(':scope>.dz-s'), alt = M.querySelector(':scope>.dz-k');
  if (acik && !serit) kap().insertAdjacentHTML('beforebegin', '<div class="banner dz-s"><span class="grow"><b>Ana sayfayı düzenleyin.</b> Satırı tutup sürükleyin; istemediğiniz kutuyu kaldırın.</span><span class="dz-soz" role="status"></span><button type="button" class="btn sm" data-dzi="ilk">İlk düzene dön</button><button type="button" class="btn sm pri" data-dzi="kilit">Bitir ve kilitle</button></div>');
  else if (!acik && serit) serit.remove();
  kutular().forEach(e => {
    const h = e.querySelector(':scope>.dz-h'), ad = e.dataset.dz;
    e.classList.toggle('dz-g', g.includes(ad));
    if (acik && !h) {
      e.insertAdjacentHTML('afterbegin', SATIR); const n = e.firstChild; n.querySelector('b').textContent = ad;
      [['-1', 'yukarı taşı'], ['1', 'aşağı taşı'], ['sil', 'ana sayfadan kaldır']].forEach(([i, t]) => n.querySelector(`[data-dzi="${i}"]`).setAttribute('aria-label', ad + ': ' + t));
    } else if (!acik && h) h.remove();
  });
  yerlestir();
  if (acik) {
    const k = duran(); k.forEach((e, i) => { const d = x => e.querySelector(`.dz-h [data-dzi="${x}"]`); d('-1').disabled = !i; d('1').disabled = i === k.length - 1; d('sil').disabled = k.length < 2; });
    const gz = kutular().filter(e => e.classList.contains('dz-g')).map(e => e.dataset.dz), d = alt || document.createElement('div');
    d.className = 'dz-k'; d.innerHTML = gz.length ? '<h2>Kaldırılan kutular</h2><p class="hint">İçindeki bilgiler silinmez; dokununca ana sayfaya geri gelir.</p><div class="tools"></div>' : '';
    gz.forEach(ad => { const x = document.createElement('button'); x.type = 'button'; x.className = 'btn'; x.dataset.dzi = 'ekle'; x.dataset.ad = ad; x.innerHTML = ARTI; x.append(ad); x.setAttribute('aria-label', ad + ': ana sayfaya geri ekle'); d.querySelector('.tools').append(x); });
    if (!alt) kap().after(d);
  } else if (alt) alt.remove();
  if (tut) { const e = bul(tut.ad); if (e && acik) { tut.k = e; e.classList.add('dz-tut'); surukle(); } else bitir(false); }
}
/* Yer değişince satırlar zıplamaz, yeni yerine kayar */
function kaydir(is) {
  const k = duran(), once = new Map(k.map(e => [e, e.getBoundingClientRect().top + scrollY])); is();
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  duran().forEach(e => { if (!once.has(e)) return; e.getAnimations().forEach(a => a.cancel()); const f = once.get(e) - e.getBoundingClientRect().top - scrollY; if (Math.abs(f) > 1) e.animate([{ translate: `0 ${f}px` }, { translate: '0 0' }], { duration: 180, easing: 'ease-out' }); });
}
/* onune: önüne geçilecek kutu; null ise sona */
function tasi(e, onune) {
  if (onune) onune.before(e); else duran().at(-1).after(e);
  yaz(birlestir(dizi(), oku() || ilk)); uygula(); soyle(`${e.dataset.dz}: ${duran().indexOf(e) + 1}. sırada`);
}
const gozcu = new MutationObserver(() => uygula());
/* Buradaki bir hata ana sayfayı bozmamalı: en kötü durumda kutular olduğu gibi kalır */
function uygula() { try { ciz(); } catch (e) { console.error(e); } gozcu.takeRecords(); }

M.addEventListener('click', e => {
  const b = e.target.closest('.dz-ac,[data-dzi]'); if (!b) return;
  const i = b.dataset.dzi, k = b.closest('[data-dz]');
  if (i === '1' || i === '-1') {
    const l = duran(), n = l.indexOf(k); if (!l[n + +i]) return;
    kaydir(() => tasi(k, i === '1' ? l[n + 2] || null : l[n - 1])); k.scrollIntoView({ block: 'nearest' });
    (b.disabled ? k.querySelector(`.dz-h [data-dzi="${-i}"]`) : b).focus({ preventScroll: true }); return;
  }
  if (i === 'sil') { const l = duran(), n = l.indexOf(k), y = l[n + 1] || l[n - 1]; kaydir(() => { yaz([...(oku(GAD) || []), k.dataset.dz], GAD); uygula(); }); y?.querySelector('[data-dzi="sil"]').focus({ preventScroll: true }); soyle(k.dataset.dz + ' kaldırıldı'); return; }
  if (i === 'ekle') { const ad = b.dataset.ad; kaydir(() => { yaz((oku(GAD) || []).filter(x => x !== ad), GAD); uygula(); }); const y = bul(ad); y?.scrollIntoView({ block: 'nearest' }); y?.querySelector('[data-dzi="sil"]').focus({ preventScroll: true }); soyle(ad + ' geri eklendi'); return; }
  if (i === 'ilk') { kaydir(() => { yaz(null); yaz(null, GAD); sirala(ilk); uygula(); }); soyle('İlk düzene dönüldü'); return; }
  acik = i === 'kilit' ? false : !acik; bitir(false); uygula(); scrollTo(0, 0); if (i) M.querySelector('.dz-ac')?.focus();
});

/* Sürükleme: satır parmağın ya da farenin altında gider, bırakılacağı yer çizgiyle görünür, sıra bırakınca değişir.
   Fareyle satırın her yerinden, parmakla adından tutulur. */
M.addEventListener('pointerdown', e => {
  if (!acik || tut || e.button || !e.isPrimary || e.target.closest('button')) return;
  const k = e.target.closest('.dz-duz>[data-dz]'); if (!k || (e.pointerType !== 'mouse' && !e.target.closest('.dz-t'))) return;
  e.preventDefault(); tut = { ad: k.dataset.dz, k, id: e.pointerId, y: e.clientY, bas: e.clientY + scrollY, son: 0, onune: undefined };
  k.classList.add('dz-tut'); document.documentElement.classList.add('dz-el'); requestAnimationFrame(kay);
});
function surukle() {
  const d = kap(), k = tut.k; if (!k.isConnected || !d) return;
  k.style.translate = `0 ${tut.y + scrollY - tut.bas}px`;
  const y = tut.y - d.getBoundingClientRect().top, l = duran(), n = l.indexOf(k), h = l.find(e => e.offsetTop + e.offsetHeight / 2 > y) || null, i = h ? l.indexOf(h) : l.length;
  if (i === n || i === n + 1) { tut.onune = undefined; d.classList.remove('dz-var'); return; }
  tut.onune = h; d.classList.add('dz-var'); d.style.setProperty('--dzc', (h ? h.offsetTop - 6 : l.at(-1).offsetTop + l.at(-1).offsetHeight + 4) + 'px');
}
/* Kenara gelince sayfa kendiliğinden kayar; kenara yaklaştıkça hızlanır */
function kay(t) {
  if (!tut) return; const g = Math.min(32, t - (tut.son || t)); tut.son = t;
  const u = 90 - tut.y, a = tut.y - (innerHeight - 110), v = tut.oyna ? u > 0 ? -Math.min(u, 90) : a > 0 ? Math.min(a, 90) : 0 : 0;
  if (v) { scrollBy(0, v * g / 90); surukle(); } requestAnimationFrame(kay);
}
function bitir(uygun) {
  document.documentElement.classList.remove('dz-el'); if (!tut) return;
  const { k, onune } = tut; tut = null; kap()?.classList.remove('dz-var');
  kaydir(() => { k.style.translate = ''; k.classList.remove('dz-tut'); if (uygun && onune !== undefined && k.isConnected) tasi(k, onune); });
  if (uygun) k.scrollIntoView({ block: 'nearest' });
}
addEventListener('pointermove', e => { if (!tut || e.pointerId !== tut.id) return; tut.y = e.clientY; tut.oyna = true; surukle(); });
addEventListener('pointerup', e => { if (tut && e.pointerId === tut.id) bitir(true); });
addEventListener('pointercancel', e => { if (tut && e.pointerId === tut.id) bitir(false); });
addEventListener('blur', () => bitir(false));
addEventListener('keydown', e => { if (tut && e.key === 'Escape') { e.preventDefault(); bitir(false); soyle('Taşıma iptal edildi'); } });

document.head.insertAdjacentHTML('beforeend', `<style>
.dz{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:22px 16px;align-items:start}.dz>*{grid-column:1/-1;min-width:0}.dz>.dz-g{display:none!important}
@media (min-width:861px){.dz:not(.dz-duz)>.dz-y{grid-column:auto;align-self:stretch}}
.dz-ac{padding-inline:11px;min-width:40px;justify-content:center}.dz-ac[aria-pressed=true]{background:var(--accent-soft);color:var(--accent)}@media (max-width:860px){.dz-ac{min-width:44px;min-height:44px}}
.dz-soz{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.dz-duz{position:relative;grid-template-columns:minmax(0,1fr);align-content:start;gap:8px;user-select:none;-webkit-user-select:none}
.dz-duz>*{display:block!important;margin:0!important;padding:0 8px 0 0!important;min-height:0;border:1px solid var(--line);border-radius:var(--r-md);background:var(--surface);box-shadow:none;cursor:grab;scroll-margin:100px 0 110px}
.dz-duz>*>:not(.dz-h){display:none!important}.dz-duz>*::before,.dz-duz>*::after{content:none!important}
.dz-h{display:flex;align-items:center;gap:2px;min-height:54px}.dz-t{flex:1;min-width:0;display:flex;align-items:center;gap:10px;align-self:stretch;padding:6px 8px 6px 14px;touch-action:none}.dz-t svg{flex:none;color:var(--muted)}.dz-t b{min-width:0;line-height:1.25}
.dz-t i{display:none;font-style:normal;font-size:.78rem;color:var(--muted);white-space:nowrap}@media (min-width:861px){.dz-y .dz-t i{display:inline}}
.dz-h>.btn{min-width:44px;min-height:44px;justify-content:center;padding:0 8px;flex:none}.dz-h>.btn:disabled{opacity:.3}.dz-h>.dz-sil{color:var(--bad);gap:6px;padding:0 12px}@media (max-width:560px){.dz-h>.dz-sil{padding:0}.dz-sil span{display:none}}
@media (hover:hover){.dz-duz>:hover{border-color:var(--accent)}.dz-duz>:hover .dz-t svg{color:var(--accent)}}
.dz-duz>.dz-tut{position:relative;z-index:5;border-color:var(--accent)!important;background:color-mix(in srgb,var(--accent) 18%,var(--bg))!important;box-shadow:0 10px 28px rgba(0,0,0,.28)!important;pointer-events:none}
.dz-var::after{content:"";position:absolute;left:0;right:0;top:var(--dzc);height:4px;border-radius:2px;background:var(--accent);z-index:6;pointer-events:none}
.dz-el,.dz-el *{cursor:grabbing!important}
.dz-k:empty{display:none}.dz-k{margin-top:20px}.dz-k h2{font-size:1rem;margin:0}.dz-k .hint{margin:4px 0 10px}.dz-k .btn{min-height:44px;gap:6px}
</style>`);
gozcu.observe(M, { childList: true });
uygula();
