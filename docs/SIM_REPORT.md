# Balanseringssimulator – den første timen

Skriptet spiller: aktiv spiller med 3 klikk/s, svarer straks på loggen, bygger etter planen i kap. 11, forsker i rekkefølgen Rover Navigation → Printer Mk II → Inter-Base Transport → Geothermal Drilling → Smelting → Overdrive → Tool Making → Hydroponics II → Habitat Modules → Steel Metallurgy.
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
| First colonist (Not Alone) | ~15 min | 30:37 | ⚠️ +16 min |
| Research Lab | ~17 min | 29:42 | ⚠️ +13 min |
| Rover Navigation researched | ~20 min | 31:15 | ⚠️ +11 min |
| Rover finds a second region | ~24 min | 32:45 | ⚠️ +9 min |
| Base Beta founded (Two Bases) | ~30 min | 36:11 | ⚠️ +6 min |
| Inter-Base Transport researched |  | 36:10 | ✅  |
| Solar Storm survived | ~31 min | 44:47 | ⚠️ +14 min |
| First iron (Iron Age) | ~33 min | 41:31 | ⚠️ +9 min |
| First Iron Tools | ~38 min | 52:42 | ⚠️ +15 min |
| 10 colonists (Ten Strong) | ~40 min | 42:04 | ✅ +2 min |
| First Spool Extruder |  | 5:52 | ✅  |
| Base Gamma founded | ~45 min | 37:05 | ⚠️ -8 min |
| First Greenhouse | ~45 min | 45:13 | ✅ 0 min |
| 20 colonists | ~60 min | never | ❌  |
| Steel Metallurgy started | ~60 min | 49:02 | ⚠️ -11 min |

## Etter timen

- Kolonister: 12 (topp 12), døde: 0
- Baser: 3, achievements: 9, trivsel: 75 %
- Forskning ferdig: Rover Navigation, Printer Mk II, Inter-Base Transport, Geothermal Drilling, Smelting, Overdrive, Tool Making, Hydroponics II, Habitat Modules, Steel Metallurgy
- Sekunder med brownout: 335, laveste oksygen: 52.3 kg, klikk: 10800
- Laveste nivå etter domen (andel av lageret): oksygen 6 %, vann 1 %, mat 13 %

## Strøm per base

| Base | Brownout dag (s) | Brownout natt (s) | Snitt overskudd dag, siste 20 min |
|---|---|---|---|
| Base Alpha | 44 | 106 | 12.6 kW |
| Base Beta | 7 | 120 | 10.5 kW |
| Base Gamma | 28 | 222 | 6.5 kW |

## Basene

- Base Alpha: Escape Capsule, Solar Panel, Regolith Scraper, Solar Panel, Ice Extractor, O₂ Generator, Sifter, Glass Kiln, Regolith Scraper, Solar Panel, Regolith Scraper, Sifter, Solar Panel, Glass Kiln, Greenhouse, Solar Panel, Storage Depot, Glass Kiln, Pressure Dome, Sifter, Solar Panel, Glass Kiln, Battery Bank II, Glass Kiln, Solar Panel, Solar Panel, Bunk Pod, Solar Panel, Research Lab, Bunk Pod, Solar Panel, Solar Panel, Solar Panel, Solar Panel, Battery Bank II, Battery Bank II, Battery Bank II, Battery Bank, Battery Bank, Battery Bank, Geothermal Tap, Geothermal Tap, Solar Panel
- Base Beta: Pressure Dome, Solar Panel, Solar Panel, Ore Drill, Battery Bank, Battery Bank, Battery Bank, Smelter, Solar Panel, Bunk Pod, Solar Panel, Solar Panel, Solar Panel, Workshop
- Base Gamma: Pressure Dome, Solar Panel, Regolith Scraper, Greenhouse, Bauxite Drill, Battery Bank, Battery Bank, Aluminium Refinery, Solar Panel, Greenhouse, Bunk Pod, Solar Panel, Ice Extractor, O₂ Generator, Bunk Pod, Solar Panel, Solar Panel, Solar Panel, Solar Panel, Battery Bank, Battery Bank, Battery Bank

## Hvert 5. minutt

| Min | Kolonister | O₂ kg | Vann L | Mat kg | Regolith kg | Spools | Iron kg | Trivsel |
|---|---|---|---|---|---|---|---|---|
| 5 | 0 | 117 | 80 | 48 | 49 | 0 | 0 | 60 % |
| 10 | 0 | 150 | 94 | 57 | 66 | 13 | 0 | 59 % |
| 15 | 0 | 150 | 164 | 67 | 350 | 15 | 0 | 59 % |
| 20 | 0 | 150 | 234 | 78 | 350 | 15 | 0 | 64 % |
| 25 | 0 | 150 | 306 | 89 | 205 | 6 | 0 | 69 % |
| 30 | 0 | 113 | 265 | 84 | 192 | 5 | 0 | 75 % |
| 35 | 8 | 116 | 218 | 76 | 80 | 1 | 0 | 87 % |
| 40 | 8 | 84 | 130 | 79 | 374 | 4 | 0 | 72 % |
| 45 | 12 | 87 | 71 | 90 | 479 | 2 | 9 | 63 % |
| 50 | 12 | 55 | 26 | 127 | 752 | 52 | 10 | 60 % |
| 55 | 12 | 58 | 25 | 200 | 748 | 81 | 0 | 68 % |
| 60 | 12 | 60 | 27 | 305 | 750 | 114 | 0 | 75 % |

## Flere spillere

| Spiller | Pressure Dome | First colonist | Base Beta founded | First iron | 10 colonists | 20 colonists | Steel Metallurgy started | Kolonister | Døde | Ubesvarte | Brownout |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Active (3 clicks/s, attentive) | 29:02 | 30:37 | 36:11 | 41:31 | 42:04 | never | 49:02 | 12 | 0 | 0 | 6 min |
| Casual (1 click/s, attentive) | 47:40 | 49:15 | 55:23 | never | never | never | never | 8 | 0 | 0 | 4 min |
| Mostly idle (0.3 clicks/s) | never | never | never | never | never | never | never | 0 | 0 | 0 | 1 min |
| Idle (checks in every 5 min) | never | never | never | never | never | never | never | 0 | 0 | 0 | 0 min |
| Careless (3 clicks/s, never answers or repairs) | 29:32 | 31:12 | 36:26 | 42:16 | never | never | 48:11 | 8 | 0 | 3 | 7 min |
| Active, other luck (seed 7) | 29:02 | 30:37 | 36:26 | 41:45 | 42:04 | never | 49:02 | 12 | 0 | 0 | 6 min |

Den aktive spilleren gravde 23757 kg Regolith for hånd i løpet av timen.

## Funn (automatisk)

- Lang pause: 6 min fra «Glassblower (200 kg Glass)» til «Dome Glazing (stage 3)» (regelen er neste mål innen 5 min).
- Aldri bygget av noen spiller: Print Bay. Enten trengs de ikke, eller de åpnes for sent.
- **Mostly idle (0.3 clicks/s)** får aldri Pressure Dome i løpet av timen.
- **Idle (checks in every 5 min)** får aldri Pressure Dome i løpet av timen.
