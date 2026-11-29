# Planetcolonizer – Progress Report

Levende samarbeidsdokument. Claude Code skriver tilbakemelding og QA-resultater her etter hver arbeidsøkt. Nyeste økt står øverst.

- Repo: https://github.com/mariusharridsleff-bit/planetcolonizer (alt pushes rett til `main`)
- Arbeidssted: videre bygging og deploy skjer fra Claude Desktop på Marius sin laptop, ikke i skyen (bestemt 2026-11-29). Deploy til VPS-en settes opp derfra.
- Flyt: vi diskuterer i chatten → Claude Code koder → QA i GitHub Actions → automatisk deploy → oppføring her.

---

## 2026-11-29 – Maskiner som jobber hardere, trekker mer strøm

- **Hva feilen var:** strømforbruket til et bygg var alltid det samme tallet som sto på bygget (for eksempel −1 kW for Regolith Scraper), uansett hvor hardt det jobbet. Flere arbeidere, Commander-bonus og Overdrive økte produksjonen opptil 200 %, men ikke strømmen. Av/på virket riktig, et avslått bygg trakk 0.
- **Fiks:** et bygg trekker nå strøm i takt med effekten. Det som står på bygget, gjelder ved 100 %. Med 0 arbeidere og uten Commander går det på 50 % og trekker halvparten. Med to arbeidere og Commander går det på 150–200 % og trekker det samme i prosent. Kortet viser det faktiske forbruket, for eksempel «−1.5 kW at 150 %», og stabel-totalen, topplinjen og Planet-oversikten bruker samme tall.
- **Simulator:** fase 1 er uendret (32:31 for aktiv). Fase 2 går saktere, fordi basene nå bruker mer strøm når de er fullt bemannet: Base Beta etter 45 min (før 42), og ingen jern i løpet av timen. Den simulerte spilleren bygger for få strømkilder for det nye forbruket.
- QA: typesjekk, 55/55 tester (2 nye: flere arbeidere gir mer forbruk, avslått bygg trekker 0) og bygg grønne. Deployet.

---

## 2026-11-29 – Stasjonsmoralen synker 1 % i minuttet

- Fra fase 2 synker moralen på romstasjonene 1 % i minuttet (før 0,5 %). Tallet ligger i én konstant, `BALANCE.stations.decayPerMinute` i `src/data/balance.ts`.
- **Følg med:** kanskje må tallet skrus ned hvis det tar for mye av spillerens fokus å holde stasjonene happy (Marius). Det står i BACKLOG.
- Simulator: den uoppmerksomme spilleren ender nå på 8 kolonister, mot 12 for den aktive. Å ignorere stasjonene merkes allerede i den første timen.
- QA: typesjekk, 53/53 tester og bygg grønne. Deployet.

---

## 2026-11-29 – Planeten roterer saktere

- Planeten i 3D roterer nå halvparten så fort. Rotasjonen er bare pynt: dag og natt styres av spillets egen klokke (fra fase 2 et sol på 6 min, med 4 min dag og 2 min natt), som ikke er endret.
- Planetary Power Grid (solfelt rundt planeten i ett nett, strøm hele døgnet) er lagt i BACKLOG som et langt prosjekt i en senere fase, sammen med SMR/MSR.
- QA: typesjekk, 53/53 tester og bygg grønne. Deployet.

---

## 2026-11-29 – Stasjonsmoral, større startlast og printer-teknologi

### Hva som er laget (godkjent av Marius)
- **Moral på romstasjonene** (0–100 %, starter på 60 %). Den vises i et nytt felt, «Space stations», i høyre kolonne fra fase 2.
  - Under 30 % kommer det **ingen Drop Pods**. Ved 75 % eller mer har hver Drop Pod én kolonist ekstra.
  - Jo gladere stasjonene er, jo oftere kommer Drop Pods: hvert 90. sekund ved 60 %, hvert 54. sekund ved 100 %.
  - Moralen synker 0,5 % per minutt av seg selv, fordi jorda har det verre og verre. Hvis du ignorerer en melding, synker den 15 %.
  - Du hever den ved å svare godt i loggen («Send» vann +15 %, «Accept» familien +10 %) og med **Send supplies** (15 kg Food og 20 L Water gir +6 %, maks én gang per minutt).
  - Et varsel dukker opp når stasjonsmoralen er under 35 %.
- **Større startlast:** kapselen lander med 90 kg Oxygen, 60 L Water og 50 kg Food (før 30/20/15).
- **Printer-teknologi:**
  - **Printer Mk II** (100 RP): printer 50 % raskere og to bygg om gangen.
  - **Print Bay** (åpnes med Mk II): et bygg som gir basen en printer til. Det koster 10 Spools, 150 kg Regolith og 30 kg Glass, og blir 50 % dyrere for hver ny.
  - **Large-Format Printer** (250 RP, krever Mk II): trengs for de store byggene. Grand Dome krever den nå, og senere SMR og SuperDome.

### Simuleringer
| Spiller | Pressure Dome | Base Beta | Kolonister etter 60 min |
|---|---|---|---|
| Aktiv | 32:31 | 42:11 | 11 |
| Avslappet | 43:29 | 56:01 | 8 |
| Nesten idle / idle | aldri | aldri | 0 |
| Uoppmerksom | 37:23 | 44:29 | 13 |

- Fase 1 er fortsatt 30–45 min, og idle kommer ikke gjennom.
- **Funn:** den uoppmerksomme spilleren har ikke færre kolonister etter én time. Stasjonsmoralen starter på 60 % og synker sakte, så den kommer først under 30 % etter timen. Straffen virker, men for sent. Forslag: start på 50 % eller la den synke 1 % per minutt.
- Med 90 kg oksygen fra start går ikke oksygenet under 88 kg hos den aktive spilleren. Livsgrunnlaget er ingen trussel i fase 1, som ønsket.
- Print Bay bygges ikke av skriptet ennå, fordi Printer Mk II forskes etter domen og skriptets byggeplan ikke har den med.

### QA-resultater
- Typesjekk: 0 feil. Tester: 53 av 53 (4 nye for stasjonsmoral, Send supplies, startlast og printere). Bygg OK.

---

## 2026-11-29 – Geothermal, utbyggbare batterier og Grand Dome

### Hva som er laget (fase 1–2)
- **Geothermal Tap:** en varmeveksler i bakken som gir +4 kW dag og natt. Den åpnes med forskningen **Geothermal Drilling** (120 RP, krever Rover Navigation) og koster 6 Spools, 150 kg Regolith og 30 kg Glass, 15 % dyrere for hver ekstra.
- **Batterier kan bygges ut:** du kan bygge så mange Battery Banks du vil (10 % dyrere per stykk) og oppgradere hver til Battery Bank II (6 000 kJ).
- **Grand Dome:** forskningen **Dome Engineering** (300 RP, krever Habitat Modules) lar deg utvide en Pressure Dome der den står. Det tar 60 s og koster 40 Spools, 400 kg Regolith, 200 kg Glass, 80 kg Iron og 60 kg Aluminium. Grand Dome har plass til **200 kolonister** (250 på Base Alpha), mot 30/40 i en Pressure Dome. Knappen står ved dome-måleren på base-dashbordet.
- **Nytt mål:** «Power through the night» dukker opp hvis du fortsatt har strømbrudd om natta 10 min etter domen. Det foreslår flere Battery Banks og Geothermal.

### Plan for senere faser (lagt i BACKLOG)
- **Energi:** Solar → Geothermal (fase 2) → **SMR**, en liten modulær reaktor (fase 3) → **fusjonsreaktor(er)** (fase 5), slik designdokumentet beskriver fusjon. Batteriene får flere trinn.
- **Domer mot 1 milliard:** Pressure Dome (30–40) → Grand Dome (200–250, fase 2) → **SuperDome** (titusenvis, fase 4, egne rør for vann, mat og strøm) → **Arcology/Megacity** (millioner, fase 6). Hvert trinn krever mer vann, mat og energi.

### Simuleringer
Den aktive spilleren forsker Geothermal etter transporten og ender på 19 kolonister (før 12). Fase 1 er uendret: 33 min aktiv, 42 min avslappet, og idle kommer ikke gjennom. Base Alpha har fortsatt mye strømbrudd om dagen i fase 1, fordi skriptet bygger to Glass Kilns (3 kW hver) før det har nok Solar Panels. Det er akkurat det du beskrev: for mye produksjon og for lite energi.

### QA-resultater
- Typesjekk: 0 feil. Tester: 49 av 49 (2 nye: Geothermal gir strøm om natta, og Grand Dome gir 250 senger på Alpha). Bygg OK.

---

## 2026-11-29 – Knappere ressurser, lengre fase 1, idle stopper opp

### Hva som er endret (Marius sin retning)
- **Regolith er knappere:** lageret er 400 kg (før 1 000), Regolith Scraper gir 0,4 kg/s (før 1), og Twin Scoop gir 3 kg per klikk (før 4).
- **Glass er knappere:** Glass Kiln lager 0,1 kg/s (før 0,2), og Sifter bruker 0,8 kg Regolith/s.
- **Pressure Dome er et større første mål:** 30 Spools, 400 kg Regolith, 120 kg Glass, 80 L Water og 50 kg Oxygen. Spool-lageret er økt til 40 så det går an. Simulatoren fant at domen ellers var umulig, siden den kostet 30 Spools og lageret bare tok 20. En ny test sjekker nå at ingen pris er større enn lageret.
- **Nytt mål i fase 1:** «Make glass» med Sifter og Glass Kiln før domen.
- **Romstasjonene venter.** Alle meldinger og ulykker kommer nå med samme avstand til domen som i planen. Den første forespørselen om vann kommer 5 min etter domen, altså i fase 2. Ingen ber om ressurser i fase 1.
- **Å ignorere stasjonene straffer seg:** −20 % trivsel (før −10), de neste 3 Drop Pods har bare 1 kolonist (før 2), og neste Drop Pod kommer 3 min senere.

### Simuleringer (`docs/SIM_REPORT.md`)

| Spiller | Pressure Dome (fase 1 ferdig) | Base Beta | 10 kolonister | Kolonister etter 60 min |
|---|---|---|---|---|
| Aktiv (3 klikk/s) | 32:43 | 42:20 | 44:53 | 17 |
| Avslappet (1 klikk/s) | 41:31 | 53:42 | aldri | 8 |
| Nesten idle (0,3 klikk/s) | aldri | aldri | aldri | 0 |
| Idle (sjekker inn hvert 5. min) | aldri | aldri | aldri | 0 |
| Uoppmerksom (svarer aldri) | 37:27 | 45:09 | 51:07 | 10 |
| Aktiv, annet frø | 32:43 | 42:19 | 44:53 | 12 |

**Hva det betyr**
- Fase 1 tar nå **33 min for en aktiv spiller og 42 min for en avslappet**, innenfor 30–60 min.
- **Idle gir ikke progresjon.** Både den nesten idle og den som bare sjekker inn hvert 5. minutt, kommer aldri gjennom fase 1 i løpet av timen. De bygger opp lager, men stopper opp.
- **Å ignorere stasjonene merkes nå:** den uoppmerksomme spilleren lot 2 meldinger gå ut og har 10 kolonister etter timen, mot 17 for den aktive.
- **Gjenstår:** Regolith står fortsatt på fullt lager 37 av 60 min hos den aktive spilleren, fordi Glass er den egentlige flaskehalsen. Mellom «Spool Extruder» og domen går det 12–13 min uten et nytt delmål. Fase 1 trenger flere små mål underveis, for eksempel flere Sifters og Kilns som egne mål, eller en Glass-oppgradering. Storage Depot bygges fortsatt aldri.

### Svar til Marius om strømmen
Ja. Strømbrudd betyr at byggene på en base trenger mer strøm enn den lager. Det skjer mest om natta, når Solar Panels gir 0 og bare kapselen (3 kW) og batteriet holder strømmen oppe. Når batteriet er tomt, slår spillet av bygg etter prioritetslisten til forbruket er lavere enn produksjonen.

### QA-resultater
- Typesjekk: 0 feil. Tester: 47 av 47 (ny: ingen pris er større enn lageret). Bygg OK.

---

## 2026-11-29 – Plass-systemet fjernet, nye materialer, flere ulykker og simuleringer

### Hva som er endret
- **Ingen plasser lenger.** Alle bygg står utenfor, rundt basens Pressure Dome. Det eneste som begrenser en base, er hvor mange kolonister domen har plass til: **40 senger på Base Alpha og 30 på andre baser**. Base-dashbordet viser «Dome: x/40 beds» i stedet for plass-stripen.
- **Materialer er den nye grensen.** Hvert ekstra bygg av samme type på en base koster mer, slik designdokumentet beskriver i kapittel 10. Billige bygg blir 15 % dyrere for hvert nytt (Solar Panel, Bunk Pod). De fleste blir 10–12 % dyrere, og dyre bygg 7 % (Smelter, Workshop, Research Lab, Aluminium Refinery). Byggmenyen viser hvor mange du har, og hva det neste koster. Kjøp flere og Max regner med prisøkningen.
- **Nye materialer** (godkjent av Marius):
  - **Silica → Glass:** Sifter (4 kg Regolith → 1 kg Silica) og Glass Kiln (2 kg Silica → 1 kg Glass, 3 kW). Glass trengs til Solar Panel (4 kg), Pressure Dome (40 kg), Greenhouse (30 kg) og Bauxite Drill og Refinery. Kapselen starter med 20 kg Glass, og New Base Kit har med seg 20 kg.
  - **Aluminium Ore → Aluminium:** Bauxite Drill (bare i Chryse Planitia, Tharsis Rise og Hellas Basin) og Aluminium Refinery (5 kW). Begge åpnes med Smelting. Aluminium trengs til Battery Bank II (25 kg) og Habitat Module (30 kg).
- **Fem nye milde ulykker.** Ingen kommer før ett minutt etter første Pressure Dome, og ingen rammer tomme eller avslåtte bygg:
  - **Frozen Pipe** (bare om natta): et Ice Extractor eller O₂ Generator som er i drift, stopper i 40 s og tiner av seg selv.
  - **Seal Leak** (bare når det bor kolonister i domen): du mister 8 % av oksygenet (minst 3 kg).
  - **Sand Clog:** en gruve eller Sifter som er i drift, stopper i 30 s.
  - **Rover Stuck** (bare når Roveren er ute): turen tar 40 s lenger.
  - **Spool Jam** (bare når Spool Maker jobber): spolen den lager, går tapt, men du får Regolithen tilbake.
- **Logisk feil funnet av simulatoren og fikset:** ved strømbrudd ble Spool Maker i kapselen slått av først. Uten Spools kan du ikke bygge noe, så en spiller som ikke slo av bygg selv, satt fast i fase 1 og fikk aldri Pressure Dome. Nå er kapselen det siste som mister strøm, og gamle lagringer får samme rekkefølge (lagringsformat v5).

### Simuleringer (se `docs/SIM_REPORT.md`)
Seks spillere spilte den første timen: aktiv (3 klikk/s), avslappet (1 klikk/s), nesten idle (0,3 klikk/s), uoppmerksom (svarer aldri på loggen og reparerer aldri) og aktiv med to andre tilfeldige frø.

| Spiller | Pressure Dome | Base Beta | 10 kolonister | Steel Metallurgy |
|---|---|---|---|---|
| Aktiv | 11:07 | 19:44 | 24:47 | 38:07 |
| Avslappet | 18:54 | 27:32 | 29:34 | 40:32 |
| Nesten idle | 42:47 | 54:53 | 57:57 | aldri |
| Uoppmerksom | 11:26 | 18:58 | 20:36 | 25:47 |

**Hva simuleringene viser**
1. **For lett for en aktiv spiller.** Steel Metallurgy starter etter 38 min (mål ~60). Regolith ligger på fullt lager 44 av 60 min, og Spools 29 min. Regolith er altså ikke knapp i det hele tatt, mens Glass og strøm er de egentlige flaskehalsene.
2. **Klikking avgjør nesten alt i fase 1.** Den aktive spilleren graver over 10 tonn Regolith for hånd. Nesten idle bruker 43 min på domen, avslappet 19 min og aktiv 11 min. For et idle-spill er det mye.
3. **Det koster nesten ingenting å ignorere romstasjonene.** Den uoppmerksomme spilleren lot 3 meldinger gå ut og mistet 1 kolonist, men var likevel raskere enn den aktive. Straffen for å ikke svare er for svak.
4. **Strøm er den største grensen nå.** En eller flere baser har strømbrudd i 33–42 av 60 min. Glass Kiln (3 kW) og Aluminium Refinery (5 kW) trekker mye.
5. **Livsgrunnlaget er ingen trussel etter fase 1** for en oppmerksom spiller. Ingen døde, og oksygenet gikk aldri under 28 kg.
6. **Storage Depot bygges aldri.** Lageret er ikke flaskehalsen, siden det er Glass og strøm som stopper deg.
7. **To lange pauser midt i timen** (7 min) bryter regelen om at neste mål skal være innen 5 min.
8. **Ulykkene er milde.** De forsinker den aktive spilleren lite, og tilfeldige frø gir nesten like tider.

### QA-resultater
- Typesjekk: 0 feil. Tester: 46 av 46 (nye for plass-fritt bygging, dome-kapasitet, prisøkning, Glass i kostnader og de nye ulykkene). Bygg OK.

### Trenger Marius
- Hvilke av funnene vil du at jeg tar tak i først? Mitt forslag: (a) halvere Regolith fra klikk og Scraper, eller la Sifter bruke mer, så Regolith blir knapp, (b) gi Spool Extruder allerede ved første Scraper, så idle-spillere kommer seg gjennom fase 1, (c) gjøre straffen for ubesvarte meldinger merkbar.

---

## 2026-11-29 – Eget lager per base til «Inter-Base Transport»

- **Materialer per base:** Regolith, Ice, Spools, Iron Ore, Iron og Iron Tools ligger nå på basen der de lages. En base kan bare bruke sitt eget lager, til du har forsket **Inter-Base Transport** (80 RP, krever Rover Navigation). Da flyttes alt over i ett felles lager.
- **Oxygen, Water og Food er felles hele tiden.** Ellers ville kolonistene på en ny base dødd før den kom i gang. Si fra hvis du vil ha det annerledes.
- **New Base Kit lander med 8 Spools og 120 kg Regolith**, så den nye basen kan bygge Solar Panels og en Scraper før transporten er på plass.
- **Manuelt arbeid** (Mine Regolith, Dig Ice) går til lageret på basen du står på. Make Spool bruker Regolith fra kapselen på Base Alpha.
- **Topplinjen** viser materialene på basen du står på, med basenavnet over. Planet-oversikten viser summen for alle baser.
- **Neste mål:** rett etter at du har grunnlagt en ny base, er målet «Connect your bases: research Inter-Base Transport».
- **Gamle lagringer** som allerede har to eller flere baser, får forskningen gratis, så ingenting forsvinner (lagringsformat v4).
- **Simulator:** skriptet forsker transporten først etter Rover Navigation. Det når 20 kolonister etter 55:53 (mål ~60). Jeg rettet også to feil i skriptet: det bygde nye Battery Banks i stedet for å telle de oppgraderte, og det brukte alt jernet på verktøy.
- QA: typesjekk, 43/43 tester (5 nye for lager per base og gamle lagringer) og bygg grønne. Deployet.

---

## 2026-11-29 – Klikk på region hoppet ut igjen

- **Årsak:** planeten roterer sakte, men kameraet fløy til regionens posisjon slik den var ved start. Etter en stund havnet kameraet ved siden av regionen du klikket, og etter ca. 1 sekund byttet dashbordet til regionen som faktisk lå midt på skjermen.
- **Fiks:** kameraet flyr nå til der regionen er akkurat nå. En region du klikker på, blir stående i Region-dashbordet til du selv drar eller zoomer, og dashbordet bytter ikke mens kameraet flyr.
- QA: typesjekk, 38/38 tester og bygg grønne. Nettlesertest: klikket region står fast i 4 s. Deployet.

---

## 2026-11-29 – Strømtallene viser hele behovet

- Marius spurte om strømbrøken ble forkortet. Det gjør den ikke, ingen brøk forkortes. Men under strømbrudd viste andre tall bare strømmen som faktisk ble levert, etter at bygg var slått av, så tallene så ut til å krympe. Nå viser topplinjen «produsert / behov» (kW), og base-dashbordet «x kW in / y kW needed», alltid med hele behovet. Også overskuddet på planeten og i Planet-oversikten bruker hele behovet.
- QA: typesjekk, 38/38 tester og bygg grønne. Deployet.

---

## 2026-11-29 – Ikoner i sidemenyen

- Hvert punkt i sidemenyen har nå sitt eget ikon: Base (dome), Research (kolbe), Regions (planet med markør), History (klokke med pil bakover) og Settings (tannhjul). Ikonene vises både når menyen er lukket og åpen, og blir turkis når punktet er aktivt.
- Ikonene er egne SVG-er laget for spillet, i `assets/icons/icon-menu-*.svg` (24 px rutenett, tynn strek i `currentColor`, som i style guiden).
- QA: typesjekk, 38/38 tester og bygg grønne. Sjekket i nettleseren. Deployet.

---

## 2026-11-29 – Battery Bank II, stablede kort og «Turn on all»

- **Battery Bank II:** en oppgradering der Battery Bank står. Den koster 8 Spools og 160 kg Regolith (2 × en Battery Bank), tar ingen ekstra plass og lagrer 6 000 kJ i stedet for 2 400. Den står stille i 20 s mens den oppgraderes, som andre oppgraderinger.
- **Stablede kort:** to eller flere like bygg på en base samles i én stabel. Toppen viser «Solar Panel ×3» og «Total: +9 kW · 3 of 3 running» (summen fra de som går), og har en «All on / All off»-bryter. Hvert kort inne i stabelen viser sin egen produksjon og har sin egen av/på.
- **«Turn on all»:** grønn (turkis) knapp helt til høyre i base-headeren som slår på alle bygg på basen.
- QA: typesjekk, 38/38 tester (2 nye) og bygg grønne. Nettlesertest: stabler, All off og Turn on all virker. Deployet.

---

## 2026-11-29 – Roligere strømbrudd og rater

- **Strømbrudd blinker ikke lenger.** Når batteriet var tomt, slo bygg seg av og på hvert tiende sekund av et sekund. Nå holdes byggene som er slått av, av til batteriet er ladet til 50 % eller sola dekker behovet. «BROWNOUT, recharging battery» står stille på dashbordet, og det røde varselet pulserer bare tre ganger når det kommer.
- **Ratene i topplinjen er roligere.** De glattes over omtrent 2 sekunder, og når Oxygen, Water eller Food er fullt, vises en stabil grønn «±0/s» i stedet for at tallet veksler mellom grønt og rødt.
- QA: typesjekk, 36/36 tester (1 ny som sjekker at strømmen ikke blinker) og bygg grønne. Simulatoren når fortsatt 20 kolonister. Deployet.

---

## 2026-11-29 – Større Battery Bank, Alpha 26 plasser

- **Battery Bank lagrer 2 400 kJ** (før 1 200), altså 10 kW i 4 minutter. Straffen for strømbrudd er uendret (−5 % trivsel per brudd).
- **Alpha får 26 plasser** etter Pressure Dome (16 + 10). Andre baser får fortsatt 20 (16 + 4).
- **Hva simulatoren viste:** større batteri alene hjalp lite (brownout 1 867 → 1 783 s). Basene uten Escape Capsule hadde for lite strøm også om dagen, så batteriet ble aldri ladet. Med to ekstra Solar Panels på Beta og Gamma falt brownout til rundt 650–800 s, og skriptet når **20 kolonister etter en time**, som er målet i planen. Simulatorrapporten viser nå strøm per base (brownout dag/natt og overskudd om dagen).
- QA: typesjekk, 35/35 tester og bygg grønne. Deployet.

---

## 2026-11-29 – Auto-Spooler byttet ut med Fine Nozzle

- **Auto-Spooler er fjernet** fra Manual Work-oppgraderingene, siden Spool Extruder nå lager spoler automatisk.
- **Fine Nozzle** tar plassen, til samme pris (150 kg Regolith, 4 Spools). Den dukker opp når du har kjøpt din første Spool Extruder, og gjør at alle Extrudere lager én Spool av 15 kg Regolith i stedet for 25. Det er 67 % flere Spools.
- Gamle lagringer som hadde Auto-Spooler, får Fine Nozzle i stedet (lagringsformat v3).
- QA: typesjekk, 34/34 tester (2 nye) og bygg grønne. Simulatoren ender nå på 19 kolonister etter en time (før 14). Deployet.

---

## 2026-11-29 – Pressure Dome gir flere plasser

- **Pressure Dome gir basen 4 ekstra plasser** (16 → 20). Gjelder alle baser, også nye baser som lander med dome. Base-dashbordet viser «x/20 plots».
- **To Scrapers på Alpha:** koden har alltid tillatt det. Det var simulatorskriptet som fulgte planen (kap. 11) med én Scraper. Skriptet bygger nå en andre Scraper tidlig.
- **Simulator:** første Spool Extruder kommer nå etter 4:37, så spool-mangelen i fase 1 er borte. Til gjengjeld går en flink spiller mye raskere enn planen: Base Beta etter 15 min (mål ~30), 10 kolonister etter 20 min (mål ~40), og Steel Metallurgy starter etter 26 min (mål ~60). 20 kolonister nås fortsatt ikke.
- QA: typesjekk, 32/32 tester (1 ny for dome-plassene) og bygg grønne. Deployet.

---

## 2026-11-29 – Earth Relay-melding skrevet om

- Meldingen «Earth reports another failed harvest in the southern belt» handlet om avlingssvikt (korn) på jorda, ikke om asteroidebeltet. «Belt» var et dårlig ordvalg. Den heter nå: «The wheat fields of southern Europe failed again this year. Food prices on Earth doubled overnight.»
- Ingenting i spillet nevner asteroidebeltet ennå. Det skal først dukke opp når Launch Pad er bygd (lagt inn i BACKLOG).
- QA: typesjekk, 31/31 tester og bygg grønne. Deployet.

---

## 2026-11-29 – Spool Extruder

### Hva som er gjort
- **Spool Extruder** (Marius sin idé): en oppgradering på Regolith Scraper som dukker opp når du har 2 Scrapers. Den koster 5 Spools og 60 kg Regolith (50 % mer enn en Scraper, rundet opp). Scraperen gjør da Regolithen sin om til Composite Spools (25 kg per Spool, samme som Spool Maker), med en «Spools: On/Off»-bryter på kortet. Når Spool-lageret er fullt, går den tilbake til Regolith av seg selv.

### QA-resultater
- Typesjekk: 0 feil. Tester: 31 av 31 (2 nye for Spool Extruder). Bygg OK.
- Simulator: første Spool Extruder etter 31:47, og fra da av ligger Spools på fullt lager. Spool-mangelen mellom 10 og 30 min er fortsatt der, fordi planen gir Alpha bare én Scraper. Trivselen ender på 40 % (før 14 %), fordi skriptet slipper å vente på Spools til batterier.

### Trenger Marius
- Vil du at Spool Extruder skal komme tidligere (for eksempel ved første Scraper, eller at Alpha får plass til to)? Da løses spool-mangelen i fase 1 også.

---

## 2026-11-29 – Økt 2: fikser, kjøp flere, varsler, dashbord, ulykker og simulator

### Hva som er gjort
- **«Not enough …» i rødt:** klikk, oppgraderinger, byggmenyen, Repair, Rover og New Base Kit sier nå hva du mangler («Not enough Regolith and Spools»). Knappen rister og gir en lav lyd når du trykker uten å ha råd.
- **Plasser:** Greenhouse tar 2 plasser. Oppgradering fra Hydro Box krever derfor én ledig plass, og knappen sier ifra. Launch Pad (8 plasser) kommer med bygget i en senere fase.
- **Kjøp flere:** byggmenyen har ×1, ×5, ×10, ×25, ×100, ×500 og Max. Utskriftene legges i kø, og printeren tar én om gangen. Er det ikke plass, står det «Room for only N on this base».
- **Ulykker:** Equipment Fault (tilfeldig, stopper ett bygg til du trykker Repair for 1 Spool) og Micro Meteor (første treffer alltid bakken og gir 40 kg Iron Ore, senere kan den ødelegge et Solar Panel) virker nå.
- **Ingenting før første Pressure Dome:** verken ulykker eller meldinger fra romstasjonene (som Hab-3 som ba om vann) kommer før ett minutt etter at domen er ferdig. Hendelser som skulle kommet tidligere, kommer da.
- **Varsler som peker vei:** en stripe øverst over planeten viser for eksempel strømbrudd, ødelagte bygg, at oksygenet går tomt om 1:30, ubesvarte meldinger, ingen ledige senger, ledige kolonister og ledig forskningslab. Klikker du, kommer du til riktig base og bygget blinker.
- **Dashbord etter zoom:** zoomer du ut, vises Planet-oversikten. Ved regionnivå vises regionen midt på skjermen, og ved basenivå base-dashbordet. Fanene Planet, Region og Base kan også velges selv, og Pin holder dashbordet fast mens du flyr rundt.
- **Klikkfølelse:** tall spretter opp der du klikker («+2 kg Regolith»), knappen pulserer, og korte lyder er laget i nettleseren uten lydfiler. Lyd kan slås av i Settings.
- **Balanseringssimulator:** `npm run sim` lar en skriptet, aktiv spiller (3 klikk/s) spille den første timen og skriver `docs/SIM_REPORT.md` med milepæler mot målene i planen.
- **Bug funnet og fikset:** ved tomt batteri blinket strømmen av og på, og hvert blink kostet −5 trivsel. Nå gir ett strømbrudd én straff.
- **Bug funnet og fikset:** ulykker uten varighet (Micro Meteor) ble fjernet før de traff.

### QA-resultater
- Typesjekk: 0 feil, 0 advarsler.
- Tester: 29 av 29 bestått (15 nye: mangler-tekst, kjøp flere, plasser, ulykker etter dome, Equipment Fault og Repair, Micro Meteor, varsler, brownout-trivsel, simulator).
- Bygg: OK, 187 kB gzip.
- Nettlesertest: «Not enough Regolith» vises på Make Spool, ×5 viser «Not enough Spools and Regolith», Max viser «Solar Panel ×3», zoom ut gir Planet-dashbordet, zoom inn gir Base. Ingen feil i konsollen.

### Hva simulatoren fant (`docs/SIM_REPORT.md`)
- Fase 1 går fint: Pressure Dome etter 10:20 (mål ~15), første kolonist 12:00.
- En flink spiller er for rask i midtspillet: Base Beta etter 18 min (mål ~30), jern etter 22 (mål ~33). Steel Metallurgy starter etter 32 min (mål ~60).
- 20 kolonister nås ikke. Skriptet ender på 14–16. Begrensningen er senger og mat, ikke dødsfall (0 døde).
- **Composite Spools er flaskehalsen** fra ca. 10 min: Regolith ligger på fullt lager hele tiden, mens Spool Maker lager 7,5 i minuttet.
- **Strømmen går tom hver natt** på alle basene (ca. 20 min brownout i løpet av timen), så trivselen synker mot 15–25 %.

### Trenger Marius
- Si om du vil at jeg justerer balansen ut fra simulatoren: raskere Spool Maker eller en andre, og mindre straff for strømbrudd eller større Battery Bank. Tallene i planen er ikke endret.
- Med Greenhouse på 2 plasser kan ikke Hydro Box på Alpha oppgraderes, fordi Alpha er full (16/16) i planen. Er det greit at Greenhouse bare står på nye baser?

---

## 2026-11-29 – Flyttet til laptopen, deploy forberedt

### Hva som er gjort
- **Repoet er klonet** til `C:\Users\mariu\BRAGE\SPILL\planetcolonizer` på laptopen. Node 26 og npm 12 virker.
- **Deploy-oppsett i repoet:** `deploy/docker-compose.yml`, `deploy/nginx.conf` og `scripts/deploy.mjs`. Kjøres med `npm run deploy` fra laptopen (kjører typesjekk, tester og bygg først, og stopper hvis noe feiler).
- **Slik ser VPS-en ut** (Hostinger, `hostinger-vps` i `~/.ssh/config`): ingen nginx eller `/var/www`. Alle sidene kjører som Docker-containere bak Traefik, som henter sertifikater fra Let's Encrypt automatisk. Derfor følger spillet samme mønster: en liten nginx-container (`planetcolonizer-web`) med eget nettverk, og alt ligger i `/opt/planetcolonizer` (`site/`, `releases/` med de fem siste versjonene for tilbakerulling). Traefik oppdager containeren av seg selv, så Traefik-oppsettet endres ikke og ingen andre sider røres.
- **Deploy-flyt:** bygg → kopier `dist/` til en ny mappe i `releases/` → synk til `site/` → røyktest gjennom Traefik som må gi HTTP 200.
- **BACKLOG.md** i repoet og prosjektmappen: ideer, mangler fra designet og bugs. Leses før hver økt.
- **Style guide** i `docs/STYLE_GUIDE.md` (farger, typografi, komponenter, navngiving, enheter, kodekonvensjoner) og egen `assets/`-mappe for ikoner, bilder, figurer, lyd og merkevare. Begge dokumentene ligger også i prosjektmappen.
- **PROGRESS_REPORT.md** ligger nå også i repoet, så både laptopen og skyen kan lese den.

### QA-resultater
- Første deploy: røyktest via Traefik HTTP 200.
- `npm ci`: OK, 0 sårbarheter.
- Typesjekk (svelte-check): 0 feil, 0 advarsler.
- Tester (Vitest): 14 av 14 bestått.
- Bygg: OK, 180 kB gzip.
- Kjørt lokalt (`vite preview`): planeten, ressurslinjen og base-dashbordet vises som de skal.

### Trenger Marius
- ~~DNS~~ Gjort av Marius 08:01. **https://planetcolonizer.com er live** med gyldig Let's Encrypt-sertifikat (apex og www gir HTTP 200, http sendes videre til https). Traefik hadde prøvd å hente sertifikatet før DNS var klart og prøvde ikke igjen av seg selv. Jeg satte derfor domenene eksplisitt på routeren, og da gikk det.
- ~~Godkjenning av første oppsett på serveren~~ Godkjent og gjort 08:00: `/opt/planetcolonizer` er opprettet, containeren `planetcolonizer-web` kjører, og første release (`20261129-080035-0e3a64d`) svarer HTTP 200 gjennom Traefik. Journolog, Proquri og Traefik kjører som før.

### Valg jeg tok
- Mappen er `/opt/planetcolonizer` i stedet for `/var/www/planetcolonizer`, fordi alle de andre prosjektene på serveren ligger i `/opt`.
- Deploy kjøres fra laptopen med din SSH-nøkkel, ikke fra GitHub Actions. Da trengs ingen deploy-nøkkel som secret i repoet.

---

## 2026-11-29 – Grunnstruktur

### Hva som er laget
- **Prosjekt:** Vite + Svelte 5 + TypeScript + Three.js, som i designdokumentet.
- **Spillmotor (`src/core`):** ren TypeScript uten nettleserkode, så den kan testes og senere kjøre en balanseringssimulator. Har tick-løkke (10 per sekund), lagring i nettleseren hvert 15. sekund, eksport/import av lagring og versjonering av lagringsformatet.
- **Systemer som virker:** klikk (Mine Regolith, Dig Ice, Melt Ice, Electrolyze, Make Spool), de fire klikk-oppgraderingene, 3D-printing av bygg (én om gangen per base), 16 tomter per base, strøm per base med batteri og brownout etter prioritetsliste, dag/natt fra fase 2, arbeidere og verktøy (0/1/2 arbeidere = 50/100/150 %, Commander-bonus), forbruk av O₂/vann/mat og kolonister som dør, trivsel, Drop Pods hvert 90. sekund, forskning (én om gangen), rover og nye baser i utforskede regioner, oppgradering der bygget står (Hydro Box → Greenhouse, Bunk Pod → Habitat Module), Overdrive, loggmeldinger fra romstasjonene med 2 minutters frist og straff for fravær, Dust Gust og Solar Storm, de åtte achievementene, og AFK-reglene.
- **Innhold (`src/data`):** alle tall fra «Den første timen» ligger i datafiler, ikke i koden. Balansering skjer der.
- **3D-Mars:** én kule med en prosedyregenerert tekstur, tynn atmosfære og stjerner. Ingen bildefiler. Baser og regioner vises med merker og etiketter, og du reiser til en base ved å klikke på den. Zoomnivået (orbit, region, base) registreres, men åpner ennå ikke egne dashbord.
- **UI-skall:** ressurslinje øverst, sidemeny til venstre (Base, Research, Regions, History, Settings), neste mål og manuelt arbeid til høyre, stasjonslogg nederst og base-dashbord med 16 tomter over planeten.
- **QA:** GitHub Actions kjører typesjekk, tester og bygg ved hver push til `main`. Deploy-steget til VPS-en legges til når tilgangen er klar.

### QA-resultater
- Typesjekk (svelte-check): 0 feil, 0 advarsler.
- Tester (Vitest): 14 av 14 bestått. Dekker AFK-kurven, startsituasjonen, printing, 16-tomtersgrensen, arbeidere, lagring, fase 2, Drop Pods, dag/natt og loggvalg med frist.
- Bygg: OK, 180 kB gzip (mest Three.js).
- Nettlesertest (headless Chromium): klikket Mine Regolith 70 ganger, laget en spole, printet et Solar Panel, åpnet alle menyene. Ingen feil i konsollen.
- GitHub Actions: QA-jobben er grønn. (De to første kjøringene er røde fordi de prøvde å deploye til GitHub Pages før vi landet på VPS-en.)

### Overlevering
- Alt fra denne økten er pushet til `main`. Neste økt kloner repoet på laptopen, kjører `npm install`, `npm run check`, `npm test` og `npm run dev`, og setter opp VPS-deploy derfra.

### Trenger Marius
- For automatisk deploy til VPS-en: vertsnavn/IP og SSH-port, en egen deploy-bruker med skrivetilgang bare til spillets mappe (f.eks. `/var/www/planetcolonizer`), hvilken webserver som kjører, og om planetcolonizer.com peker dit. Deretter legger du en deploy-nøkkel inn som secret i repoet (jeg lager nøkkelparet og forklarer hvor). Andre prosjekter på serveren røres ikke.
- Lokalt kan du kjøre spillet med `npm install` og `npm run dev` i repoet.

### Valg jeg tok (si fra hvis du vil ha det annerledes)
- **Ressurser deles mellom alle baser**, mens strøm er per base. Det er enklest å spille med. Designet sier ikke noe sikkert om dette.
- **Rekordklokka teller ekte tid**, også når fanen er lukket («Tiden teller på rekordklokka hele tiden»). Produksjonen står stille når fanen er lukket.
- **break_infinity.js er ikke tatt med ennå.** Vanlige JavaScript-tall holder til 10^308, som er langt mer enn gigatonn og en milliard kolonister. Det kan legges til senere om det trengs.
- **Commander-bonusen** gir +50 % i alle bygg på basen du står på, også uten verktøy.
- **Rekkefølgen for å låse opp bygg i fase 1:** Solar Panel først, så Scraper/Ice Extractor/O₂ Generator, så Hydro Box, og Pressure Dome etter O₂ Generator.

### Uklarheter funnet i planen
- Greenhouse og Habitat Module står med 1 plass i byggtabellen, men 2 plasser i tabellen over basene etter én time. Jeg brukte 1, siden de oppgraderes der Hydro Box og Bunk Pod står.
- Byggeplass-tallene i designdokumentet (fabrikk 4, gruve 2, … oppskytningsplass 12) summerer til 25, så jeg tolker dem som hvor mange av de 16 plassene hver byggtype bruker.

### Ikke laget ennå (neste steg)
- Equipment Fault og Micro Meteor (ligger i data, mangler i motoren).
- Rebirth og meteoren, History-delene for rekorder, meteorgalleri og boosts.
- Egne dashbord som åpnes av zoomnivå, varsler som peker til riktig bygg, og ×1/×10/maks-kjøp.
- Balanseringssimulatoren som spiller gjennom den første timen automatisk.
- Lyd, grafikk for byggene og et ordentlig spillvennlig førsteinntrykk.
