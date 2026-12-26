"""Resmî adres listesi → uygulama/adresler.js : { ilçe: { mahalle: [sokak, …] } }
Kaynak: github.com/melihozkara/il-ilce-mahalle-sokak-veritabani (NVİ adres kaydından derlenmiş, serbest kullanım; yalnızca ad, konum yok).
python -I harita/adresler.py mahalleler.jsonl sokaklar.jsonl harita/yerler.json uygulama/adresler.js   (data/il-45 klasöründen)
"""
import json,re,sys
ILCELER={1118:'Akhisar'} # ilçe eklemek için: data/il-45/ilceler.jsonl içindeki kimlikNo
TUR=r'\s*\((Sokak|Cadde|Bulvar|Meydan|Küme Evler)\)$'
KISA={'OSB','TOKİ'}
def kucuk(s): return s.replace('I','ı').replace('İ','i').lower()
def buyut(s): # AKTAŞ → Aktaş
    def f(m):
        k=m.group(0)
        if k in KISA: return k
        k=kucuk(k);return {'i':'İ','ı':'I'}.get(k[0],k[0].upper())+k[1:]
    return re.sub(r'[^\W\d_]+',f,s)
def sik(s): return re.sub(r'[^\w]','',kucuk(s))
def sokak(b):
    b=re.sub(r'\s+',' ',b)
    m=re.search(TUR,b);tur=m.group(1);a=b[:m.start()]
    a=re.sub(r'_\d+$','',a.strip()).strip(' -') # listedeki _1, _2 ekleri kayıt numarasıdır, ada ait değildir
    m=re.fullmatch(r'(\d+(?:/\w+)?)\s*\.?(?:\s*\((.+)\))?',a)
    if m: return m.group(1)+'. '+tur+(' ('+buyut(re.sub(r'\.(?=\w)','. ',m.group(2))).strip()+')' if m.group(2) else '')
    a=re.sub(r'(?<=[^\d/])(?=\d+\.*\s*BLOK)',' ',a).replace('SANAYİİ','SANAYİ')
    a=re.sub(r'\s+',' ',re.sub(r'\s*\.+\s*(?=\w)','. ',re.sub(r'(?<=\d)(?=[^\W\d_]{3})',' ',a))).strip(' .')
    a=re.sub(r'(\d) (?=BLOK)',r'\1. ',a).replace('SİTESİ. ','SİTESİ ')
    if tur=='Küme Evler' and re.search(r'BLOK|EVLER',a) or kucuk(a).endswith(' '+kucuk(tur)): return buyut(a)
    return buyut(a)+{'Cadde':' Caddesi','Bulvar':' Bulvarı','Meydan':' Meydanı','Küme Evler':' Küme Evleri'}.get(tur,'' if 'BLOK' in a else ' Sokak')
def sira(s): return [(0,int(x),'') if x.isdigit() else (1,0,''.join(chr(1000+'abcçdefgğhıijklmnoöprsştuüvyz'.find(c)) if c in 'abcçdefgğhıijklmnoöprsştuüvyz' else c for c in x)) for x in re.findall(r'\d+|\D+',kucuk(s))]
harita={sik(y[0]):y[0] for y in json.load(open(sys.argv[3])) if y[3]==3};harita['ulucamii']='Ulucami'
mah={};o={v:{} for v in ILCELER.values()}
for l in open(sys.argv[1]):
    r=json.loads(l)
    if r['ilce_id'] in ILCELER: n=harita.get(sik(r['adi'])) or buyut(r['adi']);mah[r['kimlikNo']]=o[ILCELER[r['ilce_id']]].setdefault(n,set())
for l in open(sys.argv[2]):
    r=json.loads(l)
    if r['mahalle_id'] in mah: mah[r['mahalle_id']].add(sokak(r['bilesenAdi']))
o={i:{m:sorted(s,key=sira) for m,s in sorted(v.items(),key=lambda x:sira(x[0]))} for i,v in o.items()}
open(sys.argv[4],'w').write('/* harita/adresler.py ile üretilir; elle değiştirilmez */\nexport default '+json.dumps(o,ensure_ascii=False,separators=(',',':'))+';\n')
for i,v in o.items(): print(i,len(v),'mahalle',sum(map(len,v.values())),'sokak')
