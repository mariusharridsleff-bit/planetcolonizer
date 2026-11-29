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
| Hydro Box | ~10 min | 6:53 | ✅ -3 min |
| Sifter (Silica) |  | 2:43 | ✅  |
| Glass Kiln (Glass) |  | 3:22 | ✅  |
| 120 kg Glass for the dome |  | 19:45 | ✅  |
| Pressure Dome (phase 2) | ~15 min | 32:43 | ⚠️ +18 min |
| First colonist (Not Alone) | ~15 min | 34:23 | ⚠️ +19 min |
| Research Lab | ~17 min | 33:13 | ⚠️ +16 min |
| Rover Navigation researched | ~20 min | 39:01 | ⚠️ +19 min |
| Rover finds a second region | ~24 min | 41:11 | ⚠️ +17 min |
| Base Beta founded (Two Bases) | ~30 min | 42:20 | ⚠️ +12 min |
| Inter-Base Transport researched |  | 40:31 | ✅  |
| Solar Storm survived | ~31 min | 48:27 | ⚠️ +17 min |
| First iron (Iron Age) | ~33 min | 44:43 | ⚠️ +12 min |
| First Iron Tools | ~38 min | 54:29 | ⚠️ +16 min |
| 10 colonists (Ten Strong) | ~40 min | 44:53 | ✅ +5 min |
| First Spool Extruder |  | 7:20 | ✅  |
| Base Gamma founded | ~45 min | 45:32 | ✅ +1 min |
| First Greenhouse | ~45 min | never | ❌  |
| 20 colonists | ~60 min | never | ❌  |
| Steel Metallurgy started | ~60 min | never | ❌  |

## Etter timen

- Kolonister: 17 (topp 17), døde: 0
- Baser: 3, achievements: 7, trivsel: 80 %
- Forskning ferdig: Rover Navigation, Inter-Base Transport, Smelting, Overdrive, Tool Making, Hydroponics II
- Sekunder med brownout: 2110, laveste oksygen: 27.6 kg, klikk: 10800

## Strøm per base

| Base | Brownout dag (s) | Brownout natt (s) | Snitt overskudd dag, siste 20 min |
|---|---|---|---|
| Base Alpha | 1506 | 480 | 0.6 kW |
| Base Beta | 55 | 360 | 3.4 kW |
| Base Gamma | 464 | 240 | 2.0 kW |

## Basene

- Base Alpha: Escape Capsule, Solar Panel, Regolith Scraper, Solar Panel, Ice Extractor, O₂ Generator, Sifter, Glass Kiln, Regolith Scraper, Solar Panel, Regolith Scraper, Sifter, Glass Kiln, Solar Panel, Hydro Box, Pressure Dome, Bunk Pod, Research Lab, Battery Bank, Solar Panel, Bunk Pod
- Base Beta: Pressure Dome, Solar Panel, Solar Panel, Ore Drill, Smelter, Solar Panel, Bunk Pod, Workshop, Battery Bank, Solar Panel, Solar Panel
- Base Gamma: Pressure Dome, Solar Panel, Regolith Scraper, Hydro Box, Bauxite Drill, Aluminium Refinery, Solar Panel, Hydro Box, Bunk Pod, Ice Extractor, O₂ Generator, Solar Panel, Bunk Pod, Battery Bank, Solar Panel, Solar Panel

## Hvert 5. minutt

| Min | Kolonister | O₂ kg | Vann L | Mat kg | Regolith kg | Spools | Iron kg | Trivsel |
|---|---|---|---|---|---|---|---|---|
| 5 | 0 | 57 | 48 | 13 | 200 | 1 | 0 | 65 % |
| 10 | 0 | 108 | 50 | 16 | 386 | 12 | 0 | 63 % |
| 15 | 0 | 150 | 79 | 21 | 400 | 32 | 0 | 68 % |
| 20 | 0 | 150 | 155 | 26 | 400 | 32 | 0 | 73 % |
| 25 | 0 | 150 | 200 | 31 | 400 | 32 | 0 | 78 % |
| 30 | 0 | 150 | 200 | 36 | 400 | 32 | 0 | 83 % |
| 35 | 2 | 128 | 130 | 41 | 400 | 8 | 0 | 89 % |
| 40 | 8 | 150 | 87 | 39 | 400 | 14 | 0 | 100 % |
| 45 | 10 | 119 | 64 | 32 | 784 | 8 | 2 | 90 % |
| 50 | 10 | 78 | 26 | 23 | 1117 | 5 | 28 | 73 % |
| 55 | 12 | 98 | 30 | 20 | 1200 | 44 | 28 | 75 % |
| 60 | 17 | 115 | 30 | 19 | 1200 | 64 | 10 | 80 % |

## Flere spillere

| Spiller | Pressure Dome | First colonist | Base Beta founded | First iron | 10 colonists | 20 colonists | Steel Metallurgy started | Kolonister | Døde | Ubesvarte | Brownout |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Active (3 clicks/s, attentive) | 32:43 | 34:23 | 42:20 | 44:43 | 44:53 | never | never | 17 | 0 | 0 | 35 min |
| Casual (1 click/s, attentive) | 41:31 | 43:11 | 53:42 | 55:25 | never | never | never | 8 | 0 | 0 | 23 min |
| Mostly idle (0.3 clicks/s) | never | never | never | never | never | never | never | 0 | 0 | 0 | 0 min |
| Idle (checks in every 5 min) | never | never | never | never | never | never | never | 0 | 0 | 0 | 0 min |
| Careless (3 clicks/s, never answers or repairs) | 37:27 | 39:07 | 45:09 | 46:36 | 51:07 | never | 56:15 | 10 | 0 | 2 | 53 min |
| Active, other luck (seed 7) | 32:43 | 34:23 | 42:19 | 44:43 | 44:53 | never | never | 12 | 0 | 0 | 35 min |

Den aktive spilleren gravde 11350 kg Regolith for hånd i løpet av timen.

## Funn (automatisk)

- **Regolith** står på fullt lager i 37 av 60 min hos den aktive spilleren. Produksjonen er for raus eller lageret for lite.
- Lang pause: 12 min fra «First Spool Extruder» til «120 kg Glass for the dome» (regelen er neste mål innen 5 min).
- Lang pause: 13 min fra «120 kg Glass for the dome» til «Pressure Dome (phase 2)» (regelen er neste mål innen 5 min).
- Lang pause: 6 min fra «Solar Storm survived» til «First Iron Tools» (regelen er neste mål innen 5 min).
- Aldri bygget av noen spiller: Storage Depot. Enten trengs de ikke, eller de åpnes for sent.
- **Mostly idle (0.3 clicks/s)** får aldri Pressure Dome i løpet av timen.
- **Idle (checks in every 5 min)** får aldri Pressure Dome i løpet av timen.
- Ingen kolonister døde, og oksygenet gikk aldri under 28 kg hos den aktive spilleren. Livsgrunnlaget er ikke noen trussel etter fase 1.
