"""Yerleşim ve mahalle adları → yerler.json : [ad, enlem, boylam, tür] (ilk açılışta haritayı doğru mahalleye götürmek için)"""
import sys,json
o=[]
for l in open(sys.argv[1]):
    f=json.loads(l);p=f['properties'];k={'sehir':1,'ilce':1,'koy':2,'mah':3}.get(p['k'])
    if k: x,y=f['geometry']['coordinates'];o.append([p['ad'],round(y,4),round(x,4),k])
json.dump(o,open(sys.argv[2],'w'),ensure_ascii=False,separators=(',',':'));print(len(o))
