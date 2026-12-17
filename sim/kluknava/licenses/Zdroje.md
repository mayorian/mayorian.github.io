# Zdroje, licencie a úpravy

## Územie obce

- © [Prispievatelia OpenStreetMap](https://www.openstreetmap.org/copyright). [Hranica obce 2382076](https://www.openstreetmap.org/relation/2382076), komunikácie, vodné toky, časti pôdorysov, adresy, priechody, zastávky a dopravné údaje. Odvodená databáza OSM v priečinku world je sprístupnená pod [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Prispôsobenie zahŕňa výrez, transformáciu do lokálnych súradníc a triedenie prvkov. Vykreslenie a cestná sieť vznikajú za behu hry.
- ÚGKK SR, DMR 5.0. GKÚ Bratislava, [INSPIRE – Budovy a Výška](https://www.gku.sk/geoportal/inspire/ukladacie-sluzby/) a [Ortofotomozaika SR](https://www.gku.sk/gku/produkty-sluzby/na-stiahnutie/zbgis.html). Údaje z pôvodnej hry boli orezané, prevzorkované a prepočítané na lokálnu sústavu. Výšky budov sú priradené podľa priestorového prekrytia. Vegetácia a farby striech sú odvodené z ortofota. Podklady GKÚ a ÚGKK sú použité podľa [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Súbor `world/parcels.js` obsahuje 18 ďalších prvkov zo zdrojových dát OpenStreetMap v hranici obce. Ide o 4 línie oplotenia, 5 parkovísk, 5 cintorínov a 4 športové plochy. Ich použitie pre terén a drobné prvky je zjednodušené. Zdrojové údaje OpenStreetMap sú pod ODbL 1.0.
- [Google Street View a zoznam porovnávaných miest](Teren.md). Zábery slúžili na vizuálne porovnanie miestnych materiálov, tvarov budov a charakteru ulíc. Hra neobsahuje stiahnuté panorámy. Polohy dekorácií a dopravných značiek sú orientačné.
- Ďalšie vizuálne podklady pre drevený most poskytla obec Kluknava v [prvom dokumente](https://www.kluknava.sk/evt_file.php?file=28155#page=1) a v [druhom dokumente](https://www.kluknava.sk/evt_file.php?file=29757#page=2).
- Základ projektu, GPS a dátová sada pochádzajú z dodanej verzie hry Kluknava.

## Vozidlo a zvuk

- [Škoda Octavia Combi (2024)](https://sketchfab.com/3d-models/skoda-octavia-combi-2024-7cb03cce4c3c4bb2bda5eb2824ad0a84) od [geyges](https://sketchfab.com/geyges). Použitý bol dodaný súbor glTF. Herná úprava zahŕňa transformáciu súradníc, spojenie plôch podľa materiálov, kvantizáciu, oddelenie kolies a volantu, palubné displeje, spätné zrkadlá a svetlá. Pôvodný licenčný text je v [Octavia.txt](Octavia.txt). Model zostáva pod licenciou Sketchfab Standard.
- [Škoda Auto, technické údaje Octavia Combi, 9. 7. 2024, strany 10 až 12](https://cdn.skoda-storyboard.com/2024/07/TD-Octavia-en_b3a3bf09.pdf#page=10). Parametre benzínovej verzie 1.5 TSI mHEV 110 kW, sedem prevodových stupňov, spiatočka a tri stále prevody. Hmotnosť 1 482 kg a dynamické koeficienty sú zvolené pre simulátor.
- Nahrávky od mhad a devy32, Freesound, CC0. Výrezy a úpravy sú uvedené v [Audio.txt](Audio.txt).

## Grafika a kód

- [Three.js r160](https://threejs.org/) pod licenciou MIT, [Three.txt](Three.txt).
- Materiály, obloha a vegetácia použité v pôvodnom projekte z [Poly Haven](https://polyhaven.com/), [CC0](https://polyhaven.com/license). Medzi použité predlohy patria Sunflowers Pure Sky, Leafy Grass, Asphalt 02 a 04, Grey Roof Tiles, Concrete Pavement 02, White Plaster 02, Concrete Wall 005, Tree Small 02, Island Tree 01 a 02, Jacaranda Tree a Fir Tree 01.
- Nové materiály z [Poly Haven](https://polyhaven.com/) pod [CC0](https://polyhaven.com/license) zahŕňajú [Roof Tiles](https://polyhaven.com/a/roof_tiles), [White Plaster 02](https://polyhaven.com/a/white_plaster_02), [Asphalt 02](https://polyhaven.com/a/asphalt_02), [Castle Wall Slates](https://polyhaven.com/a/castle_wall_slates), [Stone Brick Wall 001](https://polyhaven.com/a/stone_brick_wall_001), [Red Brick 03](https://polyhaven.com/a/red_brick_03), [Brown Planks 03](https://polyhaven.com/a/brown_planks_03), [Weathered Brown Planks](https://polyhaven.com/a/weathered_brown_planks), [Cracked Concrete](https://polyhaven.com/a/cracked_concrete), [Gravel Floor](https://polyhaven.com/a/gravel_floor), [Rocks Ground 01](https://polyhaven.com/a/rocks_ground_01), [Aerial Grass Rock](https://polyhaven.com/a/aerial_grass_rock), [Mossy Rock](https://polyhaven.com/a/mossy_rock). Uložené sú lokálne v `assets/surfaces.js` ako 11 farebných textúr a 3 normálové mapy vo formáte JPG s rozlíšením 1 024 × 1 024. Niektoré materiály sú farebne upravené v shaderoch.
- [Inter](Inter.txt) a [Barlow Condensed](BarlowCondensed.txt), SIL Open Font License 1.1.

Jednotlivé podklady majú vlastné licencie. Herné objednávky a ceny nijako nevyjadrujú skutočnú ponuku ani partnerstvo s prevádzkami.
