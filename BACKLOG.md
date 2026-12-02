# Planetcolonizer – Backlog

Levende liste. Marius sine ideer samles her av chatten; Claude Code leser herfra før hver økt og flytter ting til "Ferdig" i PROGRESS_REPORT.md når de er gjort. Nyeste øverst i hver seksjon.

## 💡 Kommende features (ideer)
- [x] Emergency Rations: 60 kg nødrasjoner som spises når maten er tom (1 kg dekker 4 kg mat). Mens du lever på dem går alt i halv fart og manuelt arbeid gir 50 %; matbygg går i full fart så du kommer deg ut. Fylles opp igjen av overskuddsmat (Marius 02.12).
- [x] Planeten roterer halvparten så fort (bare visuelt, dag og natt har sin egen klokke) (Marius 29.11).
- [ ] SENERE: Planetary Power Grid, solfelt rundt hele planeten koblet i et nett så solenergien går hele døgnet. Et langt prosjekt, sammen med SMR/MSR og annen energiteknologi (Marius 29.11).
- [x] Moral på romstasjonene styrer Drop Pods, med Send supplies fra fase 2 (Marius 29.11).
- [x] Større startlast: 90 kg O₂, 60 L vann, 50 kg mat (Marius 29.11).
- [x] Printer-teknologi: Printer Mk II, Print Bay, Large-Format Printer (Marius 29.11).
- [x] Stasjonsmoralen synker 1 % per minutt fra fase 2 (Marius 29.11). Konstant: `BALANCE.stations.decayPerMinute`.
- [ ] FØLG MED: skru ned stasjonsmoralens fall hvis det tar for mye fokus å holde stasjonene happy (Marius 29.11).
- [x] Geothermal Tap (+4 kW dag og natt), utbyggbare batterier og Grand Dome (200 kolonister) (Marius 29.11).
- [ ] Energi senere: SMR i fase 3, fusjonsreaktor(er) i fase 5, flere batteritrinn (Marius 29.11).
- [ ] Domer mot 1 milliard: SuperDome (titusenvis, fase 4, egne rør for vann, mat og strøm) og Arcology/Megacity (millioner, fase 6) (Marius 29.11).
- [x] Plass-systemet fjernet: bare kolonistkapasitet i domen begrenser en base (40 på Alpha, 30 ellers). Bygg blir dyrere per ekstra bygg av samme type (Marius 29.11).
- [x] Nye materialer: Silica → Glass (Sifter, Glass Kiln) og Aluminium Ore → Aluminium (Bauxite Drill i noen regioner, Aluminium Refinery) (Marius 29.11).
- [x] Fem nye milde ulykker: Frozen Pipe, Seal Leak, Sand Clog, Rover Stuck, Spool Jam (Marius 29.11).
- [ ] Bygg som står rundt domen, vist i 3D på planeten (ikke laget ennå).
- [x] Hver base har eget materiallager til «Inter-Base Transport» er forsket. Målet vises rett etter ny base. Oxygen/Water/Food er felles hele tiden (Marius 29.11).
- [x] Ikoner på hvert punkt i hamburgermenyen (Marius 29.11).
- [x] Battery Bank II: oppgradering til 2 × pris, ingen ekstra plass, 6 000 kJ (Marius 29.11).
- [x] Like bygg stables som kort med sum og «All on/off», hvert kort har egen av/på (Marius 29.11).
- [x] Grønn «Turn on all» til høyre for basenavnet (Marius 29.11).
- [x] Auto-Spooler fjernet. Fine Nozzle i stedet: Spool Extruder trenger 15 kg Regolith per Spool i stedet for 25 (Marius 29.11, laget 29.11).
- [x] Spool Extruder på Regolith Scraper: vises når du har 2 Scrapers, koster 5 Spools og 60 kg Regolith (1,5 × Scraper), gjør Scraperens Regolith om til Spools, og kan slås av/på (Marius 29.11, laget 29.11).
- [ ] SENERE: system for brukerkontoer som lagrer fremgang (innlogging, lagring på serveren, spill på flere PC-er, glemt passord med tilbakestilling på e-post). Ikke nødvendig nå. (Marius 29.11)

## 🧩 Mangler (planlagt i design, ikke bygget ennå)

### Fase 1–2 (den første timen)
- [x] Equipment Fault (med Repair-knapp) og Micro Meteor i motoren (29.11).
- [x] Varsler som peker vei: klikk på et varsel tar deg til riktig base og blinker bygget (29.11).
- [x] Kjøp flere: ×1, ×5, ×10, ×25, ×100, ×500 og Max i byggmenyen (29.11).
- [x] Dashbord som følger zoomnivået: Planet (bane), Region og Base (29.11). Terraforming kommer inn i Planet-dashbordet i fase 5.
- [x] Feste et dashbord (Pin) så det blir stående mens du flyr rundt (29.11).
- [ ] Ulykker som pulserende markører på planeten (klikk flyr kameraet dit).
- [ ] Baseikoner med nøkkeltall på planeten.
- [x] Balanseringssimulator for den første timen: `npm run sim`, rapport i `docs/SIM_REPORT.md` (29.11).
- [x] Klikkfølelse: tall som spretter, puls, rist ved nei, lyd (kan slås av i Settings) (29.11). Grafikk/animasjon av selve byggene gjenstår.
- [ ] Første inntrykk og kapittelscener (tekst og bilde) ved milepæler: første kolonist, første regn, første fugl.

### Globale dashbord (designdokumentet kap. 12)
- [ ] Ressursoversikt: beholdning, grense, produksjon/forbruk, trend og tid til fullt/tomt.
- [ ] Utvinning (fase 2): gruver per region, dybde, risiko, gjenværende forekomst.
- [ ] Mat og liv (fase 2): produksjon mot forbruk per kolonist, reserver i dager.
- [ ] Energi (fase 2): per kilde og bygg, batterier, dag/natt-kurve, prioritetsliste for brownout.
- [ ] Kolonister (fase 2): fordeling på jobber, ledige hender, trivsel, boliger.
- [ ] Sikkerhet og beredskap (fase 2): risiko per base, skjold, reparasjoner.
- [ ] Fabrikker og produksjon (fase 3): kjeder, flaskehalser i rødt, byggekø.
- [ ] Kart og regioner (fase 4), Terraforming (fase 5), Rom og asteroidebelte (fase 5).
- [ ] Statistikk med grafer over tid.
- [ ] Prioriteringer med dra og slipp, og enkle automatiseringsregler (Data og AI-grenen).

### Senere faser og systemer
- [ ] Fase 3 Industri, fase 4 Koloni-nettverk, fase 5 Terraforming, fase 6 Megabyer med egne ressurser, bygg og tallskala (tonn → Mt → Gt).
- [ ] Gruvedybde, forekomster som tømmes, sjeldne stoffer (palladium, platina, helium-3).
- [ ] Eksotiske stoffer: Aserith, Vyrelium, Pyronth, Sylvex, og Stoffkodeks i History.
- [ ] Energisystemet videre (reaktorer, fusjon), fullt teknologitre som zoombart nettverk.
- [ ] Terraforming-målere som påvirker hverandre, og planeten som endrer farge, is, skyer og bylys.
- [ ] Ulykker og hendelser utover fase 1 (gruveras, solstormer i større skala).
- [ ] Asteroidebeltet: gruveskip, ruter, last. Ingenting om beltet (tekst, meldinger, teknologi) skal vises før Launch Pad er bygd (Marius 29.11).
- [ ] Rebirth: favorittfarge, meteor i motsatt farge, regnbuemeteor ved 10. rebirth, ruiner fra gamle kolonier, boosts å ta med.
- [ ] History-menyen: rekordtider med mellomtider per fase, tidligere runder, boost-samling, statistikk, loggarkiv, meteorgalleri.
- [ ] Enklere 2D-visning av planeten for svake maskiner.
- [ ] break_infinity.js hvis tallene en gang går forbi vanlige JavaScript-tall.

## 🐞 Bugs og ting som må fikses
- [x] Maten gikk tom rett etter domen, og det var uklart hvordan man lager mer. Hydro Box gir nå 0,04 kg/s (var 0,02), Greenhouse 0,08 (var 0,06), mat varsler 5 min før, og målet «Grow more food» sier hva du skal gjøre (Marius 02.12).
- [x] Maskiner som ble satt til å jobbe hardere (arbeidere, Overdrive), produserte mer uten å trekke mer strøm. Nå følger strømforbruket effekten (Marius 29.11).
- [x] Spool Maker ble slått av først ved strømbrudd, så en spiller kunne sitte fast i fase 1 uten Spools. Nå mister kapselen strømmen sist (funnet av simulatoren, 29.11).
- [x] Fase 1 tar nå 33 min (aktiv) og 42 min (avslappet). Regolith, Glass og domen er strammet inn (Marius 29.11).
- [ ] Balanse: Regolith står fortsatt fullt 37 av 60 min hos den aktive spilleren (Glass er flaskehalsen).
- [ ] Fase 1 trenger flere små delmål mellom Spool Extruder og domen (12–13 min uten nytt mål).
- [x] Idle gir ikke progresjon: idle-spillere kommer ikke gjennom fase 1 på en time, de bygger bare opp lager (Marius 29.11).
- [x] Romstasjonene ber ikke om noe i fase 1. Å ignorere dem gir −20 % trivsel, 3 halvtomme Drop Pods og 3 min forsinkelse (Marius 29.11).
- [ ] Balanse: strømbrudd i 33–42 av 60 min. Glass Kiln og Aluminium Refinery trekker mye.
- [ ] Balanse: Storage Depot bygges aldri, og livsgrunnlaget er ingen trussel etter fase 1.
- [ ] Balanse: to pauser på 7 min mellom mål midt i timen.
- [x] Klikk på en ikke-grunnlagt region hoppet ut igjen etter ca. 1 s (kameraet fløy feil fordi planeten roterer). Fikset (Marius 29.11).
- [x] Strømtallene viser nå hele behovet, også under strømbrudd (Marius 29.11).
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
