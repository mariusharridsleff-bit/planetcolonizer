# Balanseringssimulator – den første timen

Skriptet spiller: aktiv spiller med 3 klikk/s, svarer straks på loggen, bygger etter planen i kap. 11, forsker i rekkefølgen Rover Navigation → Inter-Base Transport → Smelting → Overdrive → Tool Making → Hydroponics II → Habitat Modules → Steel Metallurgy.
Generert av `npm run sim`. Mål = tidspunkt fra «Den første timen», kap. 10.

| Milepæl | Mål | Simulert | Avvik |
|---|---|---|---|
| First Breath (10 kg O₂ made) | ~2 min | 5:01 | ✅ +3 min |
| First Solar Panel | ~3 min | 0:17 | ✅ -3 min |
| Regolith Scraper | ~3 min | 3:27 | ✅ 0 min |
| Ice Extractor | ~6 min | 3:53 | ✅ -2 min |
| O₂ Generator | ~6 min | 4:08 | ✅ -2 min |
| Hydro Box | ~10 min | 4:48 | ✅ -5 min |
| Pressure Dome (phase 2) | ~15 min | 10:43 | ✅ -4 min |
| First colonist (Not Alone) | ~15 min | 12:23 | ✅ -3 min |
| Research Lab | ~17 min | 11:13 | ⚠️ -6 min |
| Rover Navigation researched | ~20 min | 13:30 | ⚠️ -6 min |
| Rover finds a second region | ~24 min | 15:00 | ⚠️ -9 min |
| Base Beta founded (Two Bases) | ~30 min | 15:04 | ⚠️ -15 min |
| Inter-Base Transport researched |  | 17:16 | ✅  |
| Solar Storm survived | ~31 min | 30:45 | ✅ 0 min |
| First iron (Iron Age) | ~33 min | 19:24 | ⚠️ -14 min |
| First Iron Tools | ~38 min | 37:56 | ✅ 0 min |
| 10 colonists (Ten Strong) | ~40 min | 19:53 | ⚠️ -20 min |
| First Spool Extruder |  | 4:37 | ✅  |
| Base Gamma founded | ~45 min | 17:16 | ⚠️ -28 min |
| First Greenhouse | ~45 min | 24:55 | ⚠️ -20 min |
| 20 colonists | ~60 min | 55:53 | ✅ -4 min |
| Steel Metallurgy started | ~60 min | 29:10 | ⚠️ -31 min |

## Etter timen

- Kolonister: 20 (topp 20), døde: 0
- Baser: 3, achievements: 7, trivsel: 24 %
- Forskning ferdig: Rover Navigation, Inter-Base Transport, Smelting, Overdrive, Tool Making, Hydroponics II, Habitat Modules, Steel Metallurgy
- Sekunder med brownout: 769, laveste oksygen: 25.0 kg, klikk: 10800

## Strøm per base

| Base | Brownout dag (s) | Brownout natt (s) | Snitt overskudd dag, siste 20 min |
|---|---|---|---|
| Base Alpha | 63 | 310 | 2.5 kW |
| Base Beta | 45 | 570 | 6.8 kW |
| Base Gamma | 36 | 176 | 4.5 kW |

## Basene

- Base Alpha: Escape Capsule, Solar Panel, Regolith Scraper, Solar Panel, Ice Extractor, O₂ Generator, Regolith Scraper, Solar Panel, Greenhouse, Pressure Dome, Bunk Pod, Research Lab, Battery Bank II, Solar Panel, Bunk Pod
- Base Beta: Pressure Dome, Solar Panel, Solar Panel, Ore Drill, Smelter, Solar Panel, Bunk Pod, Workshop, Battery Bank II, Solar Panel, Solar Panel
- Base Gamma: Pressure Dome, Solar Panel, Regolith Scraper, Greenhouse, Solar Panel, Greenhouse, Bunk Pod, Ice Extractor, O₂ Generator, Solar Panel, Bunk Pod, Battery Bank II, Solar Panel, Solar Panel

## Hvert 5. minutt

| Min | Kolonister | O₂ kg | Vann L | Mat kg | Regolith kg | Spools | Iron kg | Trivsel |
|---|---|---|---|---|---|---|---|---|
| 5 | 0 | 34 | 30 | 14 | 18 | 3 | 0 | 70 % |
| 10 | 0 | 85 | 49 | 19 | 1000 | 20 | 0 | 75 % |
| 15 | 4 | 103 | 33 | 23 | 1000 | 20 | 0 | 72 % |
| 20 | 10 | 82 | 35 | 22 | 1255 | 4 | 5 | 56 % |
| 25 | 12 | 93 | 30 | 20 | 3000 | 50 | 9 | 57 % |
| 30 | 14 | 97 | 30 | 49 | 3000 | 60 | 13 | 49 % |
| 35 | 16 | 86 | 30 | 74 | 3000 | 60 | 11 | 36 % |
| 40 | 16 | 90 | 30 | 114 | 3000 | 60 | 0 | 39 % |
| 45 | 16 | 106 | 30 | 158 | 3000 | 60 | 0 | 36 % |
| 50 | 18 | 134 | 30 | 209 | 3000 | 60 | 0 | 33 % |
| 55 | 18 | 150 | 35 | 260 | 3000 | 60 | 1 | 30 % |
| 60 | 20 | 150 | 52 | 300 | 3000 | 60 | 1 | 24 % |
