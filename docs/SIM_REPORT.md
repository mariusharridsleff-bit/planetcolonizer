# Balanseringssimulator – den første timen

Skriptet spiller: aktiv spiller med 3 klikk/s, svarer straks på loggen, bygger etter planen i kap. 11, forsker i rekkefølgen Rover Navigation → Printer Mk II → Landing Guidance → Inter-Base Transport → Geothermal Drilling → Smelting → Overdrive → Tool Making → Hydroponics II → Habitat Modules → Steel Metallurgy.
Generert av `npm run sim`. Mål = tidspunkt fra «Den første timen», kap. 10.

| Milepæl | Mål | Simulert | Avvik |
|---|---|---|---|
| First Breath (10 kg O₂ made) | ~2 min | 2:27 | ✅ 0 min |
| First Solar Panel | ~3 min | 0:17 | ✅ -3 min |
| Regolith Scraper | ~3 min | 0:55 | ✅ -2 min |
| Ice Extractor | ~6 min | 1:31 | ✅ -4 min |
| O₂ Generator | ~6 min | 1:46 | ✅ -4 min |
| Hydro Box | ~10 min | 5:24 | ✅ -5 min |
| Sifter (Silica) |  | 2:06 | ✅  |
| Glass Kiln (Glass) |  | 3:05 | ✅  |
| Storage Depot |  | 6:06 | ✅  |
| Dome Foundation (stage 1) |  | 8:44 | ✅  |
| Dome Frame (stage 2) |  | 12:00 | ✅  |
| Dome Glazing (stage 3) |  | 22:07 | ✅  |
| Glassblower (200 kg Glass) |  | 14:18 | ✅  |
| First Battery Bank |  | 12:15 | ✅  |
| Kiln Insulation |  | 19:21 | ✅  |
| Five Glass Kilns |  | 12:45 | ✅  |
| Pressure Dome (phase 2) | ~15 min | 27:09 | ⚠️ +12 min |
| First colonist (Not Alone) | ~15 min | 28:59 | ⚠️ +14 min |
| Research Lab | ~17 min | 27:39 | ⚠️ +11 min |
| Rover Navigation researched | ~20 min | 29:13 | ⚠️ +9 min |
| Rover finds a second region | ~24 min | 32:54 | ⚠️ +9 min |
| Base Beta founded (Two Bases) | ~30 min | 33:56 | ✅ +4 min |
| Inter-Base Transport researched |  | 40:10 | ✅  |
| Solar Storm survived | ~31 min | 42:54 | ⚠️ +12 min |
| First iron (Iron Age) | ~33 min | 45:34 | ⚠️ +13 min |
| First Iron Tools | ~38 min | 53:32 | ⚠️ +16 min |
| 10 colonists (Ten Strong) | ~40 min | 41:03 | ✅ +1 min |
| First Spool Extruder |  | 6:24 | ✅  |
| Base Gamma founded | ~45 min | 40:01 | ✅ -5 min |
| First Greenhouse | ~45 min | 48:34 | ✅ +4 min |
| 20 colonists | ~60 min | 48:42 | ⚠️ -11 min |
| Steel Metallurgy started | ~60 min | 48:16 | ⚠️ -12 min |

## Etter timen

- Kolonister: 47 (topp 47), døde: 0
- Baser: 3, achievements: 8, trivsel: 40 %
- Forskning ferdig: Rover Navigation, Printer Mk II, Landing Guidance, Inter-Base Transport, Geothermal Drilling, Smelting, Overdrive, Tool Making, Hydroponics II, Habitat Modules, Steel Metallurgy
- Sekunder med brownout: 479, laveste oksygen: 11.7 kg, klikk: 10800
- Laveste nivå etter domen (andel av lageret): oksygen 1 %, vann 2 %, mat 23 %

## Strøm per base

| Base | Brownout dag (s) | Brownout natt (s) | Snitt overskudd dag, siste 20 min |
|---|---|---|---|
| Base Alpha | 51 | 260 | 5.3 kW |
| Base Beta | 54 | 240 | 8.8 kW |
| Base Gamma | 62 | 188 | 3.6 kW |

## Basene

- Base Alpha: Escape Capsule, Solar Panel, Regolith Scraper, Solar Panel, Ice Extractor, O₂ Generator, Sifter, Solar Panel, Glass Kiln, Regolith Scraper, Solar Panel, Regolith Scraper, Sifter, Glass Kiln, Greenhouse, Solar Panel, Storage Depot, Glass Kiln, Solar Panel, Pressure Dome, Sifter, Glass Kiln, Battery Bank II, Solar Panel, Glass Kiln, Solar Panel, Solar Panel, Bunk Pod, Research Lab, Bunk Pod, Solar Panel, Solar Panel, Solar Panel, Solar Panel, Solar Panel, Battery Bank II, Battery Bank II, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Bunk Pod, Battery Bank, Battery Bank, Landing Pad, Geothermal Tap, Geothermal Tap, Bunk Pod, Battery Bank, Battery Bank, Battery Bank, Bunk Pod, Bunk Pod, Battery Bank, Bunk Pod, Bunk Pod, Battery Bank, Battery Bank, Bunk Pod, Bunk Pod
- Base Beta: Pressure Dome, Solar Panel, Solar Panel, Bunk Pod, Ore Drill, Solar Panel, Solar Panel, Solar Panel, Solar Panel, Battery Bank, Smelter, Bunk Pod, Workshop, Bunk Pod
- Base Gamma: Pressure Dome, Solar Panel, Regolith Scraper, Greenhouse, Bunk Pod, Solar Panel, Solar Panel, Solar Panel, Solar Panel, Solar Panel, Bauxite Drill, Battery Bank, Aluminium Refinery, Greenhouse, Ice Extractor, O₂ Generator, Bunk Pod, Solar Panel, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Battery Bank

## Hvert 5. minutt

| Min | Kolonister | O₂ kg | Vann L | Mat kg | Regolith kg | Spools | Iron kg | Trivsel |
|---|---|---|---|---|---|---|---|---|
| 5 | 0 | 128 | 109 | 48 | 139 | 1 | 0 | 60 % |
| 10 | 0 | 150 | 173 | 61 | 351 | 13 | 0 | 55 % |
| 15 | 0 | 150 | 271 | 75 | 349 | 15 | 0 | 55 % |
| 20 | 0 | 150 | 370 | 89 | 131 | 6 | 0 | 60 % |
| 25 | 0 | 150 | 471 | 103 | 483 | 30 | 0 | 65 % |
| 30 | 2 | 139 | 455 | 118 | 475 | 17 | 0 | 71 % |
| 35 | 5 | 135 | 454 | 131 | 428 | 20 | 0 | 68 % |
| 40 | 8 | 145 | 499 | 136 | 376 | 17 | 0 | 65 % |
| 45 | 14 | 110 | 470 | 137 | 596 | 2 | 0 | 30 % |
| 50 | 27 | 38 | 434 | 143 | 37 | 2 | 21 | 36 % |
| 55 | 37 | 14 | 246 | 177 | 752 | 54 | 0 | 39 % |
| 60 | 47 | 14 | 23 | 190 | 625 | 49 | 58 | 40 % |

## Flere spillere

| Spiller | Pressure Dome | First colonist | Base Beta founded | First iron | 10 colonists | 20 colonists | Steel Metallurgy started | Kolonister | Døde | Ubesvarte | Brownout |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Active (3 clicks/s, attentive) | 27:09 | 28:59 | 33:56 | 45:34 | 41:03 | 48:42 | 48:16 | 47 | 0 | 0 | 8 min |
| Casual (1 click/s, attentive) | 41:03 | 42:53 | 48:12 | never | 55:13 | never | never | 17 | 0 | 0 | 7 min |
| Mostly idle (0.3 clicks/s) | never | never | never | never | never | never | never | 0 | 0 | 0 | 1 min |
| Idle (checks in every 5 min) | never | never | never | never | never | never | never | 0 | 0 | 0 | 0 min |
| Careless (3 clicks/s, never answers or repairs) | 27:13 | 29:03 | 34:10 | 41:19 | 40:49 | 48:46 | 47:02 | 48 | 0 | 9 | 10 min |
| Active, other luck (seed 7) | 27:09 | 28:59 | 34:24 | 45:45 | 41:03 | 48:42 | 48:12 | 47 | 0 | 0 | 8 min |

Den aktive spilleren gravde 23811 kg Regolith for hånd i løpet av timen.

## Funn (automatisk)

- Lang pause: 6 min fra «Base Beta founded (Two Bases)» til «Base Gamma founded» (regelen er neste mål innen 5 min).
- Aldri bygget av noen spiller: Print Bay, Steel Mill, Regolith Excavator, Deep Ore Drill, Bauxite Excavator, Arc Furnace, Silica Plant, Float Glass Line, Aluminium Works, Spool Works, Electrolysis Plant, Deep Ice Mine, Farm Dome, Habitat Block, Silo Complex, Small Modular Reactor, Aserith Foundry, Atmosphere Processor, Aquifer Tap, Vertical Farm, Arcology Tower, Fusion Reactor, Skyhook Terminal, Hive Tower, Canopy Block, Crater Ring, Shell Sector. Enten trengs de ikke, eller de åpnes for sent.
- **Mostly idle (0.3 clicks/s)** får aldri Pressure Dome i løpet av timen.
- **Idle (checks in every 5 min)** får aldri Pressure Dome i løpet av timen.
