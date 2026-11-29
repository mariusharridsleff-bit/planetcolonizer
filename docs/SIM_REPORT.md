# Balanseringssimulator – den første timen

Skriptet spiller: aktiv spiller med 3 klikk/s, svarer straks på loggen, bygger etter planen i kap. 11, forsker i rekkefølgen Rover Navigation → Smelting → Overdrive → Tool Making → Hydroponics II → Habitat Modules → Steel Metallurgy.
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
| Rover Navigation researched | ~20 min | 13:25 | ⚠️ -7 min |
| Rover finds a second region | ~24 min | 14:55 | ⚠️ -9 min |
| Base Beta founded (Two Bases) | ~30 min | 14:57 | ⚠️ -15 min |
| Solar Storm survived | ~31 min | 30:45 | ✅ 0 min |
| First iron (Iron Age) | ~33 min | 20:14 | ⚠️ -13 min |
| First Iron Tools | ~38 min | 36:18 | ✅ -2 min |
| 10 colonists (Ten Strong) | ~40 min | 19:53 | ⚠️ -20 min |
| First Spool Extruder |  | 4:37 | ✅  |
| Base Gamma founded | ~45 min | 17:14 | ⚠️ -28 min |
| First Greenhouse | ~45 min | 25:03 | ⚠️ -20 min |
| 20 colonists | ~60 min | never | ❌  |
| Steel Metallurgy started | ~60 min | 26:19 | ⚠️ -34 min |

## Etter timen

- Kolonister: 19 (topp 19), døde: 0
- Baser: 3, achievements: 7, trivsel: 41 %
- Forskning ferdig: Rover Navigation, Smelting, Overdrive, Tool Making, Hydroponics II, Habitat Modules, Steel Metallurgy
- Sekunder med brownout: 1867, laveste oksygen: 25.0 kg, klikk: 10800

## Basene

- Base Alpha: Escape Capsule, Solar Panel, Regolith Scraper, Solar Panel, Ice Extractor, O₂ Generator, Regolith Scraper, Solar Panel, Hydro Box, Pressure Dome, Bunk Pod, Research Lab, Battery Bank, Solar Panel, Bunk Pod
- Base Beta: Pressure Dome, Solar Panel, Solar Panel, Ore Drill, Smelter, Solar Panel, Bunk Pod, Workshop, Battery Bank
- Base Gamma: Pressure Dome, Solar Panel, Regolith Scraper, Greenhouse, Solar Panel, Greenhouse, Bunk Pod, Ice Extractor, O₂ Generator, Solar Panel, Bunk Pod, Battery Bank

## Hvert 5. minutt

| Min | Kolonister | O₂ kg | Vann L | Mat kg | Regolith kg | Spools | Iron kg | Trivsel |
|---|---|---|---|---|---|---|---|---|
| 5 | 0 | 34 | 30 | 14 | 18 | 3 | 0 | 70 % |
| 10 | 0 | 85 | 49 | 19 | 1000 | 20 | 0 | 75 % |
| 15 | 4 | 82 | 17 | 23 | 741 | 0 | 0 | 67 % |
| 20 | 10 | 80 | 34 | 21 | 2303 | 0 | 0 | 56 % |
| 25 | 12 | 90 | 30 | 18 | 3000 | 46 | 2 | 56 % |
| 30 | 12 | 100 | 30 | 24 | 3000 | 60 | 6 | 42 % |
| 35 | 14 | 94 | 30 | 29 | 3000 | 60 | 23 | 31 % |
| 40 | 14 | 85 | 30 | 44 | 3000 | 60 | 0 | 33 % |
| 45 | 14 | 83 | 30 | 68 | 3000 | 60 | 0 | 34 % |
| 50 | 14 | 89 | 30 | 88 | 3000 | 60 | 0 | 40 % |
| 55 | 19 | 104 | 30 | 102 | 3000 | 60 | 0 | 40 % |
| 60 | 19 | 108 | 30 | 112 | 3000 | 60 | 0 | 41 % |
