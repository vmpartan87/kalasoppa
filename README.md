# Kalasoppa

Kalastuspeli puhelimelle. Koko peli on yhdessä tiedostossa, eikä se tarvitse palvelinta.

## Tiedostot

- `index.html` – varsinainen peli.
- `testi/index.html` – testiversio. Sama peli, mutta valikossa (i) on testityökalut: lisää rahaa, avaa kaikki paikat, kaikki välineet ja niin edelleen.
- `icon-180.png`, `icon-192.png`, `icon-512.png` ja `manifest.webmanifest` – kotinäytön kuvake ja sovelluksen tiedot. Testiversiolla on omansa `testi`-kansiossa.
- `lahdekoodi/` – lähdekoodi. Tätä ei tarvita pelaamiseen.

## GitHub Pages

1. Vie tämän kansion sisältö sellaisenaan GitHub-repositorioon.
2. Avaa repositorion Settings → Pages ja valitse lähteeksi päähaara ja juurikansio.
3. Peli löytyy osoitteesta `https://<käyttäjä>.github.io/<repo>/` ja testiversio osoitteesta `.../testi/`.

Pelin saa puhelimen kotinäytölle kuvakkeeksi: avaa osoite iPhonen Safarissa, paina Jaa-painiketta ja valitse "Lisää Koti-valikkoon". Androidin Chromessa sama löytyy valikosta kohdasta "Lisää aloitusnäytölle".

Tallennus on selaimen muistissa laitekohtaisesti. Pelillä ja testiversiolla on omat tallennuksensa.

## Lähdekoodista rakentaminen

    cd lahdekoodi
    node build.js

Komento kokoaa `src`-kansion tiedostot ja kirjoittaa `index.html`- ja `testi/index.html`-tiedostot yläkansioon.

## Äänet ja tekijät

Lintujen äänet ovat aitoja äänityksiä palvelusta [xeno-canto.org](https://xeno-canto.org). Niiden lisenssi on [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/): tekijä on mainittava, käyttö on epäkaupallista ja muokatut versiot jaetaan samalla lisenssillä. Äänityksistä on leikattu peliin lyhyet pätkät, suodatettu taustakohinaa ja tasattu voimakkuus.

| Lintu | Äänittäjä | Äänitys |
|---|---|---|
| Käki | Eetu Paljakka | [XC1146170](https://xeno-canto.org/1146170) |
| Peippo | Miika Silfverberg | [XC1092449](https://xeno-canto.org/1092449) |
| Pajulintu | Tero Linjama | [XC347413](https://xeno-canto.org/347413) |
| Talitiainen | Tero Linjama | [XC348078](https://xeno-canto.org/348078) |
| Tiltaltti | Tero Linjama | [XC347411](https://xeno-canto.org/347411) |
| Laulurastas | Tero Linjama | [XC346471](https://xeno-canto.org/346471) |
| Mustarastas | Niclas Backstrom | [XC1103351](https://xeno-canto.org/1103351) |
| Kuikka | Stanislas Wroza | [XC1167822](https://xeno-canto.org/1167822) |
| Sinirinta | Tero Linjama | [XC346056](https://xeno-canto.org/346056) |
| Järripeippo | Stanislas Wroza | [XC1168169](https://xeno-canto.org/1168169) |
| Kapustarinta | Stanislas Wroza | [XC1167393](https://xeno-canto.org/1167393) |
| Riekko | Stanislas Wroza | [XC1167972](https://xeno-canto.org/1167972) |
| Punakylkirastas | Stanislas Wroza | [XC1168613](https://xeno-canto.org/1168613) |
| Liro | Stanislas Wroza | [XC1168094](https://xeno-canto.org/1168094) |
| Naurulokki | Eetu Paljakka | [XC366304](https://xeno-canto.org/366304) |
| Laulujoutsen | Philippe J. Dubois | [XC740420](https://xeno-canto.org/740420) |
| Sinisorsa | Lars Edenius | [XC946811](https://xeno-canto.org/946811) |
| Rantasipi | Eetu Paljakka | [XC998237](https://xeno-canto.org/998237) |
| Punarinta | Miika Silfverberg | [XC1152453](https://xeno-canto.org/1152453) |
| Käpytikka | Hannu Varkki | [XC710838](https://xeno-canto.org/710838) |
| Lehtopöllö | Eetu Paljakka | [XC648899](https://xeno-canto.org/648899) |
| Västäräkki | Tero Linjama | [XC345893](https://xeno-canto.org/345893) |
| Sinitiainen | Lars Edenius | [XC703418](https://xeno-canto.org/703418) |

Muut äänet (kela, loiskeet, laineet) on tehty pelissä syntetisoimalla.
