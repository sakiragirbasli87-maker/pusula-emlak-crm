// gezinti.cjs çıktılarını karşılaştırır; alan sırası ve galeri konumu gibi anlamsız farkları yok sayar
const fs=require('fs');
const sirala=v=>Array.isArray(v)?v.map(sirala):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).sort((a,b)=>a[0]<b[0]?-1:1).map(([k,x])=>[k,sirala(x)])):v;
const h=s=>s.replace(/(data-act="gx"[^>]*?) disabled=""/g,'$1').replace(/<span class="gx-count"[^>]*>[^<]*/g,'GX').replace(/class="gx-th( on)?"/g,'gxth').replace(/(role="tab" aria-selected=")(true|false)(" aria-label="Fotoğraf)/g,'$1$3');
const oku=f=>{const J=JSON.parse(fs.readFileSync(f));for(const k in J){const x=J[k];if(x.main)x.main=h(x.main);if(x.modal)x.modal=h(x.modal);if(x.ls){const o=JSON.parse(x.ls);for(const a in o)try{o[a]=sirala(JSON.parse(o[a]))}catch(e){}x.ls=JSON.stringify(sirala(o))}}return J};
const [,,a,b,lim]=process.argv;const A=oku(a),B=oku(b);let n=0;const grp={};
for(const k in A){const x=A[k],y=B[k]||{};for(const f of new Set(Object.keys(x).concat(Object.keys(y)))){let p=JSON.stringify(x[f]),q=JSON.stringify(y[f]);if(p===q)continue;p=p||'';q=q||'';let i=0;while(i<p.length&&p[i]===q[i])i++;const m=f+'\n   - '+p.slice(Math.max(0,i-60),i+140)+'\n   + '+q.slice(Math.max(0,i-60),i+140);(grp[m]=grp[m]||[]).push(k);n++}}
console.log('yol',Object.keys(A).length,'fark',n,'farklı tür',Object.keys(grp).length);Object.entries(grp).sort((a,b)=>b[1].length-a[1].length).slice(0,+lim||12).forEach(([m,k])=>console.log('× '+k.length+'  '+k[0]+'\n   '+m));
