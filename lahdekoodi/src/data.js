/* ===== Kalasopan luvut: kalat, syötit, välineet, paikat ja tilaukset ===== */
const RANGE = 16; // näkyvän veden syvyys metreinä rannasta poispäin

// Kalat. Paino kg, price = €/kg, win = vastaiskun aikaikkuna (s), base = tärppien perustiheys (1/s).
// band = mielisyvyys [alkaa, täysi, täysi, loppuu] metreinä; bottom = pohjakala, ottaa näin läheltä pohjaa (m).
// chase = pitää liikkuvasta syötistä, shy = säikkyy liikettä.
const SP = {
  salakka: { name: 'Salakka', part: 'salakkaa', min: .010, max: .040, skew: 1.3, price: 15, win: .75, base: .2, band: [0, .3, .7, 1.15] },
  kiiski: { name: 'Kiiski', part: 'kiiskeä', min: .020, max: .060, skew: 1.3, price: 13, win: 1.0, base: .16, bottom: .35, shy: .4 },
  sarki: { name: 'Särki', part: 'särkeä', min: .060, max: .300, skew: 1.8, price: 12, win: 1.0, base: .11, band: [.5, .9, 1.6, 2.2], shy: .3 },
  ahven: { name: 'Ahven', part: 'ahventa', min: .080, max: 1.5, skew: 2.2, price: 16.5, win: 1.25, base: .05, band: [.6, 1.1, 2.6, 3.4], nearBottom: true, chase: 1.6 },
  lahna: { name: 'Lahna', part: 'lahnaa', min: .4, max: 2.5, skew: 1.8, price: 14, win: 1.5, base: .022, bottom: .4, shy: .6, minD: 1.6 },
  suutari: { name: 'Suutari', part: 'suutaria', min: .5, max: 2.5, skew: 1.8, price: 22, win: 1.6, base: .014, bottom: .3, shy: .7 },
  sayne: { name: 'Säyne', part: 'säynettä', min: .5, max: 2.0, skew: 1.6, price: 20, win: 1.1, base: .022, band: [.5, .8, 1.6, 2.3] },
  hauki: { name: 'Hauki', part: 'haukea', min: .8, max: 12, skew: 3.2, price: 15, win: 1.3, base: .013, band: [.5, .9, 2.4, 3.4], chase: 2 },
  taimen: { name: 'Taimen', part: 'taimenta', min: 1, max: 5, skew: 2, price: 70, win: .9, base: .0015, band: [.4, .8, 1.6, 2.2], chase: .5 },
  kuha: { name: 'Kuha', part: 'kuhaa', min: .5, max: 6, skew: 2.6, price: 26, win: 1.1, base: .02, bottom: 1.0, chase: .8 },
  siika: { name: 'Siika', part: 'siikaa', min: .3, max: 2.5, skew: 1.8, price: 30, win: .8, base: .03, band: [1.6, 2.4, 4.5, 6], shy: .5 },
  made: { name: 'Made', part: 'madetta', min: .5, max: 4, skew: 2, price: 24, win: 1.6, base: .03, bottom: .3, shy: .8 },
  harjus: { name: 'Harjus', part: 'harjusta', min: .15, max: 1.6, skew: 2.2, price: 28, win: .9, base: .04, band: [0, .3, 1.2, 1.7], shy: .2 },
  rautu: { name: 'Rautu', part: 'rautua', min: .2, max: 3.5, skew: 2.2, price: 38, win: .95, base: .016, band: [1.5, 2.5, 6, 8], chase: 1 },
  lohi: { name: 'Lohi', part: 'lohta', min: 3, max: 16, skew: 2.2, price: 40, win: 1, base: 0, band: [.3, .6, 2, 3], chase: 1, take: .45 },
  vanhin: { name: 'Järven vanhin', part: 'Järven vanhinta', min: 14, max: 17, skew: 1, price: 30, win: 1.6, base: .007, band: [.8, 1.2, 6, 8], chase: 1 }
};
const SP_ORDER = ['salakka', 'kiiski', 'sarki', 'ahven', 'lahna', 'suutari', 'sayne', 'hauki', 'taimen', 'kuha', 'siika', 'made', 'harjus', 'rautu', 'lohi', 'vanhin'];

// Väsytystyylit: jokainen laji potkii omalla tavallaan.
// run/calm = syöksyn ja tauon kesto (s), rp = syöksyn voima, cp = jatkuva veto tauolla, drain = väsymisnopeus,
// spike = äkkinykäisyjä sekunnissa (päänpudistus), jump = hyppyjä sekunnissa syöksyn aikana (siima löystyy).
const STYLE = {
  ahven: { tip: 'Ahven nykii tiheään ja lyhyesti.', run: [.3, .55], calm: [.45, .9], rp: 1.0, cp: .12 },
  sarki: { tip: 'Särki antaa periksi helposti.', run: [.4, .7], calm: [1.2, 2.2], rp: .7, cp: .08 },
  lahna: { tip: 'Lahna painaa leveällä kyljellään tasaisesti vastaan.', run: [1.2, 2.0], calm: [1.5, 2.5], rp: .75, cp: .32, drain: .7 },
  suutari: { tip: 'Suutari tekee pitkiä, sitkeitä syöksyjä kohti kaislikkoa.', run: [1.7, 2.9], calm: [.9, 1.5], rp: 1.15, cp: .2, drain: .8 },
  sayne: { tip: 'Säyne ryntää virran mukana nopeasti.', run: [.8, 1.4], calm: [.6, 1.1], rp: 1.2, cp: .15, drain: 1.1 },
  hauki: { tip: 'Hauki räjähtää syöksyyn ja pudistaa päätään: jätä kiristykseen varaa.', run: [.5, 1.1], calm: [1.4, 2.6], rp: 1.5, cp: .1, spike: .55 },
  taimen: { tip: 'Taimen hyppii: siima löystyy äkkiä, vedä heti perään.', run: [.6, 1.0], calm: [.5, .9], rp: 1.3, cp: .12, jump: .3, drain: 1.1 },
  kuha: { tip: 'Kuha painaa pohjaa kohti ja ravistaa välillä päätään.', run: [.9, 1.5], calm: [.8, 1.4], rp: 1.1, cp: .25, spike: .1 },
  siika: { tip: 'Siialla on pehmeä suu: pidä kiristys vihreällä. Liian kova veto repii koukun irti.', run: [.5, .9], calm: [.7, 1.2], rp: .9, cp: .1, soft: true },
  made: { tip: 'Made kiemurtelee raskaana pohjassa ja painaa koko ajan vastaan.', run: [.4, .7], calm: [.3, .5], rp: .8, cp: .42, drain: .8 },
  harjus: { tip: 'Harjus levittää ison selkäevänsä virtaan ja kieputtaa. Pehmeä suu: pidä tasainen, kevyt veto.', run: [.4, .8], calm: [.4, .7], rp: .9, cp: .3, soft: true },
  rautu: { tip: 'Rautu painuu syvälle ja kiertää kehää. Pidä tasainen veto.', run: [.9, 1.5], calm: [.6, 1.1], rp: 1.1, cp: .22 },
  lohi: { tip: 'Lohi ryntää alavirtaan ja hyppää. Kun se pysähtyy, vedä: silloin saat sen takaisin ylävirtaan. Jos se pääsee ruudun oikeaan reunaan, se karkaa.', run: [1.2, 2.1], calm: [1.0, 1.7], rp: 1.4, cp: .2, jump: .2, drain: 1.2, down: .19 },
  vanhin: { tip: 'Järven vanhin! Pitkät syöksyt ja rajut päänpudistukset: anna siiman juosta ja väsytä rauhassa.', run: [1.1, 2.0], calm: [1.0, 1.8], rp: 1.3, cp: .26, spike: .16, drain: .85 }
};

// Syötit. k = yleinen syöntikerroin; BM = lajikohtaiset kertoimet (puuttuva = 1).
const BAITS = {
  dug: { name: 'Kaivetut', long: 'Kaivetut madot', k: 1 },
  moto: { name: 'Motomadot', long: 'Motomato-rasia', k: 1.3, box: 20, price: 3, ds: 'Kalat ottavat näihin vähän paremmin kuin maasta kaivettuihin.' },
  toukka: { name: 'Toukat', long: 'Toukkarasia', k: 1, box: 20, price: 6, ds: 'Salakka ja särki ottavat nopeammin. Ahven ei juuri välitä.' },
  taikina: { name: 'Taikina', long: 'Taikinapurkki', k: 1, box: 15, price: 5, ds: 'Särki, lahna, suutari ja säyne. Ahven ja hauki eivät koske.' },
  taky: { name: 'Täky', long: 'Täkykala', k: 1 },
  // perhot: käytössä vain perhopaikoilla; perho ei kulu, mutta lähtee siiman katketessa
  pintaperho: { name: 'Pinta', long: 'Pintaperho', k: 1, fly: true, box: 3, price: 10, ds: 'Kelluu pinnalla. Paras, kun hyönteisiä kuoriutuu ja kalat nousevat pintaan. Vastaisku vasta, kun kala on kääntynyt.' },
  nymfi: { name: 'Nymfi', long: 'Nymfi', k: 1, fly: true, box: 3, price: 10, ds: 'Ui pinnan alla. Toimii aamulla ja päivällä, ja isot taimenet pitävät siitä. Vastaisku heti.' },
  streamer: { name: 'Streamer', long: 'Streamer', k: 1, fly: true, box: 2, price: 22, ds: 'Iso pikkukalaa matkiva perho. Isot taimenet iskevät siihen, ja lohikin joskus. Vastaisku heti.' },
  lohiperho: { name: 'Lohiperho', long: 'Lohiperho', k: 1, fly: true, box: 2, price: 30, ds: 'Värikäs putkiperho Lohijoen lohille. Vastaisku heti.' },
  // uistimet: sink = painuu, kun et kelaa (m/s), rise = nousee kelatessa; dive = vaapun uintisyvyys (kelluu, kun et kelaa)
  lippa: { name: 'Lippa', long: 'Lippauistin', k: 1.2, lure: true, box: 2, price: 12, sink: .5, rise: .3, ds: 'Välkkyvä pikku-uistin ahvenelle. Painuu hitaasti, kun et kelaa, ja nousee kelatessa.' },
  lusikka: { name: 'Lusikka', long: 'Lusikkauistin', k: 1.2, lure: true, box: 2, price: 18, sink: .8, rise: .35, ds: 'Painava hauenhoukutin. Painuu pohjaan, kun et kelaa, ja nousee hiljalleen kelatessa.' },
  jigi: { name: 'Jigi', long: 'Jigi', k: 1.2, lure: true, box: 2, price: 16, sink: 1.3, rise: .6, ds: 'Painuu nopeasti pohjaan ja hypähtää ylös kelatessa. Kuhan ja ison ahvenen herkku.' },
  vaappu1: { name: 'Pintavaappu', long: 'Pintavaappu (1 m)', k: 1.2, lure: true, box: 2, price: 24, dive: 1, ds: 'Kelluu, ja kelatessa sukeltaa metrin syvyyteen. Matalaan veteen ja kivikoihin.' },
  vaappu: { name: 'Vaappu', long: 'Vaappu (2,5 m)', k: 1.2, lure: true, box: 2, price: 28, dive: 2.5, ds: 'Kelluu, ja kelatessa sukeltaa 2,5 metriin. Yleisvaappu hauelle, taimenelle ja kuhalle.' },
  vaappu5: { name: 'Syvävaappu', long: 'Syvävaappu (5 m)', k: 1.2, lure: true, box: 2, price: 36, dive: 5, ds: 'Kelluu, ja kelatessa sukeltaa viiteen metriin. Kuhalle ja syvän reunan isoille.' }
};
const BAIT_ORDER = ['dug', 'moto', 'toukka', 'taikina', 'taky', 'lippa', 'lusikka', 'jigi', 'vaappu1', 'vaappu', 'vaappu5', 'pintaperho', 'nymfi', 'streamer', 'lohiperho'];
// Perhokalastus: mikä perho kelpaa millekin kalalle, ja miten vuorokaudenaika vaikuttaa (rise = kuinka vilkkaasti kalat nousevat pintaan)
const FM = { pintaperho: { harjus: 1.3, taimen: .8, lohi: .1 }, nymfi: { harjus: .8, taimen: 1.3, lohi: .15 }, streamer: { harjus: .15, taimen: 1.5, lohi: .6 }, lohiperho: { harjus: 0, taimen: .5, lohi: 1.4 } };
const FLYS = ['pintaperho', 'nymfi', 'streamer', 'lohiperho'];
const FLYTOD = { aamu: { pintaperho: .7, nymfi: 1.3, streamer: 1.3, lohiperho: 1.3, rise: .8 }, paiva: { pintaperho: .9, nymfi: 1, streamer: .8, lohiperho: .7, rise: .6 }, ilta: { pintaperho: 1.5, nymfi: .8, streamer: 1.2, lohiperho: 1.3, rise: 1.5 }, yo: { pintaperho: 1.2, nymfi: .9, streamer: 1.1, lohiperho: 1.1, rise: 1.2 } };
const FLYGUIDE = ['Kalat näkyvät: rengas pinnassa kertoo, missä kala on.', 'Virta kulkee vasemmalta oikealle. Laske perho metrin tai pari kalan vasemmalle puolelle ja anna virran tuoda se kalalle. Suoraan päälle laskettu perho säikäyttää.', 'Ilmaheitto: napauta, kun mittarin merkki on vihreällä. Jokainen onnistunut heitto pidentää siimaa. Pidä sormi pohjassa, kun perho on oikealla kohdalla.', 'Syvyysmittarin tilalla näet, mikä perho ottaa juuri nyt parhaiten. Pintaperho on paras illalla ja yöttömässä yössä, nymfi aamulla ja päivällä.', 'Pintaperholla odota hetki ennen vastaiskua. Nymfillä, streamerilla ja lohiperholla iske heti.', 'Kun perho alkaa laahata, kala ei ota. Napautus korjaa siimaa kaksi kertaa, sen jälkeen pitää heittää uudelleen.'];
const LURES = ['lippa', 'lusikka', 'jigi', 'vaappu1', 'vaappu', 'vaappu5'];
const WORM = { lahna: .8, hauki: .1, taimen: .6, kuha: .05, rautu: .6, lohi: 0, vanhin: 0 };
// Syötti ja uistimen koko valikoivat saaliin koon: f = osuus paikan enimmäispainosta, max = ehdoton katto (kg), sk = muutos painojakaumaan (miinus = isompia).
// Madolla ja muilla pikkusyöteillä petokalat jäävät pieniksi; isot ottavat täkyyn ja isoihin uistimiin.
const WORMSIZE = { ahven: { max: .5, sk: .6 }, hauki: { max: 1.5, sk: 1 }, kuha: { max: 1, sk: 1 }, taimen: { max: 2, sk: .5 }, rautu: { max: 1.2, sk: .4 } };
const BAITSIZE = { dug: WORMSIZE, moto: WORMSIZE, toukka: WORMSIZE, taikina: WORMSIZE,
  taky: { hauki: { sk: -.3 }, kuha: { sk: -.3 }, ahven: { sk: -.3 } },
  lippa: { hauki: { f: .4, sk: .3 }, taimen: { f: .5, sk: .3 }, kuha: { f: .5, sk: .3 } },
  jigi: { hauki: { f: .6 } },
  lusikka: { hauki: { sk: -.5 }, taimen: { sk: -.3 }, ahven: { sk: -.5 } },
  vaappu1: { hauki: { f: .7 }, taimen: { f: .8 } },
  vaappu: { hauki: { sk: -.4 }, taimen: { sk: -.4 }, kuha: { sk: -.3 } },
  vaappu5: { hauki: { sk: -.6 }, taimen: { sk: -.5 }, kuha: { sk: -.5 } } };
const BM = {
  dug: WORM, moto: WORM,
  toukka: { salakka: 1.6, sarki: 1.4, sayne: .8, ahven: .5, kiiski: .6, lahna: .7, suutari: .4, hauki: 0, taimen: .9, kuha: .03, siika: 1.6, made: .5, harjus: 1.5, rautu: 1.2, lohi: 0, vanhin: 0 },
  taikina: { sarki: 1.5, lahna: 1.6, suutari: 1.3, sayne: 1.5, salakka: .5, ahven: 0, kiiski: .1, hauki: 0, taimen: 0, kuha: 0, siika: .3, made: 0, harjus: 0, rautu: 0, lohi: 0, vanhin: 0 },
  taky: { hauki: 1, ahven: .6, salakka: 0, kiiski: 0, sarki: 0, lahna: 0, suutari: 0, sayne: 0, taimen: .3, kuha: 1.4, made: 1.5, siika: 0, harjus: 0, rautu: .3, lohi: 0, vanhin: 1 },
  // uistimet: lajit, joita ei mainita, eivät ota uistimeen
  lippa: { ahven: 1.4, hauki: .7, taimen: .6, sayne: .4, kuha: .2, harjus: .8, rautu: .9 },
  jigi: { kuha: 1.5, ahven: 1.0, hauki: .5, made: .3, rautu: 1.1 },
  vaappu: { hauki: 1.3, taimen: 1.3, kuha: .7, ahven: .4, rautu: .8, vanhin: 1 },
  lusikka: { hauki: 1.4, taimen: .8, kuha: .5, ahven: .3, rautu: 1.3, vanhin: 1 },
  vaappu1: { hauki: 1.2, taimen: 1.2, ahven: .6, sayne: .3 },
  vaappu5: { kuha: 1.2, hauki: 1.1, taimen: 1.0, made: .2, rautu: 1.2, vanhin: 1 }
};
const TAKY_MAX = .15; // tätä kevyemmän kalan voi merkitä täkykalaksi

// Vuorokaudenaika vaikuttaa syöntiin
const TOD = [
  { id: 'aamu', name: 'aamu', m: { ahven: 1.2, hauki: 1.2, taimen: 1.5, kuha: 1.2, siika: 1.2, made: .2, harjus: 1.1, rautu: 1.4, vanhin: 1.3 } },
  { id: 'paiva', name: 'päivä', m: { sarki: 1.2, salakka: 1.2, lahna: .8, hauki: .8, taimen: .5, kuha: .5, made: .05, harjus: .9, rautu: .6 } },
  { id: 'ilta', name: 'ilta', m: { lahna: 1.3, suutari: 1.3, hauki: 1.2, sayne: 1.2, taimen: 1.4, kuha: 1.5, made: .6, harjus: 1.4, rautu: 1.2, vanhin: 1.3 } },
  { id: 'yo', name: 'yö', m: { kiiski: 1.3, lahna: 1.2, salakka: .5, sarki: .6, ahven: .7, kuha: 1.6, made: 2.5, siika: .5, harjus: 1.2, rautu: 1.1 } }
];
const TOD_SECS = 240; // yhden vuorokaudenajan kesto peliaikana

// Välineet: vapaa ja siimaa parannetaan pykälä kerrallaan
const RODS = [
  { name: 'Mato-onki', reach: 8, maxDepth: 2.0 },
  { name: 'Bambuonki', reach: 9.5, maxDepth: 2.5, price: 25 },
  { name: 'Teleskooppionki', reach: 11, maxDepth: 3.0, price: 60 },
  { name: 'Hiilikuituonki', reach: 12.5, maxDepth: 3.5, price: 140 },
  { name: 'Kilpaonki', reach: 14, maxDepth: 4.0, price: 300 }
];
const LINES = [
  { mm: '0,16', kg: 1 }, { mm: '0,18', kg: 1.5, price: 15 }, { mm: '0,22', kg: 2.2, price: 35 },
  { mm: '0,25', kg: 3, price: 70 }, { mm: '0,30', kg: 4.5, price: 130 }, { mm: '0,35', kg: 7, price: 240 },
  { mm: '0,40', kg: 10, price: 300 }, { mm: '0,50', kg: 15, price: 600 },
  { mm: '0,45', kg: 25, price: 800, grace: 1.4, name: 'Punottu siima', ds: 'Venymätön kuitusiima: sietää ylikiristystä selvästi pidempään ennen kuin katkeaa. Tehty järven suurimmille.' } // grace: kauanko siima kestää punaisella (tavallinen 0,85 s)
];
const GEAR = [
  { id: 'sumppu', name: 'Sumppu', price: 50, ds: 'Verkkopussi, jossa saalis pysyy vedessä tuoreena. Mukaan mahtuu 15 kg (ämpäriin 5 kg).', icon: 'keepnet' },
  { id: 'haavi', name: 'Haavi', price: 80, ds: 'Iso kala ei karkaa rannassa, ja sen saa ylös vähän aiemmin.', icon: 'net' },
  { id: 'liuku', name: 'Liukukoho', price: 90, ds: 'Koukun saa jopa 8 metrin syvyyteen. Tarpeen järven syvissä paikoissa.', icon: 'float' },
  { id: 'virveli', name: 'Virveli', price: 150, ds: 'Uistinkalastus: pitkä heitto, ja uistinta kelataan pitämällä sormea ruudulla. Uistin ei kulu, mutta voi jäädä pohjaan.', icon: 'reel' },
  { id: 'kaiku', name: 'Kaikuluotain', price: 200, ds: 'Näyttää heiton jälkeen, millä syvyydellä kalat ovat kohon alla, ja neuvoo, pitääkö koukkua nostaa vai laskea. Kaari on vihreä, kun koukku tai uistin on kalan korkeudella.', icon: 'sonar' },
  { id: 'katiska', name: 'Katiska', price: 120, ds: 'Heitetään veteen rannan lähelle ja jätetään pyytämään. Syötit tuovat pikkukalaa, ja pikkukalat ja täkyt houkuttelevat ajan kanssa petoja. Koetaan Pyydykset-napista. Merkkinä kelluu valkoinen mehukattipullo.', icon: 'katiska' },
  { id: 'verkot', name: 'Kalaverkot', price: 400, ds: 'Lasketaan veneestä järveen. Koetaan aikaisintaan puolen vuorokauden kuluttua vetämällä hitaasti veneeseen. Jokainen laskukerta maksaa 5 € lupamaksua.', icon: 'verkot', req: 'vene' }
];
// Pyydykset: mitkä lajit menevät katiskaan (syötin mukaan) ja verkkoon
const TRAP = { worm: { ahven: 1.6, kiiski: 1.2, sarki: 1, salakka: .15, lahna: .6, suutari: .5, made: 1.5, sayne: .3, harjus: .2, siika: .1 }, taikina: { sarki: 1.8, lahna: 1, suutari: .7, sayne: .6, ahven: .3, kiiski: .4, made: .3 },
  taky: { hauki: .5, made: 1.2, ahven: .8, kuha: .25 }, tyhja: { ahven: .5, kiiski: .5, sarki: .4, made: .4 } };
const NET = { ahven: 1, sarki: .9, lahna: 1.4, siika: 1.5, kuha: 1.2, hauki: .9, made: 1.1, sayne: 1, suutari: .8, taimen: .25, rautu: .7, harjus: 1 }; // kiiski ja salakka menevät silmistä läpi
const TRAP_REACH = 6, NET_SOAK = 480; // katiskan heittomatka (m) ja verkkojen vähimmäisaika vedessä (s peliaikaa = puoli vuorokautta)
const PASSES = [
  { id: 'lupa', name: 'Kalastuslupa', price: 40, ds: 'Avaa Rantakivikon.', icon: 'lupa' },
  { id: 'saappaat', name: 'Kahluusaappaat', price: 90, ds: 'Avaa Kaislalahden.', icon: 'boots' },
  { id: 'pyora', name: 'Polkupyörä', price: 180, ds: 'Avaa Joensuun.', icon: 'bike' },
  { id: 'vene', name: 'Soutuvene', price: 500, ds: 'Vie järvelle: avaa Lähiselän ja Saarten karikot. Veneeseen mahtuu 30 kg saalista.', icon: 'boat' },
  { id: 'motor', name: 'Perämoottori', price: 900, ds: 'Vie kauas: avaa Syvänteen ja Ulkoluodot.', icon: 'motor', req: 'vene' },
  { id: 'lappi', name: 'Yöjunalippu Lappiin', price: 500, ds: 'Vie Lappiin: avaa Tunturipuron perhokalastuksen ja Jokisuvannon. Perhovavan saat papalta kyläjuhlassa.', icon: 'lupa', req: 'done' },
  { id: 'kahluu', name: 'Kahluuhousut', price: 350, ds: 'Lapissa: avaa Kahlaajankosken, jossa perhokalastetaan keskellä koskea.', icon: 'boots', req: 'lappi' },
  { id: 'lvene', name: 'Jokivene Lappiin', price: 700, ds: 'Lapissa: avaa Tunturijärven ja sen raudut. Veneestä voi laskea myös verkot.', icon: 'boat', req: 'lappi' },
  { id: 'lohilupa', name: 'Lohilupa', price: 900, ds: 'Lapissa: avaa Lohijoen, jossa nousulohet odottavat.', icon: 'lupa', req: 'lappi' }
];

// Paikat. bottom(a, m) = pohjan syvyys metreinä, zone(a, m) = rakenne, fish = lajien kertoimet rakenteittain (_ = muualla),
// cap = suurin paino rakenteittain, cur(m) = virran nopeus (suunnan muutos sekunnissa).
const bell = x => Math.exp(-x * x);
const SPOTS = {
  laituri: { scene: {}, guide: 20, zn: { tolpat: ['aivan laiturin edessä, tolppien vieressä', 0, 1, 'tolpat'], ulpukat: ['ulpukoiden seassa vasemmalla', -.6, 4.5, 'ulpukat'], kivi: ['ison kiven vieressä oikealla', .62, 6.5, 'kivi'], syva: ['kaukana syvässä, yli 10 metrin päässä', 0, 11.5, 'syvä'], selka: ['avovedessä', .1, 4, ''] },
    name: 'Kotilaituri', need: null, ds: 'Matala kotiranta. Ulpukat vasemmalla, kivi oikealla, kauempana syvenee.',
    bottom: (a, m) => .5 + .19 * m + .045 * a * m + (a > .38 && m > 4.8 && m < 9 ? .35 : 0),
    zone: (a, m) => m < 1.8 ? 'tolpat' : (a < -.15 && m > 2 && m < 7) ? 'ulpukat' : (a > .38 && m > 4.8 && m < 9) ? 'kivi' : m >= 10 ? 'syva' : 'selka',
    fish: { salakka: { _: 1 }, kiiski: { _: 1 }, sarki: { _: .8, ulpukat: 1.7 }, ahven: { _: .4, kivi: .9, ulpukat: .9, tolpat: 1.2, syva: .6 }, lahna: { syva: .9 } },
    cap: { ahven: { tolpat: .25, ulpukat: .45, kivi: .9, _: .3 }, lahna: { _: 1.5 } }, skew: { ahven: { kivi: 1 } } },
  kivikko: { scene: { near: [[0, .3]] }, guide: 45, zn: { karikko: ['karikolla oikealla, kivien seassa', .4, 8.5, 'karikko'], reuna: ['kaukana syvän reunalla', -.3, 12.5, 'reuna'], ranta: ['aivan rannassa', 0, 2, 'ranta'], selka: ['avovedessä', -.4, 6, ''] },
    name: 'Rantakivikko', need: 'lupa', ds: 'Kivinen ranta syvenee nopeasti. Karikko oikealla on ahventen paikka.',
    bottom: (a, m) => (a > 0 && a < .78 && m > 6.5 && m < 11) ? 1.3 + .06 * (m - 6.5) : .8 + .2 * m,
    zone: (a, m) => (a > 0 && a < .78 && m > 6.5 && m < 11) ? 'karikko' : m >= 10.3 ? 'reuna' : m < 3 ? 'ranta' : 'selka',
    fish: { salakka: { _: 1 }, kiiski: { _: .8 }, sarki: { _: .9 }, ahven: { _: .6, karikko: 1.3, reuna: 1.1, ranta: .5 }, hauki: { karikko: 1, reuna: .8 } },
    cap: { ahven: { karikko: 1.0, reuna: 1.0, _: .45 }, hauki: { _: 3 } }, skew: { ahven: { karikko: .6, reuna: .6 } } },
  kaisla: { scene: { near: [[0, .36], [.64, 1]], nearK: 1.45 }, guide: 80, zn: { monttu: ['lahden keskellä montussa', 0, 10.5, 'monttu'], kaisla: ['kaislikon reunassa sivuilla', .75, 7, 'kaisla'], ulpukat: ['ulpukoiden seassa vasemmalla', -.3, 5.5, 'ulpukat'], selka: ['avovedessä', 0, 4, ''] },
    name: 'Kaislalahti', need: 'saappaat', ds: 'Mutapohjainen lahti. Kaislan reunat sivuilla, keskellä syvempi monttu.',
    bottom: (a, m) => (Math.abs(a) < .38 && m > 8 && m < 13) ? 2.7 : .6 + .1 * m,
    zone: (a, m) => (Math.abs(a) < .38 && m > 8 && m < 13) ? 'monttu' : (Math.abs(a) > .52 && m > 3) ? 'kaisla' : (a > -.5 && a < -.05 && m > 3 && m < 8) ? 'ulpukat' : 'selka',
    fish: { salakka: { _: .6 }, kiiski: { _: .5 }, sarki: { _: .8, ulpukat: 1.5 }, ahven: { _: .4, kaisla: .9 }, lahna: { _: .3, monttu: 2.2 }, suutari: { _: .25, kaisla: 1.8, ulpukat: 1.2 }, hauki: { _: .5, kaisla: 2 } },
    cap: { ahven: { _: .5 }, hauki: { _: 6 } }, skew: {} },
  joki: { scene: { near: [[0, 1]], nearK: 1.5 }, guide: 120, zn: { akanvirta: ['kivien takana akanvirrassa', .4, 4, 'akanvirta'], uoma: ['keskellä uomaa', 0, 8, 'uoma'], vastaranta: ['vastarannan tuntumassa', 0, 12.5, 'vastaranta'], ranta: ['oman rannan tuntumassa', 0, 2, ''] },
    name: 'Joensuu', need: 'pyora', ds: 'Virta kuljettaa kohoa oikealle. Uoma on keskellä, kivien takana akanvirta.',
    bottom: (a, m) => .6 + 1.9 * bell((m - 8) / 3.2),
    zone: (a, m) => (a > .15 && a < .65 && m > 2.5 && m < 5.5) ? 'akanvirta' : (m > 5 && m < 11) ? 'uoma' : m >= 11 ? 'vastaranta' : 'ranta',
    cur: m => .035 + .09 * bell((m - 8) / 3.2),
    fish: { salakka: { _: 1.2 }, kiiski: { _: .5 }, sarki: { _: .7, akanvirta: 1.3 }, ahven: { _: .4, akanvirta: 1.9 }, sayne: { _: .4, uoma: 2 }, taimen: { uoma: 1 } },
    cap: { ahven: { _: .7 } }, skew: {} },
  selka: { scene: { near: [] }, guide: 180, zn: { penkka: ['matalalla penkalla vasemmalla', -.5, 7.5, 'penkka'], syva: ['kaukana syvässä', 0, 12.5, 'syvä'], selka: ['avovedessä', .4, 6, ''] },
    name: 'Lähiselkä', need: 'vene', boat: true, ds: 'Avoin selkä soutumatkan päässä. Vasemmalla matala penkka, kauempana syvää.',
    bottom: (a, m) => (a < -.15 && m > 5 && m < 10) ? 2.2 : 2.6 + .25 * m,
    zone: (a, m) => (a < -.15 && m > 5 && m < 10) ? 'penkka' : m >= 10 ? 'syva' : 'selka',
    fish: { salakka: { _: .5 }, kiiski: { _: .6 }, ahven: { _: .5, penkka: 1.7 }, lahna: { _: .3, syva: .8 }, siika: { _: .6, syva: 1.1 }, hauki: { penkka: .5 }, kuha: { penkka: .7, syva: 1.1, _: .3 } },
    cap: { ahven: { _: 1.2 }, hauki: { _: 5 }, kuha: { _: 3.5 }, siika: { _: 1.8 } }, skew: {} },
  karikot: { scene: { near: [[.03, .24], [.6, .8]], nearK: .8 }, guide: 180, zn: { luoto: ['matalalla luodolla oikealla', .55, 6.5, 'luoto'], kanava: ['syvässä kanavassa vasemmalla', -.55, 9, 'kanava'], selka: ['avovedessä', 0, 3, ''] },
    name: 'Saarten karikot', need: 'vene', boat: true, ds: 'Luotoja ja kiviä saarten välissä. Oikealla matala luoto, vasemmalla syvä kanava.',
    bottom: (a, m) => (a > .2 && m > 4 && m < 9) ? 1.1 : (a < -.2 && m > 6 && m < 12) ? 4 : 1.6 + .08 * m,
    zone: (a, m) => (a > .2 && m > 4 && m < 9) ? 'luoto' : (a < -.2 && m > 6 && m < 12) ? 'kanava' : 'selka',
    fish: { salakka: { _: .6 }, sarki: { _: .6 }, ahven: { _: .6, luoto: 1.9 }, sayne: { luoto: .5 }, hauki: { _: .2, luoto: 1.2, kanava: .8 }, kuha: { kanava: 1.5 } },
    cap: { hauki: { _: 8 }, kuha: { _: 4.5 } }, skew: { ahven: { luoto: -.5 } } },
  syvanne: { scene: { near: [[0, .34]], nearK: 1.9 }, guide: 280, zn: { kuoppa: ['keskellä kuopassa', 0, 9, 'kuoppa'], selka: ['kuopan ympärillä', .7, 5, 'reunat'] },
    name: 'Syvänne', need: 'motor', boat: true, ds: 'Järven syvin kohta. Keskellä kahdeksan metrin kuoppa: kuhan, siian ja mateen valtakunta.',
    bottom: (a, m) => (Math.abs(a) < .42 && m > 6.5 && m < 12) ? 8 : 5 + .12 * m,
    zone: (a, m) => (Math.abs(a) < .42 && m > 6.5 && m < 12) ? 'kuoppa' : 'selka',
    fish: { kiiski: { _: .5 }, ahven: { _: .4 }, lahna: { _: .5 }, siika: { _: 1.3 }, kuha: { _: .8, kuoppa: 1.9 }, made: { _: .5, kuoppa: 1.6 } },
    cap: {}, skew: { ahven: { selka: -.8 }, kuha: { kuoppa: -.6 } } },
  luodot: { scene: { near: [], far: false }, guide: 280, zn: { luoto: ['kivikossa vasemmalla', -.55, 5.5, 'kivikko'], reuna: ['kaukana jyrkällä reunalla', 0, 12.5, 'reuna'], selka: ['avovedessä', .3, 6, ''] },
    name: 'Ulkoluodot', need: 'motor', boat: true, ds: 'Karut luodot avoimen selän laidalla. Vasemmalla kivikko, kaukana jyrkkä reuna, jossa suurimmat liikkuvat.',
    bottom: (a, m) => (a < -.3 && m > 3 && m < 8) ? 1.5 : m >= 10 ? 5.5 : 1 + .3 * m,
    zone: (a, m) => (a < -.3 && m > 3 && m < 8) ? 'luoto' : m >= 10 ? 'reuna' : 'selka',
    fish: { salakka: { _: .5 }, ahven: { _: .4, luoto: 1.6 }, siika: { selka: .7 }, hauki: { _: .3, luoto: 1.5, reuna: 1.1 }, kuha: { reuna: .8 }, taimen: { _: 2.5, reuna: 6 }, vanhin: { reuna: 1 } },
    cap: { hauki: { _: 12 } }, skew: { hauki: { reuna: -1.2, luoto: -.6 }, ahven: { luoto: -.8 } } },
  // Lappi: perhokalastus. lies = kalojen ottipaikat [a, m, kokokerroin, taimenen osuus]
  puro: { scene: { near: [], far: false }, guide: 150, lappi: true, fly: true, ff: ['harjus', 'taimen'], flies: ['pintaperho', 'nymfi'], name: 'Tunturipuro', need: 'lappi', ds: 'Kirkas tunturipuro Lapissa. Harjukset ja taimenet nousevat pintaan kivien takana: laske perho niiden yläpuolelle virtaan.',
    zn: { suvanto: ['suvannossa ison kiven takana', .3, 8.4, 'suvanto'], niska: ['kosken niskalla', -.5, 5, 'niska'] },
    bottom: (a, m) => .5 + .07 * m + (Math.abs(a - .3) < .3 && m > 7.4 && m < 9.6 ? .9 : 0), cur: m => .05 + .08 * Math.exp(-Math.pow((m - 7) / 4, 2)), zone: (a, m) => 'x',
    fish: { harjus: { _: 1 }, taimen: { _: 1 } }, cap: { harjus: { _: 1.2 }, taimen: { _: 1.5 } }, skew: {},
    lies: [[-.5, 4.6, .6, .1], [.3, 5.4, .8, .2], [-.15, 6.8, 1, .3], [.38, 8.4, 1.35, .55], [-.6, 8.8, 1, .3], [.7, 9.6, 1.1, .4], [-.05, 9.7, 1.2, .5]],
    tips: ['Suurimmat asuvat suvannossa ison kiven takana.', 'Harjus pitää pintaperhosta, iso taimen nymfistä.', 'Perhosiiman ohut kärki kestää täällä enintään 3 kg, vaikka järvellä olisi vahvempi siima. Iso kala pitää väsyttää maltilla.'] },
  suvanto: { scene: { near: [], far: false }, guide: 180, lappi: true, name: 'Jokisuvanto', need: 'lappi', ds: 'Leveä ja hidas suvanto tunturijoessa. Täällä kalastetaan ongella ja uistimella: vasemmalla virtaa niva, keskellä on syvä monttu ja oikealla ruohikko.',
    zn: { niva: ['nivassa vasemmalla, missä vesi virtaa', -.42, 5.4, 'niva'], syva: ['keskellä syvässä montussa', .05, 9.5, 'monttu'], ruoho: ['ruohikon reunassa oikealla', .7, 5.5, 'ruohikko'], selka: ['muualla suvannossa', 0, 3, ''] },
    bottom: (a, m) => (a < -.3 && m > 3.5 && m < 9) ? 1.1 : (a > .45 && m > 3 && m < 8) ? 1.4 : .8 + 2.6 * bell((m - 9.5) / 3) * bell(a / .7),
    zone: (a, m) => (a < -.3 && m > 3.5 && m < 9) ? 'niva' : (a > .45 && m > 3 && m < 8) ? 'ruoho' : (Math.abs(a) < .5 && m > 7.5 && m < 12) ? 'syva' : 'selka',
    cur: m => .01 + .018 * bell((m - 7) / 4),
    fish: { harjus: { _: .5, niva: 1.8 }, ahven: { _: .5, ruoho: 1.5 }, siika: { _: .3, syva: 1.3 }, made: { syva: 1.2 }, hauki: { _: .2, ruoho: 1.8 }, taimen: { _: 2, niva: 7, syva: 6 } },
    cap: { harjus: { _: 1.2 }, ahven: { _: .9 }, siika: { _: 2 }, hauki: { _: 9 }, taimen: { _: 3.5 } }, skew: {} },
  koski: { scene: { near: [], far: false }, guide: 200, lappi: true, fly: true, tippet: 4, ff: ['harjus', 'taimen'], flies: ['pintaperho', 'nymfi', 'streamer'], name: 'Kahlaajankoski', need: 'kahluu', ds: 'Kuohuva koski, johon kahlataan keskelle virtaa. Kalat ovat isompia kuin purossa ja virta nopeampi: perho ehtii kalalle äkkiä.',
    zn: { niska: ['kosken niskalla kaukana', -.3, 9.6, 'niska'], kivi: ['ison kiven takana', .4, 6.6, 'kiven tausta'], monttu: ['alavirran montussa oikealla', .72, 8.6, 'monttu'] },
    bottom: (a, m) => .6 + .06 * m + (Math.abs(a - .72) < .25 && m > 7.6 && m < 9.6 ? 1.1 : 0), cur: m => .08 + .09 * Math.exp(-Math.pow((m - 7) / 4, 2)), zone: (a, m) => 'x',
    fish: { harjus: { _: 1 }, taimen: { _: 1 } }, cap: { harjus: { _: 1.5 }, taimen: { _: 2.6 } }, skew: {},
    lies: [[-.55, 4.4, .7, .15], [.1, 5.2, .8, .25], [.4, 6.6, 1.2, .5], [-.3, 7.4, 1, .35], [.72, 8.6, 1.4, .7], [-.65, 9, 1.1, .4], [-.25, 9.7, 1.3, .6], [.3, 9.6, 1, .4]],
    tips: ['Virta on nopea: laske perho reilusti kalan vasemmalle puolelle.', 'Isoimmat taimenet asuvat alavirran montussa oikealla ja niskalla kaukana. Ne iskevät streameriin.', 'Peruke kestää täällä enintään 4 kg.'] },
  tunturi: { scene: { near: [], far: false }, guide: 250, lappi: true, boat: true, name: 'Tunturijärvi', need: 'lvene', ds: 'Kirkas ja kylmä järvi tunturin kainalossa. Vasemmalla on syvä hauta, jossa uivat isot raudut, oikealla kivinen matalikko. Täällä kalastetaan ongella ja uistimella, ja veneestä voi laskea verkot.',
    zn: { hauta: ['syvässä haudassa vasemmalla', -.5, 9, 'hauta'], matala: ['kivisellä matalikolla oikealla', .55, 6, 'matalikko'], selka: ['avovedessä', 0, 4, ''] },
    bottom: (a, m) => (a < -.15 && m > 6 && m < 12.5) ? 7.5 : (a > .25 && m > 3.5 && m < 8.5) ? 1.8 : 2.4 + .3 * m,
    zone: (a, m) => (a < -.15 && m > 6 && m < 12.5) ? 'hauta' : (a > .25 && m > 3.5 && m < 8.5) ? 'matala' : 'selka',
    fish: { harjus: { matala: 1.3 }, siika: { _: .7, matala: 1.1 }, made: { hauta: 1.1 }, taimen: { _: 3, matala: 5 }, rautu: { _: .8, hauta: 1.7, matala: .5 } },
    cap: { rautu: { _: 1.6, hauta: 3.5, matala: .8 }, taimen: { _: 4 }, siika: { _: 2.2 }, harjus: { _: 1.2 } }, skew: { rautu: { hauta: -.6 } } },
  lohijoki: { scene: { near: [], far: false }, guide: 300, lappi: true, fly: true, tippet: 12, ff: ['taimen', 'lohi'], flies: ['lohiperho', 'streamer'], name: 'Lohijoki', need: 'lohilupa', ds: 'Leveä ja voimakas lohijoki. Nousulohet lepäävät isojen kivien takana ja suvannon niskalla. Lohi ryntää alavirtaan: väsytä se, ennen kuin se pääsee oikeaan reunaan.',
    zn: { niska: ['suvannon niskalla kaukana', -.2, 9.6, 'niska'], kivi: ['ison kiven takana', .1, 6.5, 'kiven tausta'] },
    bottom: (a, m) => .8 + 2.2 * bell((m - 8) / 4), cur: m => .06 + .07 * Math.exp(-Math.pow((m - 8) / 4, 2)), zone: (a, m) => 'x',
    fish: { taimen: { _: 1 }, lohi: { _: 1 } }, cap: { taimen: { _: 3 }, lohi: { _: 8.5 } }, skew: {},
    lies: [[-.6, 5, .7, .2], [.1, 6.5, 1, .5], [-.35, 7.6, 1.1, .6], [-.7, 8.8, 1, .45], [-.2, 9.6, 1.6, .85], [.35, 9, 1.2, .6]],
    tips: ['Lohi ottaa harvoin: sama kala voi vaatia monta heittoa. Lohiperho on paras, streamer toimii välillä.', 'Suurimmat lohet lepäävät niskalla kaukana vasemmalla.', 'Lohi ryntää alavirtaan eli oikealle. Kun se pysähtyy, vedä: silloin saat sen takaisin ylävirtaan. Jos se pääsee ruudun oikeaan reunaan, se karkaa.', 'Lohiperuke kestää enintään 12 kg, ja vain jos oma siimasi kestää saman verran. Hanki vahvin siima ennen kuin yrität yli kymmenen kilon lohta.'] }
};
const SPOT_ORDER = ['laituri', 'kivikko', 'kaisla', 'joki', 'selka', 'karikot', 'syvanne', 'luodot', 'puro', 'suvanto', 'koski', 'tunturi', 'lohijoki'];

// Kalatehtävät: jokaisella paikalla on neljä tehtävää kerrallaan, ja kaikki ne voi tehdä sillä paikalla.
// give = tuo kalat [laji tai '*', kpl, vähimmäispaino, enimmäispaino], kg = tuo kiloja [laji tai '*', kg], kinds = tuo n eri lajia,
// on = laskuritehtävä ('catch' saalis, 'cast' heitto, 'sell' myynti): n kertaa ehto if(e); streak = peräkkäin, virhe nollaa.
// gift = yllätyspalkinto (line, rod, haavi, sumppu tai syöttirasia), once = vain kerran, ok(g) = vaatii välineiltä jotain.
const TASKS = [
  // Kotilaituri
  { id: 'l1', spot: 'laituri', who: 'Mummo', t: 'Ahvensoppa', give: [['ahven', 3, .1]], pay: 14 },
  { id: 'l2', spot: 'laituri', who: 'Naapurin Eino', t: 'Särkipihvit', give: [['sarki', 5]], pay: 12 },
  { id: 'l3', spot: 'laituri', who: 'Kissa-Kaarina', t: 'Kissojen herkut', give: [['salakka', 5], ['kiiski', 3]], pay: 9 },
  { id: 'l4', spot: 'laituri', who: 'Pappa', t: 'Kunnon ahven', ic: 'ahven', ds: 'Saa ahven, joka painaa yli 300 g. Kiven vierestä löytyy isoimmat.', on: 'catch', n: 1, if: e => e.key === 'ahven' && e.w >= .3, gift: 'line', gt: 'Pappa kaivoi vajasta rullan vahvempaa siimaa.', once: true },
  { id: 'l5', spot: 'laituri', who: 'Pikku-Aino', t: 'Kolmea sorttia', kinds: 3, pay: 8 },
  { id: 'l6', spot: 'laituri', who: 'Laiturin Lasse', t: 'Tarkka käsi', ic: 'target', ds: 'Heitä koho kolme kertaa peräkkäin ulpukoiden sekaan.', on: 'cast', n: 3, streak: true, if: e => e.zone === 'ulpukat', pay: 6 },
  { id: 'l7', spot: 'laituri', who: 'Naapurin Eino', t: 'Kilo savustukseen', kg: ['*', 1], pay: 13 },
  { id: 'l8', spot: 'laituri', who: 'Mummo', t: 'Kiiskiliemi', give: [['kiiski', 6]], pay: 9 },
  { id: 'l9', spot: 'laituri', who: 'Kalakerhon Ville', t: 'Kohoa vetämällä', ic: 'ahven', ds: 'Saa neljä kalaa niin, että vedät kohoa tärpin tullessa.', on: 'catch', n: 4, if: e => e.moving, pay: 10 },
  { id: 'l10', spot: 'laituri', who: 'Pappa', t: 'Tolppa-ahvenet', ic: 'ahven', ds: 'Saa kolme ahventa aivan laiturin edestä, tolppien vierestä.', on: 'catch', n: 3, if: e => e.key === 'ahven' && e.zone === 'tolpat', pay: 9 },
  { id: 'l11', spot: 'laituri', who: 'Kalakerhon Ville', t: 'Viisi putkeen', ic: 'rod', ds: 'Saa viisi kalaa peräkkäin. Ohi mennyt tärppi tai karannut kala katkaisee sarjan.', on: 'catch', n: 5, streak: true, if: e => true, pay: 12 },
  { id: 'l12', spot: 'laituri', who: 'Kauppias', t: 'Hyvä myyntipäivä', ic: 'coin', ds: 'Myy kerralla saalis, jonka arvo on yli 15 €.', on: 'sell', n: 1, if: e => e.v >= 15, gift: 'moto', gt: 'Kauppias antoi kiitokseksi rasian Motomatoja.' },
  { id: 'l13', spot: 'laituri', who: 'Luotaaja-Liisa', t: 'Missä on syvää?', ic: 'target', ds: 'Heitä koho kohtaan, jossa pohja on yli 1,9 metrissä.', on: 'cast', n: 1, if: e => e.D >= 1.9, pay: 5 },
  { id: 'l14', spot: 'laituri', who: 'Mummo', t: 'Lahnakukko', give: [['lahna', 1, .5]], pay: 30, ok: g => g.reach >= 10.5 },
  { id: 'l15', spot: 'laituri', who: 'Yökalastaja Yrjö', t: 'Yövuoro', ic: 'kiiski', ds: 'Saa kolme kalaa yöllä.', on: 'catch', n: 3, if: e => e.tod === 'yo', pay: 10 },
  { id: 'l16', spot: 'laituri', who: 'Naapurin Eino', t: 'Iso särki', ic: 'sarki', ds: 'Saa särki, joka painaa yli 200 g. Ulpukoiden seasta kannattaa yrittää.', on: 'catch', n: 1, if: e => e.key === 'sarki' && e.w >= .2, gift: 'rod', gt: 'Eino antoi sinulle paremman onkensa.', once: true },
  { id: 'l17', spot: 'laituri', who: 'Pikku-Aino', t: 'Pienet paistinkalat', give: [['*', 6, 0, .1]], pay: 7 },
  { id: 'l18', spot: 'laituri', who: 'Laiturin Lasse', t: 'Pohjaongintaa', ic: 'kiiski', ds: 'Saa neljä kalaa niin, että koukku makaa pohjassa.', on: 'catch', n: 4, if: e => e.onBottom, pay: 8 },
  // Rantakivikko
  { id: 'k1', spot: 'kivikko', who: 'Koulun keittäjä', t: 'Koulun kalakeitto', give: [['ahven', 5, .15]], pay: 36 },
  { id: 'k2', spot: 'kivikko', who: 'Kauppias', t: 'Savuahvenet', give: [['ahven', 2, .4]], pay: 30 },
  { id: 'k3', spot: 'kivikko', who: 'Kalamies-Reiska', t: 'Ensimmäinen hauki', ic: 'hauki', ds: 'Saa hauki. Se ottaa täkykalaan karikolta, kun vedät kohoa.', on: 'catch', n: 1, if: e => e.key === 'hauki', gift: 'haavi', gt: 'Reiska ojensi sinulle vanhan haavinsa.', once: true },
  { id: 'k4', spot: 'kivikko', who: 'Kalamies-Reiska', t: 'Täkyjä Reiskalle', give: [['*', 4, 0, .08]], pay: 10 },
  { id: 'k5', spot: 'kivikko', who: 'Kalakerhon Ville', t: 'Karikon kuningas', ic: 'ahven', ds: 'Saa ahven, joka painaa yli 600 g. Näin iso ottaa vain täkyyn tai uistimeen.', on: 'catch', n: 1, if: e => e.key === 'ahven' && e.w >= .6, pay: 25 },
  { id: 'k6', spot: 'kivikko', who: 'Luotaaja-Liisa', t: 'Karikon paikka', ic: 'target', ds: 'Heitä koho kolme kertaa peräkkäin karikolle, kivien sekaan.', on: 'cast', n: 3, streak: true, if: e => e.zone === 'karikko', pay: 10 },
  { id: 'k7', spot: 'kivikko', who: 'Kyläjuhlan emäntä', t: 'Kaksi kiloa ahventa', kg: ['ahven', 2], pay: 45 },
  { id: 'k8', spot: 'kivikko', who: 'Mummo', t: 'Haukipullat', give: [['hauki', 1, 1]], pay: 40 },
  { id: 'k9', spot: 'kivikko', who: 'Kalakerhon Ville', t: 'Ahvenet liikkeestä', ic: 'ahven', ds: 'Saa viisi ahventa kohoa vetämällä.', on: 'catch', n: 5, if: e => e.key === 'ahven' && e.moving, pay: 20 },
  { id: 'k10', spot: 'kivikko', who: 'Luotaaja-Liisa', t: 'Syvän reunan kalat', ic: 'ahven', ds: 'Saa kolme kalaa niin, että koukku on vähintään 2,5 metrissä.', on: 'catch', n: 3, if: e => e.depth >= 2.5 && !e.onBottom, pay: 18, ok: g => g.maxDepth >= 2.5 && g.reach >= 11 },
  { id: 'k11', spot: 'kivikko', who: 'Kalamies-Reiska', t: 'Täkyllä tärppi', ic: 'salakka', ds: 'Saa kaksi kalaa täkykalalla. Täkyn voi merkitä saalislistasta.', on: 'catch', n: 2, if: e => e.bait === 'taky', pay: 22 },
  { id: 'k12', spot: 'kivikko', who: 'Kalakerhon Ville', t: 'Kuusi putkeen', ic: 'rod', ds: 'Saa kuusi kalaa peräkkäin. Ohi mennyt tärppi tai karannut kala katkaisee sarjan.', on: 'catch', n: 6, streak: true, if: e => true, pay: 20 },
  { id: 'k13', spot: 'kivikko', who: 'Aamuvirkku Anni', t: 'Aamun ahvenet', ic: 'ahven', ds: 'Saa neljä ahventa aamulla.', on: 'catch', n: 4, if: e => e.key === 'ahven' && e.tod === 'aamu', pay: 18 },
  { id: 'k14', spot: 'kivikko', who: 'Kauppias', t: 'Täysi tiski', ic: 'coin', ds: 'Myy kerralla saalis, jonka arvo on yli 40 €.', on: 'sell', n: 1, if: e => e.v >= 40, gift: 'toukka', gt: 'Kauppias antoi kaupan päälle rasian toukkia.', pay: 10 },
  { id: 'k15', spot: 'kivikko', who: 'Pappa', t: 'Jättiahven', ic: 'ahven', ds: 'Saa ahven, joka painaa yli 800 g. Näin iso ottaa vain täkyyn tai uistimeen.', on: 'catch', n: 1, if: e => e.key === 'ahven' && e.w >= .8, gift: 'line', gt: 'Pappa antoi rullan kilpasiimaansa.', once: true },
  { id: 'k16', spot: 'kivikko', who: 'Pikku-Aino', t: 'Kolmea sorttia', kinds: 3, pay: 12 },
  { id: 'k17', spot: 'kivikko', who: 'Koulun keittäjä', t: 'Paistinpannun mitta', give: [['ahven', 4, .15, .3]], pay: 22 },
  // Kaislalahti
  { id: 'a1', spot: 'kaisla', who: 'Pappa', t: 'Savulahnat', give: [['lahna', 2, .8]], pay: 60 },
  { id: 'a2', spot: 'kaisla', who: 'Kylän kokki', t: 'Suutarimureke', give: [['suutari', 1, 1]], pay: 55 },
  { id: 'a3', spot: 'kaisla', who: 'Mummo', t: 'Haukipullat', give: [['hauki', 1, 1.5]], pay: 70 },
  { id: 'a4', spot: 'kaisla', who: 'Luotaaja-Liisa', t: 'Montun luotaus', ic: 'target', ds: 'Heitä koho lahden keskelle monttuun, jossa pohja on yli 2,5 metrissä.', on: 'cast', n: 1, if: e => e.D >= 2.5, pay: 12, ok: g => g.reach >= 9.5 },
  { id: 'a5', spot: 'kaisla', who: 'Kalamies-Reiska', t: 'Kaislikon vonkale', ic: 'hauki', ds: 'Saa hauki, joka painaa yli 3 kg.', on: 'catch', n: 1, if: e => e.key === 'hauki' && e.w >= 3, gift: 'line', gt: 'Reiska antoi rullan haukisiimaa.', once: true },
  { id: 'a6', spot: 'kaisla', who: 'Leipuri-Lempi', t: 'Taikinamestari', ic: 'taikina', ds: 'Saa viisi kalaa taikinalla.', on: 'catch', n: 5, if: e => e.bait === 'taikina', pay: 25 },
  { id: 'a7', spot: 'kaisla', who: 'Kyläjuhlan emäntä', t: 'Kolme kiloa lahnaa', kg: ['lahna', 3], pay: 70, ok: g => g.reach >= 9.5 && g.maxDepth >= 2.5 },
  { id: 'a8', spot: 'kaisla', who: 'Kylän kokki', t: 'Illan suutari', ic: 'suutari', ds: 'Saa suutari illalla. Se ottaa pohjasta kaislan reunasta.', on: 'catch', n: 1, if: e => e.key === 'suutari' && e.tod === 'ilta', pay: 45 },
  { id: 'a9', spot: 'kaisla', who: 'Kalakerhon Ville', t: 'Kolme isoa', ic: 'lahna', ds: 'Saa kolme kalaa, jotka painavat kukin yli kilon.', on: 'catch', n: 3, if: e => e.w >= 1, pay: 50 },
  { id: 'a10', spot: 'kaisla', who: 'Luotaaja-Liisa', t: 'Kaislan reunaa pitkin', ic: 'target', ds: 'Heitä koho kolme kertaa peräkkäin kaislikon reunaan.', on: 'cast', n: 3, streak: true, if: e => e.zone === 'kaisla', pay: 14 },
  { id: 'a11', spot: 'kaisla', who: 'Pikku-Aino', t: 'Sekasoppa', kinds: 4, pay: 30 },
  { id: 'a12', spot: 'kaisla', who: 'Yökalastaja Yrjö', t: 'Yölahna', ic: 'lahna', ds: 'Saa lahna yöllä.', on: 'catch', n: 1, if: e => e.key === 'lahna' && e.tod === 'yo', pay: 40, ok: g => g.reach >= 9.5 && g.maxDepth >= 2.5 },
  { id: 'a13', spot: 'kaisla', who: 'Kauppias', t: 'Iso kauppa', ic: 'coin', ds: 'Myy kerralla saalis, jonka arvo on yli 80 €.', on: 'sell', n: 1, if: e => e.v >= 80, gift: 'sumppu', gt: 'Kauppias antoi sinulle sumpun, ettei saalis lopu kesken.', once: true },
  { id: 'a14', spot: 'kaisla', who: 'Kissa-Kaarina', t: 'Kissojen juhla', give: [['*', 8, 0, .1]], pay: 16 },
  { id: 'a15', spot: 'kaisla', who: 'Kylän kokki', t: 'Suutarikuningas', ic: 'suutari', ds: 'Saa suutari, joka painaa yli 2 kg.', on: 'catch', n: 1, if: e => e.key === 'suutari' && e.w >= 2, gift: 'rod', gt: 'Kokki lahjoitti isänsä vanhan kilpaongen.', once: true },
  { id: 'a16', spot: 'kaisla', who: 'Kalamies-Reiska', t: 'Haukijahti', ic: 'hauki', ds: 'Saa kaksi haukea täkykalalla.', on: 'catch', n: 2, if: e => e.key === 'hauki' && e.bait === 'taky', pay: 60 },
  { id: 'a17', spot: 'kaisla', who: 'Kalakerhon Ville', t: 'Väsytysmestari', ic: 'rod', ds: 'Saa neljä yli 500 g kalaa niin, ettei välissä yksikään kala karkaa.', on: 'catch', n: 4, streak: true, if: e => true, cnt: e => e.w >= .5, pay: 45 },
  // Joensuu
  { id: 'j1', spot: 'joki', who: 'Lossivahti', t: 'Säynekeitto', give: [['sayne', 2, .6]], pay: 65 },
  { id: 'j2', spot: 'joki', who: 'Kartanon rouva', t: 'Juhlataimen', give: [['taimen', 1, 1.5]], pay: 260 },
  { id: 'j3', spot: 'joki', who: 'Mylläri', t: 'Akanvirran ahvenet', ic: 'ahven', ds: 'Saa neljä ahventa kivien takaa akanvirrasta.', on: 'catch', n: 4, if: e => e.key === 'ahven' && e.zone === 'akanvirta', pay: 24 },
  { id: 'j4', spot: 'joki', who: 'Luotaaja-Liisa', t: 'Uoman pohja', ic: 'target', ds: 'Heitä koho uomaan, jossa pohja on yli 2,3 metrissä.', on: 'cast', n: 1, if: e => e.D >= 2.3, pay: 10 },
  { id: 'j5', spot: 'joki', who: 'Lossivahti', t: 'Virran kalat', ic: 'sayne', ds: 'Saa viisi kalaa keskeltä uomaa.', on: 'catch', n: 5, if: e => e.zone === 'uoma', pay: 40 },
  { id: 'j6', spot: 'joki', who: 'Kalakerhon Ville', t: 'Iso säyne', ic: 'sayne', ds: 'Saa säyne, joka painaa yli 1,5 kg.', on: 'catch', n: 1, if: e => e.key === 'sayne' && e.w >= 1.5, pay: 60 },
  { id: 'j7', spot: 'joki', who: 'Kyläjuhlan emäntä', t: 'Neljä kiloa säynettä', kg: ['sayne', 4], pay: 110 },
  { id: 'j8', spot: 'joki', who: 'Kartanon rouva', t: 'Joen hopea', ic: 'taimen', ds: 'Saa taimen. Se liikkuu uomassa aamulla ja illalla.', on: 'catch', n: 1, if: e => e.key === 'taimen', gift: 'rod', gt: 'Kartanon rouva lahjoitti sinulle hienon ongen.', once: true },
  { id: 'j9', spot: 'joki', who: 'Kissa-Kaarina', t: 'Salakkaparvi', give: [['salakka', 8]], pay: 14 },
  { id: 'j10', spot: 'joki', who: 'Mylläri', t: 'Toukalla pinnasta', ic: 'toukka', ds: 'Saa kuusi kalaa toukalla.', on: 'catch', n: 6, if: e => e.bait === 'toukka', pay: 18 },
  { id: 'j11', spot: 'joki', who: 'Kalakerhon Ville', t: 'Kahdeksan putkeen', ic: 'rod', ds: 'Saa kahdeksan kalaa peräkkäin. Ohi mennyt tärppi tai karannut kala katkaisee sarjan.', on: 'catch', n: 8, streak: true, if: e => true, pay: 45 },
  { id: 'j12', spot: 'joki', who: 'Mylläri', t: 'Myllärin pata', kinds: 4, pay: 40 },
  { id: 'j13', spot: 'joki', who: 'Lossivahti', t: 'Illan säyneet', ic: 'sayne', ds: 'Saa kolme säynettä illalla.', on: 'catch', n: 3, if: e => e.key === 'sayne' && e.tod === 'ilta', pay: 70 },
  { id: 'j14', spot: 'joki', who: 'Luotaaja-Liisa', t: 'Vastarannan heitto', ic: 'target', ds: 'Heitä koho vastarannan tuntumaan, yli 12 metrin päähän.', on: 'cast', n: 1, if: e => e.m >= 12, pay: 15, ok: g => g.reach >= 12.5 },
  { id: 'j15', spot: 'joki', who: 'Kauppias', t: 'Lossin lasti', ic: 'coin', ds: 'Myy kerralla saalis, jonka arvo on yli 120 €.', on: 'sell', n: 1, if: e => e.v >= 120, gift: 'line', gt: 'Kauppias antoi rullan parasta siimaansa.', once: true },
  { id: 'j16', spot: 'joki', who: 'Mylläri', t: 'Akanvirran tarkkuus', ic: 'target', ds: 'Heitä koho kolme kertaa peräkkäin kivien taakse akanvirtaan.', on: 'cast', n: 3, streak: true, if: e => e.zone === 'akanvirta', pay: 16 },
  { id: 'a18', spot: 'kaisla', who: 'Kalamies-Reiska', t: 'Haukikuume', ic: 'hauki', ds: 'Saa kaksi haukea. Kaislan reunasta täkyllä, kohoa vetäen.', on: 'catch', n: 2, if: e => e.key === 'hauki', gift: 'virveli', gt: 'Reiska antoi vanhan virvelinsä ja pari lippaa: nyt voit kalastaa uistimella.', once: true },
  // Lähiselkä
  { id: 's1', spot: 'selka', who: 'Kylän kokki', t: 'Kuhafileet', give: [['kuha', 1, 1]], pay: 90 },
  { id: 's2', spot: 'selka', who: 'Savustaja-Sulo', t: 'Savusiiat', give: [['siika', 2]], pay: 85 },
  { id: 's3', spot: 'selka', who: 'Luotaaja-Liisa', t: 'Penkan paikka', ic: 'target', ds: 'Heitä koho kolme kertaa peräkkäin matalalle penkalle vasemmalle.', on: 'cast', n: 3, streak: true, if: e => e.zone === 'penkka', pay: 30 },
  { id: 's4', spot: 'selka', who: 'Kalakerhon Ville', t: 'Ensimmäinen kuha', ic: 'kuha', ds: 'Saa kuha. Se ottaa läheltä pohjaa täkyyn tai jigiin, parhaiten illalla ja yöllä.', on: 'catch', n: 1, if: e => e.key === 'kuha', gift: 'kaiku', gt: 'Ville lahjoitti kerhon vanhan kaikuluotaimen.', once: true },
  { id: 's5', spot: 'selka', who: 'Yökalastaja Yrjö', t: 'Hämärän kuha', ic: 'kuha', ds: 'Saa kuha illalla tai yöllä.', on: 'catch', n: 1, if: e => e.key === 'kuha' && (e.tod === 'ilta' || e.tod === 'yo'), pay: 70 },
  { id: 's6', spot: 'selka', who: 'Kyläjuhlan emäntä', t: 'Viisi kiloa kalaa', kg: ['*', 5], pay: 90 },
  { id: 's7', spot: 'selka', who: 'Kalamies-Reiska', t: 'Uistinkalat', ic: 'lippa', ds: 'Saa neljä kalaa uistimella.', on: 'catch', n: 4, if: e => e.lure, pay: 60, ok: g => g.own.virveli },
  { id: 's8', spot: 'selka', who: 'Mummo', t: 'Lahnakukko isolle väelle', give: [['lahna', 2, 1]], pay: 85, ok: g => g.maxDepth >= 5 },
  { id: 's9', spot: 'selka', who: 'Kalakerhon Ville', t: 'Penkan ahvenparvi', ic: 'ahven', ds: 'Saa kuusi ahventa penkalta.', on: 'catch', n: 6, if: e => e.key === 'ahven' && e.zone === 'penkka', pay: 55 },
  { id: 's10', spot: 'selka', who: 'Savustaja-Sulo', t: 'Iso siika', ic: 'siika', ds: 'Saa siika, joka painaa yli 800 g. Siika ui välivedessä parin metrin syvyydessä.', on: 'catch', n: 1, if: e => e.key === 'siika' && e.w >= .8, gift: 'liuku', gt: 'Sulo antoi liukukohon, jolla koukku yltää syvälle.', once: true },
  // Saarten karikot
  { id: 'c1', spot: 'karikot', who: 'Kauppias', t: 'Luotoahvenet', give: [['ahven', 3, .5]], pay: 80 },
  { id: 'c2', spot: 'karikot', who: 'Kalamies-Reiska', t: 'Karikon hauki', ic: 'hauki', ds: 'Saa hauki, joka painaa yli 4 kg.', on: 'catch', n: 1, if: e => e.key === 'hauki' && e.w >= 4, gift: 'line', gt: 'Reiska antoi rullan järeää haukisiimaa.', once: true },
  { id: 'c3', spot: 'karikot', who: 'Luotaaja-Liisa', t: 'Kanavan syvyys', ic: 'target', ds: 'Heitä koho vasemmalle kanavaan, jossa pohja on yli 3,8 metrissä.', on: 'cast', n: 1, if: e => e.D >= 3.8, pay: 20 },
  { id: 'c4', spot: 'karikot', who: 'Kylän kokki', t: 'Kuhaa kanavasta', ic: 'kuha', ds: 'Saa kaksi kuhaa kanavasta.', on: 'catch', n: 2, if: e => e.key === 'kuha' && e.zone === 'kanava', pay: 110 },
  { id: 'c5', spot: 'karikot', who: 'Kalakerhon Ville', t: 'Kilon ahven', ic: 'ahven', ds: 'Saa ahven, joka painaa yli kilon. Luodon vierestä.', on: 'catch', n: 1, if: e => e.key === 'ahven' && e.w >= 1, pay: 90 },
  { id: 'c6', spot: 'karikot', who: 'Kalamies-Reiska', t: 'Lipalla ahventa', ic: 'lippa', ds: 'Saa viisi ahventa lippauistimella.', on: 'catch', n: 5, if: e => e.key === 'ahven' && e.bait === 'lippa', pay: 70, ok: g => g.own.virveli },
  { id: 'c7', spot: 'karikot', who: 'Kyläjuhlan emäntä', t: 'Haukimureke koko kylälle', kg: ['hauki', 6], pay: 120 },
  { id: 'c8', spot: 'karikot', who: 'Pikku-Aino', t: 'Viittä sorttia', kinds: 5, pay: 80 },
  { id: 'c9', spot: 'karikot', who: 'Kalakerhon Ville', t: 'Kuusi putkeen', ic: 'rod', ds: 'Saa kuusi kalaa peräkkäin. Ohi mennyt tärppi tai karannut kala katkaisee sarjan.', on: 'catch', n: 6, streak: true, if: e => true, pay: 60 },
  { id: 'c10', spot: 'karikot', who: 'Kauppias', t: 'Venelastillinen', ic: 'coin', ds: 'Myy kerralla saalis, jonka arvo on yli 200 €.', on: 'sell', n: 1, if: e => e.v >= 200, gift: 'vaappu', gt: 'Kauppias antoi kaupan päälle kaksi vaappua.', pay: 40 },
  // Syvänne
  { id: 'd1', spot: 'syvanne', who: 'Kylän kokki', t: 'Iso kuha', ic: 'kuha', ds: 'Saa kuha, joka painaa yli 3 kg. Kuopan pohjasta.', on: 'catch', n: 1, if: e => e.key === 'kuha' && e.w >= 3, pay: 180 },
  { id: 'd2', spot: 'syvanne', who: 'Yökalastaja Yrjö', t: 'Yön mateet', give: [['made', 2]], pay: 130 },
  { id: 'd3', spot: 'syvanne', who: 'Savustaja-Sulo', t: 'Siikasavustamo', kg: ['siika', 4], pay: 170 },
  { id: 'd4', spot: 'syvanne', who: 'Luotaaja-Liisa', t: 'Kuopan pohja', ic: 'target', ds: 'Heitä koho kuoppaan, jossa pohja on yli 7,5 metrissä.', on: 'cast', n: 1, if: e => e.D >= 7.5, pay: 30 },
  { id: 'd5', spot: 'syvanne', who: 'Mummo', t: 'Madekeitto', ic: 'made', ds: 'Saa made, joka painaa yli 2 kg. Made ottaa yöllä pohjasta.', on: 'catch', n: 1, if: e => e.key === 'made' && e.w >= 2, gift: 'line', gt: 'Mummo löysi ullakolta isoisän vahvan siimarullan.', once: true },
  { id: 'd6', spot: 'syvanne', who: 'Kalakerhon Ville', t: 'Syvän väsytys', ic: 'rod', ds: 'Saa neljä yli kilon kalaa niin, ettei välissä yksikään kala karkaa.', on: 'catch', n: 4, streak: true, if: e => true, cnt: e => e.w >= 1, pay: 150 },
  { id: 'd7', spot: 'syvanne', who: 'Kalamies-Reiska', t: 'Jigillä kuhaa', ic: 'jigi', ds: 'Saa kolme kuhaa jigillä.', on: 'catch', n: 3, if: e => e.key === 'kuha' && e.bait === 'jigi', pay: 150, ok: g => g.own.virveli },
  { id: 'd8', spot: 'syvanne', who: 'Kyläjuhlan emäntä', t: 'Kyläjuhlan kuhat', give: [['kuha', 3, 1.5]], pay: 260 },
  { id: 'd9', spot: 'syvanne', who: 'Savustaja-Sulo', t: 'Pehmeä käsi', ic: 'siika', ds: 'Saa neljä siikaa niin, ettei välissä yksikään kala karkaa.', on: 'catch', n: 4, streak: true, if: e => true, cnt: e => e.key === 'siika', pay: 140 },
  // Ulkoluodot
  { id: 'u1', spot: 'luodot', who: 'Pappa', t: 'Järven vanhin', ic: 'vanhin', ds: 'Pappa näki sen nuorena: valtava hauki ulkoluotojen reunalla. Se ottaa vain täkyyn tai vaappuun kaukaa reunalta, parhaiten aamulla tai illalla. Ilman vahvinta, 15 kilon siimaa sitä ei saa ylös.', on: 'catch', n: 1, if: e => e.key === 'vanhin', gift: 'finale', once: true },
  { id: 'u2', spot: 'luodot', who: 'Kartanon rouva', t: 'Järvitaimen', give: [['taimen', 1, 2]], pay: 320 },
  { id: 'u3', spot: 'luodot', who: 'Kalamies-Reiska', t: 'Suurhauki', ic: 'hauki', ds: 'Saa hauki, joka painaa yli 7 kg.', on: 'catch', n: 1, if: e => e.key === 'hauki' && e.w >= 7, gift: 'line', gt: 'Reiska antoi parasta siimaansa: tällä nousee mikä vain.', once: true },
  { id: 'u4', spot: 'luodot', who: 'Kalakerhon Ville', t: 'Luodon jättiahven', ic: 'ahven', ds: 'Saa ahven, joka painaa yli 1,2 kg.', on: 'catch', n: 1, if: e => e.key === 'ahven' && e.w >= 1.2, pay: 150 },
  { id: 'u5', spot: 'luodot', who: 'Luotaaja-Liisa', t: 'Reunan paikka', ic: 'target', ds: 'Heitä koho kolme kertaa peräkkäin kauas reunalle, yli kymmenen metrin päähän.', on: 'cast', n: 3, streak: true, if: e => e.zone === 'reuna', pay: 40 },
  { id: 'u6', spot: 'luodot', who: 'Kalamies-Reiska', t: 'Vaapulla kolme', ic: 'vaappu', ds: 'Saa kolme kalaa vaapulla.', on: 'catch', n: 3, if: e => /^vaappu/.test(e.bait), pay: 160, ok: g => g.own.virveli },
  { id: 'u7', spot: 'luodot', who: 'Kyläjuhlan emäntä', t: 'Kymmenen kiloa haukea', kg: ['hauki', 10], pay: 220 },
  { id: 'u8', spot: 'luodot', who: 'Kylän kokki', t: 'Juhlapöytä', kinds: 4, pay: 150 },
  { id: 'u9', spot: 'luodot', who: 'Kauppias', t: 'Suuri kauppa', ic: 'coin', ds: 'Myy kerralla saalis, jonka arvo on yli 400 €.', on: 'sell', n: 1, if: e => e.v >= 400, pay: 150 },
  { id: 'u10', spot: 'luodot', who: 'Kartanon rouva', t: 'Aamun taimen', ic: 'taimen', ds: 'Saa taimen aamulla tai illalla.', on: 'catch', n: 1, if: e => e.key === 'taimen' && (e.tod === 'aamu' || e.tod === 'ilta'), pay: 200 },
  // Lisätehtäviä: kertyvät kilot, eri lajit, syötit ja kohdat, ennätykset, tarkat heitot ja nopeat väsytykset
  { id: 'l19', spot: 'laituri', who: 'Kalakerhon Ville', t: 'Kilokerho', ic: 'ahven', ds: 'Saa yhteensä kaksi kiloa kalaa. Kaloja ei tarvitse tuoda.', on: 'catch', n: 2, unit: 'kg', if: e => true, add: e => e.w, pay: 8 },
  { id: 'l20', spot: 'laituri', who: 'Pikku-Aino', t: 'Neljä eri kalaa', ic: 'sarki', ds: 'Saa neljää eri kalalajia. Kaloja ei tarvitse tuoda.', on: 'catch', n: 4, if: e => true, uniq: e => e.key, pay: 8 },
  { id: 'l21', spot: 'laituri', who: 'Laiturin Lasse', t: 'Hellä heitto', ic: 'target', ds: 'Heitä koho kaksi kertaa peräkkäin alle kahden metrin päähän.', on: 'cast', n: 2, streak: true, if: e => e.m <= 2, pay: 4 },
  { id: 'l22', spot: 'laituri', who: 'Pappa', t: 'Oma ennätys', ic: 'ahven', ds: 'Paranna omaa ahvenennätystäsi. Päiväkirja kertoo, paljonko pitää ylittää.', on: 'catch', n: 1, if: e => e.key === 'ahven' && e.rec && !e.first, pay: 8 },
  { id: 'k18', spot: 'kivikko', who: 'Kalakerhon Ville', t: 'Kolmella syötillä', ic: 'toukka', ds: 'Saa kala kolmella eri syötillä.', on: 'catch', n: 3, if: e => true, uniq: e => e.bait, pay: 16 },
  { id: 'k19', spot: 'kivikko', who: 'Laiturin Lasse', t: 'Täysi heitto', ic: 'target', ds: 'Heitä kaksi kertaa peräkkäin lähes täydellä voimalla: pysäytä mittari aivan loppupäähän.', on: 'cast', n: 2, streak: true, if: e => e.pw >= .9, pay: 6 },
  { id: 'k20', spot: 'kivikko', who: 'Kyläjuhlan emäntä', t: 'Karikon kilot', ic: 'ahven', ds: 'Saa yhteensä neljä kiloa kalaa. Kaloja ei tarvitse tuoda.', on: 'catch', n: 4, unit: 'kg', if: e => true, add: e => e.w, pay: 20 },
  { id: 'k21', spot: 'kivikko', who: 'Koulun keittäjä', t: 'Juuri sopiva', ic: 'ahven', ds: 'Saa ahven, joka painaa 200–260 g.', on: 'catch', n: 1, if: e => e.key === 'ahven' && e.w >= .2 && e.w <= .26, pay: 10 },
  { id: 'a19', spot: 'kaisla', who: 'Yökalastaja Yrjö', t: 'Aamusta iltaan', ic: 'lahna', ds: 'Saa kala kolmena eri vuorokaudenaikana.', on: 'catch', n: 3, if: e => true, uniq: e => e.tod, pay: 20 },
  { id: 'a20', spot: 'kaisla', who: 'Kalakerhon Ville', t: 'Pikaväsytys', ic: 'rod', ds: 'Väsytä yli kilon kala alle 14 sekunnissa.', on: 'catch', n: 1, if: e => e.w >= 1 && e.fight > 0 && e.fight <= 14, pay: 20 },
  { id: 'a21', spot: 'kaisla', who: 'Luotaaja-Liisa', t: 'Joka kolkasta', ic: 'target', ds: 'Saa kala kolmesta eri kohdasta: kaislan reunasta, montusta ja ulpukoista.', on: 'catch', n: 3, if: e => e.zone !== 'selka', uniq: e => e.zone, pay: 16 },
  { id: 'a22', spot: 'kaisla', who: 'Kyläjuhlan emäntä', t: 'Kymmenen kilon päivä', ic: 'lahna', ds: 'Saa yhteensä kymmenen kiloa kalaa. Kaloja ei tarvitse tuoda.', on: 'catch', n: 10, unit: 'kg', if: e => true, add: e => e.w, pay: 34 },
  { id: 'j17', spot: 'joki', who: 'Mylläri', t: 'Kaukaa haettu', ic: 'sayne', ds: 'Saa kala, joka tarttuu yli kymmenen metrin päässä.', on: 'catch', n: 1, if: e => e.m >= 10, pay: 16, ok: g => g.reach >= 11 || g.own.virveli },
  { id: 'j18', spot: 'joki', who: 'Pikku-Aino', t: 'Viisi lajia joesta', ic: 'sayne', ds: 'Saa viittä eri kalalajia. Kaloja ei tarvitse tuoda.', on: 'catch', n: 5, if: e => true, uniq: e => e.key, pay: 28 },
  { id: 'j19', spot: 'joki', who: 'Lossivahti', t: 'Säyne-ennätys', ic: 'sayne', ds: 'Paranna omaa säyne-ennätystäsi.', on: 'catch', n: 1, if: e => e.key === 'sayne' && e.rec && !e.first, pay: 20 },
  { id: 'j20', spot: 'joki', who: 'Kauppias', t: 'Sadan euron kauppa', ic: 'coin', ds: 'Myy saalista yhteensä sadalla eurolla. Summa saa kertyä useasta myynnistä.', on: 'sell', n: 100, unit: '€', if: e => true, add: e => e.v, pay: 16 },
  { id: 's11', spot: 'selka', who: 'Kalamies-Reiska', t: 'Kolmella uistimella', ic: 'lusikka', ds: 'Saa kala kolmella eri uistimella.', on: 'catch', n: 3, if: e => e.lure, uniq: e => e.bait, pay: 80, ok: g => g.own.virveli },
  { id: 's12', spot: 'selka', who: 'Luotaaja-Liisa', t: 'Kolmesta syvyydestä', ic: 'target', ds: 'Saa kala kolmelta eri syvyydeltä, metrin tarkkuudella.', on: 'catch', n: 3, if: e => true, uniq: e => Math.round(e.depth), pay: 50 },
  { id: 's13', spot: 'selka', who: 'Kylän kokki', t: 'Kuhakilot', ic: 'kuha', ds: 'Saa yhteensä viisi kiloa kuhaa. Kaloja ei tarvitse tuoda.', on: 'catch', n: 5, unit: 'kg', if: e => e.key === 'kuha', add: e => e.w, pay: 120 },
  { id: 'c11', spot: 'karikot', who: 'Kalamies-Reiska', t: 'Vaapulla luodolta', ic: 'vaappu1', ds: 'Saa kolme kalaa vaapulla matalalta luodolta. Pintavaappu ei tartu pohjaan.', on: 'catch', n: 3, if: e => /^vaappu/.test(e.bait) && e.zone === 'luoto', pay: 90, ok: g => g.own.virveli },
  { id: 'c12', spot: 'karikot', who: 'Pikku-Aino', t: 'Karikon kirjo', ic: 'sayne', ds: 'Saa viittä eri kalalajia. Kaloja ei tarvitse tuoda.', on: 'catch', n: 5, if: e => true, uniq: e => e.key, pay: 90 },
  { id: 'c13', spot: 'karikot', who: 'Kalakerhon Ville', t: 'Nopea käsi', ic: 'rod', ds: 'Väsytä yli kahden kilon kala alle 20 sekunnissa.', on: 'catch', n: 1, if: e => e.w >= 2 && e.fight > 0 && e.fight <= 20, pay: 80 },
  { id: 'd10', spot: 'syvanne', who: 'Yökalastaja Yrjö', t: 'Pohjan kalat', ic: 'made', ds: 'Saa viisi kalaa pohjasta.', on: 'catch', n: 5, if: e => e.onBottom, pay: 90 },
  { id: 'd11', spot: 'syvanne', who: 'Luotaaja-Liisa', t: 'Syvin kala', ic: 'target', ds: 'Saa kala yli seitsemän metrin syvyydestä.', on: 'catch', n: 1, if: e => e.depth >= 7, pay: 60 },
  { id: 'd12', spot: 'syvanne', who: 'Kyläjuhlan emäntä', t: 'Kahdenkymmenen kilon saalis', ic: 'kuha', ds: 'Saa yhteensä kaksikymmentä kiloa kalaa. Kaloja ei tarvitse tuoda.', on: 'catch', n: 20, unit: 'kg', if: e => true, add: e => e.w, pay: 200 },
  { id: 'u11', spot: 'luodot', who: 'Kalamies-Reiska', t: 'Kolme isoa haukea', ic: 'hauki', ds: 'Saa kolme haukea, jotka painavat kukin yli neljä kiloa.', on: 'catch', n: 3, if: e => e.key === 'hauki' && e.w >= 4, pay: 250 },
  { id: 'u12', spot: 'luodot', who: 'Kalakerhon Ville', t: 'Uistinmestari', ic: 'lusikka', ds: 'Saa kala neljällä eri uistimella.', on: 'catch', n: 4, if: e => e.lure, uniq: e => e.bait, pay: 200, ok: g => g.own.virveli },
  { id: 'u13', spot: 'luodot', who: 'Kalamies-Reiska', t: 'Ennätyshauki', ic: 'hauki', ds: 'Paranna omaa haukiennätystäsi.', on: 'catch', n: 1, if: e => e.key === 'hauki' && e.rec && !e.first, pay: 120 },
  // Lappi: Tunturipuro
  { id: 'p1', spot: 'puro', who: 'Erämaakämpän Aslak', t: 'Harjuspaisti nuotiolle', give: [['harjus', 2, .3]], pay: 90 },
  { id: 'p2', spot: 'puro', who: 'Kalastuksenvalvoja Inga', t: 'Ensimmäinen perhokala', ic: 'harjus', ds: 'Saa kala perholla. Laske perho renkaan vasemmalle puolelle ja anna virran tuoda se kalalle.', on: 'catch', n: 1, if: e => true, pay: 40, once: true },
  { id: 'p3', spot: 'puro', who: 'Erämaakämpän Aslak', t: 'Pintaperholla kolme', ic: 'pintaperho', ds: 'Saa kolme kalaa pintaperholla.', on: 'catch', n: 3, if: e => e.bait === 'pintaperho', pay: 80 },
  { id: 'p4', spot: 'puro', who: 'Poromies Niila', t: 'Tunturipuron taimen', ic: 'taimen', ds: 'Saa taimen, joka painaa yli 800 g. Isoimmat asuvat suvannossa ison kiven takana.', on: 'catch', n: 1, if: e => e.key === 'taimen' && e.w >= .8, pay: 120 },
  { id: 'p5', spot: 'puro', who: 'Poromies Niila', t: 'Kolme kiloa purosta', ic: 'harjus', ds: 'Saa yhteensä kolme kiloa kalaa. Kaloja ei tarvitse tuoda.', on: 'catch', n: 3, unit: 'kg', if: e => true, add: e => e.w, pay: 100 },
  { id: 'p6', spot: 'puro', who: 'Kalastuksenvalvoja Inga', t: 'Nymfillä kaksi', ic: 'nymfi', ds: 'Saa kaksi kalaa nymfillä.', on: 'catch', n: 2, if: e => e.bait === 'nymfi', pay: 70 },
  { id: 'p7', spot: 'puro', who: 'Erämaakämpän Aslak', t: 'Iso harjus', ic: 'harjus', ds: 'Saa harjus, joka painaa yli 600 g.', on: 'catch', n: 1, if: e => e.key === 'harjus' && e.w >= .6, pay: 110 },
  { id: 'p8', spot: 'puro', who: 'Poromies Niila', t: 'Neljä putkeen', ic: 'rod', ds: 'Saa neljä kalaa peräkkäin. Säikytetty, ohi mennyt tai karannut kala katkaisee sarjan.', on: 'catch', n: 4, streak: true, if: e => true, pay: 130 },
  // Jokisuvanto (Lappi): onki ja uistin
  { id: 'sv1', spot: 'suvanto', who: 'Erämaakämpän Aslak', t: 'Harjuskeitto', give: [['harjus', 3]], pay: 110 },
  { id: 'sv2', spot: 'suvanto', who: 'Poromies Niila', t: 'Suvannon hauki', ic: 'hauki', ds: 'Saa hauki, joka painaa yli 3 kg. Ruohikon reuna oikealla on haukien paikka.', on: 'catch', n: 1, if: e => e.key === 'hauki' && e.w >= 3, pay: 150 },
  { id: 'sv3', spot: 'suvanto', who: 'Kodan emäntä Máret', t: 'Savusiikaa kodalle', give: [['siika', 2, .5]], pay: 130 },
  { id: 'sv4', spot: 'suvanto', who: 'Kalastuksenvalvoja Inga', t: 'Uistintaimen', ic: 'taimen', ds: 'Saa taimen uistimella. Niva vasemmalla ja syvä monttu ovat taimenen paikkoja.', on: 'catch', n: 1, if: e => e.key === 'taimen' && e.lure, pay: 170, ok: g => g.own.virveli },
  { id: 'sv5', spot: 'suvanto', who: 'Kodan emäntä Máret', t: 'Neljää sorttia', kinds: 4, pay: 120 },
  { id: 'sv6', spot: 'suvanto', who: 'Poromies Niila', t: 'Yöttömän yön kalat', ic: 'harjus', ds: 'Saa kolme kalaa yöllä, kun aurinko ei laske.', on: 'catch', n: 3, if: e => e.tod === 'yo', pay: 90 },
  { id: 'sv7', spot: 'suvanto', who: 'Erämaakämpän Aslak', t: 'Viisi kiloa kylään', kg: ['*', 5], pay: 140 },
  { id: 'sv8', spot: 'suvanto', who: 'Kodan emäntä Máret', t: 'Made keskiyön auringossa', ic: 'made', ds: 'Saa made. Se ottaa yöllä pohjasta syvässä montussa.', on: 'catch', n: 1, if: e => e.key === 'made', pay: 120 },
  { id: 'sv9', spot: 'suvanto', who: 'Erämaakämpän Aslak', t: 'Katiska suvantoon', ic: 'katiska', ds: 'Koe katiska, jossa on vähintään kaksi kalaa.', on: 'trap', n: 1, if: e => e.n >= 2, pay: 100, ok: g => g.own.katiska },
  // Kahlaajankoski (Lappi): perho
  { id: 'ko1', spot: 'koski', who: 'Koskiopas Sammeli', t: 'Kosken harjus', ic: 'harjus', ds: 'Saa harjus, joka painaa yli 900 g.', on: 'catch', n: 1, if: e => e.key === 'harjus' && e.w >= .9, pay: 150 },
  { id: 'ko2', spot: 'koski', who: 'Koskiopas Sammeli', t: 'Koskitaimen', ic: 'taimen', ds: 'Saa taimen, joka painaa yli 2 kg. Isoimmat asuvat alavirran montussa oikealla.', on: 'catch', n: 1, if: e => e.key === 'taimen' && e.w >= 2, pay: 220 },
  { id: 'ko3', spot: 'koski', who: 'Kalastuksenvalvoja Inga', t: 'Streamerilla kaksi', ic: 'streamer', ds: 'Saa kaksi kalaa streamerilla.', on: 'catch', n: 2, if: e => e.bait === 'streamer', pay: 140 },
  { id: 'ko4', spot: 'koski', who: 'Poromies Niila', t: 'Viisi kiloa koskesta', ic: 'taimen', ds: 'Saa yhteensä viisi kiloa kalaa. Kaloja ei tarvitse tuoda.', on: 'catch', n: 5, unit: 'kg', if: e => true, add: e => e.w, pay: 160 },
  { id: 'ko5', spot: 'koski', who: 'Kodan emäntä Máret', t: 'Harjukset savuun', give: [['harjus', 3, .4]], pay: 150 },
  { id: 'ko6', spot: 'koski', who: 'Koskiopas Sammeli', t: 'Viisi putkeen', ic: 'rod', ds: 'Saa viisi kalaa peräkkäin. Säikytetty, ohi mennyt tai karannut kala katkaisee sarjan.', on: 'catch', n: 5, streak: true, if: e => true, pay: 190 },
  { id: 'ko7', spot: 'koski', who: 'Poromies Niila', t: 'Kolme taimenta', ic: 'taimen', ds: 'Saa kolme taimenta.', on: 'catch', n: 3, if: e => e.key === 'taimen', pay: 200 },
  // Tunturijärvi (Lappi): onki, uistin ja verkot
  { id: 'tj1', spot: 'tunturi', who: 'Erämaakämpän Aslak', t: 'Rautua nuotiolle', give: [['rautu', 2]], pay: 160 },
  { id: 'tj2', spot: 'tunturi', who: 'Poromies Niila', t: 'Punavatsa', ic: 'rautu', ds: 'Saa rautu, joka painaa yli 2 kg. Isot uivat syvässä haudassa vasemmalla.', on: 'catch', n: 1, if: e => e.key === 'rautu' && e.w >= 2, pay: 240 },
  { id: 'tj3', spot: 'tunturi', who: 'Kodan emäntä Máret', t: 'Tunturisiikaa', give: [['siika', 3]], pay: 170 },
  { id: 'tj4', spot: 'tunturi', who: 'Kalastuksenvalvoja Inga', t: 'Uistimella neljä', ic: 'lusikka', ds: 'Saa neljä kalaa uistimella.', on: 'catch', n: 4, if: e => e.lure, pay: 150, ok: g => g.own.virveli },
  { id: 'tj5', spot: 'tunturi', who: 'Erämaakämpän Aslak', t: 'Verkot tunturijärveen', ic: 'verkot', ds: 'Koe verkot, joissa on vähintään neljä kalaa.', on: 'net', n: 1, if: e => e.n >= 4, pay: 180, ok: g => g.own.verkot },
  { id: 'tj6', spot: 'tunturi', who: 'Kodan emäntä Máret', t: 'Kahdeksan kiloa kylään', kg: ['*', 8], pay: 220 },
  { id: 'tj7', spot: 'tunturi', who: 'Poromies Niila', t: 'Syvän kalat', ic: 'rautu', ds: 'Saa kolme kalaa yli viiden metrin syvyydestä.', on: 'catch', n: 3, if: e => e.depth >= 5, pay: 170, ok: g => g.maxDepth >= 6 || g.own.virveli },
  { id: 'tj8', spot: 'tunturi', who: 'Kalastuksenvalvoja Inga', t: 'Neljää sorttia tunturista', kinds: 4, pay: 180 },
  // Lohijoki (Lappi): perho ja lohi
  { id: 'lo1', spot: 'lohijoki', who: 'Lohimestari Biret', t: 'Ensimmäinen lohi', ic: 'lohi', ds: 'Saa lohi. Laske lohiperho kalan vasemmalle puolelle ja ole kärsivällinen: lohi ottaa harvoin.', on: 'catch', n: 1, if: e => e.key === 'lohi', pay: 250, once: true },
  { id: 'lo2', spot: 'lohijoki', who: 'Lohimestari Biret', t: 'Joen kuningas', ic: 'lohi', ds: 'Saa lohi, joka painaa yli 10 kg. Suurimmat lepäävät niskalla kaukana vasemmalla. Tarvitset vahvimman siiman.', on: 'catch', n: 1, if: e => e.key === 'lohi' && e.w >= 10, gift: 'finale2', gt: 'Koko jokivarsi kuuli siitä.', once: true },
  { id: 'lo3', spot: 'lohijoki', who: 'Koskiopas Sammeli', t: 'Iso jokitaimen', ic: 'taimen', ds: 'Saa taimen, joka painaa yli 2,5 kg.', on: 'catch', n: 1, if: e => e.key === 'taimen' && e.w >= 2.5, pay: 220 },
  { id: 'lo4', spot: 'lohijoki', who: 'Kalastuksenvalvoja Inga', t: 'Lohiperholla kaksi', ic: 'lohiperho', ds: 'Saa kaksi kalaa lohiperholla.', on: 'catch', n: 2, if: e => e.bait === 'lohiperho', pay: 200 },
  { id: 'lo5', spot: 'lohijoki', who: 'Poromies Niila', t: 'Viisitoista kiloa', ic: 'lohi', ds: 'Saa yhteensä viisitoista kiloa kalaa. Kaloja ei tarvitse tuoda.', on: 'catch', n: 15, unit: 'kg', if: e => true, add: e => e.w, pay: 300 },
  { id: 'lo6', spot: 'lohijoki', who: 'Kodan emäntä Máret', t: 'Lohi savustamoon', give: [['lohi', 1]], pay: 260 },
  { id: 'lo7', spot: 'lohijoki', who: 'Koskiopas Sammeli', t: 'Kolme jokitaimenta', ic: 'taimen', ds: 'Saa kolme taimenta.', on: 'catch', n: 3, if: e => e.key === 'taimen', pay: 210 },
  // Pyydystehtävät järvellä: tulevat tarjolle, kun katiska tai verkot on hankittu
  { id: 'lk1', spot: 'laituri', who: 'Pappa', t: 'Katiskamies', ic: 'katiska', ds: 'Koe katiska, jossa on vähintään kolme kalaa. Syötit kupissa ja pitkä odotus auttavat.', on: 'trap', n: 1, if: e => e.n >= 3, pay: 30, ok: g => g.own.katiska },
  { id: 'ak1', spot: 'kaisla', who: 'Suutari-Sulo', t: 'Katiska kaislikkoon', ic: 'katiska', ds: 'Koe katiska, jonka saalis painaa yhteensä yli 1,5 kg.', on: 'trap', n: 1, if: e => e.kg >= 1.5, pay: 60, ok: g => g.own.katiska },
  { id: 'sn1', spot: 'selka', who: 'Verkko-Väinö', t: 'Verkot selälle', ic: 'verkot', ds: 'Koe verkot, joissa on vähintään viisi kalaa.', on: 'net', n: 1, if: e => e.n >= 5, pay: 80, ok: g => g.own.verkot },
  { id: 'dn1', spot: 'syvanne', who: 'Verkko-Väinö', t: 'Syvänteen verkkosaalis', ic: 'verkot', ds: 'Koe verkot, joiden saalis painaa yhteensä yli 6 kg.', on: 'net', n: 1, if: e => e.kg >= 6, pay: 120, ok: g => g.own.verkot }
];
// Rantojen tehtävät maksavat puolitoistakertaisesti, jotta raha karttuu tehtävistä eikä pelkästä toistosta
TASKS.forEach(t => { if (t.pay && /^[lkaj]\d/.test(t.id)) t.pay = Math.round(t.pay * 1.5); });
