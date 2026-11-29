# Planetcolonizer – Backlog

Levende liste. Marius sine ideer samles her av chatten; Claude Code leser herfra før hver økt og flytter ting til "Ferdig" i PROGRESS_REPORT.md når de er gjort. Nyeste øverst i hver seksjon.

## 💡 Kommende features (ideer)
- [ ] _(tom)_

## 🧩 Mangler (planlagt i design, ikke bygget ennå)

### Fase 1–2 (den første timen)
- [ ] Equipment Fault og Micro Meteor: ligger i `src/data/accidents.ts`, mangler i motoren (`events.ts`).
- [ ] Varsler som peker vei («⚠ Power deficit» tar deg til riktig dashbord og bygg).
- [ ] Kjøp flere: ×1, ×10, ×100 og maks.
- [ ] Dashbord som åpnes av zoomnivået (bane → terraforming, region → utvinning, base → base). Zoomnivået registreres allerede.
- [ ] Feste et dashbord så det blir stående mens du flyr rundt.
- [ ] Ulykker som pulserende markører på planeten (klikk flyr kameraet dit).
- [ ] Baseikoner med nøkkeltall på planeten.
- [ ] Balanseringssimulator som spiller gjennom den første timen automatisk (headless, bruker `src/core`).
- [ ] Klikkfølelse: animasjon, lyd og små tall som spretter.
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
- [ ] Asteroidebeltet: gruveskip, ruter, last.
- [ ] Rebirth: favorittfarge, meteor i motsatt farge, regnbuemeteor ved 10. rebirth, ruiner fra gamle kolonier, boosts å ta med.
- [ ] History-menyen: rekordtider med mellomtider per fase, tidligere runder, boost-samling, statistikk, loggarkiv, meteorgalleri.
- [ ] Enklere 2D-visning av planeten for svake maskiner.
- [ ] break_infinity.js hvis tallene en gang går forbi vanlige JavaScript-tall.

## 🐞 Bugs og ting som må fikses
- [ ] Avklar: Greenhouse og Habitat Module bruker 1 plass i byggtabellen, men 2 i tabellen over basene etter én time. Koden bruker 1.
- [ ] Avklar: byggeplass-tallene i designdokumentet (fabrikk 4, gruve 2 … oppskytningsplass 12) summerer til 25 av 16 plasser. Tolket som plasser per byggtype.
- [ ] Designdokumentet sier publisering på GitHub Pages; den er nå VPS (planetcolonizer.com). Oppdater dokumentet.
- [ ] JS-bunten er 677 kB (180 kB gzip), mest Three.js. Greit nå, men vurder å dele den opp senere.
