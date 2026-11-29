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
| Base Beta founded (Two Bases) | ~30 min | 15:02 | ⚠️ -15 min |
| Solar Storm survived | ~31 min | 30:45 | ✅ 0 min |
| First iron (Iron Age) | ~33 min | 18:11 | ⚠️ -15 min |
| First Iron Tools | ~38 min | 32:09 | ⚠️ -6 min |
| 10 colonists (Ten Strong) | ~40 min | 19:53 | ⚠️ -20 min |
| First Spool Extruder |  | 4:37 | ✅  |
| Base Gamma founded | ~45 min | 18:53 | ⚠️ -26 min |
| First Greenhouse | ~45 min | 24:01 | ⚠️ -21 min |
| 20 colonists | ~60 min | never | ❌  |
| Steel Metallurgy started | ~60 min | 26:16 | ⚠️ -34 min |

## Etter timen

- Kolonister: 14 (topp 14), døde: 0
- Baser: 3, achievements: 7, trivsel: 39 %
- Forskning ferdig: Rover Navigation, Smelting, Overdrive, Tool Making, Hydroponics II, Habitat Modules, Steel Metallurgy
- Sekunder med brownout: 1791, laveste oksygen: 25.0 kg, klikk: 10800

## Basene

- Base Alpha: Escape Capsule, Solar Panel, Regolith Scraper, Solar Panel, Ice Extractor, O₂ Generator, Regolith Scraper, Solar Panel, Hydro Box, Pressure Dome, Bunk Pod, Research Lab, Battery Bank, Solar Panel, Bunk Pod
- Base Beta: Pressure Dome, Solar Panel, Solar Panel, Ore Drill, Smelter, Solar Panel, Bunk Pod, Workshop, Battery Bank
- Base Gamma: Pressure Dome, Solar Panel, Regolith Scraper, Greenhouse, Solar Panel, Greenhouse, Bunk Pod, Ice Extractor, O₂ Generator, Solar Panel, Bunk Pod, Battery Bank

## Hvert 5. minutt

| Min | Kolonister | O₂ kg | Vann L | Mat kg | Regolith kg | Spools | Iron kg | Trivsel |
|---|---|---|---|---|---|---|---|---|
| 5 | 0 | 34 | 30 | 14 | 18 | 3 | 0 | 70 % |
| 10 | 0 | 85 | 49 | 19 | 1000 | 20 | 0 | 75 % |
| 15 | 4 | 103 | 33 | 23 | 981 | 14 | 0 | 72 % |
| 20 | 10 | 76 | 30 | 19 | 2052 | 1 | 15 | 59 % |
| 25 | 12 | 78 | 30 | 18 | 2999 | 30 | 19 | 59 % |
| 30 | 14 | 61 | 30 | 25 | 3000 | 60 | 23 | 40 % |
| 35 | 14 | 60 | 25 | 27 | 3000 | 59 | 0 | 30 % |
| 40 | 14 | 60 | 29 | 45 | 3000 | 60 | 0 | 31 % |
| 45 | 14 | 60 | 30 | 70 | 3000 | 60 | 0 | 32 % |
| 50 | 14 | 67 | 30 | 91 | 3000 | 60 | 0 | 38 % |
| 55 | 14 | 76 | 30 | 112 | 3000 | 60 | 0 | 39 % |
| 60 | 14 | 88 | 30 | 133 | 3000 | 60 | 0 | 39 % |
