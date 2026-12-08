# Balanseringssimulator – den første timen

Skriptet spiller: aktiv spiller med 3 klikk/s, svarer straks på loggen, bygger etter planen i kap. 11, forsker i rekkefølgen Glassmaking → Bulk Storage → Energy Storage → Food Preservation → Rover Navigation → Printer Mk II → Landing Guidance → Inter-Base Transport → Geothermal Drilling → Smelting → Overdrive → Tool Making → Hydroponics II → Habitat Modules → Steel Metallurgy.
Generert av `npm run sim`. Mål = tidspunkt fra «Den første timen», kap. 10.

| Milepæl | Mål | Simulert | Avvik |
|---|---|---|---|
| First Breath (10 kg O₂ made) | ~2 min | 3:15 | ✅ +1 min |
| First Solar Panel | ~3 min | 0:17 | ✅ -3 min |
| Regolith Scraper | ~3 min | 1:20 | ✅ -2 min |
| Ice Extractor | ~6 min | 2:20 | ✅ -4 min |
| O₂ Generator | ~6 min | 2:35 | ✅ -3 min |
| Hydro Box | ~10 min | 6:30 | ✅ -3 min |
| Sifter (Silica) |  | 3:22 | ✅  |
| Glass Kiln (Glass) |  | 3:53 | ✅  |
| Storage Depot |  | 8:15 | ✅  |
| Dome Foundation (stage 1) |  | 9:46 | ✅  |
| Dome Frame (stage 2) |  | 13:18 | ✅  |
| Dome Glazing (stage 3) |  | 22:37 | ✅  |
| Glassblower (200 kg Glass) |  | 14:42 | ✅  |
| First Battery Bank |  | 10:36 | ✅  |
| Kiln Insulation |  | 20:12 | ✅  |
| Five Glass Kilns |  | 11:12 | ✅  |
| Pressure Dome (phase 2) | ~15 min | 27:28 | ⚠️ +12 min |
| First colonist (Not Alone) | ~15 min | 29:18 | ⚠️ +14 min |
| Research Lab | ~3 min | 2:05 | ✅ -1 min |
| Rover Navigation researched | ~20 min | 28:57 | ⚠️ +9 min |
| Rover finds a second region | ~24 min | 32:38 | ⚠️ +9 min |
| Base Beta founded (Two Bases) | ~30 min | 34:18 | ✅ +4 min |
| Inter-Base Transport researched |  | 40:12 | ✅  |
| Solar Storm survived | ~31 min | 43:12 | ⚠️ +12 min |
| First iron (Iron Age) | ~33 min | 46:42 | ⚠️ +14 min |
| First Iron Tools | ~38 min | 53:40 | ⚠️ +16 min |
| 10 colonists (Ten Strong) | ~40 min | 41:04 | ✅ +1 min |
| First Spool Extruder |  | 6:52 | ✅  |
| Base Gamma founded | ~45 min | 40:59 | ✅ -4 min |
| First Greenhouse | ~45 min | 49:28 | ✅ +4 min |
| 20 colonists | ~60 min | 49:01 | ⚠️ -11 min |
| Steel Metallurgy started | ~60 min | 48:15 | ⚠️ -12 min |

## Etter timen

- Kolonister: 47 (topp 47), døde: 0
- Baser: 3, achievements: 18, trivsel: 64 %
- Forskning ferdig: Glassmaking, Bulk Storage, Energy Storage, Food Preservation, Rover Navigation, Printer Mk II, Landing Guidance, Inter-Base Transport, Geothermal Drilling, Smelting, Overdrive, Tool Making, Hydroponics II, Habitat Modules, Steel Metallurgy
- Sekunder med brownout: 528, laveste oksygen: 4.3 kg, klikk: 10800
- Laveste nivå etter domen (andel av lageret): oksygen 0 %, vann 8 %, mat 22 %

## Strøm per base

| Base | Brownout dag (s) | Brownout natt (s) | Snitt overskudd dag, siste 20 min |
|---|---|---|---|
| Base Alpha | 166 | 239 | 5.7 kW |
| Base Beta | 7 | 120 | 12.4 kW |
| Base Gamma | 48 | 125 | 4.8 kW |

## Basene

- Base Alpha: Escape Capsule, Solar Panel, Solar Panel, Regolith Scraper, Research Lab, Ice Extractor, O₂ Generator, Solar Panel, Sifter, Glass Kiln, Regolith Scraper, Solar Panel, Regolith Scraper, Sifter, Glass Kiln, Greenhouse, Solar Panel, Solar Panel, Storage Depot, Glass Kiln, Solar Panel, Pressure Dome, Sifter, Glass Kiln, Battery Bank II, Solar Panel, Glass Kiln, Solar Panel, Solar Panel, Bunk Pod, Solar Panel, Bunk Pod, Solar Panel, Solar Panel, Solar Panel, Battery Bank II, Battery Bank II, Battery Bank, Battery Bank, Battery Bank, Landing Pad, Battery Bank, Battery Bank, Bunk Pod, Battery Bank, Geothermal Tap, Geothermal Tap, Bunk Pod, Battery Bank, Battery Bank, Battery Bank, Bunk Pod, Battery Bank, Battery Bank, Bunk Pod, Bunk Pod, Battery Bank, Battery Bank, Bunk Pod, Bunk Pod, Bunk Pod, Solar Panel
- Base Beta: Pressure Dome, Solar Panel, Solar Panel, Solar Panel, Bunk Pod, Battery Bank, Solar Panel, Solar Panel, Ore Drill, Solar Panel, Solar Panel, Bunk Pod, Smelter, Bunk Pod, Workshop
- Base Gamma: Pressure Dome, Solar Panel, Regolith Scraper, Greenhouse, Solar Panel, Greenhouse, Bunk Pod, Ice Extractor, O₂ Generator, Solar Panel, Bunk Pod, Battery Bank, Bauxite Drill, Solar Panel, Solar Panel, Solar Panel, Solar Panel, Battery Bank, Battery Bank, Battery Bank, Aluminium Refinery, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Bunk Pod

## Hvert 5. minutt

| Min | Kolonister | O₂ kg | Vann L | Mat kg | Regolith kg | Spools | Iron kg | Trivsel |
|---|---|---|---|---|---|---|---|---|
| 5 | 0 | 117 | 98 | 48 | 121 | 3 | 0 | 65 % |
| 10 | 0 | 150 | 164 | 58 | 106 | 9 | 0 | 67 % |
| 15 | 0 | 150 | 267 | 73 | 352 | 15 | 0 | 70 % |
| 20 | 0 | 150 | 373 | 88 | 353 | 15 | 0 | 70 % |
| 25 | 0 | 150 | 478 | 103 | 499 | 20 | 0 | 70 % |
| 30 | 2 | 138 | 454 | 118 | 484 | 15 | 0 | 70 % |
| 35 | 5 | 134 | 460 | 132 | 352 | 9 | 0 | 64 % |
| 40 | 8 | 144 | 509 | 138 | 351 | 12 | 0 | 64 % |
| 45 | 13 | 117 | 427 | 134 | 130 | 0 | 0 | 44 % |
| 50 | 27 | 92 | 403 | 144 | 14 | 6 | 13 | 54 % |
| 55 | 37 | 14 | 314 | 188 | 720 | 50 | 0 | 59 % |
| 60 | 47 | 14 | 69 | 231 | 530 | 27 | 72 | 64 % |

## Flere spillere

| Spiller | Pressure Dome | First colonist | Base Beta founded | First iron | 10 colonists | 20 colonists | Steel Metallurgy started | Kolonister | Døde | Ubesvarte | Brownout |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Active (3 clicks/s, attentive) | 27:28 | 29:18 | 34:18 | 46:42 | 41:04 | 49:01 | 48:15 | 47 | 0 | 0 | 9 min |
| Casual (1 click/s, attentive) | 41:08 | 42:58 | 48:00 | 57:42 | 54:45 | never | never | 19 | 0 | 0 | 6 min |
| Mostly idle (0.3 clicks/s) | never | never | never | never | never | never | never | 0 | 0 | 0 | 2 min |
| Idle (checks in every 5 min) | never | never | never | never | never | never | never | 0 | 0 | 0 | 0 min |
| Careless (3 clicks/s, never answers or repairs) | never | never | never | never | never | never | never | 0 | 0 | 0 | 57 min |
| Active, other luck (seed 7) | 27:28 | 29:18 | 34:30 | 46:47 | 41:04 | 49:01 | 48:16 | 47 | 0 | 0 | 9 min |

Den aktive spilleren gravde 23804 kg Regolith for hånd i løpet av timen.

## Funn (automatisk)

- Aldri bygget av noen spiller: Ration Store, Print Bay, Steel Mill, Regolith Excavator, Deep Ore Drill, Bauxite Excavator, Arc Furnace, Silica Plant, Float Glass Line, Aluminium Works, Spool Works, Electrolysis Plant, Deep Ice Mine, Farm Dome, Habitat Block, Habitat Spire, Silo Complex, Ration Silo, Small Modular Reactor, Aserith Foundry, Atmosphere Processor, Aquifer Tap, Vertical Farm, Arcology Tower, Subsurface City, Fusion Reactor, Mass Driver Terminal, Skyhook Terminal, Canteen, Park, Clinic, Rec Hall, Holo Theatre, Hive Tower, Canopy Block, Crater Ring, Shell Sector. Enten trengs de ikke, eller de åpnes for sent.
- **Mostly idle (0.3 clicks/s)** får aldri Pressure Dome i løpet av timen.
- **Idle (checks in every 5 min)** får aldri Pressure Dome i løpet av timen.
- **Careless (3 clicks/s, never answers or repairs)** får aldri Pressure Dome i løpet av timen.
