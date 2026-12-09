# Planetcolonizer – Backlog

Levende liste. Marius sine ideer samles her av chatten; Claude Code leser herfra før hver økt og flytter ting til "Ferdig" i PROGRESS_REPORT.md når de er gjort. Nyeste øverst i hver seksjon.

## ❓ Åpne spørsmål til Marius (lagt til side 08.12)
- (Besvart 08.12: de går tapt, men med varsel 2 min før.)

## 💡 Kommende features (ideer)
- [x] Navnefilter for alle navn (banning, leetspeak, beryktede navn som «Little Saint James», injeksjon) med tilfeldig navneforslag, og valgfritt koloniledernavn i History (Settings + første rebirth) (Marius 09.12). Laget 09.12.
- [x] Komprimert lagringsfil, gamle lagringer laster fortsatt (Marius 09.12). Laget 09.12.
- [x] Basenavn på planeten skjules når du zoomer ut, vises når du zoomer inn (Marius 09.12). Laget 09.12.
- [x] Decorations ×5 per Habitation-forskning i stedet for ×10 (Marius 09.12). Laget 09.12: 1 mrd. etter 7 t 49 min i simulatoren.
- [x] «Low graphics» i Settings for svake PC-er; spillet foreslår det når skjermen går tregt, men slår det aldri på selv (Marius 08.12). Laget 08.12.
- [x] Test at spillet går glatt sent i spillet med 1 milliard kolonister og 20+ baser (Marius 08.12). Laget 08.12: stress-save med 24 baser og ~14 000 bygg (`npm run perf`), motoren ~70x raskere, siden fryser ikke lenger (den frøs før, også med en vanlig 8-timers save).
- [x] Godt vær av og til (Clear Skies, +10 % sol i 5 min) og Settings i faner: Game, Audio, Graphics, Save (Marius 08.12). Laget 08.12.
- [x] Planeten (Marius 08.12): Phobos og Deimos i bane (bare pynt; klikk viser navn, «Inner/Outer moon of Mars» og en sann fakta), veier mellom basene når Inter-Base Transport er forsket, små kjøretøy på veiene når du zoomer inn, Dust Storm som brun sky over regionen og Global Dust Storm som slør over hele planeten, skyggegrensen følger spillets døgn, arker i bane som lysprikker med antall om bord. Laget 08.12.
- (Besluttet av Marius 08.12: ingen flat 2D-kartvisning, kloden er finere.)
- [x] Byggekø, maks 4 forskjellige bygg, som forskning (Marius 08.12). Laget 08.12: forskningen Print Scheduler.
- [x] Hurtiginfo: hold musa over en ressurs og se +/min og −/min, og hva det kommer fra (Marius 08.12). Laget 08.12.
- [x] Fanebytte pauser spillet og rekordklokka; pauseskjerm over planeten (Marius 08.12). Laget 08.12.
- [x] Batterinedtelling om natta, nattlys i vinduene, Weather-felt for stormer, ikon og mange flere hint (aldri før de kan brukes), «Return settings to normal» etter rebirth (Marius 08.12). Laget 08.12.
- [ ] SENERE (Marius 08.12): vis hvilken prosent tiden din fikk blant alle spillernes tider (krever innlogging/server).
- [x] Run summary i History med tider, døde, achievements og fakta; Earth-panel viser hvor mange som venter på jorda; lese-skjermer pauser spillet; fase-skjermer hver runde (Marius 08.12). Laget 08.12.
- [ ] SENERE: vis hvilken prosentil tiden din fikk blant alle spilleres tider (Marius 08.12).
- [x] Meteoren synlig på himmelen som en voksende prikk de 2,5 min etter jordas undergang, og 3 meldinger om «an unidentified object» + én før den treffer Tellus (Marius 08.12). Laget 08.12.
- [x] Maks 500 millioner kolonister på Mars før den er ferdig terraformet (Marius 08.12). Laget 08.12.
- [x] Beskyttelse mot autoklikker uten straff (Marius 08.12). Laget 08.12: maks 15 klikk/s teller, helt jevne klikk gir gradvis mindre.
- [x] Strammere autoklikker-skjold (Marius 09.12, første pri). Laget 09.12: 10 klikk med likt mellomrom eller mønster (f.eks. 1, 2, 3, 4, 5) gir en advarsel og klikkene slutter å virke; stor pop-up som pauser spillet med «I understand»; 5 advarsler gjør rekorden ugyldig (vises i History); musebevegelse teller ikke som menneske; maks 12 klikk/s; sjekker alle knapper samlet og hver for seg; tastatur går gjennom samme skjold.
- [x] «Phase N reached»-skjerm med ord fra Exodus Command (Marius 08.12). Laget 08.12 for fase 3–6.
- [x] Jordas kollaps (Marius 08.12): planen var 3 mrd., men når den siste av milliarden reiser, kommer en stor, stille skjerm der jorda blir mørk. Grunnen: en uoppdaget asteroide som overlevde nedslaget på Jorda og nå er på vei mot Mars. Favorittfargen velges der; meteoren tar fargen med høyest kontrast (ikke hvit/svart). Laget 08.12.
- [x] Ekte steder på Mars (Marius 08.12: «ball-knowledge»). Laget 08.12: regionene hadde allerede ekte navn; nå har hver baseplass et ekte sted (f.eks. Eagle Crater, Viking 1 Site, Olympus Mons, Candor Chasma) og hver region en kort, sann fakta («Real Mars») på region-panelet og kartet.
- [x] Graf over kolonister og produksjon over tid i Statistics (Marius 08.12). Laget 08.12: hver ressurs kan vises som «Made per minute» eller «In store».
- [x] Tastatursnarveier, bare disse (Marius 08.12): mellomrom = pause, 1–9 = bytt base. Laget 08.12.
- [x] Autolagring hvert 30. sek og eksport av lagringsfil (Marius 08.12). Laget 08.12: «Download save file» og «Load save file» i Settings (tekst-eksport finnes fortsatt).
- [x] Ingen navngitte kolonister; arkene heter bare «3rd ark» osv. (Marius 08.12). Laget 08.12.
- [x] Terraforming-metoder: atmosfære (drivhusgass), vann (smelte iskapper, kometer), liv (alger, mose, skog). Styre is-kometer mot Mars som stort sent prosjekt med animasjon (Marius 08.12). Laget 08.12: 8 forskninger, 7 bygg med egne tegninger, målere som påvirker hverandre, L1-magnetskjold i 4 seksjoner med ring-animasjon, milde is-kometer med hale og nedslag.
- [x] Moral som i SimCity, men med arbeid i stedet for penger (Marius 08.12). Laget 08.12: moral går mot et mål (70 %), aldri straff under 50 %, opp til ×1,2. Decorations i hamburgermenyen under Research fra 15 000 kolonister: Canteen, Park, Clinic, Rec Hall, Holo Theatre, trenger folk på jobb.
- [x] Gi nytt navn til en base etter at Pressure Dome er bygget (Marius 08.12). Laget 08.12: ✎ ved basenavnet når domen står, maks 24 tegn, to baser kan ikke hete det samme.
- [x] Korte tutorial-hint de første minuttene, lette å skru av (Marius 08.12). Laget 08.12: 9 små hint, ett om gangen ved den delen av skjermen det gjelder; «Got it», «Hide hints» og bryter i Settings. Bare de første 10 min (ikke etter rebirth), unntatt to hint når Pressure Dome står.
- [ ] Rebirth (Marius 08.12): automatisk 2,5 min etter 1 mrd. kolonister + ferdig terraformet. Hard reset finnes men gir ingen boosts. Achievements beholdes (aldri samme to ganger). Sjeldne gullboosts først etter 2 rebirths. Start helt på nytt fra Escape Capsule.
- [x] Achievements: lette +0,5 %, vanskelige +1,5 % (Marius 08.12). Laget 08.12 (middels gir +1 %).
- [x] 3–4 achievements som bare kan fås etter rebirth (Marius 08.12). Laget 08.12: Born Again, Veteran, Beat Your Record, Over the Rainbow.
- [x] Terraforming synlig på planeten: blå himmel, vann i kratre, grønne flekker gradvis (Marius 08.12). Laget 08.12: planet-målere i lagringen, blåere atmosfære og dis, vann fyller kratre og lavland først (basene holdes tørre), grønt sprer seg fra vannkanten, iskappene krymper litt, tynne skyer som driver. Achievements ved 25/50/75/100 %. Glidebryter i ?dev-modus.
- [ ] Bylys på nattsiden når basene vokser (Marius 08.12: ja, egen oppgave senere).
- [x] Terraforming-metoder som faktisk øker målerne (fase 5), og målere som påvirker hverandre (laget 08.12).
- [x] Rebirth-boosts: stor pool av forslag, 3 tilfeldige å velge mellom hver gang (Marius 08.12). Laget 08.12: 17 vanlige + 4 sjeldne boosts, de stabler seg.
- [x] Flere milde ulykker sent i spillet: Dust Storm, Tunnel Collapse, Reactor Scram, Dome Breach (fase 3), Global Dust Storm, Coolant Leak (fase 4). Forskning Hazard Monitoring (en tredjedel sjeldnere) og Storm Hardening (halv skade), Repair Drones i fase 4 (fikser feil, stopp og lekkasjer med en gang for 2 spools) (08.12).
- [x] Rolig bakgrunnsmusikk og lydeffekter, av/på og volum i Settings (Marius 08.12). Laget 08.12: generativ ambient-musikk (pad, glassklokker, vind, mørkere om natta) og nye lyder for ark i bane, landing, forskning, melding fra Jorda, ulykke, tapte kolonister og ny base. Alt syntetisert, ingen lydfiler.
- [ ] Mer forskning helt frem til 1 milliard kolonister, siste trinn knyttet til terraforming (Marius 08.12). Første time skal IKKE gjøres raskere.
- [x] Ration Silo, +1 000 kg nødrasjoner sent i spillet (Marius 08.12, laget 08.12).
- [x] Varsel 2 min før kolonister i bane går tapt (Marius 08.12, laget 08.12).
- [x] Research for enkel automatikk (ikke KI): slår f.eks. av en matmaskin en kort periode når råvaren er lav og det er mye mat. Lett å skru av og på (Marius 08.12). Laget 08.12: forskningen Process Control, regelen «Spare the inputs» og knappen «Auto-pause: On/Off» på basen.
- [x] Gradvis opplåsing (Marius 08.12, laget 08.12): mindre åpent fra start, én og én ting låses opp. Lab-fanen skjules til man har en Research Lab, og ikke alle research-oppgraderinger er synlige fra start. Lab låses opp tidligere, men frem til dagens lab-punkt kan man bare forske frem nye bygg og teknologier (slik låses bygg opp). Ferdig research legges i en sammenslått bunke som er lukket som standard. Print-oppskrifter sorteres i kategorier som de andre byggene.
- [x] Hint når en ressurs mangler (Marius 08.12): f.eks. mangler vann, så vises hva man må kjøpe for å lage mer. Laget 08.12: tekst og knapp i varsler, byggmenyen og topplinja.
- [x] Flere achievements som popper fint opp på skjermen, med mockup først (Marius 08.12). Laget 08.12: 36 achievements (27 nye) i fem grupper, popup øverst i midten med gullglans og «pling» (følger lydinnstillingen). Ikke-oppnådde er skjult, History viser bare plassen deres.
- [x] Mulighet for mer Emergency Rations: nytt bygg Ration Store, +60 kg per stk., 35 % dyrere for hver (Marius 08.12, laget 08.12).
- [x] Nytt narrativ (Marius 03.12): asteroidenedslag og klimakatastrofer, jorda blir ubeboelig, ingen romstasjoner. Kolonister kommer i arker fra jorda som varsles på forhånd og vokser over mange timer (ca. 45 etter 1 t, 300 etter 3 t, 4 300 etter 8 t, 24 000 etter 12 t). Senger, livsgrunnlag og landing må være klare før de lander; uten seng venter de i bane i 10 min og går så tapt. Valg når du ikke er klar: «Send all», «Only N», «Next ark». Earth-panel med beboelighet som synker (laget 03.12).
- [x] Landing som flaskehals: dropp-kapsler 3/min, Landing Pad +15/min (Landing Guidance), Spaceport +150/min (Orbital Logistics) (laget 03.12).
- [x] Deposits som driver for nye baser (Marius 03.12): hver base har deposits fra regionen (tonn), gruvene går for fullt de første 40 % og så stadig saktere ned til 25 %. Roveren: «Survey nearby» finner små deposits nær en base, ekspedisjoner til fjerne regioner tar lengre tid og har større deposits (laget 03.12).
- [x] Mass Driver Terminal (landing trinn 3) og større boligtrinn (Marius 08.12): Mass Driver Terminal gir +1 250 landinger/min og holder 1 000 om bord i arkene forsynt. Nye boliger Habitat Spire (4 000) og Subsurface City (100 000). Alle boliger kan bygges om ett trinn opp («Upgrade all»). Simulatoren når 1 milliard etter 7 t 46 min. Laget 08.12.
- [x] Flere baseplasser per region (Marius 08.12): hver region har Site A, B og C. B og C åpner seg når man har baser i 2 andre regioner enn landingsregionen, og Roveren må speide hver plass. Senere plasser har større deposits (x1,2 og x1,4). Laget 08.12.
- [ ] VURDER (Marius): skal kolonister som ikke får landet gå tapt (nå), eller heller snu/bli igjen på jorda?
- [x] Visuals for alt som kan bygges: animerte 2D-tegninger (SVG + CSS), basepanorama rundt domen med transportbånd, egen byggvisning, printeanimasjon, Drop Pod og Rover (laget 02.–03.12).
- [x] Små ikoner for byggene på selve planeten (Marius 08.12): ett ikon per byggtype i kategorifargen under basen, ×N for antall, grått når alt er av, rødt når noe er ødelagt. Hover viser navn, klikk åpner bygget. Laget 08.12.
- [x] Ny layout: planeten til venstre, detaljvindu til høyre med dra-bar skillelinje, liten Station log i høyre kolonne, kompakte stabelrader (Marius 02.12, laget 02.12).
- [x] Emergency Rations: 60 kg nødrasjoner som spises når maten er tom (1 kg dekker 4 kg mat). Mens du lever på dem går alt i halv fart og manuelt arbeid gir 50 %; matbygg går i full fart så du kommer deg ut. Fylles opp igjen av overskuddsmat (Marius 02.12).
- [x] Tydelig gul «Reset game»-knapp i Settings med advarsel om at all progress forsvinner (Marius 02.12, laget 02.12).
- [ ] SENERE (når innlogging kommer): spillet lever videre på kontoen i stedet for bare i nettleseren. Vurder en reset som tar deg tilbake til starten av siste rebirth i stedet for helt fra start (Marius 02.12).
- [x] Planeten roterer halvparten så fort (bare visuelt, dag og natt har sin egen klokke) (Marius 29.11).
- [ ] SENERE: Planetary Power Grid, solfelt rundt hele planeten koblet i et nett så solenergien går hele døgnet. Et langt prosjekt, sammen med SMR/MSR og annen energiteknologi (Marius 29.11).
- [x] ~~Moral på romstasjonene styrer Drop Pods, med Send supplies fra fase 2 (Marius 29.11).~~ Erstattet av arker fra jorda 03.12.
- [x] Større startlast: 90 kg O₂, 60 L vann, 50 kg mat (Marius 29.11).
- [x] Printer-teknologi: Printer Mk II, Print Bay, Large-Format Printer (Marius 29.11).
- [x] ~~Stasjonsmoralen synker 1 % per minutt fra fase 2 (Marius 29.11).~~ Fjernet 03.12 (ingen romstasjoner).
- [x] ~~FØLG MED: skru ned stasjonsmoralens fall (Marius 29.11).~~ Utgår 03.12, stasjonene finnes ikke lenger.
- [x] Geothermal Tap (+4 kW dag og natt), utbyggbare batterier og Grand Dome (200 kolonister) (Marius 29.11).
- [ ] Energi senere: SMR i fase 3, fusjonsreaktor(er) i fase 5, flere batteritrinn (Marius 29.11).
- [ ] Domer mot 1 milliard: SuperDome (titusenvis, fase 4, egne rør for vann, mat og strøm) og Arcology/Megacity (millioner, fase 6) (Marius 29.11).
- [x] Plass-systemet fjernet: bare kolonistkapasitet i domen begrenser en base (40 på Alpha, 30 ellers). Bygg blir dyrere per ekstra bygg av samme type (Marius 29.11).
- [x] Nye materialer: Silica → Glass (Sifter, Glass Kiln) og Aluminium Ore → Aluminium (Bauxite Drill i noen regioner, Aluminium Refinery) (Marius 29.11).
- [x] Fem nye milde ulykker: Frozen Pipe, Seal Leak, Sand Clog, Rover Stuck, Spool Jam (Marius 29.11).
- [x] Bygg som står rundt domen: vises i basescenen (03.12) og som små ikoner på planeten (08.12).
- [x] Hver base har eget materiallager til «Inter-Base Transport» er forsket. Målet vises rett etter ny base. Oxygen/Water/Food er felles hele tiden (Marius 29.11).
- [x] Ikoner på hvert punkt i hamburgermenyen (Marius 29.11).
- [x] Battery Bank II: oppgradering til 2 × pris, ingen ekstra plass, 6 000 kJ (Marius 29.11).
- [x] Like bygg stables som kort med sum og «All on/off», hvert kort har egen av/på (Marius 29.11).
- [x] Grønn «Turn on all» til høyre for basenavnet (Marius 29.11).
- [x] Auto-Spooler fjernet. Fine Nozzle i stedet: Spool Extruder trenger 15 kg Regolith per Spool i stedet for 25 (Marius 29.11, laget 29.11).
- [x] Spool Extruder på Regolith Scraper: vises når du har 2 Scrapers, koster 5 Spools og 60 kg Regolith (1,5 × Scraper), gjør Scraperens Regolith om til Spools, og kan slås av/på (Marius 29.11, laget 29.11).
- [ ] SENERE (ledertavle): runs med 5 autoklikker-advarsler skal skjules fra ledertavla (Marius 09.12).
- [ ] SENERE: system for brukerkontoer som lagrer fremgang (innlogging, lagring på serveren, spill på flere PC-er, glemt passord med tilbakestilling på e-post). Ikke nødvendig nå. (Marius 29.11)

## 🧩 Mangler (planlagt i design, ikke bygget ennå)

### Fase 1–2 (den første timen)
- [x] Equipment Fault (med Repair-knapp) og Micro Meteor i motoren (29.11).
- [x] Varsler som peker vei: klikk på et varsel tar deg til riktig base og blinker bygget (29.11).
- [x] Kjøp flere: ×1, ×5, ×10, ×25, ×100, ×500 og Max i byggmenyen (29.11).
- [x] Dashbord som følger zoomnivået: Planet (bane), Region og Base (29.11). Terraforming kommer inn i Planet-dashbordet i fase 5.
- [x] Feste et dashbord (Pin) så det blir stående mens du flyr rundt (29.11).
- [x] Ulykker som pulserende markører på planeten (klikk flyr kameraet dit) (01.12).
- [x] Baseikoner med nøkkeltall på planeten (01.12).
- [x] Balanseringssimulator for den første timen: `npm run sim`, rapport i `docs/SIM_REPORT.md` (29.11).
- [x] Klikkfølelse: tall som spretter, puls, rist ved nei, lyd (kan slås av i Settings) (29.11). Grafikk/animasjon av selve byggene gjenstår.
- [x] Første inntrykk og kapittelscener (tekst og bilde) ved milepæler: landing, dome, første kolonist, andre base (01.12). Første regn og første fugl er klare og vises når terraforming kommer.

### Globale dashbord (designdokumentet kap. 12)
- [x] Ressursoversikt: beholdning, grense, produksjon/forbruk, trend og tid til fullt/tomt (01.12).
- [x] Utvinning (fase 2): gruver per region, dybde, risiko, gjenværende forekomst (01.12; dybde og forekomst får ekte tall når gruvedybde kommer).
- [x] Mat og liv (fase 2): produksjon mot forbruk per kolonist, reserver i dager (sols) (01.12).
- [x] Energi (fase 2): per kilde og bygg, batterier, dag/natt-kurve, prioritetsliste for brownout (01.12).
- [x] Kolonister (fase 2): fordeling på jobber, ledige hender, trivsel, boliger (01.12).
- [x] Sikkerhet og beredskap (fase 2): risiko per base, skjold, reparasjoner (01.12; skjold kommer med senere forskning).
- [x] Fabrikker og produksjon (fase 3): kjeder, flaskehalser i rødt, byggekø (01.12, åpnes i fase 3).
- [x] Kart og regioner (fase 4), Terraforming (fase 5), Rom og asteroidebelte (fase 5): struktur ferdig og skjult til fasen (01.12). Innholdet fylles når fasene bygges.
- [x] Statistikk med grafer over tid (01.12).
- [x] Prioriteringer med dra og slipp, og enkle automatiseringsregler (Data og AI-grenen, forskningen Colony Automation) (01.12).

### Senere faser og systemer
- [ ] Fase 3 Industri, fase 4 Koloni-nettverk, fase 5 Terraforming, fase 6 Megabyer med egne ressurser, bygg og tallskala (tonn → Mt → Gt).
- [~] Forekomster som tynnes ut: laget 03.12 (deposits). Gruvedybde og sjeldne stoffer (palladium, platina, helium-3) gjenstår.
- [ ] Eksotiske stoffer: Aserith, Vyrelium, Pyronth, Sylvex, og Stoffkodeks i History.
- [ ] Energisystemet videre (reaktorer, fusjon), fullt teknologitre som zoombart nettverk.
- [x] Terraforming-målere som påvirker hverandre, planeten som endrer farge, is og skyer (laget 08.12). Bylys står som egen oppgave.
- [x] Ulykker og hendelser utover fase 1: gruveras, støvstormer i større skala (08.12).
- [ ] Asteroidebeltet: gruveskip, ruter, last. Ingenting om beltet (tekst, meldinger, teknologi) skal vises før Launch Pad er bygd (Marius 29.11).
- [x] Rebirth: favorittfarge, meteor i motsatt farge, regnbuemeteor ved 10. rebirth, boosts å ta med (laget 08.12). Kommer automatisk 2,5 min etter 1 milliard kolonister og ferdig terraformert Mars; sjeldne gull-boosts fra 3. run.
- [ ] Rebirth: ruiner fra gamle kolonier på planeten, og meteoren synlig på selve 3D-planeten.
- [ ] History-menyen: rekordtider med mellomtider per fase, tidligere runder, boost-samling, statistikk, loggarkiv, meteorgalleri.
- [ ] Enklere 2D-visning av planeten for svake maskiner.
- [ ] break_infinity.js hvis tallene en gang går forbi vanlige JavaScript-tall.

## 🐞 Bugs og ting som må fikses
- [x] Sent i spillet (ytelsestest 08.12): basemerkene på planeten overlapper når det er mange baser, og lagringen blir ~2 MB med 14 000 bygg (nettleserens grense er ~5 MB). Bør pakke bygg av samme type tettere i lagringen før det blir et problem. Fikset 09.12: lagringen komprimeres (~1/14), basenavn skjules utzoomet og når de overlapper.
- [x] Når nye ressurslinjer (bars) dukker opp eller forsvinner, dyttes strømlinjen ned en rad. Layouten skal holde seg stabil (Marius 08.12, fikset 08.12: materialene står sist og glir inn og ut).
- [ ] En test feilet én gang av fire under deploy på laptopen 02.12 og gikk grønt ellers (trolig tidsgrensen i simulatortesten). Finn testen og gjør den stabil.
- [x] Maten gikk tom rett etter domen, og det var uklart hvordan man lager mer. Hydro Box gir nå 0,04 kg/s (var 0,02), Greenhouse 0,08 (var 0,06), mat varsler 5 min før, og målet «Grow more food» sier hva du skal gjøre (Marius 02.12).
- [x] Maskiner som ble satt til å jobbe hardere (arbeidere, Overdrive), produserte mer uten å trekke mer strøm. Nå følger strømforbruket effekten (Marius 29.11).
- [x] Spool Maker ble slått av først ved strømbrudd, så en spiller kunne sitte fast i fase 1 uten Spools. Nå mister kapselen strømmen sist (funnet av simulatoren, 29.11).
- [x] Fase 1 tar nå 33 min (aktiv) og 42 min (avslappet). Regolith, Glass og domen er strammet inn (Marius 29.11).
- [x] Balanse: Regolith står fortsatt fullt 37 av 60 min hos den aktive spilleren (Glass er flaskehalsen). Nå under 10 min (01.12).
- [x] Fase 1 trenger flere små delmål mellom Spool Extruder og domen (12–13 min uten nytt mål). Domen i fire trinn, Storage Depot, Battery Bank og Glassblower/Kiln Insulation (01.12).
- [x] Idle gir ikke progresjon: idle-spillere kommer ikke gjennom fase 1 på en time, de bygger bare opp lager (Marius 29.11).
- [x] Romstasjonene ber ikke om noe i fase 1. Å ignorere dem gir −20 % trivsel, 3 halvtomme Drop Pods og 3 min forsinkelse (Marius 29.11).
- [x] Balanse: strømbrudd i 33–42 av 60 min. Nå 11 min (01.12).
- [x] Balanse: Storage Depot bygges aldri, og livsgrunnlaget er ingen trussel etter fase 1. Depot trengs nå for domen, og livsgrunnlaget går ned mot 1–5 % (01.12).
- [x] Balanse: to pauser på 7 min mellom mål midt i timen (01.12). Igjen: 6 min Glassblower → Dome Glazing, 9 min Steel → Iron Tools (fase 2).
- [x] Klikk på en ikke-grunnlagt region hoppet ut igjen etter ca. 1 s (kameraet fløy feil fordi planeten roterer). Fikset (Marius 29.11).
- [x] Strømtallene viser nå hele behovet, også under strømbrudd (Marius 29.11).
- [ ] Print Bay bygges aldri i simulatoren (01.12). Trengs den før fase 3?
- [x] Strømbrudd blinket så mye at det så ut som en glitch. Bygg holdes av til batteriet er 50 % ladet, og varselet pulserer bare tre ganger (Marius 29.11).
- [x] Raten for Oxygen/Water/Food vekslet mellom grønt og rødt ved fullt lager. Nå glattet, og fullt lager viser grønn «±0/s» (Marius 29.11).
- [x] Earth Relay-meldingen «failed harvest in the southern belt» kunne leses som asteroidebeltet. Skrevet om til kornavlinger i Sør-Europa (29.11).
- [x] Hab-3-meldingen (30 L vann) kom før du hadde kolonister. Nå kommer verken ulykker eller stasjonsmeldinger før ett minutt etter første Pressure Dome (29.11).
- [x] Ingen ulykker før første Pressure Dome er bygd (29.11).
- [x] Rød «Not enough <material>» på klikk, oppgraderinger, byggmeny, Repair, Rover og New Base Kit (29.11).
- [x] Plasser: Greenhouse 2 (29.11). Launch Pad 8 tas inn når bygget lages i en senere fase.
- [x] Greenhouse tar 2 plasser. Oppgradering fra Hydro Box krever én ledig plass (29.11).
- [ ] Designdokumentet sier publisering på GitHub Pages; den er nå VPS (planetcolonizer.com). Oppdater dokumentet.
- [ ] Balanse (fra simulatoren): Composite Spools er flaskehalsen fra ca. 10 min. Regolith ligger fullt lager (1 000 kg) mens Spool Maker lager 7,5 i minuttet. Vurder raskere Spool Maker eller en andre. Med to Scrapers på Alpha kommer Spool Extruder etter ca. 5 min, og mangelen er borte. Nå går en flink spiller 15–30 min foran planen i fase 2.
- [x] Strømbrudd: straffen beholdes, Battery Bank lagrer 2 400 kJ (Marius 29.11). Simulatoren viser at nye baser trenger 5 Solar Panels for å lade batteriet.
- [x] Pressure Dome gir flere plasser: Alpha 26 (16 + 10), andre baser 20 (16 + 4) (Marius 29.11).
- [x] Brownout blinket av og på ved tomt batteri og trakk −5 trivsel hvert blink. Fikset: én straff per brownout-episode (29.11).
- [ ] JS-bunten er 698 kB (180 kB gzip), mest Three.js. Greit nå, men vurder å dele den opp senere.
