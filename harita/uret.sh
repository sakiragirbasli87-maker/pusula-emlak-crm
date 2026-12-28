# Harita dosyasını üretir. Boş bir klasörde: pip install pyarrow shapely; apt-get install tippecanoe (2.49)
#   python3 …/harita/al.py 26.85,38.05,29.25,39.45 man segment,water,land_use,land,division,division_area,place,building   (sürüm: al.py içindeki R)
#   Akhisar'da adı yazan bina ve tesisler: python3 …/harita/al.py 27.45,38.72,28.2,39.27 man-ad building,infrastructure ad
#   bash …/harita/uret.sh man 26.9,38.1,29.2,39.4 manisa.pmtiles
#   python3 …/harita/yerler.py man-ad.jsonl …/harita/yerler.json && npm run harita
#   npx wrangler r2 object put pusula-dosyalar/harita/YIL-AY.pmtiles --file manisa.pmtiles --remote
# tippecanoe 2.49'da öğe başına minzoom bozuk olduğundan yakınlık sınırı süzgeçle (mz) verilir.
D=$(cd "$(dirname "$0")" && pwd)
on=$1; for k in yol bina zemin ad sinir; do python3 -I "$D/cevir.py" $on $k & done; python3 -I "$D/isyeri.py" $on & wait
tippecanoe -q -f -Z14 -z14 -o $on-1.mbtiles -l bina --clip-bounding-box=$2 --drop-smallest-as-needed -P $on-bina.jsonl & a=$!
tippecanoe -q -f -Z5 -z14 -r1 -o $on-2.mbtiles --clip-bounding-box=$2 -J "$D/suzgec.json" --drop-smallest-as-needed -L yol:$on-yol.jsonl -L zemin:$on-zemin.jsonl -L ad:$on-ad.jsonl & b=$!
tippecanoe -q -f -Z14 -z14 -o $on-3.mbtiles -l sinir --clip-bounding-box=$2 $on-sinir.jsonl & c=$!
tippecanoe -q -f -Z14 -z14 -r1 -o $on-4.mbtiles -l yer --clip-bounding-box=$2 $on-isyeri.jsonl & e=$!
wait $e && wait $c && wait $a && wait $b || exit 1
rm -f $3; tile-join -q -f -pk -x mz -o $3 $on-2.mbtiles $on-1.mbtiles $on-3.mbtiles $on-4.mbtiles && ls -la $on-?.mbtiles $3
