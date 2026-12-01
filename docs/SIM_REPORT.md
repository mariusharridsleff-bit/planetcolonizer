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
| Base Beta founded (Two Bases) | ~30 min | 33:31 | ✅ +4 min |
| Inter-Base Transport researched |  | 36:02 | ✅  |
| Solar Storm survived | ~31 min | 44:47 | ⚠️ +14 min |
| First iron (Iron Age) | ~33 min | 38:32 | ⚠️ +6 min |
| First Iron Tools | ~38 min | 56:53 | ⚠️ +19 min |
| 10 colonists (Ten Strong) | ~40 min | 39:32 | ✅ 0 min |
| First Spool Extruder |  | 5:52 | ✅  |
| Base Gamma founded | ~45 min | 35:20 | ⚠️ -10 min |
| First Greenhouse | ~45 min | 44:15 | ✅ -1 min |
| 20 colonists | ~60 min | never | ❌  |
| Steel Metallurgy started | ~60 min | 48:19 | ⚠️ -12 min |

## Etter timen

- Kolonister: 13 (topp 13), døde: 0
- Baser: 3, achievements: 8, trivsel: 45 %
- Forskning ferdig: Rover Navigation, Printer Mk II, Inter-Base Transport, Geothermal Drilling, Smelting, Overdrive, Tool Making, Hydroponics II, Habitat Modules, Steel Metallurgy
- Sekunder med brownout: 677, laveste oksygen: 48.0 kg, klikk: 10800
- Laveste nivå etter domen (andel av lageret): oksygen 5 %, vann 1 %, mat 4 %

## Strøm per base

| Base | Brownout dag (s) | Brownout natt (s) | Snitt overskudd dag, siste 20 min |
|---|---|---|---|
| Base Alpha | 44 | 168 | 19.7 kW |
| Base Beta | 45 | 571 | 15.3 kW |
| Base Gamma | 17 | 186 | 9.7 kW |

## Basene

- Base Alpha: Escape Capsule, Solar Panel, Regolith Scraper, Solar Panel, Ice Extractor, O₂ Generator, Sifter, Glass Kiln, Regolith Scraper, Solar Panel, Regolith Scraper, Sifter, Solar Panel, Glass Kiln, Greenhouse, Solar Panel, Storage Depot, Glass Kiln, Pressure Dome, Sifter, Solar Panel, Glass Kiln, Battery Bank II, Glass Kiln, Solar Panel, Solar Panel, Bunk Pod, Solar Panel, Research Lab, Bunk Pod, Solar Panel, Solar Panel, Solar Panel, Solar Panel, Geothermal Tap, Geothermal Tap, Solar Panel, Solar Panel, Solar Panel, Solar Panel
- Base Beta: Pressure Dome, Solar Panel, Solar Panel, Ore Drill, Smelter, Solar Panel, Bunk Pod, Solar Panel, Solar Panel, Solar Panel, Solar Panel, Solar Panel, Workshop, Battery Bank II
- Base Gamma: Pressure Dome, Solar Panel, Regolith Scraper, Greenhouse, Bauxite Drill, Aluminium Refinery, Solar Panel, Greenhouse, Bunk Pod, Ice Extractor, O₂ Generator, Solar Panel, Bunk Pod, Battery Bank II, Solar Panel, Solar Panel, Solar Panel, Solar Panel, Solar Panel

## Hvert 5. minutt

| Min | Kolonister | O₂ kg | Vann L | Mat kg | Regolith kg | Spools | Iron kg | Trivsel |
|---|---|---|---|---|---|---|---|---|
| 5 | 0 | 117 | 80 | 48 | 49 | 0 | 0 | 60 % |
| 10 | 0 | 150 | 94 | 51 | 66 | 13 | 0 | 59 % |
| 15 | 0 | 150 | 164 | 55 | 350 | 15 | 0 | 59 % |
| 20 | 0 | 150 | 234 | 60 | 350 | 15 | 0 | 64 % |
| 25 | 0 | 150 | 306 | 64 | 205 | 6 | 0 | 69 % |
| 30 | 0 | 113 | 265 | 53 | 192 | 5 | 0 | 75 % |
| 35 | 8 | 106 | 177 | 37 | 430 | 17 | 0 | 79 % |
| 40 | 11 | 92 | 93 | 30 | 90 | 3 | 4 | 60 % |
| 45 | 13 | 93 | 35 | 24 | 127 | 4 | 10 | 53 % |
| 50 | 13 | 55 | 26 | 37 | 749 | 54 | 14 | 45 % |
| 55 | 13 | 48 | 25 | 67 | 748 | 92 | 17 | 42 % |
| 60 | 13 | 51 | 27 | 105 | 752 | 118 | 0 | 45 % |

## Flere spillere

| Spiller | Pressure Dome | First colonist | Base Beta founded | First iron | 10 colonists | 20 colonists | Steel Metallurgy started | Kolonister | Døde | Ubesvarte | Brownout |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Active (3 clicks/s, attentive) | 29:02 | 30:37 | 33:31 | 38:32 | 39:32 | never | 48:19 | 13 | 0 | 0 | 11 min |
| Casual (1 click/s, attentive) | 47:40 | 49:15 | 53:42 | never | never | never | never | 8 | 0 | 0 | 4 min |
| Mostly idle (0.3 clicks/s) | never | never | never | never | never | never | never | 0 | 0 | 0 | 1 min |
| Idle (checks in every 5 min) | never | never | never | never | never | never | never | 0 | 0 | 0 | 0 min |
| Careless (3 clicks/s, never answers or repairs) | 29:32 | 31:12 | 33:52 | 39:23 | never | never | 47:33 | 8 | 0 | 3 | 8 min |
| Active, other luck (seed 7) | 29:02 | 30:37 | 33:31 | 38:32 | 39:32 | never | 48:15 | 13 | 0 | 0 | 11 min |

Den aktive spilleren gravde 22890 kg Regolith for hånd i løpet av timen.

## Funn (automatisk)

- Lang pause: 6 min fra «Glassblower (200 kg Glass)» til «Dome Glazing (stage 3)» (regelen er neste mål innen 5 min).
- Lang pause: 9 min fra «Steel Metallurgy started» til «First Iron Tools» (regelen er neste mål innen 5 min).
- Aldri bygget av noen spiller: Print Bay. Enten trengs de ikke, eller de åpnes for sent.
- **Mostly idle (0.3 clicks/s)** får aldri Pressure Dome i løpet av timen.
- **Idle (checks in every 5 min)** får aldri Pressure Dome i løpet av timen.
