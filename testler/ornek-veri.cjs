// Tamamen uydurma örnek veri
const G=n=>new Date(Date.UTC(2026,11,23+n)).toISOString().slice(0,10),T=n=>G(n)+'T09:00:00.000Z';
const ek=(o,i)=>Object.assign({olusturma:T(-40+i),guncelleme:T(-3),olusturan:'a1',guncelleyen:'a2'},o);
const L=[
 {id:'l1',fotolar:[{id:'f1'},{id:'f2'},{id:'f3'}],belgeler:[{id:'b1',ad:'tapu.pdf',boyut:12345}],baslik:'Moda 3+1 deniz manzaralı',ilanNo:'PM-1',tur:'Satılık',kategori:'Daire',durum:'Aktif',fiyat:8500000,paraBirimi:'TL',yetki:G(5),il:'İstanbul',ilce:'Kadıköy',mahalle:'Moda',adres:'Bahariye 1',oda:'3+1',brut:140,net:120,kat:'3',katSayisi:6,binaYasi:0,isitma:'Kombi (doğalgaz)',tapu:'Kat mülkiyeti',krediye:'Evet',ozellikler:['Balkon','Asansör'],portalSahibinden:'https://www.sahibinden.com/ilan/x-1234567',sahipId:'c4',danismanId:'a1',not:'Anahtar ofiste',etiketler:['acil'],aciklama:'Ferah <b>daire</b>',fiyatGecmisi:[{tarih:G(-30),fiyat:9000000},{tarih:G(-5),fiyat:8500000}],durumGecmisi:[{tarih:T(-30),durum:'Taslak',kim:'a1'},{tarih:T(-28),durum:'Aktif',kim:'a1'}],emsaller:[{ad:'Emsal A',kaynak:'Portföy',durum:'Satıldı',fiyat:8000000,net:118,gun:30},{ad:'Emsal B',durum:'Satıldı',fiyat:7600000,net:115,gun:''},{ad:'Emsal C',durum:'İlanda',fiyat:9000000,net:125,gun:12}],pazarlama:['Açık ev günü'],analizTarihi:G(-2)},
 {id:'l2',baslik:'Ataşehir kiralık 2+1',tur:'Kiralık',kategori:'Daire',durum:'Aktif',fiyat:35000,il:'İstanbul',ilce:'Ataşehir',oda:'2+1',net:85,danismanId:'a2',sahipAd:'Eski Sahip',sahipTel:'0532 111 22 33',yetki:G(-3)},
 {id:'l3',baslik:'Akhisar arsa',tur:'Satılık',kategori:'Arsa',durum:'Opsiyonlu',fiyat:120000,paraBirimi:'USD',il:'Manisa',ilce:'Akhisar',mahalle:'Hürriyet',yuzolcum:1200,adaParsel:'12 / 5',imar:'Konut imarlı',kaks:1.5},
 {id:'l4',baslik:'Eksik ilan',tur:'Satılık',kategori:'Dükkan',durum:'Aktif',fiyat:1000000,ornek:true},
 {id:'l5',baslik:'Satılmış daire',tur:'Satılık',kategori:'Daire',durum:'Satıldı',fiyat:5000000,il:'İstanbul',ilce:'Kadıköy',mahalle:'Göztepe',oda:'3+1',net:100,danismanId:'a1'},
 {id:'l6',baslik:'Arşivlik',tur:'Satılık',kategori:'Villa',durum:'Satıldı',fiyat:15000000,il:'İzmir',ilce:'Urla',oda:'4+1',net:200,guncelleme:T(-200)},
 {id:'l7',baslik:'Taslak hazır',taslak:true,tur:'Satılık',kategori:'Daire',durum:'Aktif',fiyat:3000000,il:'Manisa',ilce:'Akhisar',oda:'2+1',net:90,kaynakPortal:'Sahibinden',sbMetin:'İlan Tarihi 12 Aralık 2026\nManisa / Akhisar / Hürriyet Mh.\nBanyo Sayısı 2',portalSahibinden:'https://www.sahibinden.com/ilan/emlak-konut-satilik-akhisar-2-plus1-1345959874'},
 {id:'l8',baslik:'Taslak eksik',taslak:true,tur:'Satılık',kategori:'Daire',durum:'Aktif',kaynakPortal:'Sahibinden'},
 {id:'l9',baslik:'Silinmiş ilan',tur:'Satılık',durum:'Aktif',fiyat:1,silindi:true,silinmeTarihi:T(-2),silen:'a1'},
 {id:'l10',baslik:'Suadiye 3+1',tur:'Satılık',kategori:'Daire',durum:'Pasif',fiyat:9900000,il:'İstanbul',ilce:'Kadıköy',mahalle:'Suadiye',oda:'3+1',net:130,danismanId:'a2',etiketler:['yatırım']}
];
const C=[
 {id:'c1',ad:'Ali Alıcı',tel:'0532 123 45 67',eposta:'ali@ornek.com',tip:'Alıcı',sicaklik:'Sıcak',kaynak:'Referans',danismanId:'a1',sonGorusme:G(-10),etiketler:['kredili'],not:'Acele',talepler:[{islem:'Satılık',kategori:'Daire',oda:'3+1',bolge:'Kadıköy',butceMin:7000000,butceMax:9000000,paraBirimi:'TL',aktif:true},{islem:'Kiralık',kategori:'',oda:'',bolge:'Ataşehir',butceMin:'',butceMax:40000,paraBirimi:'TL',aktif:false}],hareketler:[{tarih:T(-4),ne:'Sıcaklık: Ilık → Sıcak',kim:'a1'}],kvkkRiza:'Evet',kvkkTarih:G(-20),kvkkYontem:'Yazılı form',izinArama:true},
 {id:'c2',ad:'Kira Kiracı',tel:'0533 222 33 44',tip:'Kiracı',sicaklik:'Ilık',danismanId:'a2',oda:'2+1',bolge:'Ataşehir',butceMax:40000},
 {id:'c3',ad:'Ali A.',tel:'+90 532 1234567',tip:'Yatırımcı',sicaklik:'Soğuk'},
 {id:'c4',ad:'Sevgi Satıcı',tel:'123',eposta:'bozuk',tip:'Satıcı',sicaklik:'Ilık',danismanId:'a1'},
 {id:'c5',ad:'Örnek Kişi',tip:'Alıcı',sicaklik:'Ilık',ornek:true,kategori:'Arsa',butceMax:200000}
];
const D=[
 {id:'d1',baslik:'Moda satışı',asama:'Teklif',musteriId:'c1',ilanId:'l1',islem:'Satış',tutar:8300000,komisyon:2,taraf:'Çift taraf',beklenenTarih:G(10),danismanId:'a1',ikinciDanismanId:'a2',ikinciPay:40,teklifler:[{tarih:G(-2),tutar:8000000,taraf:'Alıcı',durum:'Bekliyor',not:'peşin'}],asamaGecmisi:[{asama:'Yeni talep',tarih:T(-30)},{asama:'Teklif',tarih:T(-20)}]},
 {id:'d2',baslik:'Ataşehir kiralama',asama:'Kapora',musteriId:'c2',ilanId:'l2',islem:'Kiralama',tutar:35000,beklenenTarih:G(-1),kaporaTutar:10000,kaporaTarih:G(-4),kaporaKimden:'Kira',danismanId:'a2'},
 {id:'d3',baslik:'Kazanılan',asama:'Kazanıldı',musteriId:'c1',ilanId:'l5',islem:'Satış',tutar:5000000,komisyon:2,kapanis:T(-6),danismanId:'a1',adimlar:{dask:true}},
 {id:'d4',baslik:'Kaybedilen',asama:'Kaybedildi',islem:'Satış',tutar:100000,paraBirimi:'EUR',kayipNedeni:'Fiyat',kayipNot:'Pahalı',kapanis:T(-7)},
 {id:'d5',baslik:'Yeni talep fırsatı',asama:'Yeni talep',islem:'Satış',tutar:2000000,danismanId:'a1'},
 {id:'d6',baslik:'Tapu aşaması',asama:'Tapu / Sözleşme',islem:'Satış',tutar:4000000,danismanId:'a1',olusturma:T(-10)},
 {id:'d7',baslik:'Kasım kazancı',asama:'Kazanıldı',islem:'Satış',tutar:3000000,komisyon:3,kapanis:T(-40),danismanId:'a2'}
];
const V=[
 {id:'t1',baslik:'Moda gösterimi',tur:'Gösterim',tarih:G(0),saat:'12:30',sure:45,musteriId:'c1',ilanId:'l1',danismanId:'a1',hatirlatma:'1 saat önce'},
 {id:'t2',baslik:'Gecikmiş arama',tur:'Arama',tarih:G(-2),danismanId:'a2',musteriId:'c2'},
 {id:'t3',baslik:'Tapu randevusu',tur:'Tapu randevusu',tarih:G(1),saat:'10:00',tekrar:'Haftalık',danismanId:'a1',not:'Kimlik'},
 {id:'t4',baslik:'Biten görev',tur:'Gösterim',tarih:G(-1),tamam:true,musteriId:'c1',danismanId:'a1'},
 {id:'t5',baslik:'Uzak görev',tur:'Toplantı',tarih:G(20)}
];
const A=[{id:'e1',tur:'Gösterim',tarih:G(-1),saat:'15:00',ozet:'Gezildi',musteriId:'c1',ilanId:'l1',firsatId:'d1',sonuc:'Beğendi',sonucNot:'Eşiyle gelecek',danismanId:'a1'},{id:'e2',tur:'Arama',tarih:G(-10),ozet:'Görüşüldü',musteriId:'c1',danismanId:'a1'}];
module.exports={settings:{ofisAd:'Örnek Ofis',danisman:'Deneme',tel:'0212 111 22 33',belge:'123',slogan:'Tanıtım',ofisPayi:50,kur:{USD:42,EUR:49},kurTarih:G(-1),hedefOfis:500000,hedefler:{a1:200000}},
 team:[{id:'a1',ad:'Ayşe Yılmaz',tel:'0532 000 00 01',rol:'Yönetici',renk:'#1F3B67'},{id:'a2',ad:'Burak Demir',tel:'',rol:'Danışman',renk:'#2E63C4'}],
 listings:L.map(ek),clients:C.map(ek),deals:D.map(ek),tasks:V.map(ek),activities:A.map(ek)};
