# Balanseringssimulator – den første timen

Skriptet spiller: aktiv spiller med 3 klikk/s, svarer straks på loggen, bygger etter planen i kap. 11, forsker i rekkefølgen Glassmaking → Bulk Storage → Energy Storage → Food Preservation → Rover Navigation → Printer Mk II → Landing Guidance → Inter-Base Transport → Geothermal Drilling → Smelting → Overdrive → Tool Making → Hydroponics II → Habitat Modules → Steel Metallurgy.
Generert av `npm run sim`. Mål = tidspunkt fra «Den første timen», kap. 10.

| Milepæl | Mål | Simulert | Avvik |
|---|---|---|---|
| First Breath (10 kg O₂ made) | ~2 min | 3:17 | ✅ +1 min |
| First Solar Panel | ~3 min | 0:17 | ✅ -3 min |
| Regolith Scraper | ~3 min | 1:20 | ✅ -2 min |
| Ice Extractor | ~6 min | 2:21 | ✅ -4 min |
| O₂ Generator | ~6 min | 2:36 | ✅ -3 min |
| Hydro Box | ~10 min | 6:32 | ✅ -3 min |
| Sifter (Silica) |  | 3:20 | ✅  |
| Glass Kiln (Glass) |  | 3:53 | ✅  |
| Storage Depot |  | 8:32 | ✅  |
| Dome Foundation (stage 1) |  | 9:46 | ✅  |
| Dome Frame (stage 2) |  | 13:32 | ✅  |
| Dome Glazing (stage 3) |  | 23:05 | ✅  |
| Glassblower (200 kg Glass) |  | 15:02 | ✅  |
| First Battery Bank |  | 10:36 | ✅  |
| Kiln Insulation |  | 20:10 | ✅  |
| Five Glass Kilns |  | 11:15 | ✅  |
| Pressure Dome (phase 2) | ~15 min | 28:04 | ⚠️ +13 min |
| First colonist (Not Alone) | ~15 min | 29:54 | ⚠️ +15 min |
| Research Lab | ~3 min | 2:06 | ✅ -1 min |
| Rover Navigation researched | ~20 min | 29:37 | ⚠️ +10 min |
| Rover finds a second region | ~24 min | 33:18 | ⚠️ +9 min |
| Base Beta founded (Two Bases) | ~30 min | 33:18 | ✅ +3 min |
| Inter-Base Transport researched |  | 40:52 | ✅  |
| Solar Storm survived | ~31 min | 43:49 | ⚠️ +13 min |
| First iron (Iron Age) | ~33 min | 47:03 | ⚠️ +14 min |
| First Iron Tools | ~38 min | 54:10 | ⚠️ +16 min |
| 10 colonists (Ten Strong) | ~40 min | 41:41 | ✅ +2 min |
| First Spool Extruder |  | 6:54 | ✅  |
| Base Gamma founded | ~45 min | 40:53 | ✅ -4 min |
| First Greenhouse | ~45 min | 49:50 | ✅ +5 min |
| 20 colonists | ~60 min | 49:37 | ⚠️ -10 min |
| Steel Metallurgy started | ~60 min | 49:31 | ⚠️ -10 min |

## Etter timen

- Kolonister: 47 (topp 47), døde: 0
- Baser: 3, achievements: 8, trivsel: 59 %
- Forskning ferdig: Glassmaking, Bulk Storage, Energy Storage, Food Preservation, Rover Navigation, Printer Mk II, Landing Guidance, Inter-Base Transport, Geothermal Drilling, Smelting, Overdrive, Tool Making, Hydroponics II, Habitat Modules, Steel Metallurgy
- Sekunder med brownout: 548, laveste oksygen: 11.7 kg, klikk: 10800
- Laveste nivå etter domen (andel av lageret): oksygen 1 %, vann 9 %, mat 22 %

## Strøm per base

| Base | Brownout dag (s) | Brownout natt (s) | Snitt overskudd dag, siste 20 min |
|---|---|---|---|
| Base Alpha | 181 | 317 | 4.2 kW |
| Base Beta | 0 | 46 | 11.8 kW |
| Base Gamma | 55 | 141 | 4.5 kW |

## Basene

- Base Alpha: Escape Capsule, Solar Panel, Solar Panel, Regolith Scraper, Research Lab, Ice Extractor, O₂ Generator, Solar Panel, Sifter, Glass Kiln, Regolith Scraper, Solar Panel, Regolith Scraper, Sifter, Glass Kiln, Greenhouse, Solar Panel, Solar Panel, Storage Depot, Glass Kiln, Solar Panel, Pressure Dome, Sifter, Glass Kiln, Battery Bank II, Solar Panel, Glass Kiln, Solar Panel, Solar Panel, Bunk Pod, Bunk Pod, Solar Panel, Solar Panel, Solar Panel, Battery Bank II, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Landing Pad, Battery Bank, Battery Bank, Bunk Pod, Bunk Pod, Geothermal Tap, Geothermal Tap, Battery Bank, Battery Bank, Battery Bank, Bunk Pod, Battery Bank, Bunk Pod, Bunk Pod, Battery Bank, Battery Bank, Solar Panel, Bunk Pod, Bunk Pod, Bunk Pod
- Base Beta: Pressure Dome, Battery Bank, Solar Panel, Solar Panel, Solar Panel, Bunk Pod, Solar Panel, Solar Panel, Ore Drill, Solar Panel, Solar Panel, Smelter, Bunk Pod, Bunk Pod, Workshop, Bunk Pod
- Base Gamma: Pressure Dome, Solar Panel, Regolith Scraper, Greenhouse, Solar Panel, Greenhouse, Bunk Pod, Ice Extractor, O₂ Generator, Solar Panel, Bunk Pod, Battery Bank, Solar Panel, Solar Panel, Solar Panel, Solar Panel, Bauxite Drill, Battery Bank, Battery Bank, Battery Bank, Aluminium Refinery, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Bunk Pod

## Hvert 5. minutt

| Min | Kolonister | O₂ kg | Vann L | Mat kg | Regolith kg | Spools | Iron kg | Trivsel |
|---|---|---|---|---|---|---|---|---|
| 5 | 0 | 116 | 96 | 48 | 113 | 3 | 0 | 60 % |
| 10 | 0 | 150 | 156 | 57 | 109 | 9 | 0 | 58 % |
| 15 | 0 | 150 | 255 | 71 | 349 | 17 | 0 | 58 % |
| 20 | 0 | 150 | 355 | 85 | 350 | 17 | 0 | 63 % |
| 25 | 0 | 150 | 456 | 100 | 494 | 24 | 0 | 68 % |
| 30 | 1 | 130 | 446 | 115 | 477 | 37 | 0 | 74 % |
| 35 | 5 | 133 | 445 | 129 | 371 | 14 | 0 | 71 % |
| 40 | 8 | 136 | 487 | 134 | 371 | 8 | 0 | 73 % |
| 45 | 13 | 127 | 410 | 140 | 135 | 2 | 0 | 49 % |
| 50 | 26 | 122 | 399 | 145 | 750 | 49 | 7 | 55 % |
| 55 | 37 | 26 | 315 | 180 | 733 | 48 | 0 | 58 % |
| 60 | 47 | 13 | 85 | 207 | 387 | 11 | 58 | 59 % |

## Flere spillere

| Spiller | Pressure Dome | First colonist | Base Beta founded | First iron | 10 colonists | 20 colonists | Steel Metallurgy started | Kolonister | Døde | Ubesvarte | Brownout |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Active (3 clicks/s, attentive) | 28:04 | 29:54 | 33:18 | 47:03 | 41:41 | 49:37 | 49:31 | 47 | 0 | 0 | 9 min |
| Casual (1 click/s, attentive) | 43:01 | 44:51 | 49:57 | never | 57:11 | never | never | 13 | 0 | 0 | 6 min |
| Mostly idle (0.3 clicks/s) | never | never | never | never | never | never | never | 0 | 0 | 0 | 2 min |
| Idle (checks in every 5 min) | never | never | never | never | never | never | never | 0 | 0 | 0 | 0 min |
| Careless (3 clicks/s, never answers or repairs) | never | never | never | never | never | never | never | 0 | 0 | 0 | 57 min |
| Active, other luck (seed 7) | 28:04 | 29:54 | 33:18 | 47:15 | 41:41 | 49:37 | 49:36 | 47 | 0 | 0 | 9 min |

Den aktive spilleren gravde 23786 kg Regolith for hånd i løpet av timen.

## Funn (automatisk)

- Lang pause: 8 min fra «Base Beta founded (Two Bases)» til «Inter-Base Transport researched» (regelen er neste mål innen 5 min).
- Aldri bygget av noen spiller: Ration Store, Print Bay, Steel Mill, Regolith Excavator, Deep Ore Drill, Bauxite Excavator, Arc Furnace, Silica Plant, Float Glass Line, Aluminium Works, Spool Works, Electrolysis Plant, Deep Ice Mine, Farm Dome, Habitat Block, Habitat Spire, Silo Complex, Small Modular Reactor, Aserith Foundry, Atmosphere Processor, Aquifer Tap, Vertical Farm, Arcology Tower, Subsurface City, Fusion Reactor, Mass Driver Terminal, Skyhook Terminal, Hive Tower, Canopy Block, Crater Ring, Shell Sector. Enten trengs de ikke, eller de åpnes for sent.
- **Mostly idle (0.3 clicks/s)** får aldri Pressure Dome i løpet av timen.
- **Idle (checks in every 5 min)** får aldri Pressure Dome i løpet av timen.
- **Careless (3 clicks/s, never answers or repairs)** får aldri Pressure Dome i løpet av timen.
