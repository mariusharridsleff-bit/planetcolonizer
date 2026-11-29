# Balanseringssimulator – den første timen

Skriptet spiller: aktiv spiller med 3 klikk/s, svarer straks på loggen, bygger etter planen i kap. 11, forsker i rekkefølgen Rover Navigation → Printer Mk II → Inter-Base Transport → Geothermal Drilling → Smelting → Overdrive → Tool Making → Hydroponics II → Habitat Modules → Steel Metallurgy.
Generert av `npm run sim`. Mål = tidspunkt fra «Den første timen», kap. 10.

| Milepæl | Mål | Simulert | Avvik |
|---|---|---|---|
| First Breath (10 kg O₂ made) | ~2 min | 2:51 | ✅ +1 min |
| First Solar Panel | ~3 min | 0:17 | ✅ -3 min |
| Regolith Scraper | ~3 min | 0:57 | ✅ -2 min |
| Ice Extractor | ~6 min | 1:41 | ✅ -4 min |
| O₂ Generator | ~6 min | 1:58 | ✅ -4 min |
| Hydro Box | ~10 min | 6:50 | ✅ -3 min |
| Sifter (Silica) |  | 2:23 | ✅  |
| Glass Kiln (Glass) |  | 3:18 | ✅  |
| 120 kg Glass for the dome |  | 18:50 | ✅  |
| Pressure Dome (phase 2) | ~15 min | 32:31 | ⚠️ +18 min |
| First colonist (Not Alone) | ~15 min | 34:06 | ⚠️ +19 min |
| Research Lab | ~17 min | 33:01 | ⚠️ +16 min |
| Rover Navigation researched | ~20 min | 38:44 | ⚠️ +19 min |
| Rover finds a second region | ~24 min | 40:55 | ⚠️ +17 min |
| Base Beta founded (Two Bases) | ~30 min | 42:11 | ⚠️ +12 min |
| Inter-Base Transport researched |  | 42:08 | ✅  |
| Solar Storm survived | ~31 min | 48:16 | ⚠️ +17 min |
| First iron (Iron Age) | ~33 min | 53:23 | ⚠️ +20 min |
| First Iron Tools | ~38 min | 59:20 | ⚠️ +21 min |
| 10 colonists (Ten Strong) | ~40 min | 53:41 | ⚠️ +14 min |
| First Spool Extruder |  | 7:17 | ✅  |
| Base Gamma founded | ~45 min | 44:39 | ✅ 0 min |
| First Greenhouse | ~45 min | never | ❌  |
| 20 colonists | ~60 min | never | ❌  |
| Steel Metallurgy started | ~60 min | never | ❌  |

## Etter timen

- Kolonister: 11 (topp 11), døde: 0
- Baser: 3, achievements: 7, trivsel: 63 %
- Forskning ferdig: Rover Navigation, Printer Mk II, Inter-Base Transport, Geothermal Drilling, Smelting, Overdrive, Tool Making, Hydroponics II
- Sekunder med brownout: 1937, laveste oksygen: 87.6 kg, klikk: 10800

## Strøm per base

| Base | Brownout dag (s) | Brownout natt (s) | Snitt overskudd dag, siste 20 min |
|---|---|---|---|
| Base Alpha | 1183 | 360 | 2.4 kW |
| Base Beta | 52 | 360 | 3.8 kW |
| Base Gamma | 323 | 240 | 1.4 kW |

## Basene

- Base Alpha: Escape Capsule, Solar Panel, Regolith Scraper, Solar Panel, Ice Extractor, O₂ Generator, Sifter, Glass Kiln, Regolith Scraper, Solar Panel, Regolith Scraper, Sifter, Glass Kiln, Solar Panel, Hydro Box, Pressure Dome, Bunk Pod, Research Lab, Battery Bank, Solar Panel, Bunk Pod, Geothermal Tap, Geothermal Tap
- Base Beta: Pressure Dome, Solar Panel, Solar Panel, Ore Drill, Smelter, Solar Panel, Bunk Pod, Workshop, Battery Bank, Solar Panel, Solar Panel
- Base Gamma: Pressure Dome, Solar Panel, Regolith Scraper, Hydro Box, Bauxite Drill, Aluminium Refinery, Solar Panel, Hydro Box, Bunk Pod, Ice Extractor, O₂ Generator, Solar Panel, Bunk Pod, Battery Bank, Solar Panel, Solar Panel

## Hvert 5. minutt

| Min | Kolonister | O₂ kg | Vann L | Mat kg | Regolith kg | Spools | Iron kg | Trivsel |
|---|---|---|---|---|---|---|---|---|
| 5 | 0 | 118 | 81 | 48 | 226 | 1 | 0 | 65 % |
| 10 | 0 | 150 | 104 | 51 | 400 | 12 | 0 | 63 % |
| 15 | 0 | 150 | 180 | 56 | 400 | 32 | 0 | 68 % |
| 20 | 0 | 150 | 200 | 61 | 400 | 32 | 0 | 73 % |
| 25 | 0 | 150 | 200 | 66 | 400 | 32 | 0 | 78 % |
| 30 | 0 | 150 | 200 | 71 | 400 | 32 | 0 | 83 % |
| 35 | 2 | 130 | 90 | 46 | 400 | 13 | 0 | 89 % |
| 40 | 8 | 150 | 46 | 43 | 400 | 15 | 0 | 100 % |
| 45 | 8 | 90 | 30 | 36 | 561 | 8 | 0 | 85 % |
| 50 | 8 | 102 | 35 | 32 | 1200 | 43 | 0 | 65 % |
| 55 | 11 | 129 | 30 | 31 | 779 | 25 | 9 | 57 % |
| 60 | 11 | 150 | 32 | 31 | 1200 | 47 | 0 | 63 % |

## Flere spillere

| Spiller | Pressure Dome | First colonist | Base Beta founded | First iron | 10 colonists | 20 colonists | Steel Metallurgy started | Kolonister | Døde | Ubesvarte | Brownout |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Active (3 clicks/s, attentive) | 32:31 | 34:06 | 42:11 | 53:23 | 53:41 | never | never | 11 | 0 | 0 | 32 min |
| Casual (1 click/s, attentive) | 43:29 | 45:04 | 56:01 | never | never | never | never | 8 | 0 | 0 | 20 min |
| Mostly idle (0.3 clicks/s) | never | never | never | never | never | never | never | 0 | 0 | 0 | 1 min |
| Idle (checks in every 5 min) | never | never | never | never | never | never | never | 0 | 0 | 0 | 0 min |
| Careless (3 clicks/s, never answers or repairs) | 37:23 | 39:03 | 44:29 | 49:23 | 51:56 | never | 54:11 | 13 | 0 | 2 | 53 min |
| Active, other luck (seed 7) | 32:31 | 34:06 | 42:04 | 53:43 | 54:57 | never | never | 11 | 0 | 0 | 32 min |

Den aktive spilleren gravde 11524 kg Regolith for hånd i løpet av timen.

## Funn (automatisk)

- **Regolith** står på fullt lager i 37 av 60 min hos den aktive spilleren. Produksjonen er for raus eller lageret for lite.
- **Water** står på fullt lager i 16 av 60 min hos den aktive spilleren. Produksjonen er for raus eller lageret for lite.
- Lang pause: 12 min fra «First Spool Extruder» til «120 kg Glass for the dome» (regelen er neste mål innen 5 min).
- Lang pause: 14 min fra «120 kg Glass for the dome» til «Pressure Dome (phase 2)» (regelen er neste mål innen 5 min).
- Aldri bygget av noen spiller: Storage Depot, Print Bay. Enten trengs de ikke, eller de åpnes for sent.
- **Mostly idle (0.3 clicks/s)** får aldri Pressure Dome i løpet av timen.
- **Idle (checks in every 5 min)** får aldri Pressure Dome i løpet av timen.
- Ingen kolonister døde, og oksygenet gikk aldri under 88 kg hos den aktive spilleren. Livsgrunnlaget er ikke noen trussel etter fase 1.
