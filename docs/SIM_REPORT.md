# Balanseringssimulator – den første timen

Skriptet spiller: aktiv spiller med 3 klikk/s, svarer straks på loggen, bygger etter planen i kap. 11, forsker i rekkefølgen Rover Navigation → Inter-Base Transport → Smelting → Overdrive → Tool Making → Hydroponics II → Habitat Modules → Steel Metallurgy.
Generert av `npm run sim`. Mål = tidspunkt fra «Den første timen», kap. 10.

| Milepæl | Mål | Simulert | Avvik |
|---|---|---|---|
| First Breath (10 kg O₂ made) | ~2 min | 2:55 | ✅ +1 min |
| First Solar Panel | ~3 min | 0:17 | ✅ -3 min |
| Regolith Scraper | ~3 min | 1:01 | ✅ -2 min |
| Ice Extractor | ~6 min | 1:45 | ✅ -4 min |
| O₂ Generator | ~6 min | 2:02 | ✅ -4 min |
| Hydro Box | ~10 min | 4:50 | ✅ -5 min |
| Pressure Dome (phase 2) | ~15 min | 11:07 | ✅ -4 min |
| First colonist (Not Alone) | ~15 min | 12:47 | ✅ -2 min |
| Research Lab | ~17 min | 11:37 | ✅ -5 min |
| Rover Navigation researched | ~20 min | 17:25 | ✅ -3 min |
| Rover finds a second region | ~24 min | 19:35 | ✅ -4 min |
| Base Beta founded (Two Bases) | ~30 min | 19:44 | ⚠️ -10 min |
| Inter-Base Transport researched |  | 19:06 | ✅  |
| Solar Storm survived | ~31 min | 30:45 | ✅ 0 min |
| First iron (Iron Age) | ~33 min | 23:54 | ⚠️ -9 min |
| First Iron Tools | ~38 min | 30:45 | ⚠️ -7 min |
| 10 colonists (Ten Strong) | ~40 min | 24:47 | ⚠️ -15 min |
| First Spool Extruder |  | 5:17 | ✅  |
| Base Gamma founded | ~45 min | 21:06 | ⚠️ -24 min |
| First Greenhouse | ~45 min | 45:12 | ✅ 0 min |
| 20 colonists | ~60 min | never | ❌  |
| Steel Metallurgy started | ~60 min | 38:07 | ⚠️ -22 min |

## Etter timen

- Kolonister: 19 (topp 19), døde: 0
- Baser: 3, achievements: 7, trivsel: 62 %
- Forskning ferdig: Rover Navigation, Inter-Base Transport, Smelting, Overdrive, Tool Making, Hydroponics II, Habitat Modules, Steel Metallurgy
- Sekunder med brownout: 2508, laveste oksygen: 27.6 kg, klikk: 10800

## Strøm per base

| Base | Brownout dag (s) | Brownout natt (s) | Snitt overskudd dag, siste 20 min |
|---|---|---|---|
| Base Alpha | 1084 | 879 | 1.6 kW |
| Base Beta | 55 | 324 | 7.6 kW |
| Base Gamma | 978 | 698 | 2.2 kW |

## Basene

- Base Alpha: Escape Capsule, Solar Panel, Regolith Scraper, Solar Panel, Ice Extractor, O₂ Generator, Sifter, Glass Kiln, Regolith Scraper, Solar Panel, Greenhouse, Pressure Dome, Bunk Pod, Research Lab, Battery Bank II, Solar Panel, Bunk Pod
- Base Beta: Pressure Dome, Solar Panel, Solar Panel, Ore Drill, Smelter, Solar Panel, Bunk Pod, Workshop, Battery Bank II, Solar Panel, Solar Panel
- Base Gamma: Pressure Dome, Solar Panel, Regolith Scraper, Greenhouse, Bauxite Drill, Aluminium Refinery, Solar Panel, Greenhouse, Bunk Pod, Ice Extractor, O₂ Generator, Solar Panel, Bunk Pod, Battery Bank, Solar Panel, Solar Panel

## Hvert 5. minutt

| Min | Kolonister | O₂ kg | Vann L | Mat kg | Regolith kg | Spools | Iron kg | Trivsel |
|---|---|---|---|---|---|---|---|---|
| 5 | 0 | 57 | 27 | 14 | 975 | 3 | 0 | 60 % |
| 10 | 0 | 107 | 48 | 18 | 1000 | 20 | 0 | 65 % |
| 15 | 4 | 120 | 35 | 23 | 1000 | 20 | 0 | 62 % |
| 20 | 8 | 117 | 29 | 19 | 938 | 7 | 0 | 59 % |
| 25 | 10 | 76 | 31 | 13 | 1972 | 1 | 9 | 55 % |
| 30 | 12 | 82 | 30 | 9 | 3000 | 25 | 3 | 50 % |
| 35 | 12 | 84 | 30 | 6 | 3000 | 49 | 0 | 50 % |
| 40 | 14 | 126 | 30 | 16 | 3000 | 53 | 5 | 57 % |
| 45 | 14 | 140 | 30 | 22 | 3000 | 58 | 1 | 59 % |
| 50 | 14 | 135 | 30 | 43 | 3000 | 60 | 2 | 60 % |
| 55 | 19 | 142 | 30 | 70 | 3000 | 60 | 8 | 57 % |
| 60 | 19 | 123 | 30 | 89 | 3000 | 60 | 4 | 62 % |

## Flere spillere

| Spiller | Pressure Dome | First colonist | Base Beta founded | First iron | 10 colonists | 20 colonists | Steel Metallurgy started | Kolonister | Døde | Ubesvarte | Brownout |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Active (3 clicks/s, attentive) | 11:07 | 12:47 | 19:44 | 23:54 | 24:47 | never | 38:07 | 19 | 0 | 0 | 42 min |
| Casual (1 click/s, attentive) | 18:54 | 20:34 | 27:32 | 28:38 | 29:34 | never | 40:32 | 17 | 0 | 0 | 37 min |
| Mostly idle (0.3 clicks/s) | 42:47 | 44:27 | 54:53 | 56:08 | 57:57 | never | never | 10 | 0 | 0 | 12 min |
| Careless (3 clicks/s, never answers or repairs) | 11:26 | 13:06 | 18:58 | 20:04 | 20:36 | never | 25:47 | 12 | 1 | 3 | 34 min |
| Active, other luck (seed 7) | 11:07 | 12:47 | 19:44 | 23:54 | 24:47 | never | 38:08 | 19 | 0 | 0 | 42 min |
| Active, other luck (seed 99) | 11:07 | 12:47 | 19:44 | 23:56 | 24:47 | never | 38:02 | 19 | 0 | 0 | 41 min |

Den aktive spilleren gravde 10085 kg Regolith for hånd i løpet av timen.

## Funn (automatisk)

- **Regolith** står på fullt lager i 44 av 60 min hos den aktive spilleren. Produksjonen er for raus eller lageret for lite.
- **Composite Spool** står på fullt lager i 29 av 60 min hos den aktive spilleren. Produksjonen er for raus eller lageret for lite.
- Lang pause: 7 min fra «First Iron Tools» til «Steel Metallurgy started» (regelen er neste mål innen 5 min).
- Lang pause: 7 min fra «Steel Metallurgy started» til «First Greenhouse» (regelen er neste mål innen 5 min).
- Aldri bygget av noen spiller: Storage Depot. Enten trengs de ikke, eller de åpnes for sent.
- **Mostly idle (0.3 clicks/s)** bruker 42:47 på Pressure Dome (aktiv: 11:07). Fase 1 avhenger mye av klikking.
- For lett for en aktiv spiller: Steel Metallurgy starter allerede etter 38:07 (mål ~60 min).
- Ingen kolonister døde, og oksygenet gikk aldri under 28 kg hos den aktive spilleren. Livsgrunnlaget er ikke noen trussel etter fase 1.
