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
| Inter-Base Transport researched |  | 42:01 | ✅  |
| Solar Storm survived | ~31 min | 44:47 | ⚠️ +14 min |
| First iron (Iron Age) | ~33 min | 48:30 | ⚠️ +15 min |
| First Iron Tools | ~38 min | 55:44 | ⚠️ +18 min |
| 10 colonists (Ten Strong) | ~40 min | 42:56 | ✅ +3 min |
| First Spool Extruder |  | 5:52 | ✅  |
| Base Gamma founded | ~45 min | 41:51 | ✅ -3 min |
| First Greenhouse | ~45 min | 51:20 | ⚠️ +6 min |
| 20 colonists | ~60 min | 50:36 | ⚠️ -9 min |
| Steel Metallurgy started | ~60 min | 50:13 | ⚠️ -10 min |

## Etter timen

- Kolonister: 48 (topp 48), døde: 0
- Baser: 3, achievements: 8, trivsel: 45 %
- Forskning ferdig: Rover Navigation, Printer Mk II, Landing Guidance, Inter-Base Transport, Geothermal Drilling, Smelting, Overdrive, Tool Making, Hydroponics II, Habitat Modules, Steel Metallurgy
- Sekunder med brownout: 478, laveste oksygen: 11.7 kg, klikk: 10800
- Laveste nivå etter domen (andel av lageret): oksygen 1 %, vann 1 %, mat 16 %

## Strøm per base

| Base | Brownout dag (s) | Brownout natt (s) | Snitt overskudd dag, siste 20 min |
|---|---|---|---|
| Base Alpha | 59 | 289 | 4.8 kW |
| Base Beta | 52 | 240 | 6.7 kW |
| Base Gamma | 52 | 198 | 3.0 kW |

## Basene

- Base Alpha: Escape Capsule, Solar Panel, Regolith Scraper, Solar Panel, Ice Extractor, O₂ Generator, Sifter, Glass Kiln, Regolith Scraper, Solar Panel, Regolith Scraper, Sifter, Solar Panel, Glass Kiln, Greenhouse, Solar Panel, Storage Depot, Glass Kiln, Pressure Dome, Sifter, Solar Panel, Glass Kiln, Battery Bank II, Glass Kiln, Solar Panel, Solar Panel, Bunk Pod, Research Lab, Solar Panel, Bunk Pod, Solar Panel, Solar Panel, Solar Panel, Solar Panel, Battery Bank II, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Battery Bank, Bunk Pod, Battery Bank, Landing Pad, Geothermal Tap, Bunk Pod, Geothermal Tap, Bunk Pod, Battery Bank, Battery Bank, Battery Bank, Bunk Pod, Bunk Pod, Battery Bank, Bunk Pod, Bunk Pod
- Base Beta: Pressure Dome, Solar Panel, Solar Panel, Bunk Pod, Ore Drill, Solar Panel, Solar Panel, Solar Panel, Battery Bank, Battery Bank, Battery Bank, Bunk Pod, Smelter, Bunk Pod, Workshop, Bunk Pod
- Base Gamma: Pressure Dome, Solar Panel, Regolith Scraper, Greenhouse, Bunk Pod, Bauxite Drill, Solar Panel, Solar Panel, Solar Panel, Battery Bank, Battery Bank, Aluminium Refinery, Greenhouse, Ice Extractor, O₂ Generator, Bunk Pod, Solar Panel, Solar Panel, Battery Bank, Battery Bank, Battery Bank, Battery Bank

## Hvert 5. minutt

| Min | Kolonister | O₂ kg | Vann L | Mat kg | Regolith kg | Spools | Iron kg | Trivsel |
|---|---|---|---|---|---|---|---|---|
| 5 | 0 | 117 | 80 | 48 | 49 | 0 | 0 | 60 % |
| 10 | 0 | 150 | 94 | 57 | 66 | 13 | 0 | 59 % |
| 15 | 0 | 150 | 164 | 67 | 350 | 15 | 0 | 59 % |
| 20 | 0 | 150 | 234 | 78 | 350 | 15 | 0 | 64 % |
| 25 | 0 | 150 | 306 | 89 | 205 | 6 | 0 | 69 % |
| 30 | 0 | 113 | 285 | 99 | 192 | 5 | 0 | 75 % |
| 35 | 3 | 124 | 299 | 110 | 132 | 2 | 0 | 77 % |
| 40 | 8 | 136 | 254 | 117 | 189 | 12 | 0 | 74 % |
| 45 | 13 | 94 | 171 | 114 | 45 | 7 | 0 | 55 % |
| 50 | 19 | 23 | 53 | 97 | 431 | 14 | 12 | 43 % |
| 55 | 35 | 14 | 25 | 103 | 532 | 30 | 23 | 44 % |
| 60 | 48 | 14 | 24 | 107 | 87 | 6 | 32 | 45 % |

## Flere spillere

| Spiller | Pressure Dome | First colonist | Base Beta founded | First iron | 10 colonists | 20 colonists | Steel Metallurgy started | Kolonister | Døde | Ubesvarte | Brownout |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Active (3 clicks/s, attentive) | 29:02 | 30:52 | 36:25 | 48:30 | 42:56 | 50:36 | 50:13 | 48 | 0 | 0 | 8 min |
| Casual (1 click/s, attentive) | 47:40 | 49:30 | 56:35 | never | never | never | never | 8 | 0 | 0 | 5 min |
| Mostly idle (0.3 clicks/s) | never | never | never | never | never | never | never | 0 | 0 | 0 | 1 min |
| Idle (checks in every 5 min) | never | never | never | never | never | never | never | 0 | 0 | 0 | 0 min |
| Careless (3 clicks/s, never answers or repairs) | 29:32 | 31:22 | 36:47 | 44:15 | 43:09 | 51:06 | 49:44 | 46 | 0 | 7 | 8 min |
| Active, other luck (seed 7) | 29:02 | 30:52 | 36:41 | 48:24 | 42:58 | 50:36 | 50:13 | 51 | 0 | 0 | 8 min |

Den aktive spilleren gravde 23589 kg Regolith for hånd i løpet av timen.

## Funn (automatisk)

- Lang pause: 6 min fra «Glassblower (200 kg Glass)» til «Dome Glazing (stage 3)» (regelen er neste mål innen 5 min).
- Aldri bygget av noen spiller: Print Bay, Steel Mill, Regolith Excavator, Deep Ore Drill, Bauxite Excavator, Arc Furnace, Silica Plant, Float Glass Line, Aluminium Works, Spool Works, Electrolysis Plant, Deep Ice Mine, Farm Dome, Habitat Block, Silo Complex, Small Modular Reactor, Aserith Foundry, Atmosphere Processor, Aquifer Tap, Vertical Farm, Arcology Tower, Fusion Reactor, Skyhook Terminal, Hive Tower, Canopy Block, Crater Ring, Shell Sector. Enten trengs de ikke, eller de åpnes for sent.
- **Mostly idle (0.3 clicks/s)** får aldri Pressure Dome i løpet av timen.
- **Idle (checks in every 5 min)** får aldri Pressure Dome i løpet av timen.
