// Prices are game values. HP is used for implement eligibility, not a real-world specification.
export const fleet = ['Fendt Favorit 3','MB-trac 800','Schlüter 1250','John Deere 6155R','Fendt 724 Vario','John Deere 8R','Fendt 1050 Vario']
export const power = [48,75,125,155,240,340,517]
export const values = [0,2800,5700,8900,14600,23500,38000]
export const crops = ['Weizen','Raps','Mais','Kartoffeln','Zuckerrüben','Dinkel']
export const goods = [...crops,'Mehl','Brot','Rapsöl','Biodiesel','Speisekartoffeln','Pommes']
export const base = [180,225,199,258,245,290,310,490,360,540,370,580]
export const after = [1,0,1,2,0,3]
export const unlock = [0,1,3,5,8,12]
export const tasks = ['Pflügen','Säen','Düngen','Pflanzenschutz','Ernten','Pressen','Lohnarbeit']
export const gear = ['Pflug','Sämaschine','Streuer','Feldspritze','Drescher','Ballenpresse','Grubber']
export const kits = [
  {name:'Kompakt',width:2,ps:40,speed:1},
  {name:'Universal',width:4,ps:75,speed:1.55},
  {name:'Profi',width:6,ps:150,speed:2.2},
  {name:'Großfläche',width:9,ps:300,speed:3.1}
]
// A batch consumes 2 units and yields 2 units. Processed goods have separate storage.
export const recipes = [
  {name:'Mühle', input:0, cost:80, seconds:10},
  {name:'Bäckerei', input:6, cost:110, seconds:14},
  {name:'Ölpresse', input:1, cost:94, seconds:12},
  {name:'Raffinerie', input:8, cost:120, seconds:17},
  {name:'Sortieranlage', input:3, cost:72, seconds:9},
  {name:'Fritteuse', input:10, cost:150, seconds:16}
]
export const upgrades = {
  silo:['Getreidesilo',1800,5,'25 t mehr Lagerplatz für Feldfrüchte'],
  spread:['Düngerstreuer',1050,1,'+2 t/ha und Bodenschutz'],
  spray:['Feldspritze',1450,1,'+2 t/ha bei zusätzlicher Pflege'],
  press:['Ballenpresse',2200,1,'Stroh nach Weizen oder Dinkel verkaufen'],
  kit:['Gerätepaket',1400,3,'Breitere Pflüge, Sämaschinen und Anbaugeräte'],
  combine:['Mähdrescher',11800,1,'Keine Miete und 35 % kürzere Erntezeit'],
  shop:['Werkstatt',3300,2,'Wartungskosten um 25 % des Grundpreises senken'],
  mill:['Mühle',2400,2,'Weizen zu Mehl mahlen','silo'],
  bakery:['Bäckerei',3800,2,'Mehl zu Brot backen','mill'],
  oil:['Ölpresse',4300,2,'Raps verarbeiten','silo'],
  refinery:['Raffinerie',6100,2,'Öl zu Biodiesel veredeln','oil'],
  sorter:['Sortieranlage',4700,2,'Kartoffeln sortieren','silo'],
  fryer:['Fritteuse',6800,2,'Speisekartoffeln zu Pommes verarbeiten','sorter']
}
export const plants = ['mill','bakery','oil','refinery','sorter','fryer']
export const plots = ['Kirchacker','Mühlrain','Obstwiese','Bachfeld','Südhang','Lindenau']
export const landPrice = [0,1900,3000,2450,3850,5100]
export const modes = ['Familienhof','Flurbereinigung','Pachthof']
export const seasons = ['Frühjahr','Sommer','Herbst','Winter']
