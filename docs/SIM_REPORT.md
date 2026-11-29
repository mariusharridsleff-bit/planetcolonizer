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
| Hydro Box | ~10 min | 4:33 | ✅ -5 min |
| Pressure Dome (phase 2) | ~15 min | 10:20 | ✅ -5 min |
| First colonist (Not Alone) | ~15 min | 12:00 | ✅ -3 min |
| Research Lab | ~17 min | 11:06 | ⚠️ -6 min |
| Rover Navigation researched | ~20 min | 13:37 | ⚠️ -6 min |
| Rover finds a second region | ~24 min | 15:07 | ⚠️ -9 min |
| Base Beta founded (Two Bases) | ~30 min | 18:00 | ⚠️ -12 min |
| Solar Storm survived | ~31 min | 30:45 | ✅ 0 min |
| First iron (Iron Age) | ~33 min | 22:20 | ⚠️ -11 min |
| First Iron Tools | ~38 min | 36:09 | ✅ -2 min |
| 10 colonists (Ten Strong) | ~40 min | 27:00 | ⚠️ -13 min |
| First Spool Extruder |  | 31:47 | ✅  |
| Base Gamma founded | ~45 min | 24:23 | ⚠️ -21 min |
| First Greenhouse | ~45 min | 29:40 | ⚠️ -15 min |
| 20 colonists | ~60 min | never | ❌  |
| Steel Metallurgy started | ~60 min | 31:39 | ⚠️ -28 min |

## Etter timen

- Kolonister: 14 (topp 14), døde: 0
- Baser: 3, achievements: 7, trivsel: 40 %
- Forskning ferdig: Rover Navigation, Smelting, Overdrive, Tool Making, Hydroponics II, Habitat Modules, Steel Metallurgy
- Sekunder med brownout: 1799, laveste oksygen: 25.0 kg, klikk: 10800

## Basene

- Base Alpha: Escape Capsule, Solar Panel, Regolith Scraper, Solar Panel, Ice Extractor, O₂ Generator, Solar Panel, Hydro Box, Pressure Dome, Bunk Pod, Research Lab, Battery Bank
- Base Beta: Pressure Dome, Solar Panel, Solar Panel, Ore Drill, Smelter, Solar Panel, Bunk Pod, Workshop, Battery Bank
- Base Gamma: Pressure Dome, Solar Panel, Regolith Scraper, Greenhouse, Solar Panel, Greenhouse, Bunk Pod, Ice Extractor, O₂ Generator, Solar Panel, Bunk Pod, Battery Bank

## Hvert 5. minutt

| Min | Kolonister | O₂ kg | Vann L | Mat kg | Regolith kg | Spools | Iron kg | Trivsel |
|---|---|---|---|---|---|---|---|---|
| 5 | 0 | 34 | 31 | 14 | 14 | 12 | 0 | 70 % |
| 10 | 0 | 55 | 28 | 19 | 705 | 1 | 0 | 75 % |
| 15 | 4 | 102 | 30 | 22 | 1000 | 8 | 0 | 76 % |
| 20 | 4 | 103 | 30 | 23 | 1833 | 7 | 0 | 76 % |
| 25 | 8 | 101 | 31 | 20 | 2044 | 0 | 22 | 72 % |
| 30 | 14 | 100 | 28 | 16 | 3000 | 0 | 7 | 51 % |
| 35 | 14 | 70 | 30 | 18 | 3000 | 7 | 24 | 41 % |
| 40 | 14 | 60 | 26 | 29 | 3000 | 42 | 0 | 37 % |
| 45 | 14 | 60 | 29 | 53 | 3000 | 60 | 0 | 38 % |
| 50 | 14 | 60 | 29 | 77 | 3000 | 60 | 0 | 39 % |
| 55 | 14 | 69 | 30 | 97 | 3000 | 59 | 0 | 40 % |
| 60 | 14 | 81 | 30 | 118 | 3000 | 60 | 0 | 40 % |
