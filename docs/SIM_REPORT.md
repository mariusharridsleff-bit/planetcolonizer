# Balanseringssimulator – den første timen

Skriptet spiller: aktiv spiller med 3 klikk/s, svarer straks på loggen, bygger etter planen i kap. 11, forsker i rekkefølgen Rover Navigation → Printer Mk II → Landing Guidance → Inter-Base Transport → Geothermal Drilling → Smelting → Overdrive → Tool Making → Hydroponics II → Habitat Modules → Steel Metallurgy.
Generert av `npm run sim`. Mål = tidspunkt fra «Den første timen», kap. 10.

| Milepæl | Mål | Simulert | Avvik |
|---|---|---|---|
| First Breath (10 kg O₂ made) | ~2 min | 2:40 | ✅ +1 min |
| First Solar Panel | ~3 min | 0:17 | ✅ -3 min |
| Regolith Scraper | ~3 min | 0:55 | ✅ -2 min |
| Ice Extractor | ~6 min | 1:31 | ✅ -4 min |
| O₂ Generator | ~6 min | 1:46 | ✅ -4 min |
| Hydro Box | ~10 min | 5:30 | ✅ -4 min |
| Sifter (Silica) |  | 2:07 | ✅  |
| Glass Kiln (Glass) |  | 3:06 | ✅  |
| Storage Depot |  | 7:38 | ✅  |
| Dome Foundation (stage 1) |  | 10:37 | ✅  |
| Dome Frame (stage 2) |  | 12:54 | ✅  |
| Dome Glazing (stage 3) |  | 21:21 | ✅  |
| Glassblower (200 kg Glass) |  | 15:05 | ✅  |
| First Battery Bank |  | 13:09 | ✅  |
| Kiln Insulation |  | 24:05 | ✅  |
| Five Glass Kilns |  | 13:35 | ✅  |
| Pressure Dome (phase 2) | ~15 min | 29:02 | ⚠️ +14 min |
| First colonist (Not Alone) | ~15 min | 30:52 | ⚠️ +16 min |
| Research Lab | ~17 min | 29:32 | ⚠️ +13 min |
| Rover Navigation researched | ~20 min | 31:05 | ⚠️ +11 min |
| Rover finds a second region | ~24 min | 34:46 | ⚠️ +11 min |
| Base Beta founded (Two Bases) | ~30 min | 36:25 | ⚠️ +6 min |
| Inter-Base Transport researched |  | 43:57 | ✅  |
| Solar Storm survived | ~31 min | 44:47 | ⚠️ +14 min |
| First iron (Iron Age) | ~33 min | 50:21 | ⚠️ +17 min |
| First Iron Tools | ~38 min | 54:29 | ⚠️ +16 min |
| 10 colonists (Ten Strong) | ~40 min | 48:42 | ⚠️ +9 min |
| First Spool Extruder |  | 5:52 | ✅  |
| Base Gamma founded | ~45 min | 41:49 | ✅ -3 min |
| First Greenhouse | ~45 min | never | ❌  |
| 20 colonists | ~60 min | never | ❌  |
| Steel Metallurgy started | ~60 min | never | ❌  |

## Etter timen

- Kolonister: 14 (topp 14), døde: 0
- Baser: 3, achievements: 9, trivsel: 72 %
- Forskning ferdig: Rover Navigation, Printer Mk II, Landing Guidance, Inter-Base Transport, Geothermal Drilling, Smelting, Overdrive, Tool Making, Hydroponics II
- Sekunder med brownout: 372, laveste oksygen: 86.8 kg, klikk: 10800
- Laveste nivå etter domen (andel av lageret): oksygen 12 %, vann 4 %, mat 20 %

## Strøm per base

| Base | Brownout dag (s) | Brownout natt (s) | Snitt overskudd dag, siste 20 min |
|---|---|---|---|
| Base Alpha | 44 | 179 | 9.7 kW |
| Base Beta | 52 | 240 | 9.4 kW |
| Base Gamma | 52 | 120 | 5.9 kW |

## Basene

- Base Alpha: Escape Capsule, Solar Panel, Regolith Scraper, Solar Panel, Ice Extractor, O₂ Generator, Sifter, Glass Kiln, Regolith Scraper, Solar Panel, Regolith Scraper, Sifter, Solar Panel, Glass Kiln, Hydro Box, Solar Panel, Storage Depot, Glass Kiln, Pressure Dome, Sifter, Solar Panel, Glass Kiln, Battery Bank II, Glass Kiln, Solar Panel, Solar Panel, Bunk Pod, Research Lab, Solar Panel, Bunk Pod, Solar Panel, Solar Panel, Solar Panel, Solar Panel, Battery Bank II, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Landing Pad, Solar Panel, Bunk Pod, Geothermal Tap, Geothermal Tap, Battery Bank
- Base Beta: Pressure Dome, Solar Panel, Solar Panel, Solar Panel, Bunk Pod, Solar Panel, Solar Panel, Battery Bank, Battery Bank, Battery Bank, Ore Drill, Smelter, Workshop
- Base Gamma: Pressure Dome, Solar Panel, Regolith Scraper, Hydro Box, Solar Panel, Bunk Pod, Solar Panel, Solar Panel, Solar Panel, Battery Bank, Battery Bank, Bauxite Drill, Aluminium Refinery, Hydro Box, Ice Extractor, O₂ Generator, Bunk Pod

## Hvert 5. minutt

| Min | Kolonister | O₂ kg | Vann L | Mat kg | Regolith kg | Spools | Iron kg | Trivsel |
|---|---|---|---|---|---|---|---|---|
| 5 | 0 | 117 | 80 | 48 | 49 | 0 | 0 | 60 % |
| 10 | 0 | 150 | 94 | 57 | 66 | 13 | 0 | 59 % |
| 15 | 0 | 150 | 164 | 67 | 350 | 15 | 0 | 59 % |
| 20 | 0 | 150 | 234 | 78 | 350 | 15 | 0 | 64 % |
| 25 | 0 | 150 | 306 | 89 | 205 | 6 | 0 | 69 % |
| 30 | 0 | 113 | 285 | 99 | 192 | 5 | 0 | 75 % |
| 35 | 2 | 125 | 299 | 111 | 132 | 2 | 0 | 77 % |
| 40 | 4 | 144 | 249 | 121 | 117 | 6 | 0 | 74 % |
| 45 | 7 | 146 | 166 | 130 | 113 | 5 | 0 | 61 % |
| 50 | 10 | 112 | 132 | 131 | 674 | 43 | 0 | 52 % |
| 55 | 14 | 124 | 96 | 147 | 748 | 44 | 1 | 59 % |
| 60 | 14 | 150 | 35 | 175 | 751 | 83 | 0 | 72 % |

## Flere spillere

| Spiller | Pressure Dome | First colonist | Base Beta founded | First iron | 10 colonists | 20 colonists | Steel Metallurgy started | Kolonister | Døde | Ubesvarte | Brownout |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Active (3 clicks/s, attentive) | 29:02 | 30:52 | 36:25 | 50:21 | 48:42 | never | never | 14 | 0 | 0 | 6 min |
| Casual (1 click/s, attentive) | 47:40 | 49:30 | 55:45 | never | never | never | never | 4 | 0 | 0 | 4 min |
| Mostly idle (0.3 clicks/s) | never | never | never | never | never | never | never | 0 | 0 | 0 | 1 min |
| Idle (checks in every 5 min) | never | never | never | never | never | never | never | 0 | 0 | 0 | 0 min |
| Careless (3 clicks/s, never answers or repairs) | 29:32 | 31:22 | 36:47 | 48:00 | 49:12 | never | 53:39 | 14 | 0 | 3 | 9 min |
| Active, other luck (seed 7) | 29:02 | 30:52 | 36:41 | 50:21 | 48:42 | never | never | 14 | 0 | 0 | 6 min |

Den aktive spilleren gravde 23874 kg Regolith for hånd i løpet av timen.

## Funn (automatisk)

- Lang pause: 6 min fra «Glassblower (200 kg Glass)» til «Dome Glazing (stage 3)» (regelen er neste mål innen 5 min).
- Aldri bygget av noen spiller: Print Bay. Enten trengs de ikke, eller de åpnes for sent.
- **Mostly idle (0.3 clicks/s)** får aldri Pressure Dome i løpet av timen.
- **Idle (checks in every 5 min)** får aldri Pressure Dome i løpet av timen.
