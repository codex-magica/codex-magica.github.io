<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/brand/logo-dark.svg">
  <img src="docs/brand/logo-light.svg" alt="A Codex Magica logója: gyűrűbe zárt, fonatként szőtt pentagramma" width="120">
</picture>

# Codex Magica

**Digitális kompendium és karakterlap a _M.A.G.U.S. Új Törvénykönyv_ szabályrendszeréhez.**

Böngészőben fut · AI-asszisztenssel is használható · telepíthető a kezdőképernyőre · internet nélkül is működik · választható szinkron a saját Google Drive-oddal

[**Az alkalmazás megnyitása**](https://codex-magica.github.io/) · [English](README.md) · **Magyar**

[Amit tud](#amit-tud) · [AI-asszisztens](#bízd-a-papírmunkát-az-ai-ra) · [Telepítés](#hogyan-használhatod) · [Hogyan készült?](#hogyan-készült)

[![CI](https://github.com/codex-magica/codex-magica.github.io/actions/workflows/ci.yml/badge.svg)](https://github.com/codex-magica/codex-magica.github.io/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React 19](https://img.shields.io/badge/React_19-149ECA?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
[![MCP](https://img.shields.io/badge/MCP-1A1A1A?logo=modelcontextprotocol&logoColor=white)](#bízd-a-papírmunkát-az-ai-ra)
![PWA: internet nélkül is](https://img.shields.io/badge/PWA-internet_n%C3%A9lk%C3%BCl_is-5A0FC8?logo=pwa&logoColor=white)
[![Kód licenc: MIT](https://img.shields.io/badge/k%C3%B3d-MIT-6E7781)](LICENSE)

</div>

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/hero-dark.webp">
  <img src="docs/assets/hero-light.webp" alt="Egy 2. szintű elf bárd karakterlapja: tulajdonságok, harcértékek, képzettségek, bárdvarázslatok és felszerelés, csatlakoztatott AI-asszisztenssel">
</picture>

<p align="center"><b>🤖 Az AI-asszisztenseddel is működik:</b> kérd meg a Claude-ot, a ChatGPT-t vagy más AI-alkalmazást, hogy léptessen szintet egy karakterrel, vagy készítsen egy NJK-t, az alkalmazás saját szabályai szerint. <a href="#bízd-a-papírmunkát-az-ai-ra">Így működik</a></p>

## Mi ez?

A csapatunk az Új Törvénykönyv szerint játszik, a nyomtatott könyvből és egy alacsony felbontású
szkennelt PDF-ből. Emiatt három dolog volt a kelleténél nehezebb:

- **Játék közben** sokáig tartott kikeresni egy varázslatot vagy szabályt a könyvben vagy a PDF-ben.
- **Két alkalom között** a szintlépés rengeteg adminisztrációval járt: a költségek, előfeltételek és
  bónuszok egy tucat táblázatban voltak szétszórva.
- **A KM-nek** fáradságos volt kézzel, a szabályok szerint megalkotni a mesélői karaktereket.

Ezekre készült ez az alkalmazás:

- 📖 **Kompendium:** az összes képzettség, varázslat, fohász, pszi diszciplína, fegyver, vért és méreg
  kereshetően, mindegyik a szabályszövegével, valamint a karakteralkotás táblázatai (tulajdonságok,
  fajok, kasztok, hátterek).
- 🧙 **Karakteralkotó:** faj, kaszt, iskola, hátterek, pontvásárlás, szintenkénti képzettségvásárlás és
  szintlépés. A KAP-költségeket, a tulajdonság-előfeltételeket és a kaszt által adott képzettségeket a
  program számolja. A KM ugyanígy használhatja a mesélői karakterek (NJK-k) elkészítéséhez.
- 🤖 **Az AI-asszisztensed is használhatja:** a Claude vagy más AI-alkalmazás szintet léptethet a
  karaktereiddel, és NJK-kat készíthet neked ugyanazzal a szabálymotorral, amíg az alkalmazás nyitva van.
- 📜 **Karakterlap az asztalhoz:** ÉP, FP, Mana, Pszi és Kegy, állapotok, fegyverek, vértek, társállatok.
  Telefonon, iPaden és gépen is jól használható.
- 📱 **Bárhová magaddal viheted:** alkalmazásbolt nélkül telepíthető a kezdőképernyőre, internet nélkül is
  működik, és a saját Google Drive-odon keresztül minden eszközödön ugyanazok a karakterek.

Benne van 12 kaszt, 6 faj, 83 képzettség, 636 varázslat, fohász és pszi diszciplína, 83 fegyver, valamint
21 vért és pajzs.

## Amit tud

- **Értékek levezetése:** bármelyik számra (TÉ, VÉ, KÉ, MME…) kattintva látod, mi
  mennyivel járul hozzá: tulajdonságok, HM, fegyver, képzettség, KM-módosítás.
- **Gyorskereső (<kbd>⌘K</kbd> / <kbd>Ctrl K</kbd>)** az összes varázslatra, képzettségre és tárgyra. Ékezetek nélkül is
  működik: a `tuzgolyo` megtalálja a _Tűzgolyót_.
- **Olvasó nézet:** a mágia- és képzettség-fejezetek táblázat helyett folyó szövegként, a könyv
  sorrendjében is olvashatók, követő tartalomjegyzékkel.
- **Szintenkénti napló:** a karakter döntései szintenként tárolódnak, így bármelyik korábbi szint utólag
  is szerkeszthető.
- **KM-eszközök:** egyedi kaszt, szintenkénti KM-jutalmak és módosítók, egyedi képességek saját
  szabályszöveggel.
- **Házi szabály:** választható átdolgozott képzettségrendszer (karakterenként, a létrehozáskor rögzítve).
- **AI-asszisztens:** a Claude, a ChatGPT vagy más AI-alkalmazás a kérésedre szintet léptet egy karakterrel,
  vagy NJK-t készít ([részletek](#bízd-a-papírmunkát-az-ai-ra)).

## Telefonon, tableten, gépen

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/mobile-dark.webp">
  <img src="docs/assets/mobile-light.webp" alt="A karakterlap telefonon, lapozható oldalakra bontva">
</picture>

Telefonon a karakterlap lapozható oldalakra bomlik, iPaden és gépen oszlopokba rendeződik. Alapból dark mode-ban van,
de egy kattintással világosra váltható.

**Alkalmazásként telepíthető.** App Store nem kell hozzá: nyisd meg az oldalt, és add hozzá a
kezdőképernyőhöz ([így](#hogyan-használhatod)). Ezután teljes képernyőn, saját ikonnal indul, mint
bármelyik másik alkalmazás.

**Internet nélkül is működik.** Az első megnyitáskor az egész alkalmazás az eszközre kerül, a teljes
kompendiummal együtt (kevesebb mint 3 MB). Utána a karakterlap, a karakteralkotó és a kompendium is
működik térerő nélkül, így az sem gond, ha a játék helyszínén nincs internet. Ha új verzió jelenik meg, az
alkalmazás a háttérben letölti, és felajánlja a frissítést. Magától sosem tölt újra, így egy félig kész
karakter sem veszhet el.

**Minden eszközödön ugyanazok a karakterek.** Kapcsold be a karakterlistán a **Google Drive** gombbal a
szinkront, és a karaktereid a telefonodon, a tableteden és a gépeden is ugyanazok lesznek:

- A Drive-odból csak egy rejtett mappához kér hozzáférést, amelyet csak ez az alkalmazás lát. A Drive-od
  többi fájljához nem fér hozzá.
- A módosítások néhány másodperc múlva szinkronizálódnak, és akkor is, amikor kilépsz az alkalmazásból
  vagy visszatérsz. Ami internet nélkül változott, az a kapcsolat helyreálltakor töltődik fel.
- Ha ugyanazt a karaktert két eszközön is módosítottad, mielőtt szinkronizálódhattak volna, az alkalmazás
  megkérdezi, melyik változat maradjon (vagy mindkettőt megtartja). Semmi sem íródik felül észrevétlenül.
- A napi biztonsági másolat (alapból bekapcsolva) a Drive-on azt is megőrzi, milyen volt egy karakter
  azoknak a napoknak a végén, amikor módosítottad, és hogy milyen volt törlés előtt. Ezeket a Google
  Drive ablakban állíthatod vissza.
- Nem kell fiókot létrehoznod, és a karaktereid közvetlenül a böngésződből a Drive-odra kerülnek.

**Az adataid nálad maradnak.** Szinkron nélkül a karakterek csak az eszközöd böngészőjében vannak. Az
összes karakterről egy kattintással mentés készíthető, és a fájl egyenesen iCloud Drive-ba, Google
Drive-ba vagy a Fájlokba mehet. Az importálás sosem ír felül semmit, egy-egy karakter pedig exportálható és
elküldhető másnak.

## Bízd a papírmunkát az AI-ra

<div align="center">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/ai-dark.webp">
  <img src="docs/assets/ai-light.webp" width="620" alt="Két telefon: az egyiken a Claude a Codex Magica összekötőn keresztül 2. szintre lépteti az elf bárdot, a másikon a karakterlistán a 2. szintű bárd, az AI-jelzés és a „Claude módosította” értesítés látszik">
</picture>
</div>

Kérd meg a Claude-ot, a ChatGPT-t vagy más AI-alkalmazást, hogy léptessen szintet egy karakterrel, vagy
készítsen egy NJK-t. Az AI ugyanazzal a szabálymotorral dolgozik, mint a karakteralkotó, a saját
módosításaidat nem írja felül, és az alkalmazás jelzi, melyik karaktert módosította. Amíg az alkalmazás
nyitva van, egy saját közvetítőszerveren (relay) keresztül kapcsolódik hozzá, amely egy ingyenes
Cloudflare-fiókon fut ([csatlakoztatás](#hogyan-használhatod)).

## Hogyan használhatod?

**Megnyitás.** Nyisd meg a **[codex-magica.github.io](https://codex-magica.github.io/)**
oldalt. Bármelyik mai böngészőben fut, és nem kell hozzá regisztrálni.

**Telepítés a kezdőképernyőre.**

| Eszköz | Lépések |
|---|---|
| iPhone, iPad | Safariban: **Megosztás → Főképernyőhöz adás** |
| Android | Chrome-ban: **⋮ → Alkalmazás telepítése** (vagy **Hozzáadás a kezdőképernyőhöz**) |
| Számítógép | Chrome-ban vagy Edge-ben: a címsor jobb végén lévő telepítés ikon; Macen Safariban: **Fájl → Hozzáadás a Dockhoz** |

A telepítés abban is segít, hogy a böngésző tartósan megőrizze az alkalmazás adatait, különösen Safariban.

**Szinkron vagy mentés.** Ha több eszközön is használnád a karaktereidet, kattints a karakterlistán a
**Google Drive** gombra, és kapcsold be a szinkront. Emellett is érdemes időnként megnyomni az **Exportálás**
gombot: telefonon és tableten a megosztás menü nyílik meg, így a fájl egyenesen iCloud Drive-ba,
Google Drive-ba vagy a Fájlokba mehet. Az **Importálás** gombbal visszaállítható, akár másik
eszközön is, és sosem ír felül semmit. Egy-egy karaktert ugyanígy elküldhetsz valakinek (karakter menü →
**Exportálás fájlba**).

**AI-asszisztens csatlakoztatása.**

1. Egyszer, egy számítógépen telepítsd a saját közvetítőszerveredet az `npx tabwire-relay deploy`
   paranccsal. Ehhez Node.js és egy ingyenes Cloudflare-fiók kell ([útmutató](https://marcigo36.github.io/tabwire-mcp/setup?app=Codex%20Magica), angolul).
2. Minden böngészőben, amelyben az alkalmazást használod, koppints a karakterlista alján az
   **AI-asszisztens** linkre, add meg a közvetítőszerver címét, és csatlakozz a jelszavaddal.
3. A megjelenő címet add hozzá az AI-alkalmazásodhoz, és ugyanezzel a jelszóval jelentkezz be. A
   Claude-ban: **Settings › Connectors › Add custom connector**; így a Claude telefonos alkalmazásaiban is
   működik. A ChatGPT-vel, a VS Code-dal és más, távoli MCP-szervert fogadó alkalmazással is működnie kell
   ([melyikkel](https://marcigo36.github.io/tabwire-mcp/#works-with)).

Telefonon tartsd a képernyőn az alkalmazást, amíg az AI dolgozik.

**Saját példány, ingyen.** Forkold a repót (a forknak add a `codex-magica` nevet), és a fork **Actions** fülén engedélyezd a workflow-kat. A
fork beállításaiban válaszd a **Pages → Source: GitHub Actions** lehetőséget, vegyél fel egy
`DEPLOY_PAGES` = `true` Actions-változót, majd az Actions fülön futtasd le egyszer a **Deploy to GitHub
Pages** workflow-t. Ezután minden módosítás után magától frissül a
`https://<felhasználóneved>.github.io/codex-magica/` oldal. Saját domainhez a `BASE_PATH` változót is
állítsd `/`-re, a `SITE_URL`-t pedig a címedre (a linkelőnézetekhez). Cloudflare Pages vagy Netlify is jó:
build parancs `npm run build`, mappa `dist`. A Google Drive-szinkronhoz saját Google OAuth-ügyfélazonosító és egy ingyenes Cloudflare-függvény (a `worker/`
mappában) kell. Mindkettő ingyenes, és nagyjából fél óra alatt beállítható:
[docs/google-drive-sync.md](docs/google-drive-sync.md) (angolul). Enélkül a saját példányodban egyszerűen nincs
szinkron gomb, minden más ugyanúgy működik. Az AI-kapcsolathoz a saját példányodban nem kell semmit
beállítani: mindenki a saját közvetítőszerverét csatlakoztatja.

**Saját gépen, fejlesztéshez.** [Node.js](https://nodejs.org) 22.12 vagy újabb kell:

```sh
git clone https://github.com/codex-magica/codex-magica.github.io.git codex-magica
cd codex-magica
npm ci
npm run dev          # elérhető: http://localhost:3000
```

A service worker csak az éles buildben aktív (`npm run build && npm run preview`), így a fejlesztői
szerver mindig a friss kódot adja. A Google Drive-szinkron helyi kipróbálásához tedd az
ügyfélazonosítódat a `.env.local` fájlba, `VITE_GOOGLE_CLIENT_ID` néven.

## Hibát találtál?

A szöveg egy alacsony felbontású szkennelésből, OCR-rel készült, és bár kézzel alaposan átnéztük, maradhattak
benne hibák. Ha elírást, hibás táblázatértéket vagy rosszul számolt szabályt találsz, nyiss egy
[issue-t](https://github.com/codex-magica/codex-magica.github.io/issues/new/choose) (van hozzá űrlap). Írd meg az
oldalszámot vagy a fejezetet, és azt, hogy mi szerepel a könyvben. Pull requestet is szívesen fogadunk.

## Hogyan készült?

Az egész könyv szkennelt oldalakból indult: tesseract OCR (magyar nyelvi modellel) adta a szöveget,
nyelvi modellek a szerkezetet és a táblázatokat, utána pedig rengeteg kézi korrektúra következett. A
részletek angolul, a [fő README-ben](README.md#how-it-was-built) és a
[folyamat leírásában](docs/pdf-pipeline.md) olvashatók.

Az alkalmazásnak nincs saját adatszervere. A karakterlap minden értékét egy szabálymotor számolja ki újra a
karakter szintenkénti döntéseiből, a karakterek a böngészőben tárolódnak, a szinkron pedig közvetlenül a
játékos Google Drive-jával dolgozik: minden eszköz a saját fájljába ír, és a verziójuk dönti el, mi
melyik változat folytatása, így semmi sem íródik felül észrevétlenül. Erről is a
[fő README-ben](README.md#3--an-app-without-a-server) lehet bővebben olvasni.

Az AI-hozzáférés a [Tabwire](https://marcigo36.github.io/tabwire-mcp/) könyvtárral készült: az AI kéréseit a nyitott lap hajtja végre, az
alkalmazás saját kódjával ([részletek](README.md#4--ai-agents-through-the-open-tab)).

## Köszönet és jogok

A repóban található **forráskód** [MIT licenc](LICENSE) alatt szabadon felhasználható.

Az [adatvédelmi tájékoztató](https://codex-magica.github.io/privacy.html) leírja, hogyan kezeli az adataidat
a választható Google Drive-szinkron és AI-kapcsolat.

A **M.A.G.U.S. tartalom**, valamint a játék nevei és fogalmai **nem** tartoznak e licenc alá, azok a
jogosultak szellemi tulajdonát képezik. Az `src/data/` mappában lévő szabályadatokat a szabálykönyvből írtuk
át és rendeztük újra ehhez a projekthez, így **származékos művek**: a képzettségek, varázslatok, imák,
pszi diszciplínák és mágiaiskolák, a fegyverek, vértek, tárgyak, mérgek és harci helyzetek leírásait és
szabályszövegét tartalmazzák, továbbá (az `src/model/` mappában) a fajok és kasztok képességeinek, a
tulajdonságoknak és a harcértékeknek rövid leírását. A könyv többi része, például a bevezető és a
karakteralkotás fejezetének szövege, a kasztfejezetek szövege, a világleírás, az istenek, a bestiárium és a
varázstárgyak, nincs benne.

A Codex Magica független, nem kereskedelmi célú rajongói projekt. Nem hivatalos M.A.G.U.S.-termék: nem a
jogosultak adták ki, és a tartalmáért nem ők felelnek. A könyv eredeti közreműködőinek listája a
[NOTICE.md](NOTICE.md) fájlban található. Ha jogosultként bármit módosíttatnál vagy eltávolíttatnál,
nyiss egy [issue-t](https://github.com/codex-magica/codex-magica.github.io/issues).

A felület betűtípusa a [Crimson Pro](https://github.com/Fonthausen/CrimsonPro), a Ψ és a ⅓ jel az
[EB Garamondból](https://github.com/octaviopardo/EBGaramond12) származik (mindkettő SIL OFL 1.1). Egyes ikonok a
[Lucide](https://lucide.dev) és a [Tabler](https://tabler.io/icons) készletéből valók; a licencszövegük a
[THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md) fájlban olvasható.

<div align="center">
<br>
<sub>Készítette <a href="https://github.com/marcigo36">Márton Dániel</a> eredetileg saját felhasználásra, de mindenkinek szól, aki még Yneven kalandozik. 🎲</sub>
</div>
