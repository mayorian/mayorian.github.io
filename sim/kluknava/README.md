# Kluknava • Simulátor kuriéra

**Škoda Octavia Combi 2024 · WebGL · hra bez pripojenia na internet · 2.2.0**

Rozbaľ celý archív a otvor **index.html**. Na voľnú jazdu zbaľ objednávky tlačidlom mínus. Klávesom **M** otvoríš mapu a môžeš nastaviť trasu podľa čísla domu.

### Prostredie vo verzii 2.2.0

- Cesta od západného vstupu má betónové panely a v zákrute pribudlo zábradlie. Pri kostole je kamenný múr. Kaštieľ má samostatný model so štyrmi baštami, vikiermi, portálom a nádvorím.
- Pri Dolinskom potoku sa striedajú kamenné a zarastené brehy. Voda odráža oblohu, vidieť cez ňu kamienky. Pri krytom moste má Hornád vlastný výškový profil oddelený od vozovky.
- Domy sa líšia krytinou, soklom, oknami a štítmi. Zblízka vidno odkvapy, parapety, muškáty a oplotenia. Pozdĺž ulíc sa striedajú pletivá, kovové výplne, drevené dosky, vodorovné lamely a plné brány.
- Na povrchu vozovky vidno opravy, štrkové okraje, poklopy a vpuste. Pri svietení sa uplatňuje reliéf omietky, krytiny a asfaltu. Okná podľa polohy odrážajú oblohu a večer sa jednotlivé miestnosti rozsvecujú s rôznou intenzitou.
- Pribudli ostrovčeky lúčnych kvetov a trávy, záhradná zeleň, vzdialené koruny stromov a lokálne tiene. Podrobnosť blízkych objektov a dohľad upravíš v menu **Esc**.

Vyskúšaj trasu od štartu ku kaštieľu **č. 178** alebo hore popri potoku k **č. 493** a ďalej k **č. 294**. Kláves **C** prepína kamery. Po zotmení cez **N** zapni stretávacie svetlá klávesom **L**.

[Prehľad miest v Street View](licenses/Teren.md) uvádza použité pohľady a poznámky. Odkazy v dokumentácii vyžadujú internet, samotná hra funguje offline.

### Čo sa zmenilo vo verzii 2.1.0

- Rozjazd je pozvoľnejší. Krátke stlačenie A alebo D jemne upraví smer. Podržaním klávesu pri parkovaní stále dosiahneš plné vytočenie kolies. Pri vyššej rýchlosti sa citlivosť znižuje.
- V **Esc → Citlivosť riadenia** nastavíš rýchlosť natáčania od 60 do 140 %. Predvolených 100 % už používa nové jemnejšie riadenie. Prehliadač si hodnotu zapamätá, ak povoľuje lokálne úložisko. V menu nájdeš aj rozbaľovací zoznam klávesových skratiek.
- Brzda S nabieha postupne, pri nízkej rýchlosti poľaví a po zastavení nechá chvíľu na uvoľnenie klávesu pred cúvaním. Medzerník brzdí naplno bez zaradenia spiatočky.
- Horný oblúk, švy, ramená, tlačidlá, ich popisy a radiace pádla sa otáčajú okolo spoločnej osi. Páčky smeroviek a stieračov zostávajú na stĺpiku riadenia.
- Súčasťou je aj oprava miznúcej karosérie z verzie 2.0.1.

## Spustenie

1. Rozbaľ celý archív do jedného priečinka.
2. V rozbalenom priečinku otvor **index.html** v aktuálnom Chrome alebo Edge s aktívnou hardvérovou akceleráciou. Nechaj všetky podpriečinky na svojom mieste.
3. Vyber jednu z troch objednávok a potvrď ju. Zelené šípky a navigácia ťa dovedú k prevádzke. V zelenej zóne zabrzdi a počkaj 4 sekundy na naloženie. Pri zákazníkovi zastav na 3 sekundy. Za dokončený rozvoz dostaneš odmenu a nové ponuky.

Na voľnú jazdu stačí skryť objednávky tlačidlom mínus. V mape sa dá vybrať dom podľa čísla alebo kliknutím na jeho pôdorys. Ak vedie v blízkosti dostupná cesta, môžeš spustiť navigáciu. Počítadlo rozvozov a zárobok sa ukladajú do úložiska prehliadača, ak ho prehliadač povolí. Pri otvorení z iného umiestnenia sa stav môže líšiť.

## Ovládanie

| Kláves | Akcia |
| --- | --- |
| W / ↑ | Plyn |
| S / ↓ | Plynulé brzdenie. V režime D podrž po zastavení ešte približne 0,6 sekundy na cúvanie. W opäť zaradí jazdu vpred. |
| A, D / ←, → | Riadenie |
| Medzerník | Silné brzdenie a zastavenie bez prepnutia do spiatočky |
| X | Po zastavení cyklicky prepína D → N → R → P → D. V polohe R sa cúva plynom W. |
| G | Automatické radenie alebo Tiptronic v režime D |
| Q / E | Podradiť / zaradiť vyšší stupeň. Pri nevhodných otáčkach sa preradenie nevykoná. |
| C | Pohľad za vozidlom, z kabíny a zhora. Pri krytom moste sa zapne kabína. |
| Myš | Potiahnutím otáčaš kameru. Koliesko mení vzdialenosť vonkajšej kamery alebo mierku mapy. |
| N / L | Prepnúť deň a noc / zapnúť a vypnúť stretávacie svetlá |
| M | Mapa, ortofoto a vyhľadávanie domov |
| O | Objednávky alebo ukončenie trasy |
| 1, 2, 3 / Enter | Výber / prijatie objednávky |
| R | Návrat na cestu, pri aktívnej navigácii natočenie v smere trasy |
| V | Zapnúť alebo stlmiť zvuk |
| F / Esc | Celá obrazovka / pauza, citlivosť riadenia a ďalšie nastavenia |

Zvuk sa aktivuje po kliknutí na prijatie objednávky alebo pri prvom použití plynu či brzdy. Pri nočnej jazde zapni svetlá klávesom **L**. Na slabšom počítači otvor pauzu, nastav nižšiu kvalitu grafiky a prípadne vypni premávku. Hra má dotykové ovládanie, pre plný rozsah radenia je najpohodlnejšia klávesnica.

## Ako je hra zostavená

| Súbor alebo priečinok | Obsah |
| --- | --- |
| index.html, styles/hud.css | Vstupná stránka, ovládacie prvky a vzhľad |
| js/boot.js, js/core.js, js/main.js | Načítanie lokálnych súborov, výškový model, vykresľovanie a simulácia |
| js/network.js, js/navigation.js | Hermitove krivky, cestná sieť, výpočet trás a GPS |
| js/landscape.js, js/environment.js, js/flora.js | Terén, rastliny, vzdialený les, osvetlenie a denná doba |
| js/materials.js, assets/surfaces.js | Textúry, shadery, lokálne tienenie, povrch pozemkov a voda |
| js/architecture.js, js/streetscape.js | Fasády, kaštieľ, vjazdy, ploty, záhrady a drobné prvky |
| world/character.js, world/parcels.js | Miestne štýly a vybrané plochy a línie z OpenStreetMap |
| js/houses.js, js/roads.js, js/signs.js | Budovy, ploty, vozovky, mosty a značky |
| js/octavia.js, js/physics.js, js/camera.js | 3D vozidlo, zrkadlá, prevody, pohyb a kamera |
| js/traffic.js, js/sound.js | Premávka a zvukové vrstvy |
| js/courier.js, js/interface.js | Objednávky, priebeh rozvozu a ponuky |
| world/ | Hranica obce, cesty, domy, adresy, vegetácia a výškopis |
| assets/ | Model vozidla, textúry, zvuky a písma |
| lib/, licenses/ | Three.js a zdrojové a licenčné údaje |
| tests/, tools/ | Voliteľné vývojové testy a nástroj na spracovanie dodaného modelu |

Údaje sú uložené v miestnych súboroch JavaScriptu, aby sa dali načítať pri otvorení stránky priamo z disku. Projekt nepotrebuje zostavenie, server, CDN ani API kľúč. Hra pri spustení nesťahuje žiadne dáta.

## Presnosť simulácie

- Pôvodný mapový výrez obsahuje 1 779 modelov stavieb, z nich 624 očíslovaných, a 39 samostatných adresných bodov. Nie pri každej adrese je dostupná príjazdová cesta. Pri 32 očíslovaných budovách je výška odhadnutá. GPS používa iba prepojenú sieť v obci.
- Cesty sú vyhladené medzi mapovými bodmi. Pri vedľajšej stavbe južne od č. 522 je os cesty lokálne posunutá pre prejazd auta. Šírky, povrchy, obrubníky a parkovacie zóny sú upravené pre hru.
- Pri modelovaní poslúžilo 36 pohľadov z 35 miest v Google Street View vrátane severnej časti, okolia školy a Štefanskej Huty. Nie každá budova je na snímkach viditeľná. Značky, priechody a nástupištia kombinujú údaje OSM s približným osadením. Podoba konkrétnych fasád, záhrad a striech je približná. Pri časti budov sú ručne priradené štýly, ostatné vznikajú podľa údajov o budove a okolitej štvrti. Ploty, rastliny a drobné vybavenie sú vizuálne prvky bez fyziky nárazov. Hladina vody a svetlo sú simulované. Odrazy skla a vody sú vypočítané z oblohy a textúr prostredia. Hra neobsahuje stiahnuté panorámy z Google Maps. Slúži výlučne na hranie.
- Predlohou pohonu je 1.5 TSI mHEV 110 kW so sedemstupňovým DSG. Používa prevodové pomery a rázvor podľa technického listu. Reakcie motora, spojok, radenie, nakláňanie a priľnavosť sú herné aproximácie. Elektrická časť mHEV a riadiaca jednotka konkrétneho auta sa nesimulujú samostatne.
- Model má oddelené kolesá a volant. Tri zrkadlá používajú rozdielne výrezy jednej zadnej kamery. Motor mieša slučky nahrávok áut so syntézou podľa zaťaženia a otáčok. Nahrávky sú všeobecné, bez potvrdenia presného typu Octavie.
- NPC jazdia po úsekoch II/547, III/3420 a III/3280. Udržiavajú odstup, brzdia a spomaľujú pred zákrutami. Na konci trasy sa mimo dohľadu vrátia na jej začiatok. Ide o zjednodušenú premávku bez úplnej simulácie všetkých pravidiel na križovatkách.
- Jedlá, ceny a objednávky sú fiktívne. Stav prevádzok a ciest sa priebežne neaktualizuje.

## Pre vývojárov

Ak chceš projekt servovať cez HTTP, v priečinku s index.html môžeš spustiť `python -m http.server 8080 --bind 127.0.0.1` a otvoriť [lokálnu stránku](http://127.0.0.1:8080/).

Voliteľné testy vyžadujú Python, Playwright a Chromium. V čistom prostredí použi `python -m pip install playwright`, potom `python -m playwright install chromium` a `python tests/check.py`. Premenná CHROMIUM môže určiť cestu k inej inštalácii. Test vytvorí dočasný profil bez siete, prejde ovládacie prvky, zvuk, radenie, jednu situáciu brzdenia NPC a päť simulovaných rozvozov s vypnutou premávkou. Fyziku počas testu posúva po pevných krokoch.

Test `tests/handling.js` kontroluje polohy vrcholov všetkých dielov volantu v rôznych uhloch, polohu pevných páčok, väzbu na predné kolesá a reakciu na krátke stlačenia pri rôznych frekvenciách snímok. Meria aj brzdnú dráhu z 50 km/h na rovine s krokom 5 ms. Ide o herný test bez reakčného času vodiča.

Test `tests/scenery.js` prejde generovanie modelov všetkých stavieb a úsekov ciest a tokov. Kontroluje konečné hodnoty súradníc, typy materiálov, prítomnosť piatich druhov oplotenia a odstup mostovky od hladiny. Neoveruje súlad s každou adresou v skutočnosti.

Test `tests/render.js` po jazdných skúškach vykreslí štyri scény na troch stupňoch detailu, vrátane noci a kabíny na krytom moste. Z obrazovej pamäte overí, že výsledný obraz obsahuje rôzne farby. Rýchlosť na konkrétnej grafickej karte sa môže líšiť.

Pribalený model je už pripravený. Príkaz `python tools/pack_octavia.py cesta/k/skoda_octavia_combi_2024.zip` umožňuje zostaviť jeho hernú podobu znova z pôvodného archívu. Vyžaduje NumPy a Pillow a prepíše assets/octavia.js. Pre iný export glTF treba upraviť mapovanie dielov a osí.

Podrobnosti sú v [zozname zdrojov](licenses/Zdroje.md).
