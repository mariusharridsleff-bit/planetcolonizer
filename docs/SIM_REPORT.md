# Balanseringssimulator – den første timen

Skriptet spiller: aktiv spiller med 3 klikk/s, svarer straks på loggen, bygger etter planen i kap. 11, forsker i rekkefølgen Rover Navigation → Inter-Base Transport → Geothermal Drilling → Smelting → Overdrive → Tool Making → Hydroponics II → Habitat Modules → Steel Metallurgy.
Generert av `npm run sim`. Mål = tidspunkt fra «Den første timen», kap. 10.

| Milepæl | Mål | Simulert | Avvik |
|---|---|---|---|
| First Breath (10 kg O₂ made) | ~2 min | 2:55 | ✅ +1 min |
| First Solar Panel | ~3 min | 0:17 | ✅ -3 min |
| Regolith Scraper | ~3 min | 1:01 | ✅ -2 min |
| Ice Extractor | ~6 min | 1:45 | ✅ -4 min |
| O₂ Generator | ~6 min | 2:02 | ✅ -4 min |
| Hydro Box | ~10 min | 6:53 | ✅ -3 min |
| Sifter (Silica) |  | 2:43 | ✅  |
| Glass Kiln (Glass) |  | 3:22 | ✅  |
| 120 kg Glass for the dome |  | 19:45 | ✅  |
| Pressure Dome (phase 2) | ~15 min | 32:43 | ⚠️ +18 min |
| First colonist (Not Alone) | ~15 min | 34:23 | ⚠️ +19 min |
| Research Lab | ~17 min | 33:13 | ⚠️ +16 min |
| Rover Navigation researched | ~20 min | 39:02 | ⚠️ +19 min |
| Rover finds a second region | ~24 min | 41:13 | ⚠️ +17 min |
| Base Beta founded (Two Bases) | ~30 min | 42:29 | ⚠️ +12 min |
| Inter-Base Transport researched |  | 40:32 | ✅  |
| Solar Storm survived | ~31 min | 48:27 | ⚠️ +17 min |
| First iron (Iron Age) | ~33 min | 52:06 | ⚠️ +19 min |
| First Iron Tools | ~38 min | never | ❌  |
| 10 colonists (Ten Strong) | ~40 min | 53:53 | ⚠️ +14 min |
| First Spool Extruder |  | 7:20 | ✅  |
| Base Gamma founded | ~45 min | 44:05 | ✅ -1 min |
| First Greenhouse | ~45 min | 57:54 | ⚠️ +13 min |
| 20 colonists | ~60 min | never | ❌  |
| Steel Metallurgy started | ~60 min | never | ❌  |

## Etter timen

- Kolonister: 19 (topp 19), døde: 0
- Baser: 3, achievements: 7, trivsel: 64 %
- Forskning ferdig: Rover Navigation, Inter-Base Transport, Geothermal Drilling, Smelting, Overdrive, Tool Making, Hydroponics II
- Sekunder med brownout: 1968, laveste oksygen: 27.6 kg, klikk: 10800

## Strøm per base

| Base | Brownout dag (s) | Brownout natt (s) | Snitt overskudd dag, siste 20 min |
|---|---|---|---|
| Base Alpha | 1226 | 249 | 2.9 kW |
| Base Beta | 55 | 360 | 3.3 kW |
| Base Gamma | 306 | 278 | 0.8 kW |

## Basene

- Base Alpha: Escape Capsule, Solar Panel, Regolith Scraper, Solar Panel, Ice Extractor, O₂ Generator, Sifter, Glass Kiln, Regolith Scraper, Solar Panel, Regolith Scraper, Sifter, Glass Kiln, Solar Panel, Greenhouse, Pressure Dome, Bunk Pod, Research Lab, Battery Bank, Solar Panel, Bunk Pod, Geothermal Tap, Geothermal Tap
- Base Beta: Pressure Dome, Solar Panel, Solar Panel, Ore Drill, Smelter, Solar Panel, Bunk Pod
- Base Gamma: Pressure Dome, Solar Panel, Regolith Scraper, Greenhouse, Bauxite Drill, Aluminium Refinery, Solar Panel, Hydro Box, Bunk Pod, Ice Extractor, O₂ Generator, Solar Panel, Bunk Pod, Battery Bank, Solar Panel, Solar Panel

## Hvert 5. minutt

| Min | Kolonister | O₂ kg | Vann L | Mat kg | Regolith kg | Spools | Iron kg | Trivsel |
|---|---|---|---|---|---|---|---|---|
| 5 | 0 | 57 | 48 | 13 | 200 | 1 | 0 | 65 % |
| 10 | 0 | 108 | 50 | 16 | 386 | 12 | 0 | 63 % |
| 15 | 0 | 150 | 79 | 21 | 400 | 32 | 0 | 68 % |
| 20 | 0 | 150 | 155 | 26 | 400 | 32 | 0 | 73 % |
| 25 | 0 | 150 | 200 | 31 | 400 | 32 | 0 | 78 % |
| 30 | 0 | 150 | 200 | 36 | 400 | 32 | 0 | 83 % |
| 35 | 2 | 128 | 130 | 41 | 400 | 12 | 0 | 89 % |
| 40 | 8 | 150 | 87 | 39 | 400 | 13 | 0 | 100 % |
| 45 | 8 | 94 | 30 | 32 | 820 | 5 | 0 | 90 % |
| 50 | 8 | 117 | 30 | 30 | 1200 | 46 | 0 | 70 % |
| 55 | 10 | 150 | 39 | 31 | 1200 | 47 | 21 | 58 % |
| 60 | 19 | 133 | 30 | 37 | 1200 | 69 | 8 | 64 % |

## Flere spillere

| Spiller | Pressure Dome | First colonist | Base Beta founded | First iron | 10 colonists | 20 colonists | Steel Metallurgy started | Kolonister | Døde | Ubesvarte | Brownout |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Active (3 clicks/s, attentive) | 32:43 | 34:23 | 42:29 | 52:06 | 53:53 | never | never | 19 | 0 | 0 | 33 min |
| Casual (1 click/s, attentive) | 41:31 | 43:11 | 53:36 | 59:31 | never | never | never | 8 | 0 | 0 | 22 min |
| Mostly idle (0.3 clicks/s) | never | never | never | never | never | never | never | 0 | 0 | 0 | 0 min |
| Idle (checks in every 5 min) | never | never | never | never | never | never | never | 0 | 0 | 0 | 0 min |
| Careless (3 clicks/s, never answers or repairs) | 37:27 | 39:07 | 44:33 | 47:05 | 51:07 | never | 52:16 | 10 | 0 | 2 | 51 min |
| Active, other luck (seed 7) | 32:43 | 34:23 | 42:21 | 52:29 | 53:53 | never | 59:30 | 12 | 0 | 0 | 32 min |

Den aktive spilleren gravde 11624 kg Regolith for hånd i løpet av timen.

## Funn (automatisk)

- **Regolith** står på fullt lager i 36 av 60 min hos den aktive spilleren. Produksjonen er for raus eller lageret for lite.
- Lang pause: 12 min fra «First Spool Extruder» til «120 kg Glass for the dome» (regelen er neste mål innen 5 min).
- Lang pause: 13 min fra «120 kg Glass for the dome» til «Pressure Dome (phase 2)» (regelen er neste mål innen 5 min).
- Aldri bygget av noen spiller: Storage Depot, Workshop. Enten trengs de ikke, eller de åpnes for sent.
- **Mostly idle (0.3 clicks/s)** får aldri Pressure Dome i løpet av timen.
- **Idle (checks in every 5 min)** får aldri Pressure Dome i løpet av timen.
- Ingen kolonister døde, og oksygenet gikk aldri under 28 kg hos den aktive spilleren. Livsgrunnlaget er ikke noen trussel etter fase 1.
