"""Akhisar ilçesinin iş yerleri, siteleri, okulları, camileri ve kamu binaları: isyeri.py ON  → ON-isyeri.jsonl
İki kaynak birleşir: OpenStreetMap'te adı yazan bina ve alanlar (yeri kesin) ile Overture 'place' (iş yerleri).
Elenenler: güveni düşük olanlar, şehir merkezine yığılmış (yeri bilinmeyen) kayıtlar, köy/mahalle adları, başka şehrin adları, tekrarlar.
z: adın görünmeye başladığı yakınlık. Kaynak yalnızca ad ve yer verir; telefon ve kişi bilgisi alınmaz."""
import sys,json,re,collections,unicodedata
import pyarrow.parquet as pq
from shapely import from_wkb
on=sys.argv[1]
oku=lambda t:[(from_wkb(p.pop('geometry')),p) for p in pq.read_table(f'{on}-{t}.parquet').to_pylist()]
ham=lambda p:((p['names'] or {}).get('primary') or '').strip()
AK=next(g for g,p in oku('division_area') if p['subtype']=='county' and ham(p)=='Akhisar')
def duz(s): # karşılaştırma: küçük harf, Türkçe işaretsiz, yalnızca harf ve rakam
    s=unicodedata.normalize('NFKD',s.replace('İ','i').replace('I','i').replace('ı','i')).lower()
    return re.sub(r'[^a-z0-9]','',''.join(c for c in s if not unicodedata.combining(c)))
kuc=lambda s:s.replace('İ','i').replace('I','ı').lower()
buy=lambda s:(s[:1].replace('i','İ').replace('ı','I').upper()+s[1:])
def kelime(w):
    harf=[c for c in w if c.isalpha()]
    if not harf:return w
    if re.search(r'[a-zçğıöşü].*[A-ZÇĞİÖŞÜÌ]',w) and not re.fullmatch(r"[A-ZÇĞİÖŞÜ][a-zçğıöşü]+(['’\-&.][A-ZÇĞİÖŞÜa-zçğıöşü]+)+",w) or re.match(r'[A-ZÇĞİÖŞÜ]{2,}[a-zçğıöşü]',w) or (len(harf)>3 and w.upper()==w) or w==w.lower() and len(harf)>2:
        return buy(kuc(w.replace('Ì','İ')))
    return w
YAZIM=[(re.compile(r'\b'+a+r'\b'),b) for a,b in (l.split('>') for l in '''Ilk>İlk
Ilkokulu>İlkokulu
Ilk[öo][ğg]retim>İlköğretim
Imam>İmam
In[şs]aat>İnşaat
Ismail>İsmail
Ihsan>İhsan
Ibrahim>İbrahim
Ilyas>İlyas
Ismet>İsmet
Ilke>İlke
Ileti[şs]im>İletişim
Imalatcilar>İmalatçılar
I[şs]itme>İşitme
Is>İş
Parki>Parkı
Kuafor>Kuaför
Kuaforu>Kuaförü
Universitesi>Üniversitesi
Sehit>Şehit
Okuku>Okulu
Camiİ>Camii
Kofte>Köfte
Kofteci>Köfteci
C[ıi]g>Çiğ
Çig>Çiğ
D[uü]g[uü]n>Düğün
Yapi>Yapı
Sinav>Sınav
Doga>Doğa
Gida>Gıda
Uzm\\.dr\\.>Uzm. Dr.
Pharmacy>Eczanesi
Yil>Yıl
Muzesi>Müzesi
Dunyasi>Dünyası
Firini>Fırını
Ustanin>Ustanın'''.split('\n'))]
def temiz(n):
    n=''.join(c for c in unicodedata.normalize('NFC',n) if unicodedata.category(c)[0] in 'LNPZ' or c in '+&')
    n=re.sub(r'(?:\+?9?0?[\s(]*)?\d{3}[\s)]*\d{3}[\s]*\d{2}[\s]*\d{2}','',n) # telefon numarası
    n=re.split(r'\s[-–|/•:]+\s|\s*[|(]|,\s|\s7/24',n)[0]
    n=re.sub(r'\s+',' ',n).strip(' .-–,*"“”&')
    n=' '.join(kelime(w) for w in n.split(' '))
    n=re.sub(r"^Akhisar (?=\S+ \S+ \S)|\s+Akhisar$",'',n) if not re.search(r'(Belediye|Devlet|Lise|Müze|Gar\b|Kaymakam|Stad)',n) else n
    for r,b in YAZIM:n=r.sub(b,n)
    n=n.replace('_',' ')
    return re.sub(r'\b(Ve|İle)\b',lambda m:kuc(m[0]),n)
KOY={duz(re.sub(r'\s+(Mahallesi|Köyü)$','',ham(p))) for g,p in oku('division') if ham(p)}
YER=re.compile(r'(mahallesi|mah|mh|koyu|beldesi|kasabasi|koy)$')
SEHIR=re.compile(r'kusadasi|izmir|istanbul|ankara|bursa|balikesir|bergama|kirkagac|turgutlu|salihli|saruhanli|golmarmara|gordes|pamukcu|soma(?!d)|alasehir|bandirma|aydin|denizli|antalya')
def gecerli(n):
    d=duz(n)
    return 3<=len(d) and len(n)<=40 and d not in KOY and d not in('akhisar','manisa','turkiye','cami','camii','tuvalet','merkez','ofis','magaza','market','kafe','cafe','restaurant','okul') and not YER.search(d) and not SEHIR.search(d) and not re.search(r'adayi|satilik|kiralik|com(tr)?$|^www|ogrenciservisi|akhisarmanisa$|(sokak|sk|cadde|caddesi|cad|karayolu|bulvari)$|mahallesiakhisar|(ustgecidi|koprusu|mevkii)$|^(akhisar|kayalioglu)n?da$|instagram|facebook',d)
G=[]
def ekle(g,n,k,z,guc):
    n=temiz(n)
    if gecerli(n):G.append((guc,g.centroid,n,k,z))
# 1) OpenStreetMap: bina ve alan adları
OKUL={'school','university','college','kindergarten','education'}
for t in('building','land_use','ad-building','ad-infrastructure'):
    try:l=oku(t)
    except FileNotFoundError:continue
    for g,p in l:
        n,c=ham(p) if 'names' in p else '',p.get('class')
        if not n or not AK.contains(g.centroid) or c in('airfield','railway','residential_railway','construction','military') or re.search(r'Lojman|Baraka|Deposu|İstasyon binas|Kazı|Köprü|Viyad|Otoyol|demiryolu',n):continue
        if t=='ad-infrastructure':
            if c in('charging_station','bus_station','railway_station'):ekle(g,n,'kamu',16,3)
            continue
        if re.search(r'Sitesi|Konut|Apart|Towers|Blok|Rezidans',n) or c in('residential','apartments'):ekle(g,n,'site',16,3)
        elif c in('retail','commercial'):ekle(g,n,'alis',16,3)
        else:ekle(g,n,'kamu',15 if c in('hospital','university','stadium','theme_park') else 16,3)
# 2) iş yerleri
K={'kamu':r'worship|school|preschool|education|learning|college|campus|park$|plaza|stadium|government|community|courthouse|police|fire_station|library|museum|train_station|public_|cultural_center|cemetery|post_office',
   'saglik':r'hospital|health|clinic|pharmacy|dental|doctor|medical|diagnostics|medicine|optometr',
   'yeme':r'restaurant|eatery|cafe|coffee|bakery|bar$|beverage_venue|food_and_drink|dessert|brewery|winery|lounge'}
AD_TUR=[(re.compile(r,re.I),y) for r,y in((r'okul|ilk[öo][ğg]retim|lisesi$','kamu'),(r'veteriner|araç muayene|halı saha',"alis"),(r'kuaf[öo]r|berber|g[üu]zellik|sal?on|market|d[üu][ğg][üu]n|emlak|gayrimenkul|\boto\b|fabrika|ticaret$|petshop|spor|tarım|makin[ae]',"alis"),(r'eczane|hastane|sa[ğg]l[ıi][kğg]|muayene|di[şs] hek|fizyoterap|psikolo|diyetisyen|\bdr\.|\basm\b|klini[kğ]i?$','saglik'),(r'okul|lisesi|\bcami|mescid|park[ıi]$|m[üu]ftü|belediye|m[üu]zesi|kaymakam|\byurdu|mezarl|postane|\bptt\b|itfaiye|vergi dairesi|adliye','kamu'),(r'caf[eé]|kafe|kahve|restoran|restau?rant|lokanta|köfte|kebap|pide|börek|pasta|fırın|çay\b|döner','yeme'))]
P=[(g,ham(p),p['basic_category'] or '',p['confidence'] or 0) for g,p in oku('place') if ham(p) and AK.contains(g)]
yigin=collections.Counter((round(g.x,4),round(g.y,4)) for g,*_ in P)
say=collections.Counter()
for g,n,c,f in P:
    if f<.55:say['güven']+=1;continue
    if yigin[round(g.x,4),round(g.y,4)]>5:say['yığın']+=1;continue
    if re.search(r'forest|lake|mountain|farm$|military|nature|river|beach|island|sport_league|political',c):say['tür']+=1;continue
    site=re.search(r'(Sitesi|Konutları|Evleri|Apartmanı|Apt\.?|Rezidans)$',n)
    if c=='historic_site' and not site and f<.8:say['tür']+=1;continue
    k='site' if site else next((k for k,r in K.items() if re.search(r,c)),'alis')
    if k!='site':
        for r,y in AD_TUR:
            if r.search(n):k=y;break
    buyuk=c in('hospital','college_university','stadium_arena','shopping_mall','train_station') and f>=.85
    ekle(g,n,k,15 if buyuk else 16 if k in('kamu','site') and f>=.75 else 17 if f>=.77 else 18,f)
# tekrar: aynı ya da birbirini içeren ad 150 m içinde bir kez (kamu ve sitelerde komşu karelerde, yaklaşık 300 m)
kal=[];izgara=collections.defaultdict(list)
for o in sorted(G,key=lambda x:-x[0]):
    d=duz(o[2]);h=(int(o[1].x/.002),int(o[1].y/.0015));ayni=False
    for i in(-1,0,1):
        for j in(-1,0,1):
            for e,x,y in izgara[h[0]+i,h[1]+j]:
                if (abs(x-o[1].x)<.0018 and abs(y-o[1].y)<.0014 or o[3] in('kamu','site') and len(d)>9) and (e==d or min(len(e),len(d))>5 and (e in d or d in e)):ayni=True
    if ayni:say['tekrar']+=1;continue
    izgara[h].append((d,o[1].x,o[1].y));kal.append(o)
with open(f'{on}-isyeri.jsonl','w') as f:
    for guc,g,n,k,z in sorted(kal,key=lambda x:(x[4],-x[0])):
        f.write(json.dumps({'type':'Feature','properties':{'k':k,'ad':n,'z':z},'geometry':{'type':'Point','coordinates':[round(g.x,6),round(g.y,6)]}},ensure_ascii=False)+'\n')
print(len(kal),'yer',collections.Counter(o[3] for o in kal),collections.Counter(o[4] for o in kal),'elenen',dict(say))
