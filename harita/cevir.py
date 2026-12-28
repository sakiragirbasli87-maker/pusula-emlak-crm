"""Overture verisini harita katmanlarına çevirir: cevir.py ON KATMAN  (katman: yol|bina|zemin|ad|sinir)"""
import sys,json,re
import pyarrow.parquet as pq, shapely
from shapely import from_wkb,to_geojson
on,kat=sys.argv[1:3]
def oku(t,b=65536):
    f=pq.ParquetFile(f'{on}-{t}.parquet')
    for p in f.iter_batches(b):
        d=p.to_pydict();g=from_wkb(d.pop('geometry'));k=list(d)
        for i in range(len(g)): yield g[i],{a:d[a][i] for a in k}
def ad(n): return ((n or {}).get('primary') or '').strip()
out=open(f'{on}-{kat}.jsonl','w')
def yaz(g,p,mz,xz=None):
    out.write('{"type":"Feature","properties":%s,"geometry":%s}\n'%(json.dumps(dict(p,mz=mz),ensure_ascii=False),to_geojson(g)))
if kat=='yol':
    S={'motorway':(1,6),'trunk':(1,6),'primary':(2,8),'secondary':(3,9),'tertiary':(4,11),'unclassified':(5,12),'residential':(5,12),'living_street':(5,12),'pedestrian':(6,13),'service':(6,14),'unknown':(6,13),'track':(7,13),'footway':(7,14),'path':(7,14),'steps':(7,14),'cycleway':(7,14)}
    for g,p in oku('segment'):
        if p['subtype']=='rail': yaz(g,{'k':8},11);continue
        if p['subtype']!='road' or p['class'] not in S: continue
        k,z=S[p['class']];q={'k':k};n=ad(p['names'])
        if n:q['ad']=n
        yaz(g,q,z)
elif kat=='bina':
    f=pq.ParquetFile(f'{on}-building.parquet')
    for b in f.iter_batches(100000,columns=['geometry']):
        j=to_geojson(shapely.set_precision(from_wkb(b['geometry'].to_pylist()),1e-6,mode='pointwise'))
        out.write(''.join('{"type":"Feature","properties":{},"geometry":%s}\n'%x for x in j if x))
elif kat=='zemin':
    for g,p in oku('water',2000):
        if g.geom_type in('Polygon','MultiPolygon'):
            if p['class']=='swimming_pool':continue
            yaz(g,{'k':'su'},5 if g.area>1e-3 else 9 if g.area>1e-5 else 12)
        elif g.geom_type.endswith('LineString') and p['class'] in('river','canal','stream'): yaz(g,{'k':'dere'},9 if p['class']=='river' else 13)
    Y={'park','garden','pitch','playground','stadium','village_green','grass','forest','wood','nature_reserve','cemetery','golf_course','dog_park','recreation_ground'}
    for t in('land_use','land'):
        for g,p in oku(t,2000):
            if g.geom_type not in('Polygon','MultiPolygon'):continue
            c=p['class'];k='yesil' if c in Y else 'kurum' if c in('school','university','college','hospital','education','kindergarten') else 'sanayi' if c in('industrial','commercial','retail','works') else None
            if k: yaz(g,{'k':k},8 if g.area>1e-4 else 11 if g.area>1e-6 else 13)
elif kat=='sinir': # iğnenin mahallesi ve ilçesi; ekranda çizilmez
    for g,p in oku('division_area',500):
        t={'county':'ilce','macrohood':'mah','neighborhood':'mah'}.get(p['subtype']);n=ad(p['names'])
        if t and n: out.write('{"type":"Feature","properties":%s,"geometry":%s}\n'%(json.dumps({'k':t,'ad':n},ensure_ascii=False),to_geojson(g)))
elif kat=='ad':
    al=[]
    for g,p in oku('division'):
        n=ad(p['names']);s=p['subtype']
        if not n:continue
        if s in('macrohood','neighborhood','microhood'):
            if s=='microhood':continue
            n=re.sub(r'\s+(Mahallesi|Mah\.?|Mh\.?)$','',n);al.append((g.centroid,n,'mah'))
        elif s=='locality': al.append((g.centroid,n,{'city':'sehir','town':'ilce'}.get(p['class'],'koy')))
    gor=[]
    for g,n,k in sorted(al,key=lambda x:['sehir','ilce','koy','mah'].index(x[2])):
        if any(a==n.lower() and abs(h.x-g.x)<.03 and abs(h.y-g.y)<.03 for a,h in gor):continue
        gor.append((n.lower(),g));yaz(g,{'k':k,'ad':n},{'sehir':5,'ilce':8,'koy':11,'mah':12}[k])
    N={'okul':('elementary_school','middle_school','high_school','college_university'),'hastane':('hospital',),'cami':('muslim_place_of_worship',),'park':('park',),'resmi':('courthouse','police_station','fire_station'),'durak':('train_station',)}
    gor=set();AK=next((from_wkb(p['geometry']) for p in pq.read_table(f'{on}-division_area.parquet').to_pylist() if p['subtype']=='county' and ad(p['names'])=='Akhisar'),None) # Akhisar'ın yerleri isyeri.py'den gelir
    for g,p in oku('place'):
        n=ad(p['names'])
        if not n or len(n)>42 or (p['confidence'] or 0)<.75:continue
        k=next((k for k,l in N.items() if p['basic_category'] in l),None)
        a=(n.lower(),round(g.x,3),round(g.y,3))
        if k and a not in gor and not(AK and AK.contains(g)): gor.add(a);yaz(g,{'k':k,'ad':n},14)
    print(len(gor),'nokta')
