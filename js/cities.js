'use strict';

// Every city with airline flights, now or not long ago. tools/cities.js makes this file, so change that
// one instead.
//
// = is a country, with its code, its name and other names for it.
// - is a region, in countries with a long list.
// The rest are cities: airports with the main one first, latitude, longitude, size from 0 to 99, name
// and other names. The size is about half people and half flights.
//
// From OurAirports (public domain) and OpenTravelData (CC BY 4.0, https://github.com/opentraveldata).
const CITY_LIST = `
= AF Afghanistan
FAH 32.37 62.17 24 Farah
FBD 37.12 70.52 32 Fayzabad
HEA 34.21 62.23 49 Herat | Guzara
KBL 34.57 69.21 72 Kabul
KDH 31.51 65.85 47 Kandahar
KHT 33.28 69.81 23 Khost
UND 36.67 68.91 31 Kunduz
MZR 36.70 67.21 49 Mazar-i-Sharif | Mazar-e Sharif
= AL Albania
TIA 41.41 19.72 55 Tirana | Tiranë, Rinas
= DZ Algeria
- Adrar
AZR 27.84 -0.19 38 Adrar
- Algiers
ALG 36.69 3.21 73 Algiers | Alger
- Annaba
AAE 36.83 7.81 45 Annaba
- Batna
BLJ 35.75 6.31 41 Batna
- Béchar
CBH 31.65 -2.27 38 Béchar
- Béjaïa
BJA 36.71 5.07 39 Béjaïa
- Biskra
BSK 34.79 5.74 39 Biskra
- Bordj Baji Mokhtar
BMW 21.38 0.93 15 Bordj Badji Mokhtar
- Chlef
CFK 36.22 1.34 38 Chlef
- Constantine
CZL 36.28 6.62 50 Constantine
- Djanet
DJG 24.29 9.46 15 Djanet
- El Bayadh
EBH 33.72 1.09 34 El Bayadh
- El Menia
ELG 30.58 2.86 33 El Menia
- El Oued
ELU 33.51 6.78 39 El Oued | Guemar
- Ghardaïa
GHA 32.38 3.79 39 Ghardaïa | El Atteuf
- Illizi
VVZ 26.72 8.62 28 Illizi
IAM 28.05 9.64 13 In Amenas | I-n-Amenas
- In Salah
INZ 27.25 2.51 31 In Salah
- Jijel
GJL 36.79 5.87 36 Jijel | Tahir
- Laghouat
LOO 33.76 2.93 36 Laghouat
- Naama
MZW 33.54 -0.24 33 Mecheria
- Oran
ORN 35.62 -0.62 58 Oran | Es-Sénia
- Ouargla
HME 31.67 6.14 33 Hassi Messaoud
OGX 31.92 5.41 42 Ouargla
- Sétif
QSF 36.18 5.33 41 Sétif
- Tamanrasset
TMR 22.81 5.45 42 Tamanrasset | Tamanghasset
- Tébessa
TEE 35.43 8.12 38 Tébessa | Tébessi
- Tiaret
TID 35.34 1.46 31 Tiaret
- Timimoun
TMX 29.24 0.28 28 Timimoun
- Tindouf
TIN 27.70 -8.17 32 Tindouf
- Tlemcen
TLM 35.01 -1.46 39 Tlemcen | Zenata
- Touggourt
TGR 33.07 6.09 37 Touggourt
= AS American Samoa
FTI -14.22 -169.42 0 Fitiuta
OFU -14.18 -169.67 1 Ofu
PPG -14.33 -170.71 25 Pago Pago
= AO Angola
CAB -5.60 12.19 47 Cabinda
CBT -12.48 13.49 39 Catumbela
DUE -7.40 20.82 12 Dundo | Chitato
NOV -12.81 15.76 45 Huambo
NBJ -9.05 13.50 68 Luanda | LAD
SDD -14.92 13.58 45 Lubango
LUO -11.77 19.90 33 Luena
MEG -9.53 16.31 30 Malanje
SSY -6.27 14.25 25 Mbanza Congo | Mbanza Kongo
GXG -7.75 15.29 0 Mbanza Negage
SPP -14.66 17.72 27 Menongue
MSZ -15.26 12.15 40 Moçâmedes | Mossamedes
VPE -17.04 15.68 36 Ondjiva | Ngiva
VHC -9.69 20.43 35 Saurimo
SZA -6.14 12.37 27 Soyo
= AI Anguilla
AXA 18.20 -63.05 28 Anguilla | The Valley
= AG Antigua and Barbuda
ANU 17.14 -61.79 45 Antigua | Saint John’s, Osbourn
BBQ 17.62 -61.80 0 Barbuda | Codrington
= AR Argentina
- Buenos Aires
BHI -38.73 -62.17 52 Bahía Blanca
AEP,EZE -34.56 -58.42 83 Buenos Aires
MDQ -37.93 -57.57 52 Mar del Plata
NEC -38.49 -58.82 21 Necochea
SST -36.54 -56.72 14 Santa Teresita
- Catamarca
CTC -28.59 -65.75 41 Catamarca
- Chaco
RES -27.45 -59.06 47 Resistencia
- Chubut
CRD -45.79 -67.46 48 Comodoro Rivadavia
EQS -42.91 -71.14 33 Esquel
PMY -42.76 -65.10 34 Puerto Madryn
REL -43.21 -65.27 43 Trelew | Rawson
- Córdoba
COR -31.31 -64.21 66 Córdoba
RCU -33.09 -64.26 33 Río Cuarto
- Corrientes
CNQ -27.45 -58.76 43 Corrientes
- Entre Ríos
PRA -31.79 -60.48 43 Paraná
- Formosa
FMA -26.21 -58.23 44 Formosa
- Jujuy
JUJ -24.39 -65.10 43 San Salvador de Jujuy
- La Pampa
RSA -36.59 -64.28 39 Santa Rosa
- La Rioja
IRJ -29.38 -66.80 42 La Rioja
- Mendoza
MDZ -32.83 -68.79 47 Mendoza
AFA -34.59 -68.40 38 San Rafael
- Misiones
PSS -27.39 -55.97 43 Posadas
IGR -25.74 -54.47 34 Puerto Iguazú
- Neuquén
NQN -38.95 -68.16 48 Neuquén
CPC -40.08 -71.14 31 San Martín de los Andes | Chapelco
- Río Negro
BRC -41.15 -71.16 45 Bariloche
OES -40.75 -65.03 14 San Antonio Oeste
VDM -40.87 -63.00 34 Viedma
- Salta
SLA -24.86 -65.49 50 Salta
- San Juan
UAQ -31.57 -68.42 41 San Juan
- San Luis
LUQ -33.27 -66.36 43 San Luis
- Santa Cruz
FTE -50.28 -72.05 34 El Calafate
GGS -48.78 -70.15 9 Gobernador Gregores
LHS -46.54 -68.97 16 Las Heras
PMQ -46.54 -70.98 11 Perito Moreno
PUD -47.74 -65.90 14 Puerto Deseado
RGL -51.61 -69.31 43 Río Gallegos
RYO -51.60 -72.22 10 Río Turbio
- Santa Fe
ROS -32.90 -60.78 58 Rosario
SFN -31.71 -60.81 47 Santa Fe
- Santiago del Estero
SDE -27.77 -64.31 40 Santiago del Estero
RHD -27.50 -64.94 29 Termas de Rio Hondo
- Tierra del Fuego
RGA -53.78 -67.75 36 Rio Grande
USH -54.84 -68.30 39 Ushuaia
- Tucumán
TUC -26.84 -65.10 50 San Miguel de Tucumán
= AM Armenia
LWN 40.75 43.86 37 Gyumri
EVN 40.15 44.40 59 Yerevan
= AW Aruba
AUA 12.50 -70.01 49 Aruba | Oranjestad
= AU Australia
- Australian Capital Territory
CBR -35.31 149.20 59 Canberra
- New South Wales
ABX -36.07 146.96 30 Albury
ARM -30.53 151.62 33 Armidale
BNK -28.83 153.56 28 Ballina
BHS -33.41 149.65 30 Bathurst
BRK -30.04 145.95 19 Bourke
BHQ -32.00 141.47 35 Broken Hill
CAZ -31.54 145.79 21 Cobar
CFS -30.32 153.12 43 Coffs Harbour
OOM -36.30 148.97 23 Cooma
CNB -30.98 148.38 7 Coonamble
DBO -32.22 148.57 45 Dubbo
GFN -29.75 153.03 20 Grafton
GFF -34.25 146.07 35 Griffith
IVR -29.89 151.14 21 Inverell
LHG -29.45 147.98 23 Lightning Ridge
LSY -28.83 153.26 24 Lismore
LDH -31.54 159.08 20 Lord Howe Island
MIM -36.91 149.90 28 Merimbula
MRZ -29.50 149.85 29 Moree
MYA -35.90 150.14 28 Moruya
DGE -32.56 149.61 19 Mudgee
NAA -30.32 149.83 27 Narrabri
NRA -34.70 146.51 29 Narrandera
NTL -32.80 151.84 55 Newcastle | Williamtown
OAG -33.38 149.13 31 Orange
PKE -33.13 148.24 27 Parkes
PQQ -31.44 152.86 40 Port Macquarie
SYD,WSI,LBH -33.95 151.18 87 Sydney
TMW -31.08 150.85 40 Tamworth
TRO -31.89 152.51 20 Taree
WGA -35.16 147.47 31 Wagga Wagga | Forest Hill
WGE -30.03 148.13 25 Walgett
WOL -34.56 150.79 35 Wollongong | Shellharbour, Albion Park Rail
- Northern Territory
ASP -23.81 133.90 38 Alice Springs
DRW -12.41 130.88 57 Darwin
ELC -12.02 135.57 18 Elcho Island
GTE -13.97 136.46 20 Groote Eylandt
KFG -17.43 130.81 0 Kalkarindji
KTR -14.52 132.38 19 Katherine
HOK -18.34 130.64 0 Lajamanu | Hooker Creek
LEL -12.50 135.81 3 Lake Evella | Gapuwiyak
MNG -12.06 134.23 27 Maningrida
MCV -16.44 136.08 16 McArthur River Mine | Here’s Your Chance Mine
SNB -11.42 130.65 14 Milikapiti
MGT -12.09 134.89 17 Milingimbi | Millingimbi Island
GOV -12.27 136.82 28 Nhulunbuy | Gove
RAM -12.36 134.90 0 Ramingining
TCA -19.63 134.18 25 Tennant Creek
AYQ -25.19 130.98 15 Uluru | Yulara, Ayers Rock
- Queensland
AUU -13.35 141.72 22 Aurukun
BDD -10.15 142.17 24 Badu Island
ABM -10.95 142.46 22 Bamaga
BCI -23.57 145.30 18 Barcaldine
BEU -24.35 139.46 23 Bedourie
THG -24.49 150.58 3 Biloela | Thangool
BVI -25.90 139.35 23 Birdsville
BKQ -24.43 145.43 17 Blackall
GIC -9.23 142.22 22 Boigu Island
BQL -22.91 139.90 22 Boulia
BNE -27.38 153.12 82 Brisbane
BDB -24.91 152.32 42 Bundaberg
BUC -17.75 139.53 20 Burketown
CNS -16.88 145.75 61 Cairns | Great Barrier Reef
CTL -26.41 146.26 29 Charleville
CNJ -20.67 140.50 22 Cloncurry
CNC -10.05 143.07 23 Coconut Island
CUQ -13.76 143.11 17 Coen
CTN -15.44 145.18 27 Cooktown
CMA -28.03 145.62 27 Cunnamulla
NLF -9.58 143.78 22 Darnley Island
DMD -17.94 138.82 27 Doomadgee
EMD -23.57 148.18 29 Emerald
GLT -23.87 151.23 37 Gladstone
OOL -28.17 153.51 58 Gold Coast
HTI -20.36 148.95 23 Hamilton Island | Whitsundays
HIS -20.06 148.88 0 Hayman Island
HVB -25.32 152.88 39 Hervey Bay
HID -10.59 142.29 32 Horn Island
HGD -20.82 144.23 23 Hughenden
JCK -20.67 141.72 22 Julia Creek
KRB -17.46 140.83 16 Karumba
KWM -15.49 141.75 22 Kowanyama
KUG -10.23 142.22 25 Kubin
IRG -12.79 143.30 20 Lockhart River
LRE -23.43 144.28 29 Longreach
UBB -9.95 142.20 20 Mabuiag Island
MKY -21.17 149.18 47 Mackay
MOV -22.06 148.08 26 Moranbah
ONG -16.66 139.18 24 Mornington Island
ISA -20.67 139.49 41 Mount Isa
MYI -9.92 144.05 21 Murray Island
NTN -17.68 141.07 27 Normanton
OKY -27.41 151.74 9 Oakey
PMK -18.76 146.58 32 Palm Island
EDR -14.90 141.61 19 Pormpuraaw
PPP -20.49 148.55 25 Proserpine | Whitsundays, Airlie Beach
ULP -26.61 144.25 23 Quilpie
RCM -20.70 143.12 23 Richmond
ROK -23.38 150.48 44 Rockhampton
RMA -26.55 148.77 31 Roma
SBR -9.38 142.63 22 Saibai Island
SGO -28.05 148.60 21 St George | Saint George
MCY -26.59 153.08 53 Sunshine Coast | Maroochydore, Noosa
XTG -27.99 143.81 21 Thargomindah
WTB -27.56 151.79 46 Toowoomba
TSV -19.25 146.77 59 Townsville
SYU -10.21 142.82 20 Warraber Island | Sue Islet
WEI -12.68 141.92 19 Weipa
WNR -25.41 142.67 23 Windorah
WIN -22.36 143.09 20 Winton
XMY -9.90 142.77 20 Yam Island
OKR -9.75 143.41 23 Yorke Island
- South Australia
ADL -34.95 138.53 72 Adelaide
CED -32.13 133.71 21 Ceduna
CPD -29.04 134.72 20 Coober Pedy
KGC -35.71 137.52 18 Kangaroo Island | Kingscote
MGB -37.74 140.78 38 Mount Gambier
OLP -30.48 136.88 15 Olympic Dam
PUG -32.51 137.72 13 Port Augusta
PLO -34.61 135.88 36 Port Lincoln
PXH -29.72 135.52 0 Prominent Hill Mine | Mount Eba
WYA -33.06 137.51 34 Whyalla
- Tasmania
BWT -41.00 145.73 37 Burnie
DPO -41.17 146.43 36 Devonport
FLS -40.09 147.99 19 Flinders Island | Whitemark
HBA -42.84 147.51 54 Hobart
KNS -39.88 143.88 20 King Island
LST -41.54 147.21 47 Launceston
- Victoria
BXG -36.74 144.33 40 Bendigo
AVV -38.04 144.47 22 Geelong | Avalon
MEL,MEB,MBW -37.67 144.84 84 Melbourne | Essendon Fields
MQL -34.23 142.09 39 Mildura
MHU -37.05 147.33 0 Mount Hotham
PTJ -38.32 141.47 12 Portland
- Western Australia
ALH -34.94 117.81 39 Albany
BME -17.95 122.23 38 Broome
BQB -33.69 115.40 37 Busselton
CVQ -24.88 113.67 30 Carnarvon
CKW -22.35 119.64 0 Christmas Creek Mine
EPR -33.68 121.82 34 Esperance
LEA -22.24 114.09 13 Exmouth | Learmonth, Ningaloo
FIZ -18.18 125.56 25 Fitzroy Crossing
GET -28.80 114.71 37 Geraldton | Moonyoonooka
GYZ -28.03 123.82 12 Gruyere Mine | Cosmo Newbery
OOD -22.50 119.08 18 Gudai-Darri Mine
HCQ -18.23 127.67 18 Halls Creek
KAX -27.69 114.26 6 Kalbarri
KGI -30.79 121.46 35 Kalgoorlie | Broadwood
KQR -29.22 116.69 0 Karara
KTA -20.71 116.77 34 Karratha
KNX -15.78 128.71 33 Kununurra
LVO -28.61 122.43 20 Laverton
LER -27.84 120.70 4 Leinster
LNO -28.88 121.32 21 Leonora
MKR -26.61 118.55 19 Meekatharra
MJK -25.90 113.58 16 Monkey Mia | Denham, Shark Bay
MMG -28.12 117.84 21 Mount Magnet
ZNE -23.42 119.80 32 Newman
PBO -23.17 117.75 19 Paraburdoo
PER -31.94 115.97 80 Perth
PHE -20.38 118.63 34 Port Hedland
WUN -26.63 120.22 15 Wiluna
= AT Austria
GRZ 46.99 15.44 51 Graz
INN 47.26 11.34 48 Innsbruck
KLU 46.64 14.34 38 Klagenfurt
LNZ 48.24 14.19 41 Linz
SZG 47.79 13.00 51 Salzburg
VIE 48.11 16.57 78 Vienna | Wien
= AZ Azerbaijan
GYD 40.47 50.05 63 Baku
GBB 40.81 47.73 0 Gabala
GNJ 40.74 46.32 29 Ganja
LHL 39.88 46.36 0 Lachin
LLK 38.76 48.81 35 Lankaran
NAJ 39.19 45.46 35 Nakhchivan | Naxçıvan
= BS Bahamas
- Acklins
AXP 22.44 -73.97 16 Spring Point
- Bimini
BIM,NSB 25.70 -79.26 24 Bimini
- Cat Island
ATC 24.63 -75.67 19 Arthur’s Town
TBI 24.32 -75.45 19 Cat Island
- Central Abaco
MHH 26.51 -77.08 28 Marsh Harbour
TCB 26.75 -77.39 16 Treasure Cay
- Central Eleuthera
GHB 25.28 -76.33 19 Governor’s Harbour | Eleuthera
- Crooked Island and Long Cay
CRI 22.75 -74.18 13 Colonel Hill
- Exuma
GGT 23.56 -75.88 31 Exuma | George Town, Moss Town
- Grand Bahama
FPO 26.56 -78.70 33 Freeport
- Harbour Island
ELH 25.48 -76.68 29 North Eleuthera
- Inagua
IGA 20.98 -73.67 17 Matthew Town
- Long Island
LGI 23.18 -75.09 13 Long Island | Deadman’s Cay
SML 23.58 -75.27 17 Stella Maris
- Mayaguana
MYG 22.38 -73.01 17 Mayaguana | Abraham Bay Settlement
- New Providence
NAS 25.04 -77.47 60 Nassau
- North Andros
ASD 24.70 -77.80 6 Andros Town
CCZ 25.42 -77.88 0 Chub Cay
SAQ 25.05 -78.05 11 San Andros | Andros Island
- San Salvador
ZSA 24.06 -74.52 13 San Salvador Island
- South Andros
TZN 24.16 -77.59 8 South Andros
- South Eleuthera
RSD 24.89 -76.18 19 Rock Sound
= BH Bahrain
BAH 26.27 50.64 68 Bahrain | Manama
= BD Bangladesh
BZL 22.80 90.30 39 Barishal | Barisal
CGP 22.25 91.81 63 Chittagong | Chattogram
CXB 21.46 91.96 46 Cox’s Bazar
DAC 23.84 90.40 78 Dhaka
JSR 23.18 89.16 44 Jessore | Jashore
RJH 24.44 88.62 46 Rajshahi
SPD 25.76 88.91 43 Saidpur
ZYL 24.96 91.86 45 Sylhet
= BB Barbados
BGI 13.07 -59.49 47 Barbados | Bridgetown
= BY Belarus
BQT 52.11 23.90 29 Brest
GME 52.53 31.02 31 Gomel | Homyel’
MSQ 53.89 28.04 66 Minsk
MVQ 53.95 30.10 29 Mogilev | Mahiliou
= BE Belgium
ANR 51.19 4.46 60 Antwerp | Antwerpen, Anvers
BRU 50.90 4.48 76 Brussels | Bruxelles, Brussel, Zaventem
CRL 50.46 4.46 60 Charleroi
KJK 50.82 3.21 26 Kortrijk | Wevelgem
LGG 50.64 5.44 47 Liège | Grâce-Hollogne
OST 51.20 2.87 39 Ostend
= BZ Belize
BZE,TZA 17.54 -88.30 56 Belize City
BGK 16.52 -88.41 0 Big Creek
CUK 17.74 -88.03 29 Caye Caulker
CYC 17.68 -88.04 12 Caye Chapel | Cay Chapel
CZH 18.38 -88.41 26 Corozal
DGA 16.98 -88.23 36 Dangriga
INB 16.53 -88.44 26 Independence
ORZ 18.05 -88.58 14 Orange Walk
PLJ 16.54 -88.36 34 Placencia
PND 16.10 -88.81 29 Punta Gorda
SPR 17.91 -87.97 42 San Pedro | Ambergris Caye
= BJ Benin
COO 6.36 2.38 55 Cotonou | Porto-Novo
= BM Bermuda
BDA 32.36 -64.68 39 Bermuda | Hamilton
= BT Bhutan
BUT 27.56 90.75 24 Jakar
PBH 27.40 89.42 32 Paro | Thimphu
YON 27.26 91.51 20 Trashigang | Yongphulla
= BO Bolivia
CCA -16.98 -65.15 9 Chimoré
CIJ -11.04 -68.78 35 Cobija
CBB -17.42 -66.18 63 Cochabamba
GYA -10.89 -65.38 36 Guayaramerín
LPB -16.51 -68.19 68 La Paz
ORU -17.96 -67.08 43 Oruro
PSZ -18.98 -57.82 0 Puerto Suarez
RIB -11.01 -66.08 38 Riberalta
RBQ -14.43 -67.50 27 Rurrenabaque
VVI,SRZ -17.64 -63.14 68 Santa Cruz de la Sierra
SRE -19.25 -65.15 49 Sucre
TJA -21.56 -64.70 47 Tarija
TDD -14.82 -64.92 47 Trinidad
UYU -20.44 -66.86 12 Uyuni | Quijarro
BYC -21.96 -63.65 28 Yacuiba
= BA Bosnia and Herzegovina
BNX 44.94 17.30 42 Banja Luka | Mahovljani
OMO 43.28 17.85 35 Mostar
SJJ 43.82 18.33 55 Sarajevo
TZL 44.46 18.72 43 Tuzla | Dubrave Gornje
= BW Botswana
FRW -21.16 27.47 38 Francistown
GBE -24.56 25.92 50 Gaborone
BBK -17.83 25.17 30 Kasane
MUB -19.97 23.43 41 Maun
SWX -18.37 21.83 12 Shakawe
= BR Brazil
- Acre
CZS -7.60 -72.77 39 Cruzeiro do Sul
RBR -9.87 -67.89 51 Rio Branco
- Alagoas
MCZ -9.51 -35.79 61 Maceió
- Amapá
MCP 0.05 -51.07 47 Macapá
- Amazonas
BAZ -0.98 -62.92 17 Barcelos
RBB -4.41 -59.60 19 Borba
CAF -4.87 -66.90 31 Carauari
CIZ -4.13 -63.13 33 Coari
ERN -6.64 -69.88 26 Eirunepé
LBR -7.28 -64.77 37 Lábrea
MAO -3.04 -60.05 71 Manaus
MNX -5.81 -61.28 20 Manicoré
MBZ -3.37 -57.72 28 Maués
PIN -2.67 -56.78 31 Parintins
IRZ -0.38 -64.99 16 Santa Isabel do Rio Negro
SJL -0.15 -66.99 34 São Gabriel da Cachoeira
TBT -4.26 -69.94 38 Tabatinga
TFF -3.38 -64.72 39 Tefé
- Bahia
BRA -12.08 -45.01 42 Barreiras
IOS -14.82 -39.03 46 Ilhéus
LEC -12.48 -41.28 13 Lençóis
PAV -9.40 -38.25 24 Paulo Afonso
BPS -16.44 -39.08 49 Porto Seguro
SSA -12.91 -38.32 70 Salvador
TXF -17.52 -39.67 32 Teixeira de Freitas
UNA -15.35 -39.00 27 Una
VAL -13.30 -38.99 23 Valença
VDC -14.91 -40.91 49 Vitória da Conquista
- Ceará
ARX -4.57 -37.81 26 Aracati
FOR -3.78 -38.53 68 Fortaleza
JJD -2.91 -40.36 27 Jericoacoara | Cruz
JDO -7.22 -39.27 45 Juazeiro do Norte
- Distrito Federal
BSB -15.87 -47.92 75 Brasília
- Espírito Santo
GUZ -20.65 -40.49 24 Guarapari
VIX -20.26 -40.28 56 Vitória
- Goiás
CLV -17.73 -48.61 36 Caldas Novas
GYN -16.63 -49.22 63 Goiânia
RVD -17.83 -50.96 34 Rio Verde
- Maranhão
IMP -5.53 -47.46 48 Imperatriz
SLZ -2.59 -44.24 58 São Luís
- Mato Grosso
GGB -14.02 -52.15 28 Água Boa
AFL -9.87 -56.11 16 Alta Floresta
AIR -10.19 -59.46 25 Aripuanã
BPG -15.86 -52.39 28 Barra do Garças
CGB -15.65 -56.12 65 Cuiabá
JIA -11.42 -58.70 29 Juína
ROO -16.58 -54.72 42 Rondonópolis
OPS -11.89 -55.59 45 Sinop
SMT -12.48 -55.67 40 Sorriso
TGQ -14.66 -57.44 16 Tangara
- Mato Grosso do Sul
BYO -21.25 -56.45 30 Bonito
CGR -20.47 -54.67 57 Campo Grande
CMG -19.01 -57.67 39 Corumbá
DOU -22.20 -54.93 40 Dourados
PMG -22.55 -55.70 23 Ponta Porã
TJL -20.75 -51.68 39 Três Lagoas
- Minas Gerais
AAX -19.56 -46.96 24 Araxá
CNF -19.64 -43.97 77 Belo Horizonte
GVR -18.90 -41.98 44 Governador Valadares
IPN -19.47 -42.49 27 Ipatinga
IZA,JDF -21.51 -43.17 46 Juiz de Fora
MOC -16.71 -43.82 50 Montes Claros
PYT -17.24 -46.88 23 Paracatu
UBA -19.77 -47.96 46 Uberaba
UDI -18.88 -48.23 58 Uberlândia
- Pará
GGF -1.48 -52.58 33 Almeirim
ATM -3.25 -52.25 40 Altamira
BEL -1.38 -48.48 67 Belém
BVS -1.64 -50.44 39 Breves
ITB -4.24 -56.00 47 Itaituba
JRT -2.19 -56.09 32 Juruti
MAB -5.37 -49.14 47 Marabá
MTE -2.00 -54.07 27 Monte Alegre
MEU -0.89 -52.60 7 Monte Dourado
OBI 2.22 -55.94 28 Óbidos | Aldeia Tiriós
ORX -1.71 -55.84 31 Oriximiná
JPE -3.02 -47.32 23 Paragominas
CKS -6.12 -50.00 42 Parauapebas
TMT -1.49 -56.40 20 Porto Trombetas
OPP -0.70 -47.34 19 Salinópolis
STM -2.42 -54.79 51 Santarém
TUR -3.79 -49.72 24 Tucuruí
- Paraíba
CJZ -6.88 -38.62 21 Cajazeiras
CPV -7.27 -35.90 49 Campina Grande
JPA -7.15 -34.95 58 João Pessoa
- Paraná
CAC -25.00 -53.50 48 Cascavel
CWB -25.53 -49.18 68 Curitiba
IGU -25.59 -54.49 52 Foz do Iguaçu
FBE -26.06 -53.06 23 Francisco Beltrão
GGJ -24.08 -54.19 18 Guaíra
LDB -23.33 -51.13 54 Londrina
MGF -23.48 -52.02 49 Maringá
PTO -26.22 -52.69 22 Pato Branco
PGZ -25.18 -50.14 41 Ponta Grossa
TOW -24.69 -53.70 25 Toledo
UMU -23.80 -53.31 24 Umuarama
UVI -26.23 -51.07 20 União da Vitória
- Pernambuco
CAU -8.28 -36.01 45 Caruaru
FEN -3.85 -32.42 16 Fernando de Noronha | Noronha
PNZ -9.36 -40.57 49 Petrolina
REC -8.13 -34.92 74 Recife
SET -8.06 -38.33 38 Serra Talhada
- Piauí
PHB -2.89 -41.73 38 Parnaíba
THE -5.06 -42.82 56 Teresina
- Rio de Janeiro
GDR -22.98 -44.31 32 Angra dos Reis
CFB -22.92 -42.07 42 Cabo Frio
CAW -21.70 -41.30 48 Campos dos Goytacazes
MEA -22.34 -41.77 37 Macaé
GIG,SDU -22.81 -43.25 83 Rio de Janeiro
- Rio Grande do Norte
MVF -5.20 -37.36 42 Mossoró
NAT -5.77 -35.37 59 Natal
- Rio Grande do Sul
CEL -29.37 -50.83 19 Canela
CXJ -29.20 -51.19 46 Caxias do Sul
PFB -28.24 -52.33 45 Passo Fundo
PET -31.72 -52.33 43 Pelotas
POA -29.99 -51.17 69 Porto Alegre
RIA -29.71 -53.69 42 Santa Maria
SRA -27.91 -54.52 22 Santa Rosa
GEL -28.28 -54.17 35 Santo Ângelo
URG -29.78 -57.04 38 Uruguaiana
- Rondônia
OAL -11.50 -61.45 37 Cacoal
JPR -10.87 -61.85 40 Ji Paraná
PVH -8.71 -63.90 52 Porto Velho
BVH -12.69 -60.10 39 Vilhena
- Roraima
BVB 2.85 -60.69 46 Boa Vista
- Santa Catarina
XAP -27.13 -52.66 48 Chapecó
FLN -27.67 -48.55 58 Florianópolis
JJG -28.68 -49.06 30 Jaguaruna
JOI -26.22 -48.80 51 Joinville
LAJ -27.78 -50.28 26 Lages
NVT -26.88 -48.65 45 Navegantes
- São Paulo
ARU -21.14 -50.42 43 Araçatuba
AQA -21.81 -48.13 25 Araraquara
JTC -22.16 -49.07 46 Bauru
VCP -23.01 -47.13 78 Campinas
QDV -23.18 -46.94 35 Jundiaí
MII -22.20 -49.93 43 Marília
PPB -22.18 -51.42 45 Presidente Prudente
RAO -21.13 -47.77 56 Ribeirão Preto
SJP -20.82 -49.41 52 São José do Rio Preto
SJK -23.23 -45.86 33 São José dos Campos
GRU,CGH -23.43 -46.47 93 São Paulo
SOD -23.48 -47.49 33 Sorocaba
- Sergipe
AJU -10.98 -37.07 56 Aracaju
- Tocantins
AUX -7.23 -48.24 39 Araguaína
PMW -10.29 -48.36 49 Palmas
= VG British Virgin Islands
EIS 18.45 -64.54 37 Tortola | Road Town, Beef Island
VIJ 18.45 -64.43 0 Virgin Gorda | Spanish Town
= BN Brunei
BWN 4.94 114.93 43 Bandar Seri Begawan
= BG Bulgaria
BOJ 42.57 27.52 45 Burgas
PDV 42.07 24.85 29 Plovdiv
SOF 42.70 23.42 63 Sofia
VAR 43.23 27.83 50 Varna
= BF Burkina Faso
BOY 11.16 -4.33 48 Bobo-Dioulasso
OUA 12.35 -1.51 63 Ouagadougou
= BI Burundi
BJM -3.32 29.32 52 Bujumbura
GID -3.42 29.91 21 Gitega
KRE -2.54 30.09 14 Kirundo
= KH Cambodia
BBM 13.10 103.22 24 Battambang
DSY 10.91 103.23 0 Dara Sakor | Ta Noun
KTI 11.36 104.92 59 Phnom Penh | PNH
SAI 13.37 104.22 43 Siem Reap | Angkor Wat, REP
KOS 10.57 103.63 36 Sihanoukville | Preah Sihanouk
= CM Cameroon
BFX 5.54 10.35 36 Bafoussam
DLA 4.01 9.72 62 Douala
GOU 9.33 13.37 37 Garoua
MVR 10.45 14.26 45 Maroua
NGE 7.36 13.56 45 Ngaoundéré
NSI 3.72 11.55 60 Yaoundé
= CA Canada
- Alberta
YBY 54.30 -110.74 10 Bonnyville
YYC 51.12 -114.01 76 Calgary
YEG 53.31 -113.58 68 Edmonton
YPY 58.77 -111.12 18 Fort Chipewyan
YMM 56.65 -111.22 34 Fort McMurray
YQU 55.18 -118.89 37 Grande Prairie
YOJ 58.62 -117.17 24 High Level
YQL 49.63 -112.80 40 Lethbridge
YLL 53.31 -110.07 31 Lloydminster
YXH 50.02 -110.72 38 Medicine Hat
YPE 56.23 -117.45 10 Peace River
YZU 54.14 -115.79 11 Whitecourt
- British Columbia
YXX 49.03 -122.36 22 Abbotsford
YAL 50.58 -126.92 2 Alert Bay
YAA 52.45 -125.30 0 Anahim Lake
YBF 48.84 -125.14 1 Bamfield
YBW 48.75 -123.23 0 Bedwell Harbour
ZEL 52.19 -128.16 19 Bella Bella
QBC 52.39 -126.60 19 Bella Coola
YPZ 54.38 -125.95 5 Burns Lake
YBL,YHH 49.95 -125.27 35 Campbell River
YCG 49.30 -117.63 28 Castlegar
YQQ 49.71 -124.89 32 Comox
YXC 49.61 -115.78 35 Cranbrook
YDQ 55.74 -120.18 19 Dawson Creek
YDL 58.42 -130.03 2 Dease Lake
YYE 58.84 -122.60 20 Fort Nelson
YXJ 56.24 -120.74 34 Fort St. John | Fort Saint John
SYF 49.15 -123.70 8 Gabriola Island
YMF 48.89 -123.39 0 Galiano Island
YGG 48.85 -123.50 25 Ganges | Salt Spring Island
YGN 50.84 -126.78 0 Greenway Sound | Broughton Island
YKA 50.70 -120.45 45 Kamloops
YLW 49.96 -119.38 52 Kelowna
YAQ 48.82 -123.61 22 Maple Bay
ZMT 54.03 -132.13 17 Masset
YAV 48.85 -123.30 0 Mayne Island | Miners Bay
YCD,ZNA 49.05 -123.87 46 Nanaimo
YYF 49.46 -119.60 36 Penticton
YZT 50.68 -127.37 27 Port Hardy
YMP 50.57 -127.03 6 Port McNeill
YPW,WPL 49.83 -124.50 31 Powell River
YXS 53.88 -122.67 46 Prince George
YPR 54.29 -130.45 29 Prince Rupert
XQU 49.34 -124.39 12 Qualicum Beach
YQZ 53.03 -122.51 25 Quesnel
YZP 53.25 -131.81 15 Sandspit
YAJ 48.80 -123.18 0 Saturna Island
YYD 54.82 -127.18 25 Smithers
YIG 50.39 -125.14 0 Stuart Island
YTG 50.89 -126.83 0 Sullivan Bay
YXT 54.47 -128.58 33 Terrace
YBQ 48.97 -123.66 0 Thetis Island
YAZ,YTP 49.08 -125.78 20 Tofino
YZZ 49.06 -117.61 26 Trail
YVR,CXH 49.19 -123.18 75 Vancouver
YYJ,YWH 48.65 -123.43 57 Victoria
YWS 50.14 -122.95 24 Whistler
YWL 52.18 -122.05 29 Williams Lake
- Manitoba
YBV 52.36 -97.02 0 Berens River
YDV 51.78 -96.69 0 Bloodvein River
YBR 49.91 -99.95 35 Brandon
YBT 57.89 -101.68 0 Brochet
YYQ 58.74 -94.07 17 Churchill
YCR 54.61 -97.76 0 Cross Lake
YDN 51.10 -100.05 11 Dauphin
YFO 54.68 -101.68 25 Flin Flon
YGX 56.36 -94.71 20 Gillam
YGO 54.56 -94.49 0 Gods Lake Narrows
ZGI 54.84 -94.08 2 Gods River
ILF 56.05 -95.62 0 Ilford
YIV 53.86 -94.65 0 Island Lake
XLB 58.61 -101.47 0 Lac Brochet
YYL 56.86 -101.08 0 Lynn Lake
YNE 53.96 -97.84 9 Norway House
YOH 54.93 -95.28 5 Oxford House
XPK 55.75 -101.27 0 Pukatawagan
YRS 54.17 -93.56 0 Red Sucker Lake
ZTM 55.86 -92.08 0 Shamattawa
XSI 56.79 -98.91 0 South Indian Lake
YST 53.85 -94.85 0 St. Theresa Point
XTL 58.71 -98.51 0 Tadoule Lake
YQD 53.97 -101.09 25 The Pas
YTH 55.80 -97.86 29 Thompson
YWG 49.91 -97.24 66 Winnipeg
- New Brunswick
ZBF 47.63 -65.74 26 Bathurst | South Tetagouche
YFC 45.87 -66.53 41 Fredericton
YQM 46.11 -64.68 44 Moncton
YSJ 45.32 -65.89 40 Saint John
- Newfoundland and Labrador
YBI 53.47 -55.79 19 Black Tickle
YRF 53.68 -57.04 19 Cartwright
YHG 52.77 -56.11 1 Charlottetown
ZUM 53.56 -64.11 21 Churchill Falls
YDF 49.21 -57.40 34 Deer Lake
YQX 48.94 -54.57 30 Gander
YYR 53.32 -60.43 40 Goose Bay | Happy Valley
YHO 55.45 -60.23 24 Hopedale
YMN 55.08 -59.19 24 Makkovik
YMH 52.30 -55.85 1 Mary’s Harbour
YDP 56.55 -61.68 24 Nain
YNP 55.91 -61.18 26 Natuashish
YHA 52.53 -56.29 2 Port Hope Simpson
YSO 54.91 -59.79 23 Postville
YRG 54.18 -58.46 20 Rigolet
YAY 51.39 -56.08 25 St. Anthony
YYT 47.62 -52.75 50 St. John’s
YFX 52.37 -55.67 1 St. Lewis
YWK 52.92 -66.86 28 Wabush
YWM 52.57 -55.78 0 Williams Harbour
- Northwest Territories
LAK 68.22 -135.01 25 Aklavik
YCK 67.02 -126.13 19 Colville Lake
YWJ 65.21 -123.44 25 Deline
YGH 66.24 -128.65 24 Fort Good Hope
ZFM 67.41 -134.86 3 Fort McPherson
YFS 61.76 -121.24 22 Fort Simpson
YSM 60.02 -111.96 28 Fort Smith
YRA 64.12 -117.31 18 Gamèti
YHY 60.84 -115.78 28 Hay River
YEV 68.30 -133.48 35 Inuvik
YSG 62.42 -110.68 21 Lutselk’e
YVQ 65.28 -126.80 29 Norman Wells
YPC 69.36 -124.08 1 Paulatuk
YSY 71.99 -125.24 0 Sachs Harbour
ZFN 64.91 -125.57 23 Tulita
YHI 70.76 -117.81 15 Ulukhaktok
YFJ 64.19 -114.08 18 Wekweètì
YLE 63.13 -117.25 20 Whatì
YZF 62.46 -114.44 51 Yellowknife
- Nova Scotia
YHZ 44.88 -63.51 61 Halifax
YQY 46.16 -60.05 40 Sydney | Cape Breton, Glace Bay
- Nunavut
YAB 73.01 -85.05 27 Arctic Bay
YEK 61.09 -94.07 27 Arviat
YBK 64.30 -96.08 26 Baker Lake
YCB 69.11 -105.14 27 Cambridge Bay
YCS 63.35 -90.73 19 Chesterfield Inlet
YCY 70.49 -68.52 24 Clyde River
YZS 64.19 -83.36 20 Coral Harbour
YHK 68.64 -95.85 26 Gjoa Haven
YGZ 76.43 -82.91 19 Grise Fiord
YGT 69.36 -81.82 25 Igloolik
YFB 63.76 -68.56 43 Iqaluit
YLC 62.85 -69.88 19 Kimmirut
YTE 64.23 -76.53 24 Kinngait | Cape Dorset
YBB 68.54 -89.81 26 Kugaaruk
YCO 67.82 -115.14 23 Kugluktuk
YUT 66.52 -86.23 22 Naujaat | Repulse Bay
YXP 66.14 -65.71 27 Pangnirtung
YIO 72.69 -77.97 28 Pond Inlet
YVM 67.55 -64.03 21 Qikiqtarjuaq
YRT 62.81 -92.12 37 Rankin Inlet
YRB 74.72 -94.97 24 Resolute
YSK 56.54 -79.25 16 Sanikiluaq
YUX 68.78 -81.24 23 Sanirajak | Hall Beach
YYH 69.55 -93.58 23 Taloyoak
YXN 62.24 -92.60 17 Whale Cove
- Ontario
YAX 53.85 -89.58 0 Angling Lake
YAT 52.93 -82.43 5 Attawapiskat
YLK 44.49 -79.55 25 Barrie
XBE 53.97 -91.03 0 Bearskin Lake
YTL 53.82 -89.90 0 Big Trout Lake | Kitchenuhmaykoosib Inninuwug First Nation
YAC 51.73 -91.82 0 Cat Lake
YVZ 52.66 -94.06 17 Deer Lake
YHD 49.83 -92.74 20 Dryden
YFA 52.20 -81.70 3 Fort Albany
YAG 48.66 -93.44 29 Fort Frances
YFH 51.56 -87.91 0 Fort Hope
YER 56.02 -87.68 0 Fort Severn
YHM 43.17 -79.93 20 Hamilton
XKS 53.52 -88.64 0 Kasabonika
ZKE 52.28 -81.68 7 Kashechewan
KEW 52.99 -92.84 0 Keewaywin
YQK 49.79 -94.36 32 Kenora
KIF 53.01 -89.86 0 Kingfisher Lake
YKF 43.46 -80.38 16 Kitchener | Waterloo, Breslau
YLH 52.20 -87.93 0 Lansdowne House
YXU 43.03 -81.15 49 London
YMO 51.29 -80.61 4 Moosonee
YQA 44.98 -79.31 0 Muskoka | Gravenhurst
MSA 53.44 -91.76 0 Muskrat Dam
YQN 50.18 -86.70 0 Nakina
YYB 46.36 -79.42 37 North Bay
YNO 52.49 -92.97 14 North Spirit Lake
YOG 51.66 -85.90 0 Ogoki Post | Marten Falls First Nation
YOW 45.32 -75.67 65 Ottawa
YPO 54.99 -85.44 0 Peawanuck
YPQ 44.23 -78.36 22 Peterborough
YPL 51.45 -90.21 0 Pickle Lake
YPM 51.82 -93.97 19 Pikangikum
YHP 52.11 -94.26 17 Poplar Hill
YRL 51.07 -93.79 27 Red Lake
ZRJ 52.94 -91.31 18 Round Lake | North Caribou Lake First Nation
ZPB 53.89 -92.20 15 Sachigo Lake
ZSJ 53.06 -93.34 19 Sandy Lake
YAM 46.48 -84.51 43 Sault Ste. Marie
YXL 50.11 -91.91 35 Sioux Lookout
YCM 43.19 -79.17 24 St. Catharines | Niagara-on-the-Lake
YSB 46.63 -80.80 48 Sudbury
SUR 52.71 -88.54 0 Summer Beaver
YQT 48.37 -89.32 51 Thunder Bay
YTS 48.57 -81.38 37 Timmins
YYZ,YTZ 43.68 -79.63 84 Toronto
YWP 52.96 -87.37 0 Webequie
YVV 44.75 -81.11 0 Wiarton
YQG 42.28 -82.96 47 Windsor
WNN 52.89 -89.29 0 Wunnummin Lake | Wunnumin Lake
- Prince Edward Island
YYG 46.29 -63.13 35 Charlottetown
- Quebec
AKV 60.82 -78.15 25 Akulivik
YPJ 59.30 -69.60 21 Aupaluk
YBC 49.13 -68.20 30 Baie-Comeau
YBX 51.44 -57.19 21 Blanc-Sablon
YVB 48.07 -65.46 6 Bonaventure
YHR 50.47 -59.64 0 Chevery
YMT 49.77 -74.53 23 Chibougamau
YKU 53.81 -78.92 17 Chisasibi
ZEM 52.23 -78.52 0 Eastmain
YGP 48.77 -64.48 29 Gaspé
YND 45.52 -75.56 0 Gatineau
YGV 50.28 -63.61 7 Havre-St-Pierre | Havre-Saint-Pierre
YPH 58.47 -78.08 27 Inukjuak
YIK 62.42 -77.93 25 Ivujivik
XGR 58.71 -65.99 23 Kangiqsualujjuaq
YWB 61.59 -71.93 27 Kangiqsujuaq
YKG 60.03 -70.00 24 Kangirsuk
YVP 58.10 -68.43 34 Kuujjuaq
YGW 55.28 -77.77 22 Kuujjuarapik
ZGS 50.26 -60.67 19 La Romaine | Le Golfe-du-Saint-Laurent
ZLT 50.83 -58.98 0 La Tabatière
YGR 47.43 -61.78 29 Magdalen Islands | Îles de la Madeleine
YYY 48.61 -68.21 27 Mont-Joli
YUL,YMX,YHU 45.47 -73.74 78 Montreal
YNA 50.19 -61.79 0 Natashquan
YNS 51.69 -76.14 0 Nemiscau
YIF 51.21 -58.66 20 Pakuashipi | St-Augustin
YPN 49.84 -64.29 1 Port-Menier
YPX 60.05 -77.29 31 Puvirnituq
YQC 61.05 -69.62 25 Quaqtaq
YQB 46.79 -71.39 56 Quebec City
YGL 53.63 -77.70 18 Radisson | La Grande Rivière
YRJ 48.52 -72.27 12 Roberval
YUY 48.21 -78.84 31 Rouyn-Noranda
YBG 48.33 -70.99 40 Saguenay
YZG 62.18 -75.67 27 Salluit
YKL 54.81 -66.81 16 Schefferville
YZV 50.22 -66.27 43 Sept-Îles
YTQ 58.67 -69.96 23 Tasiujaq
ZTB 50.67 -59.38 0 Tête-à-la-Baleine
YUD 56.54 -76.52 23 Umiujaq
YVO 48.05 -77.78 38 Val-d’Or
YKQ 51.47 -78.76 0 Waskaganish
YNC 53.01 -78.83 0 Wemindji
- Saskatchewan
ZFD 59.33 -107.18 20 Fond-du-Lac
YVC 55.15 -105.26 33 La Ronge
YNL 58.28 -104.08 20 Points North Landing
YPA 53.21 -105.67 42 Prince Albert
YQR 50.43 -104.66 46 Regina
YXE 52.17 -106.70 54 Saskatoon
YSF 59.25 -105.84 23 Stony Rapids
YBE 59.56 -108.48 18 Uranium City
ZWL 58.11 -103.17 19 Wollaston Lake
- Yukon
YDA 64.04 -139.13 24 Dawson City
YOC 67.57 -139.84 19 Old Crow
YQH 60.12 -128.82 5 Watson Lake
YXY 60.71 -135.07 35 Whitehorse
= CV Cape Verde | Cabo Verde
BVC 16.14 -22.89 22 Boa Vista | Rabil
SFL 14.89 -24.48 29 Fogo | São Filipe
MMO 15.16 -23.21 22 Maio
RAI 14.94 -23.48 50 Praia | Santiago
SID 16.74 -22.95 20 Sal | Espargos
SNE 16.59 -24.28 14 São Nicolau | Preguiça
VXE 16.83 -25.06 16 São Vicente | Mindelo, São Pedro
= BQ Caribbean Netherlands
BON 12.13 -68.27 15 Bonaire | Kralendijk
SAB 17.65 -63.22 15 Saba | Zion’s Hill
EUX 17.50 -62.98 18 Sint Eustatius | Statia, Oranjestad
= KY Cayman Islands
CYB 19.69 -79.88 21 Cayman Brac | West End
GCM 19.29 -81.36 47 Grand Cayman | George Town
= CF Central African Republic
BGF 4.40 18.52 49 Bangui
= TD Chad
AEH 13.85 20.84 5 Abéché
FYT 17.92 19.11 25 Faya-Largeau
MQQ 8.63 16.07 32 Moundou
NDJ 12.13 15.03 59 N’Djamena
= CL Chile
- Antofagasta
ANF -23.45 -70.45 53 Antofagasta
CJC -22.50 -68.90 49 Calama
- Araucanía
ZPC -39.29 -71.92 16 Pucón
ZCO -38.93 -72.65 47 Temuco
- Arica and Parinacota
ARI -18.35 -70.34 45 Arica
- Atacama
CPO -27.26 -70.78 42 Copiapó
ESR -26.31 -69.77 0 El Salvador
- Aysén
BBA -45.92 -71.69 18 Balmaceda | Coyhaique
- Bío-Bío
CCP -36.77 -73.06 50 Concepción
LSQ -37.40 -72.43 31 Los Ángeles
- Coquimbo
LSC -29.92 -71.20 46 La Serena
- Los Lagos
MHC -42.34 -73.72 33 Castro | Dalcahue
ZOS -40.61 -73.06 37 Osorno
PMC -41.44 -73.09 51 Puerto Montt
- Los Ríos
ZAL -39.65 -73.09 38 Valdivia
- Magallanes
PNT -51.67 -72.53 28 Puerto Natales
PUQ -53.00 -70.85 44 Punta Arenas
- Santiago
SCL -33.39 -70.79 81 Santiago
- Tarapacá
IQQ -20.54 -70.18 49 Iquique
- Valparaíso
IPC -27.17 -109.42 24 Easter Island | Rapa Nui, Hanga Roa, Isla De Pascua
= CN China
- Anhui
AQG 30.58 117.05 51 Anqing
BFY 33.17 117.06 34 Bengbu
JUH 30.74 117.69 47 Chizhou
FUG 32.88 115.73 56 Fuyang | Yingzhou
HFE 31.99 116.98 75 Hefei
TXN 29.73 118.26 50 Huangshan
WHA 31.10 118.67 50 Wuhu
- Beijing
PEK,PKX 40.08 116.60 93 Beijing
- Chongqing
CKG 29.71 106.65 85 Chongqing | Jiangbei
JIQ 29.51 108.83 41 Qianjiang
WXN 30.80 108.43 59 Wanzhou
CQW 29.47 107.69 36 Wulong
WSK 31.07 109.71 38 Wushan
- Fujian
FOC 25.93 119.67 70 Fuzhou | Changle
LCX 25.68 116.75 48 Longyan
JJN 24.80 118.59 65 Quanzhou
SQJ 26.43 117.83 48 Sanming | Shaxian
WUS 27.70 118.00 40 Wuyishan
XMN 24.54 118.13 73 Xiamen
- Gansu
DNH 40.16 94.81 46 Dunhuang
JGN 39.86 98.34 46 Jiayuguan
JIC 38.54 102.35 41 Jinchang
LHW 36.52 103.62 73 Lanzhou
LNL 33.79 105.79 38 Longnan
IQN 35.80 107.60 52 Qingyang
THQ 34.56 105.86 55 Tianshui
GXH 34.82 102.62 15 Xiahe | Gannan
YZY 38.80 100.68 45 Zhangye
- Guangdong
FUO 23.08 113.07 65 Foshan
CAN 23.39 113.30 91 Guangzhou
HUZ 23.05 114.60 62 Huizhou
MXZ 24.26 116.10 53 Meizhou
SWA 23.55 116.50 69 Shantou | Jieyang
HSC 24.98 113.42 34 Shaoguan
SZX 22.64 113.80 88 Shenzhen
ZHA 21.48 110.59 62 Zhanjiang
ZUH 22.01 113.38 67 Zhuhai
- Guangxi
AEB 23.72 106.96 47 Baise
BHY 21.54 109.29 54 Beihai
KWL 25.22 110.04 61 Guilin
HCJ 24.80 107.71 0 Hechi
LZH 24.21 109.39 56 Liuzhou
NNG 22.60 108.18 74 Nanning
WUZ 23.40 111.09 49 Wuzhou | Tangbu
YLX 22.43 110.12 50 Yulin
- Guizhou
AVA 26.26 105.87 46 Anshun
BFJ 27.27 105.47 54 Bijie
KWE 26.54 106.80 73 Guiyang
KJH 26.97 107.99 42 Kaili | Huangping
LLB 25.45 107.96 15 Libo | Qiannan
HZH 26.32 109.15 14 Liping
LPF 26.61 104.98 50 Liupanshui
TEN 27.88 109.31 39 Tongren
ACX 25.08 104.96 53 Xingyi
WMT,ZYI 27.96 106.44 65 Zunyi
- Hainan
HAK 19.93 110.46 70 Haikou
BAR 19.14 110.45 48 Qionghai
SYX 18.30 109.41 63 Sanya
- Hebei
CDE 41.12 118.07 49 Chengde
HDG 36.52 114.42 54 Handan
BPE 39.67 119.06 48 Qinhuangdao
SJW 38.28 114.70 71 Shijiazhuang
TVS 39.72 118.00 58 Tangshan
ZQZ 40.74 114.93 50 Zhangjiakou
- Heilongjiang
DQA 46.75 125.14 55 Daqing
FYJ 48.20 134.36 30 Fuyuan
HRB 45.62 126.25 78 Harbin
HEK 50.17 127.31 41 Heihe
JGD 50.37 124.12 39 Jiagedaqi
JMU 46.84 130.46 47 Jiamusi
JSJ 47.11 132.66 13 Jiansanjiang
JXA 45.29 131.19 46 Jixi
OHE 52.92 122.42 0 Mohe
MDG 44.53 129.57 48 Mudanjiang
NDG 47.23 123.91 54 Qiqihar
DTU 48.44 126.13 13 Wudalianchi
LDS 47.75 129.02 39 Yichun
- Henan
HQQ 35.87 114.46 35 Anyang
LYA 34.74 112.39 57 Luoyang
NNY 32.98 112.62 59 Nanyang
XAI 32.54 114.08 56 Xinyang
CGO 34.53 113.85 77 Zhengzhou
- Hubei
ENH 30.32 109.49 47 Enshi
EHU 30.34 115.04 26 Ezhou
SHS 30.29 112.45 50 Jingzhou | Shashi
HPG 31.63 110.34 33 Shennongjia
WDS 32.59 110.91 62 Shiyan
WUH 30.77 114.21 82 Wuhan
XFN 32.15 112.29 59 Xiangyang
YIH 30.55 111.48 59 Yichang
- Hunan
CGD 28.92 111.64 57 Changde
CSX 28.19 113.22 73 Changsha
HCZ 25.75 112.85 33 Chenzhou
HNY 26.72 112.62 55 Hengyang | Nanyue
HJJ 27.44 109.70 47 Huaihua
WGN 26.81 110.64 49 Shaoyang | Wugang
DXJ 28.50 109.52 0 Xiangxi
LLF 26.34 111.61 49 Yongzhou
YYA 29.31 113.28 53 Yueyang
DYG 29.10 110.44 55 Zhangjiajie
- Inner Mongolia
AXF 38.75 105.58 47 Alxa Left Banner | Bayanhot
RHT 39.23 101.55 41 Alxa Right Banner | Badanjilin
YIE 47.31 119.91 32 Arxan | Wenquan
BAV 40.56 110.00 66 Baotou
RLK 40.93 107.74 16 Bayannur
CIF 42.16 118.84 50 Chifeng
EJN 42.02 101.00 24 Ejina Banner | Ejin Banner
ERL 43.42 112.09 30 Erenhot
HET 40.48 111.57 72 Hohhot
HUO 45.49 119.41 14 Holingol
HLD 49.21 119.82 48 Hulunbuir | Hailar
NZH 49.57 117.33 36 Manzhouli
DSN 39.49 109.86 62 Ordos
TGO 43.56 122.20 46 Tongliao
HLH 46.20 122.01 45 Ulanhot
UCB 41.13 113.11 43 Ulanqab
WUA 39.79 106.80 43 Wuhai
XIL 43.92 115.96 43 Xilinhot | Xilin Hot
NZL 47.87 122.77 42 Zhalantun
- Jiangsu
CZX 31.92 119.78 67 Changzhou
HIA 33.79 119.13 64 Huai’an
LYG 34.41 119.18 60 Lianyungang
NKG 31.74 118.87 80 Nanjing
NTG 32.07 120.98 65 Nantong
WUX 31.50 120.43 72 Wuxi
XUZ 34.06 117.56 58 Xuzhou
YNZ 33.43 120.21 60 Yancheng
YTY 32.56 119.72 68 Yangzhou
- Jiangxi
KOW 25.85 114.78 60 Ganzhou
JDZ 29.34 117.18 49 Jingdezhen
JGS 26.86 114.74 51 Jinggangshan | Ji’an
JIU 29.48 115.80 35 Jiujiang
KHN 28.86 115.90 68 Nanchang
SQD 28.38 117.96 52 Shangrao
YIC 27.80 114.31 54 Yichun
- Jilin
DBC 45.51 123.02 42 Baicheng
NBS 42.07 127.60 41 Baishan
CGQ 44.00 125.68 72 Changchun
YSQ 44.93 124.55 36 Songyuan
TNH 42.05 125.73 45 Tonghua
YNJ 42.88 129.45 48 Yanji
- Liaoning
AOG 41.11 122.85 56 Anshan
CNI 39.27 122.67 21 Changhai
CHG 41.54 120.43 45 Chaoyang | Shuangta
DLC 38.97 121.54 77 Dalian
DDG 40.03 124.29 50 Dandong
JNZ 40.94 121.28 51 Jinzhou
SHE 41.64 123.48 79 Shenyang
YKH 40.54 122.36 46 Yingkou
- Ningxia
GYU 36.08 106.22 47 Guyuan
INC 38.32 106.39 69 Yinchuan
ZHY 37.57 105.15 52 Zhongwei
- Qinghai
HXD 37.13 97.27 13 Delingha
GOQ 36.40 94.79 43 Golmud
GMQ 34.42 100.30 13 Golog | Maqin
HTT 38.20 90.84 29 Huatugou | Mengnai
HBQ 38.01 100.65 28 Qilian | Haibei
XNN 36.53 102.04 70 Xining | Haidong
YUS 32.84 97.04 15 Yushu
- Shaanxi
AKA 32.76 108.87 49 Ankang
HZG 33.13 107.20 50 Hanzhong
LLV 37.68 111.14 58 Luliang
XIY 34.44 108.76 86 Xi’an
ENY 36.48 109.46 50 Yan’an
UYN 38.36 109.59 45 Yulin
YCU 35.12 111.03 58 Yuncheng
- Shandong
DOY 37.50 118.79 52 Dongying
HZA 35.21 115.74 52 Heze
TNA 36.86 117.22 76 Jinan
JNG 35.65 116.74 56 Jining
LYI 35.05 118.41 64 Linyi
TAO 36.36 120.09 76 Qingdao
RIZ 35.41 119.32 52 Rizhao
WEF 36.65 119.12 63 Weifang
WEH 37.19 122.23 56 Weihai
YNT 37.66 120.98 72 Yantai
ZZH 34.91 117.41 20 Zaozhuang | Taozhuang
- Shanghai
PVG,SHA 31.14 121.81 95 Shanghai
- Shanxi
CIH 36.25 113.13 52 Changzhi
DAT 40.06 113.48 61 Datong
LFQ 36.13 111.64 54 Linfen
SZH 39.27 112.69 30 Shuozhou
TYN 37.75 112.63 74 Taiyuan
WUT 38.60 112.97 47 Xinzhou
- Sichuan
AHJ 32.53 102.35 6 Aba Hongyuan | Longri Nongmuchang, Ngawa
BZX 31.74 106.64 56 Bazhong
CTU,TFU 30.56 103.95 88 Chengdu
DCY 29.32 100.06 14 Daocheng
DZH,DAX 31.05 107.44 56 Dazhou
GZG 31.76 99.55 15 Garzê
GYS 32.39 105.69 50 Guangyuan
JZH 32.85 103.68 14 Jiuzhaigou | Ngawa
KGT 30.14 101.74 36 Kangding
LZG 31.50 106.03 20 Langzhong
LSG 29.44 103.75 32 Leshan
LZO 29.03 105.47 60 Luzhou
MIG 31.43 104.74 60 Mianyang
NAO 30.80 106.16 57 Nanchong
PZI 26.54 101.80 49 Panzhihua
XIC 27.99 102.18 54 Xichang | Liangshan
YBP 28.86 104.53 55 Yibin
- Tianjin
TSN 39.12 117.35 79 Tianjin
- Tibet
BPX 30.55 97.11 38 Chamdo | Qamdo, Bangda
LXA 29.30 90.91 61 Lhasa
NGQ 32.10 80.05 30 Ngari | Gar, Shiquanhe
LZY 29.30 94.34 42 Nyingchi
LGZ 28.42 92.35 0 Shannan
RKZ 29.35 89.30 36 Shigatse | Xigaze
DDR 28.60 86.80 22 Tingri | Xigaze
- Xinjiang
AKU 41.26 80.29 56 Aksu | Aqsu
AAT 47.75 88.09 45 Altay | Jinshanlu
ACF 40.43 81.26 24 Aral | Ala’er
BPL 44.90 82.30 46 Bole
KJI 48.22 87.00 33 Burqin
FYN 46.80 89.51 30 Fuyun
HMI 42.84 93.67 47 Hami
HJB 42.98 84.00 19 Hejing
HTN 37.04 79.86 52 Hotan | Gujangbagh
KRY 45.47 84.95 50 Karamay
KHG 39.54 76.02 53 Kashgar
KRL 41.61 86.14 59 Korla
KCA 41.68 82.87 41 Kuqa | Xincheng
IQM 38.23 85.47 32 Qiemo
JBK 44.17 89.55 0 Qitai
RQA 38.97 88.01 29 Ruoqiang
QSZ 38.25 77.06 46 Shache
SHF 44.24 85.89 50 Shihezi
TCG 46.67 83.34 42 Tacheng
HQL 37.66 75.29 11 Tashkurgan | Tashqorghan, Tashikuergan
TWC 39.89 79.23 47 Tumxuk
TLQ 43.03 89.10 42 Turpan
URC 43.91 87.48 72 Urumqi
NLT 43.43 83.38 41 Xinyuan
YIN 43.96 81.33 50 Yining | Ili
YTW 36.81 81.78 15 Yutian
ZFL 43.09 81.22 0 Zhaosu
- Yunnan
BSD 25.05 99.17 56 Baoshan
CWJ 23.28 99.37 16 Cangyuan
DLU 25.65 100.32 50 Dali
JHG 21.97 100.76 49 Jinghong | Xishuangbanna
KMG 25.11 102.94 83 Kunming
JMJ 22.42 99.78 17 Lancang
LJG 26.68 100.24 53 Lijiang
LNJ 23.74 100.03 47 Lincang
LUM 24.40 98.53 38 Mangshi | Dehong
NLH 27.54 100.76 15 Ninglang
SYM 22.79 100.96 48 Pu’er
DIG 27.79 99.68 19 Shangri-La | Diqing
TCZ 24.94 98.49 21 Tengchong
WNH 23.56 104.33 48 Wenshan
ZAT 27.21 103.69 51 Zhaotong
- Zhejiang
HGH 30.24 120.43 81 Hangzhou
JNH 30.70 120.66 35 Jiaxing | Xiuzhou
NGB 29.83 121.46 70 Ningbo
JUZ 28.97 118.90 54 Quzhou
HYN 28.56 121.43 58 Taizhou | Huangyan
WNZ 27.91 120.85 69 Wenzhou
YIW 29.34 120.03 62 Yiwu
HSN 29.93 122.36 56 Zhoushan
= CX Christmas Island
XCH -10.45 105.69 21 Christmas Island | Flying Fish Cove
= CC Cocos Islands
CCK -12.19 96.83 16 Cocos Islands | Keeling, West Island
= CO Colombia
- Amazonas
LCR -1.46 -72.80 0 La Chorrera
LPD -1.32 -69.58 3 La Pedrera
LET -4.19 -69.94 34 Leticia
TCD -2.90 -69.75 0 Tarapacá
- Antioquia
APO 7.81 -76.72 40 Apartadó | Carepa
MDE,EOH 6.16 -75.42 74 Medellín
- Arauca
AUC 7.07 -70.74 39 Arauca
RVE 6.95 -71.86 15 Saravena
TME 6.45 -71.76 30 Tame
- Atlántico
BAQ 10.89 -74.78 55 Barranquilla
- Bogotá
BOG 4.70 -74.15 85 Bogotá
- Bolívar
CTG 10.44 -75.51 60 Cartagena
- Caldas
MZL 5.03 -75.46 48 Manizales
- Caquetá
FLA 1.59 -75.56 42 Florencia
SVI 2.15 -74.77 13 San Vicente del Caguán
- Casanare
EYP 5.32 -72.38 45 Yopal
- Cauca
GPI 2.57 -77.90 28 Guapí
PPN 2.45 -76.61 42 Popayán
- Cesar
HAY 8.25 -73.58 29 Aguachica
VUP 10.44 -73.25 50 Valledupar
- Chocó
BSC 6.20 -77.39 25 Bahía Solano
NQU 5.71 -77.26 21 Nuquí
UIB 5.69 -76.64 47 Quibdó
- Córdoba
MTR 8.82 -75.83 49 Montería
- Guainía
PDA 3.85 -67.91 26 Inírida
- Guaviare
SJE 2.58 -72.64 33 San José del Guaviare
- Huila
NVA 2.95 -75.29 49 Neiva
PTX 1.86 -76.09 31 Pitalito
- La Guajira
RCH 11.53 -72.93 39 Riohacha
- Magdalena
SMR 11.12 -74.23 51 Santa Marta
- Meta
LMC 2.18 -73.79 7 La Macarena
VVC 4.17 -73.61 49 Villavicencio
- Nariño
IPI 0.86 -77.67 37 Ipiales
PSO 1.40 -77.29 50 Pasto | Chachagüí
TCO 1.81 -78.75 40 Tumaco
- Norte de Santander
CUC 7.93 -72.51 52 Cúcuta
- Putumayo
PUU 0.51 -76.50 36 Puerto Asís
LQM -0.18 -74.77 30 Puerto Leguízamo
- Quindio
AXM 4.45 -75.77 47 Armenia
- Risaralda
PEI 4.81 -75.74 53 Pereira
- San Andrés and Providencia
PVA 13.36 -81.36 17 Providencia
ADZ 12.58 -81.71 44 San Andrés
- Santander
EJA 7.02 -73.81 40 Barrancabermeja
BGA 7.13 -73.18 55 Bucaramanga
- Sucre
CZU 9.33 -75.29 34 Corozal
TLU 9.51 -75.59 30 Tolú
- Tolima
IBE 4.42 -75.13 51 Ibagué
- Valle del Cauca
BUN 3.82 -76.99 40 Buenaventura
CLO 3.54 -76.38 68 Cali
- Vaupés
MVP 1.25 -70.23 32 Mitú
- Vichada
PCR 6.18 -67.49 31 Puerto Carreño
= KM Comoros | Comoro Islands
AJN -12.13 44.43 32 Anjouan | Ouani
NWA -12.30 43.77 6 Mohéli | Fomboni
HAH -11.53 43.27 46 Moroni
= CG Congo | Congo-Brazzaville
BZV -4.25 15.25 59 Brazzaville
PNR -4.82 11.89 55 Pointe-Noire
= CK Cook Islands
AIT -18.84 -159.76 21 Aitutaki
AIU -19.97 -158.12 2 Atiu
MHX -10.38 -161.00 0 Manihiki
MUK -20.14 -157.35 0 Mauke
MOI -19.84 -157.70 1 Mitiaro
RAR -21.20 -159.81 34 Rarotonga | Avarua
= CR Costa Rica
GLF 8.65 -83.18 10 Golfito
FON 10.47 -84.58 7 La Fortuna
LIR 10.59 -85.54 41 Liberia | Guanacaste
NOB 9.98 -85.65 0 Nosara | Nicoya
PJM 8.53 -83.30 0 Puerto Jiménez
LIO 9.96 -83.02 21 Puerto Limón
XQP 9.44 -84.13 25 Quepos | Manuel Antonio
SJO,SYQ 9.99 -84.21 59 San José
= CI Côte d’Ivoire | Ivory Coast
ABJ 5.26 -3.93 74 Abidjan
BYK 7.74 -5.07 49 Bouaké
HGO 9.39 -5.56 46 Korhogo
MJC 7.27 -7.59 35 Man
KEO 9.54 -7.56 28 Odienné
SPY 4.75 -6.66 46 San-Pedro
= HR Croatia
BWK 43.28 16.68 25 Brač | Gornji Humac
DBV 42.56 18.27 39 Dubrovnik
OSI 45.46 18.81 34 Osijek
PUY 44.89 13.92 37 Pula
RJK 45.22 14.57 37 Rijeka
SPU 43.54 16.30 49 Split
ZAD 44.10 15.35 38 Zadar
ZAG 45.74 16.07 60 Zagreb | Velika Gorica
= CU Cuba
- Camagüey
CMW 21.42 -77.85 42 Camagüey
- Ciego de Ávila
CCC 22.46 -78.33 14 Cayo Coco
- Cienfuegos
CFG 22.15 -80.41 26 Cienfuegos
- Granma
BYM 20.40 -76.62 26 Bayamo
MZO 20.29 -77.09 24 Manzanillo
- Guantánamo
BCA 20.37 -74.51 19 Baracoa
NBW 19.91 -75.21 34 Guantánamo
- Havana
HAV 22.99 -82.41 67 Havana | La Habana
- Holguín
HOG 20.79 -76.32 43 Holguín
- Isla de la Juventud
CYO 21.62 -81.55 12 Cayo Largo
GER 21.83 -82.78 31 Nueva Gerona
- Las Tunas
VTU 20.99 -76.94 26 Las Tunas
- Matanzas
VRA 23.03 -81.44 31 Varadero
- Sancti Spíritus
TND 21.79 -80.00 20 Trinidad
- Santiago de Cuba
SCU 19.97 -75.84 48 Santiago de Cuba
- Villa Clara
SNU 22.49 -79.94 42 Santa Clara
= CW Curaçao
CUR 12.19 -68.96 45 Curaçao | Willemstad
= CY Cyprus
ECN 35.15 33.51 22 Ercan | Northern Cyprus, Nicosia, Famagusta, Tymbou
LCA 34.88 33.62 49 Larnaca | Larnaka, Nicosia
PFO 34.72 32.49 36 Paphos
= CZ Czechia | Czech Republic
BRQ 49.15 16.69 45 Brno
JCL 48.95 14.43 23 České Budějovice
KLV 50.20 12.91 32 Karlovy Vary
OSR 49.70 18.11 46 Ostrava | Mošnov
PED 50.02 15.74 36 Pardubice
PRG 50.10 14.26 68 Prague | Praha
= DK Denmark
AAL 57.09 9.85 45 Aalborg
AAR 56.30 10.62 46 Aarhus | Tirstrup
BLL 55.74 9.16 38 Billund
RNN 55.06 14.76 35 Bornholm | Rønne
CPH,RKE 55.62 12.66 72 Copenhagen | København, Roskilde
EBJ 55.53 8.55 35 Esbjerg
KRP 56.30 9.10 23 Karup
BYR 57.28 11.00 0 Læsø
ODE 55.48 10.33 38 Odense
SGD 54.96 9.79 30 Sønderborg
= DJ Djibouti
JIB 11.55 43.16 54 Djibouti
= DM Dominica
DOM,DCF 15.55 -61.30 38 Dominica | Roseau, Canefield
= DO Dominican Republic
BRX 18.25 -71.12 22 Barahona
LRM 18.45 -68.91 39 La Romana
POP 19.76 -70.57 42 Puerto Plata
PUJ 18.57 -68.36 52 Punta Cana
AZS 19.27 -69.74 35 Samaná
STI 19.40 -70.60 59 Santiago
SDQ,JBQ 18.43 -69.67 68 Santo Domingo | La Isabela
= CD DR Congo | Democratic Republic of the Congo, DRC, Congo-Kinshasa, Zaire
- Équateur
MDK 0.02 18.29 42 Mbandaka
- Haut-Katanga
FBM -11.59 27.53 60 Lubumbashi
- Haut-Lomami
KMN -8.73 24.99 26 Kamina
- Haut-Uélé
IRP 2.83 27.59 49 Isiro
- Ituri
BUX 1.57 30.22 52 Bunia
- Kasaï
PFR -4.33 20.59 24 Ilebo
- Kasaï-Central
KGA -5.90 22.47 50 Kananga
- Kasaï-Oriental
MJM -6.12 23.57 51 Mbuji-Mayi
- Kinshasa
FIH -4.39 15.44 77 Kinshasa
- Kongo-Central
MNB -5.93 12.35 30 Moanda | Muanda
- Kwilu
FDU -3.31 17.38 26 Bandundu
KKW -5.04 18.79 31 Kikwit
- Lualaba
KWZ -10.77 25.51 33 Kolwezi
- Mai-Ndombe
INO -1.95 18.29 21 Inongo
- Maniema
KND -2.92 25.92 50 Kindu
- Nord-Kivu
BNC 0.57 29.47 30 Beni
GOM -1.67 29.24 47 Goma
- Nord-Ubangi
BDT 4.25 20.98 21 Gbadolite
- Sud-Kivu
BKY -2.31 28.81 42 Bukavu | Kamakombe
- Sud-Ubangi
GMA 3.24 19.77 40 Gemena
- Tanganyika
FMI -5.88 29.25 42 Kalemie
- Tshopo
FKI 0.48 25.34 57 Kisangani
- Tshuapa
BNB -0.29 20.88 20 Boende
= EC Ecuador
GPS -0.45 -90.27 17 Baltra Island | Galápagos, Isla Baltra
OCC -0.46 -76.99 33 Coca | Puerto Francisco de Orellana
CUE -2.89 -78.98 50 Cuenca
ESM 0.98 -79.63 27 Esmeraldas | Tachina
GYE -2.16 -79.88 68 Guayaquil
IBB -0.94 -90.95 0 Isabela Island | Galápagos, Puerto Villamil
LTX -0.91 -78.62 26 Latacunga
LOH -4.00 -79.37 28 Loja | La Toma
XMS -2.30 -78.12 16 Macas
MEC -0.95 -80.68 41 Manta
UIO -0.13 -78.35 70 Quito
SNC -2.21 -80.99 19 Salinas
SCY -0.91 -89.62 14 San Cristóbal Island | Galápagos, Puerto Baquerizo Moreno
ETR -3.44 -80.00 31 Santa Rosa
TUA 0.81 -77.71 22 Tulcán
= EG Egypt
- Alexandria
HBE 30.93 29.70 67 Alexandria
- Aswan
ABS 22.38 31.61 25 Abu Simbel
ASW 23.96 32.82 51 Aswan
- Asyut
ATZ 27.05 31.01 46 Asyut | Assiut
- Cairo
CAI,CCE 30.11 31.40 84 Cairo
- Giza
SPX 30.11 30.90 41 Giza | Al Jiza
- Luxor
LXR 25.67 32.71 49 Luxor
- Matruh
DBB 30.92 28.46 28 El Alamein | El Dabaa
MUH 31.32 27.22 38 Marsa Matruh
- North Sinai
AAC 31.06 33.83 26 El Arish
- Port Said
PSD 31.28 32.24 33 Port Said
- Red Sea
HRG 27.18 33.80 51 Hurghada
RMF 25.56 34.59 28 Marsa Alam
- Sohag
HMB 26.34 31.74 43 Sohag | Suhaj
- South Sinai
SSH 27.98 34.39 39 Sharm el Sheikh
TCP 29.59 34.78 15 Taba
= SV El Salvador
SAL,ILS 13.44 -89.06 60 San Salvador
= GQ Equatorial Guinea
BSG 1.91 9.81 26 Bata
OCS 0.91 9.33 0 Corisco
SSG 3.76 8.71 44 Malabo
GEM 1.68 11.02 10 Mongomo | Mengomeyén
NBN -1.41 5.62 8 San Antonio de Palé
= ER Eritrea
ASM 15.29 38.91 48 Asmara | Asmera
= EE Estonia
KDL 58.99 22.83 7 Kärdla
URE 58.23 22.51 26 Kuressaare
EPU 58.42 24.47 18 Pärnu
TLL,CHE 59.41 24.83 56 Tallinn
TAY 58.31 26.69 22 Tartu
= SZ Eswatini | Swaziland
SHO -26.36 31.72 43 Manzini | Mbabane, Mpaka
= ET Ethiopia
- Addis Ababa
ADD 8.98 38.80 85 Addis Ababa
- Afar
SZE 11.79 40.99 35 Semera | Samara
- Amhara
BJR 11.61 37.32 54 Bahir Dar
DBM 10.32 37.74 0 Debre Markos | Debremarcos
GDQ 12.52 37.43 52 Gondar | Gonder, Azezo
DSE 11.11 39.73 43 Kombolcha | Dessie
LLI 11.98 38.98 25 Lalibela | Girany Amba
- Benishangul-Gumuz
ASO 10.02 34.59 39 Asosa
- Dire Dawa
DIR 9.62 41.86 53 Dire Dawa
- Gambela
GMB 8.13 34.56 41 Gambela
- Oromia
GOB 7.12 40.05 24 Bale Robe | Goba
DEM 8.55 34.86 20 Dembidollo | Dembi Dolo
JIM 7.67 36.82 45 Jimma
- Sidama
AWA 7.10 38.40 48 Hawassa | Awasa
- Somali
GDE 5.94 43.58 36 Gode
JIJ 9.33 42.91 53 Jijiga
ABK 6.73 44.24 19 Kebri Dahar
HIL 6.08 44.76 0 Shilavo | Shilabo
- South West Ethiopia
MTF 6.96 35.55 21 Mizan Teferi
TIE 7.20 35.41 21 Tippi | Tepi
- Southern Ethiopia
AMH 6.04 37.59 42 Arba Minch
BCO 5.75 36.56 18 Jinka
- Tigray
AXU 14.15 38.77 23 Axum | Aksum
HUE 13.83 36.88 0 Humera | Akwi
MQX 13.47 39.53 53 Mekelle | Mek’ele
SHC 14.08 38.27 23 Shire | Inda Silase
= FK Falkland Islands
MPN -51.82 -58.45 13 Mount Pleasant
PSY -51.69 -57.78 6 Stanley
= FO Faroe Islands | Faeroe Islands
FAE 62.06 -7.28 34 Vágar | Tórshavn, Faroe Islands
= FJ Fiji
- Central
SUV -18.04 178.56 54 Suva | Nausori
- Eastern
ICI -17.74 -179.34 13 Cicia
KDV -19.06 178.16 16 Kadavu | Vunisea
KXF -17.35 179.42 13 Koro
LKB -18.20 -178.82 13 Lakeba
LEV -17.71 178.76 0 Levuka | Bureta
MFJ -18.57 179.95 0 Moala
NGI -18.12 179.34 0 Ngau
VBV -17.27 -178.98 13 Vanua Balavu | Vanuabalavu
- Northern
LBS -16.47 179.34 42 Labasa
SVU -16.80 179.34 33 Savusavu
TVU -16.69 -179.88 23 Taveuni | Matei
- Rotuma
RTA -12.48 177.07 19 Rotuma
- Western
PTF -17.78 177.20 0 Malolo Lailai | Plantation Island
MNF -17.67 177.10 0 Mana
NAN -17.76 177.44 54 Nadi
YAS -16.76 177.54 0 Yasawa
= FI Finland
- Åland Islands
MHQ 60.12 19.90 15 Mariehamn
- Central Finland
JYV 62.40 25.68 38 Jyväskylä
- Central Ostrobothnia
KOK 63.72 23.14 37 Kokkola
- Kainuu
KAJ 64.29 27.69 33 Kajaani
- Lapland
ENF 68.36 23.42 5 Enontekiö
IVL 68.61 27.41 26 Ivalo
KEM 65.78 24.58 33 Kemi
KTT 67.70 24.85 29 Kittilä
RVN 66.56 25.83 34 Rovaniemi | Lapland
- North Karelia
JOE 62.66 29.62 36 Joensuu
- North Ostrobothnia
KAO 65.99 29.24 29 Kuusamo
OUL 64.93 25.35 41 Oulu
- Northern Savonia
KUO 63.01 27.80 41 Kuopio
- Ostrobothnia
VAA 63.05 21.76 38 Vaasa
- Pirkanmaa
TMP 61.41 23.60 46 Tampere
- Satakunta
POR 61.46 21.80 34 Pori
- South Karelia
LPP 61.04 28.14 21 Lappeenranta
- Southern Savonia
SVL 61.94 28.95 17 Savonlinna
- Southwest Finland
TKU 60.51 22.26 48 Turku | Åbo
- Uusimaa
HEL 60.32 24.96 70 Helsinki | Helsingfors
= FR France
- Auvergne-Rhône-Alpes
NCY 45.93 6.10 19 Annecy
AUR 44.89 2.42 33 Aurillac
CMF 45.64 5.88 33 Chambéry
CFE 45.79 3.17 41 Clermont-Ferrand
GNB 45.36 5.33 38 Grenoble
LPY 45.08 3.76 35 Le Puy-en-Velay | Chaspuzac
LYS 45.73 5.09 65 Lyon | Colombier-Saugnieu
- Bourgogne-Franche-Comté
DLE 47.04 5.43 28 Dole
- Brittany
BES 48.45 -4.42 45 Brest
LRT 47.76 -3.44 26 Lorient
MXN 48.60 -3.82 20 Morlaix
UIP 47.97 -4.17 27 Quimper
RNS 48.07 -1.73 46 Rennes | Saint-Jacques-de-la-Lande
OUI 48.46 -5.06 0 Ushant | Ouessant, Lampaul
- Centre-Val de Loire
TUF 47.43 0.73 25 Tours
- Corsica
AJA 41.92 8.80 43 Ajaccio
BIA 42.55 9.48 42 Bastia
CLY 42.53 8.79 26 Calvi
FSC 41.50 9.10 24 Figari
- Grand Est
XCR 48.77 4.21 20 Châlons-en-Champagne
MLH 47.60 7.52 55 Mulhouse | EuroAirport
ETZ 48.98 6.25 38 Nancy | Goin
SXB 48.54 7.63 52 Strasbourg
- Hauts-de-France
BVA 49.45 2.11 48 Beauvais
LIL 50.57 3.10 52 Lille | Lesquin
- Île-de-France
CDG,ORY 49.01 2.55 87 Paris
- Normandy
CFR 49.18 -0.45 40 Caen
DOL 49.37 0.15 21 Deauville
- Nouvelle-Aquitaine
EGC 44.83 0.52 30 Bergerac
BIQ 43.47 -1.52 34 Biarritz
BOD 44.83 -0.72 57 Bordeaux
BVE 45.04 1.49 35 Brive-la-Gaillarde
LRH 46.18 -1.20 36 La Rochelle
LIG 45.86 1.18 38 Limoges
PUF 43.38 -0.42 43 Pau
PIS 46.59 0.31 37 Poitiers
- Occitanie
BZR 43.32 3.35 21 Béziers
CCF 43.22 2.31 19 Carcassonne
DCM 43.56 2.29 35 Castres
LDE 43.18 -0.01 16 Lourdes | Tarbes, Pyrénées
MEN 44.50 3.53 23 Mende
MPL 43.58 3.96 50 Montpellier
FNI 43.76 4.42 25 Nîmes
PGF 42.74 2.87 41 Perpignan
RDZ 44.41 2.48 29 Rodez
TLS 43.63 1.36 62 Toulouse
- Pays-de-la-Loire
NTE 47.15 -1.61 58 Nantes
SNR 47.31 -2.15 26 Saint-Nazaire
- Provence-Alpes-Côte-d’Azur
AVN 43.91 4.90 34 Avignon
MRS 43.44 5.21 68 Marseille | Marignane
NCE 43.66 7.22 62 Nice | Côte d’Azur
LTT 43.21 6.48 3 Saint-Tropez | La Môle
TLN 43.10 6.15 41 Toulon | Hyères
= GF French Guiana
CAY 4.82 -52.36 37 Cayenne | Matoury
MPY 3.66 -54.04 11 Maripasoula
LDX 5.48 -54.03 16 Saint-Laurent-du-Maroni
= PF French Polynesia
AHE -14.43 -146.26 18 Ahe
AAA -17.35 -145.51 17 Anaa
APK -15.58 -146.41 16 Apataki
AXR -15.25 -146.62 20 Arutua
BOB -16.44 -151.75 34 Bora Bora | Motu Mute
FHZ -15.99 -140.16 18 Fakahina
FAV -16.05 -145.66 20 Fakarava
FGU -15.82 -140.89 19 Fangatau
GMR -23.08 -134.89 17 Gambier Islands | Totegegie, Mangareva
HOI -18.07 -140.95 27 Hao | Otepa
HHZ -17.55 -142.61 19 Hikueru
AUQ -9.77 -139.01 29 Hiva Oa | Atuona
HUH -16.69 -151.02 35 Huahine | Fare
KHZ -15.78 -145.13 16 Kauehi
KKR -15.66 -146.88 17 Kaukura | Raitahiti
MKP -16.58 -143.66 22 Makemo
XMH -14.44 -146.07 19 Manihi
MVT -14.87 -148.71 17 Mataiva
MAU -16.43 -152.24 22 Maupiti
MOZ -17.49 -149.76 24 Moorea
NAU -14.18 -141.27 13 Napuka
NIU -16.12 -146.37 14 Niau | Naiu
NHV -8.80 -140.23 24 Nuku Hiva | Marquesas
PPT -17.55 -149.61 58 Papeete | Tahiti
PKP -14.81 -138.81 16 Puka-Puka | Pukapuka
RFP -16.72 -151.47 40 Raiatea | Uturoa
RVV -23.89 -147.66 17 Raivavae
RGI -14.95 -147.66 27 Rangiroa
RRR -16.05 -142.48 21 Raroia
REA -18.47 -136.44 10 Reao
RMT -22.64 -152.81 17 Rimatara
RUR -22.43 -151.36 20 Rurutu
TKP -14.71 -145.25 15 Takapoto
TKX -14.46 -145.02 17 Takaroa
TKV -17.36 -138.45 13 Tatakoto
TIH -15.12 -148.23 23 Tikehau | Tuherahera
TUB -23.37 -149.52 20 Tubuai
UAH -8.94 -139.55 13 Ua Huka
UAP -9.35 -140.08 14 Ua Pou
= GA Gabon
MVB -1.66 13.44 37 Franceville
GAX -2.79 10.05 25 Gamba
LBV 0.46 9.41 57 Libreville
MKU 0.58 12.89 16 Makokou
OYE 1.54 11.58 21 Oyem
POG -0.71 8.75 44 Port-Gentil
= GM Gambia
BJL 13.34 -16.65 36 Banjul
= GE Georgia
BUS 41.61 41.60 45 Batumi
KUT 42.18 42.49 43 Kutaisi | Kopitnari
SUI 42.86 41.13 21 Sukhumi | Sokhumi
TBS 41.67 44.95 61 Tbilisi
= DE Germany
- Baden-Württemberg
FDH 47.67 9.51 43 Friedrichshafen
FKB 48.78 8.08 50 Karlsruhe | Baden-Baden, Rheinmünster
MHG 49.47 8.51 41 Mannheim
STR 48.69 9.22 66 Stuttgart
- Bavaria
FMM 47.99 10.24 43 Memmingen
MUC 48.35 11.79 78 Munich | München
NUE 49.50 11.08 59 Nuremberg | Nürnberg
- Brandenburg
BER 52.36 13.50 79 Berlin | TXL
- Bremen
BRE 53.05 8.79 54 Bremen
- Hamburg
HAM 53.63 9.99 71 Hamburg
- Hesse
FRA 50.03 8.56 80 Frankfurt
KSF 51.42 9.39 46 Kassel | Calden
- Lower Saxony
BMR 53.72 7.37 2 Baltrum
BMK 53.60 6.71 9 Borkum
FCN 53.77 8.66 20 Cuxhaven | Wurster Nordseeküste
EME 53.39 7.23 20 Emden
HAJ 52.46 9.69 59 Hanover | Hannover
JUI 53.68 7.06 5 Juist
NOD 53.63 7.19 16 Norden | Norddeich
NRD 53.71 7.23 10 Norderney
AGE 53.78 7.92 4 Wangerooge
BWE 52.32 10.56 30 Wolfsburg | Braunschweig
- Mecklenburg-Vorpommern
HDF 53.88 14.15 34 Heringsdorf | Usedom, Zirchow
RLG 53.92 12.28 47 Rostock | Laage
- North Rhine-Westphalia
CGN 50.87 7.14 67 Cologne | Köln
DTM 51.52 7.61 65 Dortmund
DUS 51.29 6.77 71 Düsseldorf
FMO 52.13 7.69 53 Münster | Greven
PAD 51.61 8.62 41 Paderborn | Büren
NRN 51.60 6.14 38 Weeze
- Rhineland-Palatinate
HHN 49.95 7.26 22 Frankfurt-Hahn | Frankfurt am Main
- Saarland
SCN 49.21 7.11 47 Saarbrücken
- Saxony
DRS 51.13 13.77 59 Dresden
LEJ 51.42 12.23 56 Leipzig | Schkeuditz
- Schleswig-Holstein
HEI 54.15 8.90 15 Heide | Oesterdeichstrich
HGL 54.19 7.92 4 Helgoland
LBC 53.81 10.72 40 Lübeck
GWT 54.91 8.34 29 Sylt | Westerland
- Thuringia
ERF 50.98 10.96 47 Erfurt
= GH Ghana
ACC 5.61 -0.17 68 Accra
KMS 6.71 -1.59 59 Kumasi
NYI 7.36 -2.33 22 Sunyani
TKD 4.90 -1.77 44 Takoradi
TML 9.55 -0.87 47 Tamale
= GI Gibraltar
GIB 36.15 -5.35 32 Gibraltar
= GR Greece
- Attica
ATH 37.94 23.94 70 Athens | Spata-Artemida
KIT 36.27 23.02 13 Kythira | Cythera, Kithira
- Central Greece
SKU 38.97 24.49 14 Skyros | Skiros
- Central Macedonia
SKG 40.52 22.97 56 Thessaloniki
- Crete
CHQ 35.53 24.15 38 Chania | Souda
HER 35.34 25.18 49 Heraklion | Irakleion
JSH 35.22 26.10 27 Sitia
- Eastern Macedonia and Thrace
AXD 40.86 25.96 35 Alexandroupoli
KVA 40.91 24.62 35 Kavala
- Epirus
IOA 39.70 20.82 35 Ioannina
PVK 38.93 20.77 32 Preveza | Lefkada
- Ionian Islands
CFU 39.60 19.91 40 Corfu | Kerkyra
EFL 38.12 20.50 35 Kefalonia | Cephalonia, Kefallinia
ZTH 37.75 20.88 31 Zakynthos | Zante
- North Aegean
JKH 38.34 26.14 34 Chios
JIK 37.68 26.35 21 Ikaria
LXS 39.92 25.24 19 Lemnos | Limnos
MJT 39.06 26.60 34 Mytilene | Lesbos
SMI 37.69 26.91 23 Samos
- Peloponnese
KLX 37.07 22.03 35 Kalamata
- South Aegean
JTY 36.58 26.38 19 Astypalaia
JKL 36.96 26.94 16 Kalymnos
AOK 35.42 27.15 29 Karpathos
KSJ 35.42 26.91 14 Kasos
KZS 36.14 29.58 13 Kastellorizo | Megisti, Kastelorizo
KGS 36.79 27.09 36 Kos
LRS 37.18 26.80 17 Leros
MLO 36.70 24.48 24 Milos
JMK 37.44 25.35 33 Mykonos
JNX 37.08 25.37 26 Naxos
PAS 37.02 25.11 32 Paros
RHO 36.41 28.09 45 Rhodes
JTR 36.40 25.48 28 Santorini | Thira, Fira
JSY 37.42 24.95 13 Syros
- Thessaly
JSI 39.18 23.50 25 Skiathos
VOL 39.22 22.79 35 Volos | Nea Anchialos
- Western Greece
GPA 38.15 21.43 38 Patras | Araxos
- Western Macedonia
KSO 40.45 21.28 29 Kastoria | Argos Orestiko
KZI 40.29 21.84 33 Kozani
= GL Greenland
- Avannaata
AOQ 72.89 -55.60 0 Aappilattoq
IKE 70.50 -51.30 0 Ikerasak
XIQ 69.08 -51.11 0 Ilimanaq
IOT 71.24 -53.56 0 Illorsuit
JAV 69.25 -51.05 37 Ilulissat
IUI 73.20 -56.01 0 Innarsuit
KGQ 72.38 -55.54 0 Kangersuatsiaq
NIQ 70.79 -53.66 0 Niaqornat
JUU 71.54 -53.21 0 Nuugaatsiaq
THU 76.53 -68.70 16 Pituffik
NAQ 77.49 -69.39 28 Qaanaaq | Thule
JQA 70.73 -52.70 30 Qaarsut
PQT 70.00 -51.30 0 Qeqertaq
SAE 70.81 -51.63 0 Saattut
SVR 76.02 -65.12 0 Savissivik
SRK 77.79 -70.64 0 Siorapaluk
TQA 73.37 -56.06 0 Tasiusaq
JUK 71.05 -51.89 0 Ukkusissat
JUV 72.79 -56.13 34 Upernavik
UMD 70.68 -52.11 0 Uummannaq
- Kujalleq
QUV 60.15 -44.29 0 Aappilattoq
LLU 60.46 -45.57 0 Alluitsup Paa
QUW 60.60 -45.38 0 Ammassivik
QFG 60.62 -45.91 0 Eqalugaarsuit
QFX 60.99 -45.43 0 Igaliku
JNN 60.14 -45.23 0 Nanortalik
JNS 60.92 -46.06 0 Narsaq
QFN 60.00 -44.66 0 Narsarmijit
UAK 61.16 -45.42 26 Narsarsuaq
JJU 60.76 -46.07 32 Qaqortoq
QJH 60.78 -47.16 0 Qassimiut
QOQ 60.54 -46.02 0 Saarloq
XEQ 60.19 -44.81 0 Tasiusak
- Qeqertalik
JEG 68.72 -52.78 29 Aasiaat
QCU 68.74 -52.34 0 Akunnaaq
QGQ 67.94 -53.62 0 Attu
QFI 68.15 -53.17 0 Iginniarfik
QJI 68.63 -51.83 0 Ikamiut
QRY 68.14 -53.44 0 Ikerassaarsuk
QPW 68.31 -53.46 0 Kangaatsiaq
QJE 68.86 -53.12 0 Kitsissuarsuit
JCH 68.82 -51.17 0 Qasigiannguit
JGO 69.25 -53.51 0 Qeqertarsuaq
- Qeqqata
SFJ 67.01 -50.72 35 Kangerlussuaq
JSU 65.41 -52.94 23 Maniitsoq
JHS 66.95 -53.73 31 Sisimiut
- Sermersooq
IOQ 65.55 -38.98 0 Isortoq
OBY 70.49 -21.97 0 Ittoqqortoormiit
JGR 61.23 -48.10 0 Kangilinnguit
KUS 65.57 -37.12 30 Kulusuk
KUZ 65.86 -37.00 0 Kuummiut
CNP 70.74 -22.65 23 Nerlerit Inaat | Constable Point, Scoresbysund, Jameson Land, Neerlerit Inaat
GOH 64.19 -51.68 44 Nuuk | Godthåb
JFR 62.01 -49.67 19 Paamiut
SGG 65.91 -36.38 0 Sermiligaaq
AGM 65.61 -37.62 0 Tasiilaq
TQI 65.89 -37.78 0 Tiniteqilaaq
= GD Grenada
CRU 12.48 -61.47 12 Carriacou
GND 12.00 -61.79 43 Grenada | Saint George’s
= GP Guadeloupe
BBR 16.01 -61.74 12 Basse-Terre
DSD 16.30 -61.08 0 La Désirade | Grande Anse
GBJ 15.87 -61.27 13 Marie-Galante | Grand-Bourg
PTP 16.27 -61.53 39 Pointe-à-Pitre
SFC 16.26 -61.26 13 Saint-François | St-François
= GU Guam
GUM 13.48 144.80 52 Guam | Hagåtña
= GT Guatemala
FRS 16.91 -89.87 33 Flores | Tikal, Santa Elena, San Benito
GUA 14.58 -90.53 64 Guatemala City
HUG 15.32 -91.51 22 Huehuetenango
PBR 15.73 -88.58 37 Puerto Barrios
AAZ 14.87 -91.50 26 Quetzaltenango | Quezaltenango
RER 14.52 -91.70 22 Retalhuleu
= GG Guernsey
ACI 49.71 -2.21 16 Alderney | Saint Anne
GCI 49.44 -2.60 44 Guernsey | Saint Peter Port
= GN Guinea
CKY 9.58 -13.61 59 Conakry
= GW Guinea-Bissau
OXB 11.89 -15.65 46 Bissau
= GY Guyana
GEO,OGL 6.50 -58.25 49 Georgetown | Ogle
KAI 5.18 -59.49 0 Kaieteur
LTM 3.37 -59.79 8 Lethem
= HT Haiti
CAP 19.73 -72.20 41 Cap-Haïtien
JEE 18.66 -74.17 35 Jérémie | Carrefour Sanon
CYA 18.27 -73.79 37 Les Cayes
PAP 18.58 -72.29 60 Port-au-Prince
= HN Honduras
GJA 16.45 -85.91 9 Guanaja
LCE 15.74 -86.85 47 La Ceiba
PEU 15.26 -83.78 22 Puerto Lempira
RTB 16.32 -86.52 33 Roatán | Coxen Hole
SAP 15.45 -87.92 59 San Pedro Sula
XPL,TGU 14.38 -87.62 58 Tegucigalpa | Palmerola
UII 16.11 -86.88 15 Utila
= HK Hong Kong
HKG,HHP 22.31 113.91 82 Hong Kong | Central and Western
= HU Hungary
SOB 46.69 17.16 5 Balaton | Hévíz, Sármellék, Keszthely
BUD 47.43 19.26 69 Budapest
DEB 47.49 21.62 41 Debrecen
PEV 45.99 18.24 25 Pécs
= IS Iceland
AEY 65.66 -18.07 36 Akureyri
EGS 65.28 -14.40 26 Egilsstaðir
GRY 66.55 -18.02 0 Grímsey
HFN 64.30 -15.23 0 Höfn
IFJ 66.06 -23.14 24 Ísafjörður
KEF,RKV 63.99 -22.61 56 Reykjavik
VEY 63.42 -20.28 15 Vestmannaeyjar
VPN 65.72 -14.85 3 Vopnafjörður
THO 66.22 -15.33 2 Þórshöfn
= IN India
- Andaman and Nicobar Islands
IXZ 11.64 92.73 42 Port Blair | Andaman
- Andhra Pradesh
CDP 14.51 78.77 45 Kadapa
KJB 15.72 78.17 46 Kurnool | Orvakal
RJA 17.11 81.81 52 Rajahmundry | Rajamahendravaram, Madhurapudi
TIR 13.63 79.54 52 Tirupati
VGA 16.53 80.80 57 Vijayawada
VTZ 17.97 83.50 58 Visakhapatnam | Vizag
- Arunachal Pradesh
HGI 26.97 93.64 20 Itanagar | Hollongi
- Assam
DIB 27.48 95.02 46 Dibrugarh
GAU 26.11 91.59 63 Guwahati
JRH 26.73 94.18 39 Jorhat
IXI 27.30 94.10 34 North Lakhimpur | Lilabari
IXS 24.91 92.98 43 Silchar
TEZ 26.71 92.78 36 Tezpur
- Bihar
DBR 26.19 85.92 47 Darbhanga
GAY 24.74 84.95 47 Gaya
PAT 25.59 85.09 63 Patna
- Chandigarh
IXC 30.67 76.79 62 Chandigarh
- Chhattisgarh
AHA 22.99 83.20 24 Ambikapur
PAB 21.99 82.11 44 Bilaspur
JGB 19.07 82.04 40 Jagdalpur
RPR 21.18 81.74 60 Raipur
- Dadra and Nagar Haveli and Daman and Diu
DIU 20.71 70.92 30 Diu
- Delhi
DEL 28.56 77.10 88 Delhi
- Goa
GOI,GOX 15.38 73.83 63 Goa | Vasco da Gama, Mopa
- Gujarat
AMD 23.08 72.63 77 Ahmedabad
BHU 21.75 72.19 46 Bhavnagar
BHJ 23.29 69.67 25 Bhuj
JGA 22.47 70.01 46 Jamnagar
IXY 23.11 70.10 33 Kandla
IXK 21.32 70.27 34 Keshod
PBD 21.65 69.66 40 Porbandar
HSR 22.38 71.04 53 Rajkot | RAJ
STV 21.12 72.74 63 Surat
BDQ 22.34 73.23 59 Vadodara
- Haryana
HSS 29.19 75.74 28 Hisar
- Himachal Pradesh
DHM 32.16 76.26 34 Dharamshala | Dharamsala, Kangra
KUU 31.88 77.15 29 Kullu | Manali, Kulu, Bhuntar
- Jammu and Kashmir
IXJ 32.69 74.84 51 Jammu
SXR 33.99 74.77 59 Srinagar
- Jharkhand
DGH 24.45 86.70 26 Deoghar
IXR 23.31 85.32 58 Ranchi
- Karnataka
IXG 15.86 74.62 52 Belagavi | Belgaum
BLR 13.20 77.71 82 Bengaluru | Bangalore
IXX 17.91 77.49 32 Bidar
HBX 15.36 75.08 56 Hubballi | Hubli
GBI 17.31 76.97 47 Kalaburagi | Gulbarga
IXE 12.95 74.89 53 Mangaluru | Mangalore
MYQ 12.23 76.65 54 Mysuru | Mysore
- Kerala
CNN 11.92 75.54 45 Kannur
COK 10.15 76.40 60 Kochi | Cochin
CCJ 11.14 75.96 56 Kozhikode | Calicut
TRV 8.48 76.92 58 Thiruvananthapuram | Trivandrum
- Ladakh
IXL 34.14 77.55 35 Leh
- Lakshadweep
AGX 10.82 72.18 25 Agatti
- Madhya Pradesh
BHO 23.29 77.34 60 Bhopal
GWL 26.29 78.23 54 Gwalior
IDR 22.72 75.80 65 Indore
JLR 23.18 80.05 54 Jabalpur
HJR 24.82 79.92 28 Khajuraho
REW 24.50 81.22 27 Rewa
- Maharashtra
AVR 20.81 77.72 32 Amravati
IXU 19.86 75.40 53 Aurangabad | Sambhajinagar
GDB 21.53 80.29 24 Gondia
JLG 20.96 75.63 30 Jalgaon
KLH 16.66 74.29 48 Kolhapur
LTU 18.41 76.46 29 Latur
BOM,NMI 19.09 72.87 86 Mumbai | Bombay
NAG 21.09 79.05 66 Nagpur
NDC 19.18 77.32 46 Nanded
ISK 20.12 73.91 55 Nashik
PNQ 18.58 73.92 68 Pune
SAG 19.69 74.37 36 Shirdi | Kakadi
SDW 16.00 73.53 0 Sindhudurg | Chipi
- Manipur
IMF 24.76 93.90 50 Imphal
- Meghalaya
SHL 25.70 91.98 41 Shillong
- Mizoram
AJL 23.84 92.62 46 Aizawl
- Nagaland
DMU 25.88 93.77 43 Dimapur
- Odisha
BBI 20.25 85.81 59 Bhubaneswar
JRG 21.91 84.05 44 Jharsuguda
UKE 20.10 83.18 0 Utkela | Bhawanipatna
- Pondicherry
PNY 11.97 79.81 45 Puducherry | Pondicherry
- Punjab
AIP 31.43 75.76 31 Adampur
ATQ 31.71 74.80 59 Amritsar
HWR 30.75 75.63 50 Ludhiana | LUH, Halwara
IXP 32.23 75.63 38 Pathankot
- Rajasthan
BKB 28.07 73.21 39 Bikaner
JAI 26.82 75.81 69 Jaipur
JSA 26.89 70.86 35 Jaisalmer
JDH 26.25 73.05 52 Jodhpur
KQH 26.59 74.81 44 Kishangarh | Ajmer
UDR 24.62 73.90 48 Udaipur
- Sikkim
PYG 27.23 88.59 30 Gangtok | Pakyong
- Tamil Nadu
MAA 12.99 80.17 77 Chennai | Madras
CJB 11.03 77.04 61 Coimbatore
IXM 9.83 78.09 57 Madurai
SXV 11.78 78.07 39 Salem
TCR 8.72 78.03 45 Thoothukudi | Tuticorin, Vagaikulam
TRZ 10.76 78.72 57 Tiruchirappalli | Trichy
- Telangana
HYD 17.23 78.43 80 Hyderabad
- Tripura
IXA 23.89 91.24 52 Agartala
- Uttar Pradesh
AGR 27.16 77.96 52 Agra
AYJ 26.75 82.16 20 Ayodhya | Faizabad
BEK 28.42 79.45 33 Bareilly
HDO 28.71 77.36 35 Ghaziabad
GOP 26.74 83.45 55 Gorakhpur
KNU 26.40 80.41 57 Kanpur
LKO 26.76 80.89 66 Lucknow
MZS 28.82 78.92 33 Moradabad
DXN 28.18 77.61 32 Noida | Jewar, Gautam Buddha Nagar
PGH 29.03 79.47 15 Pantnagar
IXD 25.44 81.73 57 Prayagraj | Allahabad
VSV 27.50 82.03 0 Shravasti
VNS 25.45 82.86 59 Varanasi | Benares
- Uttarakhand
DED 30.19 78.18 53 Dehradun
- West Bengal
IXB 26.68 88.33 37 Bagdogra | Siliguri, Darjeeling
RDP 23.62 87.24 50 Durgapur
CCU 22.65 88.45 77 Kolkata | Calcutta
= ID Indonesia
- Aceh
BTJ 5.53 95.42 47 Banda Aceh
LSR 3.39 97.86 0 Kutacane
LSW 5.23 96.95 40 Lhokseumawe | Lhok Seumawe
MEQ 4.04 96.25 34 Meulaboh | Kuala Pesisir
LKI 2.41 96.33 0 Simeulue | Lassihing, Lubang
FSH 2.27 97.97 19 Singkil
TXE 4.72 96.85 14 Takengon
- Bali
DPS -8.75 115.17 67 Bali | Denpasar, Kuta
- Bangka Belitung
PGK -2.16 106.14 52 Pangkal Pinang | Pangkalpinang
TJQ -2.74 107.75 44 Tanjung Pandan | Belitung
- Banten
CGK,HLP -6.13 106.66 89 Jakarta
- Bengkulu
BKS -3.86 102.34 47 Bengkulu
MPC -2.54 101.09 0 Mukomuko | Muko Muko
- Central Java
CXP -7.65 109.03 27 Cilacap
KWB -5.80 110.48 0 Karimunjawa
PWL -7.46 109.41 34 Purwokerto
SRG -6.97 110.37 64 Semarang
SOC -7.52 110.76 55 Surakarta | Solo
- Central Kalimantan
KLP -3.38 112.54 0 Kuala Pembuang | Seruyan
HMS -1.03 114.93 19 Muara Teweh
PKY -2.23 113.94 48 Palangkaraya
PKN -2.71 111.67 43 Pangkalan Bun | Pangkalanbuun, Pangkalanbun
SMQ -2.50 112.97 45 Sampit
TBM -1.47 113.08 0 Tumbang Samba
- Central Papua
UGU -3.74 137.03 0 Bilorai | Bilogai
NBX -3.40 135.39 36 Nabire
TIM -4.53 136.89 49 Timika | Tembagapura
- Central Sulawesi
OJU -0.87 121.63 31 Ampana | Tojo Una-Una
UOL 1.10 121.41 38 Buol
LUW -1.04 122.77 31 Luwuk | Luwok
MOH -2.20 121.66 43 Morowali
PLW -0.92 119.91 54 Palu
PSJ -1.41 120.66 26 Poso
TLI 1.12 120.79 47 Toli-Toli
- East Java
BWX -8.31 114.34 42 Banyuwangi | Rogojampi
JBB -8.24 113.69 41 Jember
DHX -7.75 111.95 28 Kediri
MLG -7.93 112.71 52 Malang
SUB -7.38 112.79 76 Surabaya
- East Kalimantan
BPN -1.27 116.89 63 Balikpapan
BXT 0.12 117.48 26 Bontang
DTD 0.81 114.53 0 Datah Dawai | Longpahangai, Datadawai
AAP -0.37 117.25 56 Samarinda
BEJ 2.15 117.43 22 Tanjung Redeb
- East Nusa Tenggara
ARD -8.13 124.60 18 Alor | Kabola
ABU -9.07 124.90 37 Atambua
ENE -8.85 121.66 44 Ende
KOE -10.17 123.67 62 Kupang
LBJ -8.48 119.89 50 Labuan Bajo | Komodo
LKA -8.27 123.00 15 Larantuka | Tiwatobi
MOF -8.64 122.24 41 Maumere | Waioti
RTI -10.77 123.08 15 Rote Island | Rotedale, Ba’a - Rote
RTG -8.60 120.48 34 Ruteng | Satar Tacik
TMC -9.41 119.24 36 Tambolaka | Radamata
WGP -9.67 120.30 36 Waingapu
- Gorontalo
GTO 0.64 122.85 45 Gorontalo
- Highland Papua
BUI -3.68 138.68 0 Bokondini | Bikondini
DEX -4.86 139.48 47 Dekai
OKL -4.91 140.63 17 Oksibil
WMX -4.10 138.95 40 Wamena
- Jambi
DJB -1.64 103.65 49 Jambi
BUU -1.54 102.18 33 Muara Bungo
KRC -2.09 101.47 28 Sungai Penuh
- Lampung
TKG -5.25 105.18 56 Bandar Lampung
- Maluku
AMQ -3.71 128.09 60 Ambon
DOB -5.77 134.21 27 Dobo
LUV -5.76 132.76 21 Langgur
NAM -3.14 126.98 33 Namlea | Namniwel
NRE -3.86 126.70 23 Namrole
SXK -7.85 131.34 29 Saumlaki
JIO -8.14 127.91 25 Tiakur
- North Kalimantan
LPU 1.71 114.97 0 Long Apung
LBW 3.90 115.69 0 Long Bawan
LNU 3.58 116.62 30 Malinau
TJS 2.84 117.37 33 Tanjung Selor
TRK 3.33 117.56 46 Tarakan
- North Maluku
OTI 2.05 128.32 6 Morotai
SQN -2.10 125.97 24 Sanana
TTE 0.83 127.38 54 Ternate
- North Sulawesi
LKM 0.89 124.03 0 Lolak
MDC 1.55 124.93 58 Manado
NAH 3.68 125.53 33 Tahuna | Tabukan Utara
- North Sumatra
AEG 1.40 99.43 6 Aekgadang | Padang Sidempuan
GNS 1.17 97.71 45 Gunungsitoli
KNO 3.64 98.87 71 Medan | Beringin
FLZ 1.56 98.89 37 Sibolga
DTB 2.26 98.99 17 Siborong-Borong | Lake Toba, Silangit
- Papua
BIK -1.19 136.11 41 Biak
DJJ -2.58 140.52 60 Jayapura | Sentani
ZRI -1.83 136.06 21 Serui
- Riau
DUM 1.61 101.43 29 Dumai
PKU 0.46 101.44 59 Pekanbaru
- Riau Islands
BTH 1.12 104.12 64 Batam
NTX 3.91 108.39 14 Ranai
TNJ 0.92 104.53 42 Tanjung Pinang
- South Kalimantan
BDJ -3.44 114.76 59 Banjarmasin | Banjarbaru
BTW -3.41 116.00 18 Batu Licin
KBU -3.29 116.16 17 Kotabaru | Stagen
TJG -2.22 115.44 0 Tanjung | Tanta-Tabalong
- South Papua
MKQ -8.52 140.42 46 Merauke
TMH -6.10 140.30 17 Tanah Merah
- South Sulawesi
UPG -5.08 119.55 75 Makassar
LLO -3.08 120.24 41 Palopo
KSR -6.18 120.44 14 Selayar | Benteng
TRT -3.18 119.92 14 Toraja
- South Sumatra
LLJ -3.29 102.91 35 Lubuklinggau | Lubuk Linggau
PLM -2.90 104.70 64 Palembang
PDO -3.29 103.88 0 Pendopo | Talang Gudang
- Southeast Sulawesi
BUW -5.49 122.57 37 Baubau | Bau Bau
KDI -4.08 122.42 50 Kendari
KXB -4.34 121.52 17 Kolaka | Pomalaa
WNI -5.29 123.64 15 Wangi-wangi
- Southwest Papua
RJM -0.42 130.77 0 Raja Ampat | Waisai
- West Java
BDO -6.90 107.58 62 Bandung
CJN -7.72 108.49 0 Cijulang
KJT -6.65 108.17 50 Majalengka | Kertajati
- West Kalimantan
KTG -1.82 109.96 19 Ketapang
NPO -0.35 111.75 0 Nanga Pinoh | Nangah Pinoh
PNK -0.15 109.40 60 Pontianak
PSU 0.83 112.94 12 Putussibau
SQG -0.05 111.46 34 Sintang
- West Nusa Tenggara
BMU -8.54 118.69 44 Bima
LOP -8.76 116.28 41 Lombok | Mataram, Gili Islands
SWQ -8.49 117.41 37 Sumbawa Besar
- West Papua
BXB -2.53 133.44 5 Babo | Irarututiga
FKQ -2.92 132.27 30 Fakfak
KNG -3.64 133.70 15 Kaimana
MKW -0.89 134.05 48 Manokwari
SOQ -0.89 131.29 55 Sorong
- West Sumatra
RKI -2.10 99.70 0 Mentawai Islands | Rokot, Sipura
PDG -0.79 100.28 58 Padang
- Yogyakarta
YIA,JOG -7.91 110.06 62 Yogyakarta
= IR Iran
- Alborz
PYK 35.78 50.83 36 Karaj
- Ardabil
ADU 38.33 48.42 49 Ardabil
PFQ 39.60 47.88 37 Parsabad
- Bushehr
PGU 27.38 52.74 33 Asaluyeh | Bandar-e ’Asaluyah, Khiyaroo
BUZ 28.94 50.83 44 Bushehr
KHK 29.26 50.32 18 Kharg | Khark
- Chaharmahal and Bakhtiari
CQD 32.30 50.84 31 Shahr-e Kord | Shahrekord
- East Azerbaijan
ACP 37.35 46.13 34 Maragheh
TBZ 38.13 46.24 60 Tabriz
- Fars
JAR 28.59 53.58 31 Jahrom
LFM 27.37 53.19 31 Lamerd
LRR 27.67 54.38 38 Lar
SYZ 29.54 52.59 65 Shiraz
- Gilan
RAS 37.32 49.62 53 Rasht
- Golestan
GBT 36.91 54.40 38 Gorgan
- Hamadan
HDM 34.87 48.56 31 Hamadan
- Hormozgan
AEU 25.88 55.03 21 Abu Musa
BND 27.22 56.38 56 Bandar Abbas
BDH 26.53 54.82 31 Bandar Lengeh | Bandar-e Lengeh
JSK 25.65 57.80 14 Jask
KIH 26.53 53.98 43 Kish
LVP 26.81 53.35 6 Lavan Island | Jazireh-ye Lavan
GSM 26.75 55.90 15 Qeshm
SXI 25.91 54.54 5 Sirri Island | Siri
- Ilam
IIL 33.59 46.40 34 Ilam
- Isfahan
IFN 32.76 51.88 64 Isfahan
KKS 33.90 51.58 42 Kashan
- Kerman
BXR 29.08 58.45 37 Bam
JYR 28.72 57.68 9 Jiroft
KER 30.27 56.95 58 Kerman
RJN 30.30 56.05 39 Rafsanjan
SYJ 29.55 55.67 35 Sirjan
- Kermanshah
KSH 34.35 47.16 53 Kermanshah
- Khuzestan
ABD 30.37 48.23 45 Abadan
AWZ 31.34 48.76 57 Ahvaz
DEF 32.43 48.40 48 Dezful
MRX 30.56 49.15 25 Mahshahr
- Kohgiluyeh and Boyer-Ahmad
GCH 30.33 50.83 37 Gachsaran | Dogonbadan
YES 30.70 51.54 29 Yasuj
- Kurdistan
SDG 35.25 47.01 41 Sanandaj
- Lorestan
KHD 33.44 48.28 44 Khorramabad
- Mazandaran
NSH 36.66 51.46 32 Nowshahr
RZR 36.91 50.69 35 Ramsar
SRY 36.64 53.19 47 Sari
- North Khorasan
BJB 37.49 57.31 41 Bojnord | Bojnurd
- Razavi Khorasan
MHD 36.23 59.64 68 Mashhad
AFZ 36.17 57.60 42 Sabzevar
- Semnan
SNX 35.59 53.50 24 Semnan
- Sistan and Baluchestan
ZBR 25.44 60.38 37 Chabahar | Konarak
IHR 27.24 60.72 31 Iranshahr
ACZ 31.10 61.54 30 Zabol
ZAH 29.48 60.91 50 Zahedan
- South Khorasan
XBJ 32.90 59.28 42 Birjand
- Tehran
THR,IKA 35.69 51.31 87 Tehran
- West Azerbaijan
KHY 38.43 44.97 33 Khoy | Khuy
OMH 37.67 45.07 49 Urmia | Orumiyeh
- Yazd
TCX 33.67 56.89 26 Tabas
AZD 31.90 54.28 53 Yazd
= IQ Iraq
BGW 33.26 44.23 70 Baghdad
BSR 30.55 47.66 56 Basra
EBL 36.24 43.95 61 Erbil | Arbil
KIK 35.47 44.35 34 Kirkuk
NJF 31.99 44.41 52 Najaf
ISU 35.56 45.32 54 Sulaymaniyah
= IE Ireland
NNR 53.23 -9.47 1 Connemara | Spiddal, Inverin
ORK 51.84 -8.49 47 Cork
CFN 55.04 -8.34 21 Donegal
DUB 53.43 -6.26 70 Dublin
INQ 53.06 -9.51 0 Inisheer | Inis Oírr
IIA 53.09 -9.57 0 Inishmaan | Inishman, Inis Meáin
IOR 53.11 -9.65 0 Inishmore | Inis Mór
KIR 52.18 -9.52 39 Kerry | Killarney, Tralee, Farranfore
NOC 53.91 -8.82 16 Knock | Mayo, Charlestown
SNN 52.70 -8.92 29 Shannon | Limerick
= IM Isle of Man
IOM 54.08 -4.62 19 Isle of Man | Douglas, Castletown
= IL Israel
ETM 29.73 35.01 35 Eilat
HFA 32.81 35.04 28 Haifa
TLV 32.01 34.89 64 Tel Aviv | Jerusalem
= IT Italy
- Abruzzo
PSR 42.43 14.18 38 Pescara
- Apulia
BRI 41.14 16.76 54 Bari
BDS 40.66 17.95 42 Brindisi
FOG 41.43 15.53 24 Foggia
TQR 42.12 15.49 0 Tremiti Islands
- Calabria
CRV 39.00 17.08 21 Crotone | Isola di Capo Rizzuto
SUF 38.91 16.25 38 Lamezia Terme
REG 38.07 15.65 40 Reggio Calabria
- Campania
NAP 40.89 14.29 64 Naples | Napoli
QSR 40.62 14.91 24 Salerno
- Emilia-Romagna
BLQ 44.54 11.29 63 Bologna
FRL 44.19 12.07 41 Forlì
PMF 44.83 10.30 40 Parma
RMI 44.02 12.61 39 Rimini | San Marino
- Friuli-Venezia Giulia
TRS 45.83 13.47 44 Trieste | Ronchi dei Legionari
- Lazio
FCO,CIA 41.80 12.25 78 Rome | Roma, Vatican City
- Liguria
GOA 44.41 8.84 55 Genoa | Genova
- Lombardy
BGY 45.67 9.71 29 Bergamo | Orio al Serio
VBS 45.43 10.33 26 Brescia | Montichiari
MXP,LIN 45.63 8.73 77 Milan | Milano, Ferno, Segrate
- Marche
AOI 43.62 13.36 38 Ancona | Falconara Marittima
- Piedmont
CUF 44.55 7.62 34 Cuneo | Levaldigi
TRN 45.20 7.65 62 Turin | Torino, Caselle Torinese
- Sardinia
AHO 40.63 8.29 34 Alghero
CAG 39.25 9.05 46 Cagliari
OLB 40.90 9.52 43 Olbia | Costa Smeralda
- Sicily
CTA 37.47 15.07 57 Catania
CIY 37.00 14.61 32 Comiso
LMP 35.50 12.62 26 Lampedusa
PMO 38.18 13.09 60 Palermo
PNL 36.82 11.97 29 Pantelleria
TPS 37.91 12.49 41 Trapani
- Trentino-Alto Adige
BZO 46.46 11.33 23 Bolzano
- Tuscany
EBA 42.76 10.24 17 Elba
FLR 43.81 11.20 55 Florence | Firenze
PSA 43.68 10.39 47 Pisa
- Umbria
PEG 43.10 12.51 37 Perugia
- Veneto
TSF 45.65 12.19 41 Treviso
VCE 45.51 12.35 52 Venice | Venezia
VRN 45.39 10.89 57 Verona | Caselle
= JM Jamaica
KIN,KTP 17.94 -76.79 57 Kingston | Tinson Pen
MBJ 18.50 -77.91 49 Montego Bay
OCJ 18.40 -76.97 16 Ocho Rios | Boscobel
= JP Japan
- Aichi
NGO,NKM 34.86 136.80 73 Nagoya | Tokoname
- Akita
AXT 39.62 140.22 51 Akita
ONJ 40.19 140.37 36 Odate | Kitaakita
- Aomori
AOJ 40.73 140.69 53 Aomori
MSJ 40.70 141.37 38 Misawa
- Ehime
MYJ 33.83 132.70 55 Matsuyama
- Fukuoka
FUK 33.59 130.45 73 Fukuoka
KKJ 33.85 131.04 53 Kitakyushu
- Fukushima
FKS 37.23 140.43 47 Fukushima | Sukagawa
- Hiroshima
HIJ 34.44 132.92 59 Hiroshima
- Hokkaido
AKJ 43.67 142.45 42 Asahikawa | Higashikagura
HKD 41.77 140.82 53 Hakodate
KUH 43.04 144.19 46 Kushiro
MMB 43.88 144.16 29 Memanbetsu | Abashiri, Memambetsu, Ozora
MBE 44.30 143.40 28 Monbetsu | Mombetsu
SHB 43.58 144.96 33 Nakashibetsu
OBO 42.73 143.22 43 Obihiro
OIR 42.07 139.43 20 Okushiri
RIS 45.24 141.19 20 Rishiri
CTS,OKD 42.77 141.69 73 Sapporo
WKJ 45.40 141.80 34 Wakkanai
- Hyogo
UKB 34.63 135.22 62 Kobe
TJH 35.51 134.79 37 Toyooka
- Ibaraki
IBR 36.18 140.41 45 Ibaraki | Omitama
- Ishikawa
KMQ 36.39 136.41 44 Komatsu | Kanazawa
NTQ 37.29 136.96 30 Wajima
- Iwate
HNA 39.43 141.13 46 Hanamaki
- Kagawa
TAK 34.21 134.02 50 Takamatsu
- Kagoshima
ASJ 28.43 129.71 26 Amami Oshima
KOJ 31.80 130.72 64 Kagoshima
KKX 28.32 129.93 30 Kikaijima
OKE 27.43 128.71 19 Okinoerabu | Wadomari
TNE 30.61 130.99 35 Tanegashima | Tanega Shima
TKN 27.84 128.88 37 Tokunoshima | Tokuno Shima, Amagi
KUM 30.39 130.66 20 Yakushima | Yaku-shima
RNJ 27.04 128.40 25 Yoronjima
- Kochi
KCZ 33.55 133.67 53 Kochi | Nankoku
- Kumamoto
AXJ 32.48 130.16 34 Amakusa
KMJ 32.84 130.85 56 Kumamoto
- Miyagi
SDJ 38.14 140.92 59 Sendai | Natori
- Miyazaki
KMI 31.88 131.45 54 Miyazaki
- Nagano
MMJ 36.17 137.92 44 Matsumoto
- Nagasaki
FUJ 32.67 128.83 37 Fukue | Goto Islands
IKI 33.75 129.79 33 Iki
NGS 32.92 129.91 57 Nagasaki
TSJ 34.28 129.33 37 Tsushima
- Niigata
KIJ 37.95 139.11 53 Niigata
SDS 38.06 138.41 20 Sado
- Oita
OIT 33.48 131.74 52 Oita
- Okayama
OKJ 34.76 133.85 53 Okayama
- Okinawa
AGJ 26.59 127.24 0 Aguni
ISG 24.40 124.25 41 Ishigaki
KTD 25.94 131.33 2 Kita Daito | Kitadaito
UEO 26.36 126.71 24 Kumejima
MMD 25.85 131.26 4 Minami Daito | Minamidaito
MMY,SHI 24.78 125.29 44 Miyakojima
OKA 26.19 127.64 58 Okinawa | Naha
TRA 24.65 124.68 0 Tarama
OGN 24.47 122.98 0 Yonaguni
- Osaka
ITM,KIX 34.78 135.44 78 Osaka
- Saga
HSG 33.15 130.30 45 Saga
- Shimane
IZO 35.41 132.89 51 Izumo
IWJ 34.68 131.79 33 Masuda
OKI 36.18 133.32 15 Oki Islands | Okinoshima
- Shizuoka
FSZ 34.80 138.19 53 Shizuoka | Makinohara
- Tokushima
TKS 34.13 134.61 46 Tokushima
- Tokyo
HAC 33.11 139.79 24 Hachijojima | Hachijo Jima
OIM 34.78 139.36 0 Izu Oshima | O Shima
MYE 34.07 139.56 0 Miyakejima | Miyake Jima
HND,NRT 35.55 139.79 92 Tokyo | Narita
- Tottori
TTJ 35.53 134.17 43 Tottori
YGJ 35.49 133.24 44 Yonago
- Toyama
TOY 36.65 137.19 47 Toyama
- Wakayama
SHM 33.66 135.36 32 Shirahama
- Yamagata
SYO 38.81 139.79 32 Shonai | Sakata, Tsuruoka
GAJ 38.41 140.37 48 Yamagata | Higashine
- Yamaguchi
IWK 34.15 132.25 42 Iwakuni
UBJ 33.93 131.28 42 Ube
= JE Jersey
JER 49.21 -2.20 46 Jersey | Saint Helier, St. Peter
= JO Jordan
AMM,ADJ 31.72 35.99 68 Amman
AQJ 29.61 35.02 39 Aqaba
= KZ Kazakhstan
- Abai
PLX 50.35 80.23 47 Semey
UZR 47.09 81.67 14 Urzhar
- Akmola
KOV 53.33 69.59 39 Kokshetau
- Aktobe
AKX 50.25 57.20 50 Aktobe | Aqtobe
- Almaty
ALA 43.35 77.04 69 Almaty
- Astana
NQZ 51.03 71.47 65 Astana | Nur-Sultan, TSE
- Atyrau
GUW 47.12 51.82 50 Atyrau
- Baikonur
BXY 45.62 63.21 21 Baikonur
- East Kazakhstan
UKK 50.04 82.50 42 Oskemen | Ust-Kamenogorsk
SZI 47.49 84.89 14 Zaysan
- Jambyl
DMB 42.85 71.30 44 Taraz
- Jetisu
TDK 45.12 78.44 24 Taldykorgan
USJ 46.19 80.83 14 Usharal
- Karaganda
BXH 46.89 75.00 22 Balkhash | Balqash
KGF 49.67 73.33 47 Karaganda | Karagandy
- Kostanay
KSN 53.21 63.55 43 Kostanay | Qostanay
- Kyzylorda
KZO 44.71 65.59 45 Kyzylorda | Qyzylorda
- Mangystau
SCO 43.86 51.09 48 Aktau | Aqtau
- North Kazakhstan
PPK 54.78 69.19 26 Petropavl
- Pavlodar
PWQ 52.19 77.07 44 Pavlodar
- Turkistan
CIT 42.37 69.48 59 Shymkent
HSA 43.31 68.55 55 Turkistan
- Ulytau
DZN 47.71 67.74 36 Zhezkazgan | Zhezqazghan
- West Kazakhstan
URA 51.15 51.54 46 Oral | Uralsk
= KE Kenya
- Garissa
GAS -0.46 39.65 32 Garissa
- Kajiado
ASV -2.64 37.25 16 Amboseli | Ol Tukai
- Kilifi
MYD -3.23 40.10 45 Malindi
- Kisumu
KIS -0.09 34.73 58 Kisumu
- Kwale
UKA -4.29 39.57 31 Diani | Ukunda
- Lamu
LAU -2.25 40.91 36 Lamu
- Mandera
NDE 3.93 41.84 29 Mandera
- Meru
JJM 0.17 38.20 12 Meru National Park | Meru-Kinna
- Mombasa
MBA -4.03 39.59 65 Mombasa
- Nairobi
NBO,WIL -1.32 36.93 84 Nairobi
- Narok
MRE -1.40 35.01 23 Maasai Mara | Serena
- Nyeri
NYK -0.06 37.04 41 Nanyuki | Gathiuru
- Trans-Nzoia
KTL 0.97 34.96 31 Kitale
- Turkana
LOK 3.12 35.61 32 Lodwar
- Uasin Gishu
EDL 0.40 35.24 54 Eldoret
- Wajir
WJR 1.73 40.09 37 Wajir
= KI Kiribati
AAK 0.19 173.64 20 Aranuka | Buariki
BBG 3.09 172.81 22 Butaritari
CXI 1.99 -157.35 13 Kiritimati
TBF -1.22 174.78 30 Tabiteuea North
TRW 1.38 173.15 54 Tarawa
= XK Kosovo
PRN 42.57 21.04 51 Pristina | Prishtina
= KW Kuwait
KWI 29.22 47.97 53 Kuwait City
= KG Kyrgyzstan
BSZ 43.06 74.48 56 Bishkek | FRU
IKU 42.59 76.70 45 Issyk-Kul | Tamchy
IKG 42.51 78.41 22 Karakol
OSS 40.61 72.79 48 Osh
= LA Laos
BOR 20.32 100.17 0 Bokeo | Houayxay, Ton Phueng
LXG 20.97 101.40 25 Luang Namtha
LPQ 19.90 102.17 39 Luang Prabang | Luang Phabang
ODY 20.68 101.99 32 Oudomxay | Muang Xay, Oudomsay
PKZ 15.13 105.78 38 Pakse
XKH 19.45 103.16 14 Phonsavan | Xieng Khouang
ZVK 16.56 104.76 31 Savannakhet
VTE 17.99 102.57 62 Vientiane
NEU 20.42 104.07 26 Xam Nua
= LV Latvia
LPX 56.52 21.10 27 Liepāja
RIX 56.92 23.97 65 Riga
= LB Lebanon
BEY 33.82 35.49 68 Beirut
= LS Lesotho
MSU -29.46 27.55 48 Maseru
= LR Liberia
ROB,MLW 6.23 -10.36 55 Monrovia
= LY Libya
LAQ 32.79 21.95 24 Al Bayda | Al Albraq
BEN 32.10 20.27 54 Benghazi | Benina
LTD 30.15 9.70 13 Ghadames
AKF 24.18 23.31 32 Kufra
MRA 32.33 15.06 47 Misratah
SEB 26.99 14.47 40 Sabha
MJI 32.89 13.29 58 Tripoli
ZIS 31.77 12.25 23 Zintan
= LT Lithuania
KUN 54.96 24.09 44 Kaunas
PLQ 55.97 21.09 31 Palanga
VNO 54.63 25.29 59 Vilnius
= LU Luxembourg
LUX 49.63 6.21 54 Luxembourg
= MO Macau | Macao
MFM 22.15 113.59 61 Macau | Nossa Senhora do Carmo
= MG Madagascar
- Antananarivo
TNR -18.80 47.48 67 Antananarivo
- Antsiranana
DIE -12.35 49.29 41 Antsiranana | Antisiranana
NOS -13.31 48.31 19 Nosy Be
SVB -14.28 50.17 39 Sambava
- Fianarantsoa
MNJ -21.20 48.36 16 Mananjary
- Mahajanga
BPY -16.74 44.48 13 Besalampy
MJN -15.67 46.35 45 Mahajanga
DWB -16.10 45.36 14 Soalala
WTA -17.48 43.97 0 Tambohorano
TTS -16.75 47.62 16 Tsaratanana
- Toamasina
WMN -15.44 49.69 32 Maroantsetra
SMS -17.09 49.82 14 Sainte-Marie | Vohilava
TMM -18.11 49.39 46 Toamasina
- Toliara
MOQ -20.28 44.32 34 Morondava
FTU -25.04 46.96 38 Tôlanaro
TLE -23.38 43.73 43 Toliara
= MW Malawi
BLZ -15.68 34.97 56 Blantyre
LLW -13.79 33.78 58 Lilongwe | Lumbadzi
= MY Malaysia
- Johor
JHB 1.64 103.67 62 Johor Bahru
- Kedah
AOR 6.19 100.40 47 Alor Setar | Alor Satar
LGK 6.33 99.73 39 Langkawi | Kuah
- Kelantan
KBR 6.17 102.29 53 Kota Bharu | Kota Baharu
- Labuan
LBU 5.30 115.25 47 Labuan
- Malacca
MKZ 2.27 102.25 32 Malacca
- Pahang
KUA 3.78 103.21 48 Kuantan
TOD 2.82 104.16 0 Tioman Island | Pulau Tioman
- Penang
PEN 5.30 100.28 52 Penang | George Town
- Perak
IPH 4.57 101.09 49 Ipoh
PKG 4.24 100.55 12 Pangkor
- Sabah
BKI 5.93 116.05 62 Kota Kinabalu
KUD 6.92 116.84 30 Kudat
LDU 5.03 118.32 44 Lahad Datu
SDK 5.90 118.06 53 Sandakan
TWU 4.31 118.12 51 Tawau
TMG 5.40 118.66 0 Tomanggong
- Sarawak
BKM 3.97 115.62 14 Bakalalan | Ba Kelalan
BBN 3.73 115.48 22 Bario
BTU 3.12 113.02 50 Bintulu
KCH 1.49 110.35 60 Kuching
LWY 4.85 115.41 39 Lawas
LMN 4.81 115.01 38 Limbang
LBP 3.20 115.40 14 Long Banga
LGL 3.42 115.15 15 Long Lellang | Long Datih
ODN 3.98 115.07 15 Long Seridan
MUR 4.18 114.33 47 Marudi
MYY 4.32 113.99 62 Miri
MKM 2.88 112.04 38 Mukah
MZV 4.05 114.81 19 Mulu
SBW 2.26 111.99 53 Sibu
- Selangor
KUL,SZB 2.75 101.71 77 Kuala Lumpur | KL, Sepang, Subang
- Terengganu
TGG 5.38 103.10 47 Kuala Terengganu
= MV Maldives
DRV 5.16 73.13 16 Dharavandhoo | Baa
FMT 0.19 73.20 4 Faresmaathodaa
FND 6.16 73.29 7 Funadhoo
GAN -0.69 73.15 13 Gan
HAQ 6.74 73.17 0 Hanimaadhoo | Haa Dhaalu
HRF 6.97 72.90 0 Hoarafushi
KDM 0.49 73.00 0 Kaadedhdhoo | Huvadhu
KDO 1.86 73.52 0 Kadhdhoo
GKK 0.73 73.43 0 Kooddoo | Huvadhu
HDK 6.63 73.07 12 Kulhudhuffushi
NMF 5.82 73.47 13 Maafaru | Noonu
VAM 3.47 72.83 18 Maamigili | Maamingili
RUL 0.34 73.51 0 Maavaarulaa | Gaddhoo, Maavaarulu
MLE 4.19 73.53 54 Malé
TMF 2.21 73.15 4 Thimarafushi
= ML Mali
BKO 12.53 -7.95 69 Bamako
GAQ 16.25 -0.01 38 Gao
KYS 14.48 -11.40 40 Kayes
MZI 14.51 -4.08 26 Mopti | Sévaré
TOM 16.73 -3.01 35 Timbuktu
= MT Malta
GZM 36.03 14.27 0 Gozo
MLA 35.85 14.49 56 Malta | Valletta
= MH Marshall Islands
- Ailinglapalap
JEJ 7.57 168.96 1 Jeh
- Aur
AUL 8.15 171.17 2 Aur
- Eniwetok
ENT 11.34 162.33 0 Enewetak
- Jaluit
UIT 5.91 169.64 0 Jaluit
- Kili
KIO 5.64 169.12 3 Kili
- Kwajalein
KWA 8.72 167.73 20 Kwajalein
- Likiep
LIK 9.82 169.31 2 Likiep
- Majuro
MAJ 7.07 171.27 36 Majuro
- Mili
EJT 6.04 171.98 0 Enejit
MIJ 6.08 171.73 0 Mili
- Namu
MJE 8.16 168.17 0 Majkin
- Rongelap
RNP 11.16 166.89 0 Rongelap
- Ujae
UJE 8.93 165.76 0 Ujae
- Utirik
UTK 11.22 169.85 2 Utirik | Utrik
- Wotho
WTO 10.17 166.00 0 Wotho
- Wotje
WTE 9.46 170.24 0 Wotje
= MQ Martinique
FDF 14.59 -61.00 45 Fort-de-France
= MR Mauritania
EMN 16.62 -7.32 25 Néma
NDB 20.93 -17.03 43 Nouadhibou
NKC 18.31 -15.97 57 Nouakchott
OUZ 22.76 -12.48 35 Zouérat
= MU Mauritius
MRU -20.43 57.68 63 Mauritius | Port Louis, Plaine Magnien
RRG -19.76 63.36 19 Rodrigues | Port Mathurin
= YT Mayotte
DZA -12.81 45.28 37 Mayotte | Dzaoudzi, Mamoudzou, Pamandzi
= MX Mexico
- Aguascalientes
AGU 21.70 -102.32 55 Aguascalientes
- Baja California
GUB 28.03 -114.02 25 Guerrero Negro | San Quintín
MXL 32.63 -115.24 55 Mexicali
TIJ 32.54 -116.97 73 Tijuana
- Baja California Sur
CSW 22.95 -109.94 26 Cabo San Lucas
CUA 25.05 -111.61 31 Ciudad Constitución | Comondú
LAP 24.07 -110.36 47 La Paz
LTO 25.99 -111.35 30 Loreto
SJD 23.15 -109.72 53 Los Cabos | San José del Cabo, Cabo San Lucas
SRL 27.09 -112.10 13 Santa Rosalía | Mulegé
- Campeche
CPE 19.82 -90.50 40 Campeche
CME 18.65 -91.80 41 Ciudad del Carmen
- Chiapas
TAP 14.79 -92.37 45 Tapachula
TGZ 16.56 -93.03 50 Tuxtla Gutiérrez
- Chihuahua
CUU 28.70 -105.96 57 Chihuahua
CJS 31.64 -106.43 58 Ciudad Juárez
- Coahuila
PDS 28.63 -100.54 38 Piedras Negras
SLW 25.54 -100.93 33 Saltillo
TRC 25.56 -103.40 51 Torreón
- Colima
CLQ 19.28 -103.58 39 Colima
ZLO 19.14 -104.56 43 Manzanillo
- Durango
DGO 24.13 -104.53 48 Durango
- Guanajuato
BJX 20.99 -101.48 61 León | Guanajuato, Silao
- Guerrero
ACA 16.76 -99.75 50 Acapulco
ZIH 17.60 -101.46 36 Zihuatanejo | Ixtapa
- Jalisco
GDL 20.52 -103.31 71 Guadalajara
PVR 20.68 -105.25 54 Puerto Vallarta
- Mexico City
MEX,NLU 19.44 -99.07 88 Mexico City | Ciudad de México, CDMX
- Michoacán
LZC 18.00 -102.22 32 Lázaro Cárdenas
MLM 19.85 -101.03 55 Morelia
UPN 19.40 -102.04 43 Uruapan
- Nayarit
TPQ 21.42 -104.84 44 Tepic
- Nuevo León
MTY 25.78 -100.11 67 Monterrey
- Oaxaca
HUX 15.78 -96.26 27 Huatulco
IZT 16.45 -95.09 29 Ixtepec
OAX 17.00 -96.73 48 Oaxaca
PXM 15.88 -97.09 31 Puerto Escondido
- Puebla
PBC 19.16 -98.37 56 Puebla
- Querétaro
QRO 20.62 -100.19 58 Querétaro
- Quintana Roo
CUN 21.04 -86.87 72 Cancún
CTM 18.50 -88.33 40 Chetumal
CZM 20.51 -86.93 39 Cozumel
TQO 20.17 -87.66 15 Tulum
- San Luis Potosí
SLP 22.26 -100.94 53 San Luis Potosí
- Sinaloa
CUL 24.77 -107.48 58 Culiacán
LMM 25.69 -109.08 45 Los Mochis
MZT 23.16 -106.26 50 Mazatlán
- Sonora
CEN 27.39 -109.83 48 Ciudad Obregón
GYM 27.97 -110.93 36 Guaymas
HMO 29.09 -111.05 58 Hermosillo
PPE 31.35 -113.31 33 Puerto Peñasco
- State of Mexico
TLC 19.34 -99.57 45 Toluca
- Tabasco
VSA 17.99 -92.82 46 Villahermosa
- Tamaulipas
CVM 23.70 -98.96 42 Ciudad Victoria
MAM 25.77 -97.53 43 Matamoros
NLD 27.44 -99.57 42 Nuevo Laredo
REX 26.01 -98.23 48 Reynosa
TAM 22.29 -97.87 45 Tampico | Ciudad Madero
- Veracruz
MTT 18.10 -94.58 40 Minatitlán | Cosoleacaque
PAZ 20.60 -97.46 38 Poza Rica
VER 19.14 -96.19 52 Veracruz
- Yucatán
MID 20.93 -89.65 58 Mérida
- Zacatecas
ZCL 22.89 -102.69 42 Zacatecas
= FM Micronesia
TKK 7.46 151.84 33 Chuuk | Truk, Weno
KSA 5.36 162.96 29 Kosrae | Okat
PNI 6.99 158.21 39 Pohnpei | Ponape
YAP 9.50 138.08 21 Yap
= MD Moldova
RMO 46.93 28.93 56 Chisinau | KIV
= MC Monaco
MCM 43.73 7.42 0 Monaco | Fontvieille
= MN Mongolia
LTI 46.38 96.22 14 Altai
AVK 46.25 102.80 17 Arvaikheer | Arvayheer
BYN 46.16 100.70 17 Bayankhongor | Bayanhongor
UGA 48.85 103.48 14 Bulgan
COQ 48.14 114.65 19 Choibalsan
DLZ 43.61 104.37 16 Dalanzadgad | Dalandzadgad
HVD 47.95 91.63 17 Khovd | Hovd
MXW 45.74 106.27 13 Mandalgovi | Mandalgobi
MXV 49.66 100.10 0 Mörön
ULG 48.99 89.92 0 Ölgii
UBN 47.65 106.82 49 Ulaanbaatar | Ulan Bator, ULN
ULO 50.07 91.94 17 Ulaangom
ULZ 47.71 96.53 14 Uliastai | Uliastay
= ME Montenegro
TGD 42.36 19.25 45 Podgorica
TIV 42.40 18.72 28 Tivat
= MS Montserrat
MNI 16.79 -62.19 27 Montserrat | Gerald’s Park
= MA Morocco
- Béni Mellal-Khénifra
BEM 32.40 -6.32 27 Beni Mellal | Oulad Yaich
- Casablanca-Settat
CMN 33.37 -7.59 76 Casablanca
- Drâa-Tafilalet
ERH 31.95 -4.40 36 Errachidia
OZZ 30.94 -6.91 37 Ouarzazate
OZG 30.27 -5.86 32 Zagora
- Fès-Meknès
FEZ 33.93 -4.98 53 Fes | Fez, Saïss
- Guelmim-Oued Noun
GLN 29.03 -10.05 30 Guelmim
TTA 28.45 -11.16 22 Tan-Tan
- L’Oriental
UAR 32.51 -1.98 17 Bouarfa
NDR 34.99 -3.03 42 Nador | Al Aaroui
OUD 34.79 -1.93 48 Oujda | Ahl Angad
- Marrakech-Safi
ESU 31.40 -9.68 35 Essaouira
RAK 31.60 -8.04 60 Marrakesh | Marrakech
- Rabat-Salé-Kénitra
RBA 34.05 -6.75 53 Rabat
- Souss-Massa
AGA 30.32 -9.41 55 Agadir
- Tanger-Tétouan-Al Hoceïma
AHU 35.18 -3.84 45 Al Hoceima
TNG 35.73 -5.92 54 Tangier | Tanger
TTU 35.59 -5.32 44 Tétouan
= MZ Mozambique
BEW -19.80 34.91 55 Beira
VPY -19.15 33.43 47 Chimoio
INH -23.88 35.41 38 Inhambane
VXC -13.27 35.27 43 Lichinga
MPM -25.92 32.57 67 Maputo
MNC -14.49 40.71 42 Nacala
APL -15.11 39.28 55 Nampula
POL -12.99 40.52 48 Pemba
UEL -17.86 36.87 46 Quelimane
TET -16.10 33.64 50 Tete
VNX -22.02 35.31 38 Vilankulo | Vilanculo
VJB -24.89 33.75 25 Xai-Xai
= MM Myanmar | Burma
- Ayeyarwady
BSX 16.82 94.78 27 Pathein
- Kachin
BMO 24.27 97.25 20 Bhamo | Banmaw
MYT 25.38 97.35 45 Myitkyina
PBU 27.33 97.43 31 Putao
- Kayah
LIW 19.69 97.21 14 Loikaw
- Magway
MWQ 20.17 94.94 23 Magway
- Mandalay
NYU 21.18 94.93 34 Bagan | Nyaung-U
MDL 21.70 95.98 62 Mandalay
NYT 19.62 96.20 46 Naypyidaw | Nay Pyi Taw, Naypyitaw
- Mon
MNU 16.44 97.66 30 Mawlamyine
- Rakhine
KYP 19.43 93.53 38 Kyaukpyu
AKY 20.13 92.87 45 Sittwe
SNW 18.46 94.30 42 Thandwe
- Sagaing
KMV 23.19 94.05 35 Kalemyo
KHM 25.99 95.67 12 Khamti | Hkampti, Kanti
- Shan
HEH 20.75 96.79 36 Heho | Inle Lake
KET 21.30 99.64 44 Kengtung
LSH 22.98 97.75 38 Lashio
MOG 20.52 99.26 0 Mong Hsat
THL 20.48 99.94 36 Tachileik | Tachilek
- Tanintharyi
TVY 14.10 98.20 44 Dawei
KAW 10.05 98.54 37 Kawthaung | Kawthoung
MGZ 12.44 98.62 39 Myeik | Mkeik
- Yangon
RGN 16.91 96.13 71 Yangon | Rangoon
= NA Namibia
HAL -19.03 16.46 0 Halali
MPA -17.63 24.18 18 Katima Mulilo | Mpacha
LUD -26.69 15.24 14 Lüderitz
OND -17.88 15.95 36 Ondangwa
OMD -28.59 16.45 11 Oranjemund
NDU -17.96 19.72 21 Rundu
WVB -22.98 14.65 39 Walvis Bay
WDH,ERS -22.48 17.47 55 Windhoek
= NR Nauru
INU -0.55 166.92 16 Nauru | Yaren
= NP Nepal
- Bagmati
BHR 27.68 84.43 51 Bharatpur
KTM 27.70 85.36 73 Kathmandu | Katmandu
- Gandaki
JMO 28.78 83.72 16 Jomsom
PHH,PKR 28.18 84.01 59 Pokhara
- Karnali
DOP 28.99 82.82 12 Dolpa
JUM 29.27 82.19 11 Jumla
IMK 29.97 81.82 2 Simikot
SKH 28.59 81.64 39 Surkhet
- Koshi
BDP 26.57 88.08 34 Bhadrapur
BIR 26.48 87.26 48 Biratnagar
LUA 27.69 86.73 22 Lukla | Everest
TPJ 27.35 87.70 0 Taplejung
TMI 27.32 87.19 14 Tumlingtar | Tumling Tar
- Lumbini
BWA 27.50 83.41 41 Bhairahawa | Lumbini, Bairihawa, Siddharthanagar
KEP 28.10 81.67 44 Nepalgunj
- Madhesh
JKR 26.71 85.92 45 Janakpur
SIF 27.16 84.98 19 Simara
- Sudurpashchim
DHI 28.76 80.58 35 Dhangadhi | Dhangarhi
SIH 29.26 80.94 0 Silgadhi | Silgadi Doti
= NL Netherlands | Holland
AMS 52.31 4.76 78 Amsterdam
EIN 51.45 5.37 59 Eindhoven
ENS 52.28 6.89 30 Enschede
GRQ 53.12 6.58 40 Groningen
MST 50.91 5.77 48 Maastricht
RTM 51.96 4.44 61 Rotterdam
= NC New Caledonia
BMY -19.72 163.66 3 Belep Islands | Waala
ILP -22.59 167.46 22 Isle of Pines | Île des Pins
KNQ -21.05 164.84 24 Kone
KOC -20.55 164.26 7 Koumac
LIF -20.77 167.24 24 Lifou
MEE -21.48 168.04 23 Maré | La Roche
NOU,GEA -22.01 166.21 54 Noumea
UVE -20.64 166.57 20 Ouvéa
TGJ -21.10 167.80 0 Tiga
TOU -20.79 165.26 6 Touho
= NZ New Zealand
- Auckland
AKL -37.01 174.79 78 Auckland
GBZ -36.24 175.47 0 Great Barrier Island | Claris
- Bay of Plenty
ROT -38.11 176.32 42 Rotorua
TRG -37.67 176.20 51 Tauranga
WHK -37.92 176.92 31 Whakatane
- Canterbury
CHC -43.49 172.53 67 Christchurch
TIU -44.30 171.23 32 Timaru
- Gisborne
GIS -38.66 177.98 39 Gisborne
- Hawke’s Bay
NPE -39.47 176.87 46 Napier
- Manawatu-Wanganui
PMR -40.32 175.62 47 Palmerston North
WAG -39.96 175.02 36 Whanganui | Wanganui
- Marlborough
BHE -41.52 173.87 39 Blenheim
PCN -41.35 173.96 24 Picton | Koromiko
- Nelson
NSN -41.30 173.22 45 Nelson
- Northland
KAT -35.07 173.29 0 Kaitaia | Awanui
KKE -35.26 173.91 30 Kerikeri
WRE -35.77 174.36 38 Whangarei
- Otago
DUD -45.93 170.20 48 Dunedin
ZQN -45.02 168.75 37 Queenstown
WKA -44.72 169.25 26 Wanaka
- Southland
IVC -46.41 168.31 41 Invercargill
- Taranaki
NPL -39.01 174.18 46 New Plymouth
- Waikato
HLZ -37.87 175.33 49 Hamilton
TUO -38.74 176.08 33 Taupo
- Wellington
CHT -43.81 -176.47 14 Chatham Islands | Te One
PPQ -40.90 174.99 25 Kapiti Coast | Paraparaumu
WLG -41.33 174.81 66 Wellington
- West Coast
HKK -42.71 170.99 23 Hokitika
WSZ -41.74 171.58 22 Westport
= NI Nicaragua
BEF 11.99 -83.77 19 Bluefields
RNI 12.17 -83.06 11 Corn Islands | South End
MGA 12.14 -86.17 56 Managua
PUZ 14.05 -83.39 18 Puerto Cabezas
= NE Niger
AJY 16.97 8.00 33 Agadez
NIM 13.48 2.18 58 Niamey
ZND 13.78 8.98 45 Zinder
= NG Nigeria
- Abuja
ABV 9.01 7.26 72 Abuja
- Adamawa
YOL 9.26 12.43 43 Yola
- Akwa Ibom
QUO 4.87 8.09 48 Uyo
- Bauchi
BCU 10.48 9.74 32 Bauchi
- Benue
MDI 7.70 8.61 43 Makurdi
- Borno
MIU 11.85 13.08 48 Maiduguri
- Cross River
CBQ 4.98 8.35 46 Calabar
- Delta
ABB 6.20 6.67 43 Asaba
QRW 5.60 5.82 50 Warri | Okpe
- Edo
BNI 6.32 5.60 52 Benin City
- Enugu
ENU 6.47 7.56 50 Enugu | Enegu
- Gombe
GMO 10.30 10.90 43 Gombe
- Imo
QOW 5.43 7.21 52 Owerri
- Kaduna
KAD 10.70 7.32 52 Kaduna
- Kano
KAN 12.05 8.52 61 Kano
- Katsina
DKA 13.01 7.66 32 Katsina
- Kwara
ILR 8.44 4.49 50 Ilorin
- Lagos
LOS 6.58 3.32 82 Lagos
- Ondo
AKR 7.25 5.30 49 Akure
- Oyo
IBA 7.36 3.98 57 Ibadan
- Plateau
JOS 9.64 8.87 47 Jos
- Rivers
PHC,PHG 5.02 6.95 56 Port Harcourt
- Sokoto
SKO 12.92 5.21 49 Sokoto
= NU Niue
IUE -19.08 -169.92 18 Niue | Alofi
= NF Norfolk Island
NLK -29.04 167.94 13 Norfolk Island | Burnt Pine
= KP North Korea
RGO 41.43 129.65 29 Chongjin | Hoemun-ri
FNJ 39.22 125.67 40 Pyongyang
DSO 39.75 127.47 0 Sondok | Chongpyong County, Sondong-ni
WOS 39.17 127.49 29 Wonsan
= MK North Macedonia
OHD 41.18 20.74 34 Ohrid
SKP 41.96 21.62 55 Skopje | Ilinden
= MP Northern Mariana Islands
ROP 14.17 145.24 6 Rota
SPN 15.12 145.73 36 Saipan | I Fadang
TIQ 15.00 145.62 7 Tinian
= NO Norway
- Agder
KRS 58.20 8.09 47 Kristiansand
- Akershus
OSL 60.19 11.10 71 Oslo
- Finnmark
ALF 69.98 23.37 37 Alta
BJF 70.60 29.69 27 Båtsfjord
BVG 70.87 29.03 23 Berlevåg
HFT 70.68 23.67 40 Hammerfest
HAA 70.49 22.14 19 Hasvik
HVG 71.01 25.98 27 Honningsvåg
KKN 69.73 29.89 30 Kirkenes
LKL 70.07 24.97 24 Lakselv
MEH 71.03 27.83 24 Mehamn
VDS 70.07 29.84 35 Vadsø
VAW 70.36 31.04 26 Vardø
- Møre og Romsdal
AES 62.56 6.11 38 Ålesund
KSU 63.11 7.82 37 Kristiansund | Kvernberget
MOL 62.74 7.26 35 Molde | Årø
HOV 62.18 6.07 29 Ørsta
- Nordland
ANX 69.30 16.14 26 Andenes
BOO 67.27 14.37 50 Bodø
BNN 65.46 12.22 29 Brønnøysund
EVE 68.49 16.68 36 Harstad | Narvik, Evenes
LKN 68.15 13.61 28 Leknes | Lofoten
MQN 66.36 14.30 36 Mo i Rana
MJF 65.78 13.21 31 Mosjøen
RET 67.53 12.10 18 Røst
SSJ 65.96 12.47 28 Sandnessjøen | Alstahaug
SKN 68.58 15.03 29 Stokmarknes | Hadsel
SVJ 68.24 14.67 30 Svolvær | Lofoten
VRY 67.65 12.73 0 Værøy
- Rogaland
HAU 59.35 5.21 36 Haugesund | Karmøy
SVG 58.88 5.64 50 Stavanger
- Svalbard
LYR 78.25 15.47 14 Longyearbyen
- Troms
BDU 69.06 18.54 16 Bardufoss | Målselv
SOJ 69.79 20.96 17 Sørkjosen
TOS 69.68 18.92 52 Tromsø
- Trøndelag
OSY 64.47 11.58 30 Namsos
OLA 63.70 9.60 24 Ørland
RRS 62.58 11.34 21 Røros
RVK 64.84 11.15 25 Rørvik
TRD 63.46 10.92 58 Trondheim
- Vestfold
TRF 59.19 10.26 46 Sandefjord | Torp
- Vestland
BGO 60.29 5.22 61 Bergen
FRO 61.58 5.02 31 Florø
FDE 61.39 5.76 30 Førde
SDN 61.83 6.11 24 Sandane
SOG 61.16 7.14 29 Sogndal
SRP 59.79 5.34 30 Stord | Leirvik
= OM Oman
DQM 19.50 57.63 14 Duqm
KHS 26.17 56.24 29 Khasab
MCT 23.60 58.29 70 Muscat
SLL 17.04 54.09 48 Salalah
OHS 24.39 56.63 36 Sohar | Suhar
= PK Pakistan
- Azad Jammu and Kashmir
MFG 34.34 73.51 33 Muzaffarabad
- Balochistan
DBA 28.88 64.40 14 Dalbandin
GWD 25.30 62.50 34 Gwadar | Gurandani
KDD 27.79 66.65 27 Khuzdar
UET 30.25 66.94 55 Quetta
TUK 25.98 63.03 37 Turbat
PZH 31.36 69.46 32 Zhob | Fort Sandeman
- Gilgit-Baltistan
GIL 35.92 74.33 45 Gilgit
KDU 35.34 75.54 43 Skardu
- Khyber Pakhtunkhwa
CJL 35.89 71.80 33 Chitral
PEW 33.99 71.51 62 Peshawar
SDT 34.81 72.35 6 Saidu Sharif
- Punjab
BHV 29.35 71.72 46 Bahawalpur
DEA 29.96 70.49 31 Dera Ghazi Khan
LYP 31.36 73.00 59 Faisalabad
ISB 33.55 72.83 62 Islamabad | Attock
LHE 31.52 74.40 74 Lahore
MUX 30.20 71.42 57 Multan
RYK 28.38 70.28 44 Rahim Yar Khan
SKT 32.54 74.36 51 Sialkot
- Sindh
HDD 25.32 68.37 37 Hyderabad
KHI 24.91 67.16 78 Karachi
MJD 27.34 68.14 5 Moenjodaro
WNS 26.22 68.39 29 Nawabshah | Nawabashah
SKZ 27.72 68.79 46 Sukkur
= PW Palau
ROR 7.37 134.54 29 Koror | Babelthuap
= PA Panama
BOC 9.34 -82.25 28 Bocas del Toro | Isla Colón
CHX 9.46 -82.52 29 Changuinola
CTD 7.99 -80.41 11 Chitré
ONX 9.36 -79.87 22 Colón
OTD 8.63 -79.03 1 Contadora
DAV 8.39 -82.44 43 David
PTY,PAC,BLB 9.07 -79.38 72 Panama City | Tocumen, Albrook, Balboa
PDM 7.53 -80.04 5 Pedasí
BFQ 7.59 -78.18 3 Puerto Piña
RIH 8.38 -80.13 22 Río Hato
= PG Papua New Guinea
- Bougainville
BUA -5.42 154.67 20 Buka
KIE -6.31 155.73 24 Kieta | Bougainville
- Central
TPI -8.36 146.99 0 Tapini
- Chimbu
CMU -6.02 144.97 12 Kundiawa
- East New Britain
RAB -4.34 152.38 40 Rabaul | Kokopo
- East Sepik
WWK -3.58 143.67 40 Wewak
- Eastern Highlands
GKA -6.08 145.39 36 Goroka | Goronka
- Enga
WBM -5.64 143.89 17 Wapenamanda
- Gulf
VMU -7.50 144.82 0 Baimuru
KMA -7.96 145.77 9 Kerema
KRI -7.42 144.25 0 Kikori
- Hela
TIZ -5.84 142.95 27 Tari
- Madang
MAG -5.21 145.79 40 Madang
- Manus
MAS -2.06 147.42 16 Manus
- Milne Bay
GUR -10.31 150.33 36 Alotau | Gurney
LSA -8.51 151.08 19 Losuia
MIS -10.69 152.84 19 Misima
- Morobe
LAE -6.57 146.73 52 Lae
- New Ireland
KVG -2.58 150.81 34 Kavieng
LNV -3.04 152.63 26 Lihir Island | Londolovit
- Northern
PNP -8.80 148.31 38 Popondetta
TFI -9.08 149.32 14 Tufi
- Port Moresby
POM -9.44 147.22 67 Port Moresby
- Sandaun
VAI -2.69 141.30 31 Vanimo
- Southern Highlands
MDU -6.15 143.66 34 Mendi
MXH -6.36 143.24 19 Moro
- West New Britain
GMI -6.27 150.33 0 Gasmata
HKN -5.46 150.41 25 Hoskins | Kimbe
- Western
OPU -8.05 142.93 0 Balimo
BOT -7.24 141.11 0 Bosset
DAU -9.09 143.21 33 Daru
UNG -6.13 141.28 35 Kiunga
LMY -7.01 141.49 0 Lake Murray
OBX -7.59 141.32 0 Obo
TDS -7.62 142.87 0 Sasereme
TBG -5.28 141.23 31 Tabubil
- Western Highlands
HGU -5.83 144.30 46 Mount Hagen
= PY Paraguay
ASU -25.24 -57.52 59 Asunción
AGT -25.46 -54.84 28 Ciudad del Este
ENO -27.23 -55.84 21 Encarnación
= PE Peru
- Amazonas
CHH -6.20 -77.86 30 Chachapoyas
- Ancash
CHM -9.15 -78.52 29 Chimbote
- Apurímac
ANS -13.71 -73.35 14 Andahuaylas
- Arequipa
AQP -16.34 -71.57 48 Arequipa
- Ayacucho
AYP -13.15 -74.20 43 Ayacucho
- Cajamarca
CJA -7.14 -78.49 39 Cajamarca
JAE -5.59 -78.77 37 Jaén
- Cusco
CUZ -13.54 -71.94 51 Cusco | Cuzco, Machu Picchu
- Huánuco
HUU -9.88 -76.20 39 Huánuco
TGI -9.29 -76.01 25 Tingo María
- Ica
NZC -14.85 -74.96 16 Nazca
- Junín
JAU -11.78 -75.47 32 Jauja
- La Libertad
TRU -8.08 -79.11 56 Trujillo
- Lambayeque
CIX -6.79 -79.83 45 Chiclayo
- Lima
LIM -12.02 -77.11 83 Lima
- Loreto
IQT -3.78 -73.31 47 Iquitos
YMS -5.89 -76.12 19 Yurimaguas
- Madre de Dios
PEM -12.61 -69.23 41 Puerto Maldonado
- Moquegua
ILQ -17.70 -71.34 33 Ilo
- Piura
PIU -5.21 -80.62 45 Piura
TYL -4.58 -81.25 40 Talara
- Puno
JUL -15.47 -70.16 43 Juliaca
- San Martín
TPP -6.51 -76.37 42 Tarapoto
- Tacna
TCQ -18.05 -70.28 47 Tacna
- Tumbes
TBP -3.55 -80.38 40 Tumbes
- Ucayali
PCL -8.38 -74.57 49 Pucallpa
= PH Philippines
- Aklan
MPH 11.92 121.95 31 Boracay | Caticlan
KLO 11.68 122.38 43 Kalibo | Boracay
- Albay
DRP 13.11 123.68 45 Legazpi | LGP, Daraga
- Antique
EUQ 10.77 121.93 38 Antique
- Basilan
BSI 14.42 122.04 0 Balesin
- Batanes
BSO 20.45 121.98 29 Basco
- Bohol
TAG 9.57 123.77 40 Tagbilaran | Bohol, Panglao
- Butuan
BXU 8.95 125.48 48 Butuan
- Cagayan
TUG 17.64 121.73 40 Tuguegarao
- Camarines Sur
WNP 13.58 123.27 42 Naga
- Camiguin
CGM 9.25 124.71 26 Mambajao
- Capiz
RXS 11.60 122.75 41 Roxas
- Catanduanes
VRC 13.58 124.21 33 Virac
- Cebu
CEB 10.31 123.98 68 Cebu
- Davao
DVO 7.13 125.65 63 Davao
- Ilocos Norte
LAO 18.18 120.53 39 Laoag
- Iloilo
ILO 10.83 122.49 53 Iloilo | Cabatuan
- Isabela
CYZ 16.93 121.75 39 Cauayan
- Leyte
TAC 11.23 125.03 50 Tacloban
- Maguindanao del Norte
CBO 7.16 124.21 45 Cotabato | Datu Odin Sinsuat
- Manila
MNL 14.51 121.02 78 Manila
- Marinduque
MRQ 13.36 121.83 6 Marinduque | Gasan
- Masbate
MBT 12.37 123.63 33 Masbate
- Misamis Occidental
OZC 8.18 123.84 40 Ozamiz
- Misamis Oriental
CGY 8.61 124.46 54 Cagayan de Oro | Laguindingan
- Negros Occidental
BCD 10.78 123.02 49 Bacolod
- Negros Oriental
DGT 9.33 123.30 44 Dumaguete
- Northern Samar
CRM 12.50 124.64 37 Catarman
- Occidental Mindoro
SJI 12.36 121.05 37 San Jose
- Palawan
USU 12.12 120.10 22 Coron | Busuanga
CYU 10.86 121.07 11 Cuyo
ENI 11.20 119.42 36 El Nido
PPS 9.74 118.76 47 Puerto Princesa | Palawan
SWL 10.52 119.27 22 San Vicente
- Pampanga
CRK 15.19 120.56 59 Clark | Angeles, Mabalacat
- Romblon
TBH 12.31 122.08 13 Tablas
- Samar
CYP 12.07 124.55 35 Calbayog
- South Cotabato
GES 6.06 125.10 47 General Santos
- Sulu
JOL 6.05 121.01 23 Jolo
- Surigao del Norte
IAO 9.86 126.01 30 Siargao | Del Carmen
SUG 9.76 125.48 37 Surigao
- Tawi-Tawi
TWT 5.05 119.74 33 Bongao
- Zambales
SFS 14.79 120.27 0 Subic Bay | Olongapo
- Zamboanga
ZAM 6.92 122.06 55 Zamboanga
- Zamboanga del Norte
DPL 8.60 123.34 38 Dipolog
- Zamboanga del Sur
PAG 7.83 123.46 42 Pagadian
= PL Poland
BZG 53.10 17.98 43 Bydgoszcz
GDN 54.38 18.47 60 Gdansk
KTW 50.48 19.08 52 Katowice
KRK 50.08 19.78 62 Krakow | Balice
LCJ 51.72 19.40 45 Lodz
LUZ 51.24 22.71 44 Lublin
SZY 53.48 20.94 29 Olsztyn | Mazury, Szymany
POZ 52.42 16.82 56 Poznan
RDO 51.39 21.21 27 Radom
RZE 50.11 22.02 45 Rzeszów | Jasionka
SZZ 53.58 14.90 51 Szczecin
WAW,WMI 52.17 20.97 75 Warsaw | Warszawa, Nowy Dwór Mazowiecki
WRO 51.10 16.88 57 Wroclaw
IEG 52.14 15.80 36 Zielona Góra | Nowe Kramsko
= PT Portugal
- Azores
CVU 39.67 -31.11 17 Corvo
FLW 39.46 -31.13 24 Flores
GRW 39.09 -28.03 27 Graciosa
HOR 38.52 -28.72 33 Horta | Faial
PIX 38.55 -28.44 33 Pico
PDL 37.74 -25.70 44 Ponta Delgada | São Miguel
SMA 36.97 -25.17 26 Santa Maria | Vila do Porto
SJZ 38.67 -28.18 30 São Jorge | Velas
TER 38.76 -27.09 35 Terceira | Praia da Vitória
- Bragança
BGC 41.86 -6.71 18 Bragança
- Faro
FAO 37.02 -7.97 47 Faro | Algarve
PRM 37.15 -8.58 18 Portimão
- Lisbon
CAT 38.72 -9.36 18 Cascais
LIS 38.78 -9.14 69 Lisbon | Lisboa
- Madeira
FNC 32.70 -16.77 46 Funchal
PXO 33.07 -16.35 24 Porto Santo | Vila Baleira
- Oporto
OPO 41.25 -8.68 56 Porto
- Vila Real
VRL 41.27 -7.72 14 Vila Real
- Viseu
VSE 40.73 -7.89 23 Viseu
= PR Puerto Rico
BQN 18.49 -67.13 32 Aguadilla
NRR 18.25 -65.64 30 Ceiba
CPX 18.31 -65.30 28 Culebra
MAZ 18.26 -67.15 39 Mayagüez
PSE 18.01 -66.56 40 Ponce
SJU,SIG 18.44 -66.00 65 San Juan
VQS 18.13 -65.49 25 Vieques
= QA Qatar
DOH 25.27 51.61 72 Doha
= RE Réunion
RUN -20.89 55.52 51 Saint-Denis | Les cocos, Sainte-Marie
ZSE -21.32 55.42 35 Saint-Pierre
= RO Romania
ARW 46.18 21.26 37 Arad
BCM 46.52 26.91 42 Bacau
BAY 47.66 23.46 37 Baia Mare | Tăuții-Măgherăuș
GHV 45.71 25.52 27 Brasov
OTP,BBU 44.57 26.10 71 Bucharest | București, Otopeni
CLJ 46.79 23.69 54 Cluj-Napoca
CND 44.36 28.49 42 Constanța
CRA 44.32 23.89 42 Craiova
IAS 47.18 27.62 51 Iași
OMR 47.03 21.90 41 Oradea
SUJ 47.70 22.89 37 Satu Mare
SBZ 45.79 24.09 42 Sibiu
SCV 47.69 26.35 39 Suceava
TGM 46.47 24.41 41 Târgu Mureş | Recea
TSR 45.81 21.34 48 Timișoara
= RU Russia
- Altai
RGK 51.97 85.84 29 Gorno-Altaysk
- Altai Krai
BAX 53.36 83.54 54 Barnaul
- Amur Oblast
BQS 50.43 127.42 48 Blagoveshchensk | Blagoveschensk
- Arkhangelsk Oblast
ARH 64.60 40.72 49 Arkhangelsk | Archangelsk
KSZ 61.24 46.70 20 Kotlas
LDG 64.90 45.72 9 Leshukonskoye
CSH 65.03 35.73 3 Solovetsky
- Astrakhan Oblast
ASF 46.28 48.01 50 Astrakhan
- Bashkortostan
MQF 53.39 58.76 47 Magnitogorsk
UFA 54.56 55.87 62 Ufa
- Belgorod Oblast
EGO 50.64 36.59 40 Belgorod
- Bryansk Oblast
BZK 53.21 34.18 37 Bryansk
- Buryat
NZG 55.80 109.60 9 Nizhneangarsk
TKM 56.36 114.93 12 Taksimo
UUD 51.81 107.44 50 Ulan-Ude
- Chechen
GRV 43.39 45.70 49 Grozny
- Chelyabinsk Oblast
CEK 55.30 61.50 59 Chelyabinsk
- Chukotka
DYR 64.73 177.74 29 Anadyr
KPW 67.85 166.14 16 Keperveyem | Keperveem
KVM 64.67 170.42 0 Markovo
PWE 69.78 170.60 23 Pevek | Apapelgino
- Chuvash
CSY 56.09 47.35 50 Cheboksary
- Dagestan
MCX 42.82 47.65 52 Makhachkala
- Ingushetia
IGT 43.32 45.01 25 Magas | Sunzha
- Irkutsk Oblast
ODO 57.87 114.24 29 Bodaybo
BTK 56.37 101.70 45 Bratsk
IKT 52.27 104.40 62 Irkutsk
UKX 56.86 105.73 33 Ust-Kut
- Ivanovo Oblast
IWA 56.94 40.94 45 Ivanovo
- Kabardino-Balkar
NAL 43.51 43.64 42 Nalchik
- Kaliningrad Oblast
KGD 54.89 20.60 55 Kaliningrad
- Kalmykia
ESL 46.37 44.33 38 Elista
- Kaluga Oblast
KLF 54.55 36.37 37 Kaluga
- Kamchatka Krai
PKC 53.17 158.45 48 Petropavlovsk-Kamchatsky | Kamchatka, Yelizovo
- Karelia
PES 61.89 34.15 42 Petrozavodsk
- Kemerovo Oblast
KEJ 55.27 86.11 50 Kemerovo
NOZ 53.81 86.88 49 Novokuznetsk
- Khabarovsk Krai
BQG 52.38 140.45 8 Bogorodskoye
KHV 48.53 135.19 58 Khabarovsk
KXK 50.41 136.93 40 Komsomolsk-on-Amur
NLI 53.15 140.65 31 Nikolayevsk-on-Amur
OHO 59.41 143.06 9 Okhotsk
- Khakassia
ABA 53.74 91.39 45 Abakan
- Khanty-Mansi
EYK 63.69 66.70 34 Beloyarskiy
EZV 63.92 65.03 20 Beryozovo | Berezovo
HMA 61.03 69.09 48 Khanty-Mansiysk
KGP 62.19 74.53 36 Kogalym
NJC 60.95 76.48 50 Nizhnevartovsk
NYA 62.11 65.61 35 Nyagan
OVS 61.33 63.60 33 Sovetskiy
SGC 61.34 73.41 56 Surgut
URJ 60.10 64.83 35 Uray
- Kirov Oblast
KVX 58.50 49.35 46 Kirov
- Komi
INA 66.06 60.11 26 Inta
PEX 65.12 57.13 38 Pechora
SCW 61.65 50.85 51 Syktyvkar
UCT 63.57 53.80 38 Ukhta
USK 66.00 57.37 35 Usinsk
UTS 65.44 52.20 15 Ust-Tsilma | Ust-Tsylma
VKT 67.49 63.99 35 Vorkuta
- Kostroma Oblast
KMW 57.80 41.02 28 Kostroma
- Krasnodar Krai
AAQ 45.00 37.35 35 Anapa | Krasnyi Kurgan
GDZ 44.58 38.01 39 Gelendzhik
KRR 45.03 39.17 62 Krasnodar
AER 43.45 39.96 59 Sochi
- Krasnoyarsk Krai
TGP 61.59 89.99 11 Bor
IAA 67.44 86.62 23 Igarka
HTG 71.98 102.49 7 Khatanga
KJA,KCY 56.18 92.49 63 Krasnoyarsk
MJY 58.18 94.75 10 Motygino
NSK 69.31 87.33 45 Norilsk | Alykel
VEO 60.37 93.01 10 Severo-Yeniseyskiy
GOY 64.33 100.43 9 Tura
THX 65.80 87.94 21 Turukhansk
VAQ 60.36 102.31 7 Vanavara
EIE 58.47 92.11 15 Yeniseysk
- Kurgan Oblast
KRO 55.48 65.42 44 Kurgan
- Kursk Oblast
URS 51.75 36.30 38 Kursk
- Lipetsk Oblast
LPK 52.70 39.54 42 Lipetsk
- Magadan Oblast
SWV 61.92 159.23 11 Evensk
GDX 59.91 150.72 46 Magadan
- Mari El
JOK 56.70 47.90 33 Yoshkar-Ola
- Mordovia
SKX 54.13 45.21 43 Saransk
- Moscow Oblast
SVO,VKO,DME,ZIA 55.98 37.39 97 Moscow | Moskva
- Murmansk Oblast
KVK 67.46 33.59 33 Kirovsk | Apatity
MMK 68.78 32.75 49 Murmansk
- Nenets
AMV 69.76 61.56 2 Amderma
NNM 67.64 53.12 32 Naryan-Mar
- Nizhny Novgorod Oblast
GOJ 56.23 43.79 56 Nizhny Novgorod | Nizhniy Novgorod
- North Ossetia-Alania
OGZ 43.21 44.61 45 Vladikavkaz | Beslan
- Novosibirsk Oblast
OVB 55.02 82.62 75 Novosibirsk
- Omsk Oblast
OMS 54.96 73.31 61 Omsk
- Orenburg Oblast
REN 51.79 55.46 53 Orenburg
OSW 51.07 58.60 43 Orsk
- Penza Oblast
PEZ 53.11 45.02 49 Penza
- Perm Krai
PEE 57.91 56.02 56 Perm
- Primorsky Krai
DHG 44.56 135.49 26 Dalnegorsk
DLR 45.88 133.74 29 Dalnerechensk
TLY 44.81 136.29 23 Plastun
VVO 43.40 132.15 63 Vladivostok | Artyom
- Pskov Oblast
PKV 57.78 28.39 41 Pskov
- Rostov Oblast
ROV 47.49 39.92 51 Rostov-on-Don
- Saint Petersburg
LED 59.80 30.26 82 Saint Petersburg | St. Petersburg
- Sakhalin Oblast
ITU 45.26 147.96 16 Iturup | Kurilsk
NGK 51.78 143.14 29 Nogliki
OHH 53.52 142.88 24 Okha
EKS 49.19 142.08 25 Shakhtyorsk | Shakhtersk
DEE 43.96 145.68 27 Yuzhno-Kurilsk
UUS 46.89 142.72 56 Yuzhno-Sakhalinsk
- Samara Oblast
KUF 53.50 50.16 62 Samara
- Saratov Oblast
BWO 51.86 47.75 26 Balakovo
GSV 51.71 46.17 55 Saratov
- Stavropol Krai
MRV 44.23 43.08 47 Mineralnye Vody | Mineralnyye Vody
STW 45.11 42.11 47 Stavropol
- Sverdlovsk Oblast
SVX 56.74 60.80 68 Yekaterinburg
- Tambov Oblast
TBW 52.81 41.48 35 Tambov
- Tatarstan
UUA 54.64 52.80 12 Bugulma
KZN 55.61 49.28 61 Kazan
NBC 55.56 52.09 45 Nizhnekamsk
- Tomsk Oblast
TOF 56.38 85.21 51 Tomsk
- Tuva
KYZ 51.67 94.40 37 Kyzyl
- Tyumen Oblast
RMZ 58.06 68.35 23 Tobolsk
TJM 57.18 65.33 62 Tyumen
- Udmurt
IJK 56.83 53.46 49 Izhevsk
- Ulyanovsk Oblast
ULV,ULY 54.27 48.23 49 Ulyanovsk | Cherdakly
- Volgograd Oblast
VOG 48.78 44.34 56 Volgograd
- Vologda Oblast
CEE 59.27 38.02 48 Cherepovets
VUS 60.79 46.26 17 Velikiy Ustyug
- Voronezh Oblast
VOZ 51.81 39.23 56 Voronezh
- Yakutia
BQJ 67.65 134.70 24 Batagay
SUK 67.79 130.39 20 Batagay-Alyta
BGN 68.56 146.23 15 Belaya Gora
CYX 68.74 161.34 23 Cherskiy
CKH 70.62 147.90 22 Chokurdakh | Chokurdah
DPT 69.39 139.89 24 Deputatsky | Deputatskiy
MQJ 66.45 143.26 15 Khonuu
ULK 60.72 114.83 32 Lensk
MJZ 62.53 114.04 40 Mirny
NER 56.91 124.91 25 Neryungri | Chulman
OLZ 60.40 120.48 11 Olyokminsk
SYS 71.93 114.08 21 Saskylakh
SEK 67.48 153.74 27 Srednekolymsk
SUY 62.19 117.64 27 Suntar
IKS 71.70 128.90 25 Tiksi
PYJ 66.40 112.03 29 Udachny
UKG 70.01 135.65 21 Ust-Kuyga
UMS 60.36 134.44 22 Ust-Maya
USR 64.55 143.12 29 Ust-Nera
VHV 63.46 120.27 23 Verkhnevilyuysk | Verkhnevilyuisk
VYI 63.76 121.69 24 Vilyuysk | Vilyuisk
YKS 62.09 129.77 64 Yakutsk
ZIX 66.80 123.36 22 Zhigansk
ZKP 65.75 150.89 24 Zyryanka
- Yamalo-Nenets
BVJ 70.32 68.33 12 Bovanenkovo
NYM 65.48 72.70 38 Nadym
NUX 66.07 76.52 43 Novy Urengoy | Novyy Urengoy
NOJ 63.18 75.27 42 Noyabrsk
SBT 71.22 72.05 0 Sabetta
SLY 66.59 66.61 38 Salekhard
- Yaroslavl Oblast
IAR 57.56 40.16 46 Yaroslavl | Tunoshna
- Zabaykalsky Krai
HTA 52.03 113.31 49 Chita
= RW Rwanda
KME -2.46 28.91 15 Kamembe
KGL -1.97 30.14 65 Kigali
= BL Saint Barthélemy
SBH 17.90 -62.84 39 Saint Barthélemy | Saint Barts, Gustavia
= SH Saint Helena and Ascension
ASI -7.97 -14.39 9 Ascension Island | Georgetown, Cat Hill
HLE -15.96 -5.65 21 Saint Helena | Jamestown
= KN Saint Kitts and Nevis
NEV 17.21 -62.59 18 Nevis | Charlestown
SKB 17.31 -62.72 29 Saint Kitts | Basseterre
= LC Saint Lucia
UVF,SLU 13.73 -60.95 22 Saint Lucia | Castries, Vieux Fort
= MF Saint Martin
SFG 18.10 -63.05 18 Saint Martin | Marigot, Grand Case
= PM Saint Pierre and Miquelon
MQC 47.10 -56.38 4 Miquelon
FSP 46.76 -56.17 22 Saint-Pierre
= VC Saint Vincent and the Grenadines
BQU 12.99 -61.26 3 Bequia | Port Elizabeth
CIW 12.70 -61.34 0 Canouan
MQS 12.89 -61.18 0 Mustique | Lovell
SVD 13.16 -61.15 39 Saint Vincent | Kingstown
UNI 12.60 -61.41 0 Union Island
= WS Samoa
APW -13.83 -172.01 34 Apia
= ST São Tomé and Príncipe
PCP 1.66 7.41 0 Príncipe
TMS 0.38 6.71 36 São Tomé
= SA Saudi Arabia
- Al Bahah
ABT 20.30 41.64 42 Al Bahah
- Al Jawf
URY 31.41 37.28 41 Qurayyat | Gurayat
AJF 29.78 40.10 41 Sakaka | Al-Jawf
- Al Qasim
ELQ 26.30 43.77 57 Al-Qassim | Buraidah
- Asir
AHB 18.24 42.66 49 Abha
BHH 19.98 42.62 44 Bisha
- Eastern Province
DMM 26.47 49.80 66 Dammam
HOF 25.29 49.49 43 Hofuf | Al-Ahsa, Al Hufuf
KMC 27.90 45.53 16 King Khalid Military City | King Khaled Military
AQI 28.34 46.13 33 Qaisumah
- Ha’il
HAS 27.44 41.69 51 Ha’il
- Jizan
GIZ 16.90 42.59 43 Jizan
- Mecca
JED 21.68 39.16 80 Jeddah
TIF 21.48 40.54 52 Taif
- Medina
ULH 26.48 38.12 32 AlUla | Al-’Ula
MED 24.55 39.71 63 Medina | Madinah
YNB 24.14 38.06 46 Yanbu
- Najran
EAM 17.61 44.42 48 Najran
SHW 17.47 47.12 17 Sharurah
- Northern Borders
RAE 30.91 41.14 43 Arar
RAH 29.63 43.49 15 Rafha
TUI 31.69 38.73 33 Turaif
- Riyadh
DWD 24.45 44.12 35 Dawadmi | Ad Dawadimi
RUH 24.96 46.70 78 Riyadh
WAE 20.50 45.20 16 Wadi al-Dawasir | Wadi ad-Dawasir
- Tabuk
EJH 26.20 36.48 32 Al Wajh
NUM 27.92 35.29 13 Neom | Sharma
RSI 25.63 37.09 0 Red Sea | Hanak
TUU 28.37 36.62 52 Tabuk
= SN Senegal
CSK 12.40 -16.75 19 Cap Skirring
DSS 14.67 -17.07 66 Dakar
ZIG 12.56 -16.28 42 Ziguinchor
= RS Serbia
BEG 44.82 20.31 65 Belgrade | Beograd
KVO 43.82 20.59 34 Kraljevo
INI 43.34 21.86 42 Niš
= SC Seychelles
SEZ -4.67 55.52 50 Mahé | Victoria
PRI -4.32 55.69 27 Praslin
= SL Sierra Leone
FNA 8.62 -13.20 52 Freetown
= SG Singapore
SIN,XSP 1.35 103.99 83 Singapore | Seletar
= SX Sint Maarten
SXM 18.04 -63.11 48 Sint Maarten | Philipsburg
= SK Slovakia
BTS 48.17 17.21 51 Bratislava
KSC 48.66 21.24 43 Košice
TAT 49.07 20.24 32 Poprad
SLD 48.64 19.13 9 Sliač
= SI Slovenia
LJU 46.22 14.46 51 Ljubljana | Zgornji Brnik
MBX 46.48 15.69 23 Maribor
= SB Solomon Islands
- Central
XYA -9.09 159.22 0 Yandina
- Choiseul
CHY -6.71 156.40 22 Choiseul Bay | Choiseul Island
KGE -7.33 157.59 18 Kagau Island | Kaghau Island
- Guadalcanal
HIR -9.43 160.05 58 Honiara
RUS -9.86 160.82 20 Marau
- Isabel
FRE -8.11 159.58 18 Fera
VAO -7.59 158.73 18 Suavanao
- Makira-Ulawa
IRA -10.45 161.90 29 Kirakira
NNB -10.85 162.45 16 Santa Ana Island
- Malaita
AKS -8.70 160.68 32 Auki
MHM -8.33 160.80 18 Manaoba Island
- Rennell and Bellona
BNY -11.30 159.80 19 Bellona Island | Anua
RNL -11.55 160.06 22 Rennell Island
- Temotu
SCZ -10.72 165.79 20 Santa Cruz Islands | Nendö Island
- Western
BAS -6.99 155.89 16 Ballalae | Balalai Island
GZO -8.10 156.86 39 Gizo
MUA -8.33 157.26 31 Munda
GTA -8.74 158.20 0 Nggatokae Island
RBV -8.17 157.64 16 Ramata Island
MNY -7.42 155.57 0 Treasury Islands | Mono Island, Stirling Island
= SO Somalia
BIB 3.10 43.63 30 Baidoa
BLW 4.77 45.24 20 Beledweyne
BBO 10.39 44.94 27 Berbera
BSA 11.28 49.14 38 Bosaso
GLK 6.78 47.45 36 Galkayo | Gaalkacyo, Galcaio
GGR 8.46 48.57 39 Garowe | Garoowe
HGA 9.51 44.08 50 Hargeisa | Hargeysa
KMU -0.38 42.46 34 Kismayo
MGQ 2.01 45.30 65 Mogadishu
= ZA South Africa
- Eastern Cape
ELS -33.04 27.83 50 East London
PLZ -33.99 25.62 58 Gqeberha | Port Elizabeth
UTT -31.55 28.67 45 Mthatha
- Free
BFN -29.09 26.30 49 Bloemfontein
- Gauteng
JNB,HLA -26.14 28.25 87 Johannesburg
- KwaZulu-Natal
DUR -29.61 31.12 64 Durban
MGH -30.86 30.34 31 Margate
MZQ -27.63 32.04 0 Mkuze
PZB -29.65 30.40 54 Pietermaritzburg
RCB -28.74 32.09 46 Richards Bay
- Limpopo
HDS -24.36 31.05 23 Hoedspruit
PHW -23.94 31.16 23 Phalaborwa
PTG -23.85 29.46 46 Polokwane
- Mpumalanga
MQP -25.38 31.11 51 Mbombela | Nelspruit, Kruger
SZK -24.96 31.59 22 Skukuza | Kruger
- North West
MBD -25.80 25.55 22 Mahikeng | Mafikeng, Mmabatho, Mafeking
- Northern Cape
KIM -28.81 24.76 43 Kimberley
SIS -27.65 23.00 13 Sishen
UTN -28.40 21.26 41 Upington
- Western Cape
CPT -33.97 18.60 75 Cape Town
GRJ -34.01 22.38 49 George
PBZ -34.09 23.33 25 Plettenberg Bay
= KR South Korea | Korea
PUS 35.18 128.94 71 Busan
CJJ 36.72 127.50 51 Cheongju
TAE 35.89 128.66 69 Daegu
KUV 35.90 126.62 42 Gunsan
KWJ 35.12 126.81 62 Gwangju
CJU 33.51 126.49 59 Jeju
HIN 35.09 128.07 46 Jinju | Sacheon, Chinju
MWX 34.99 126.38 42 Muan
KPO 35.99 129.42 54 Pohang
ICN,GMP 37.47 126.45 84 Seoul | Incheon
USN 35.59 129.35 62 Ulsan
WJU 37.44 127.96 43 Wonju
YNY 38.06 128.67 14 Yangyang | Gonghang-ro
RSU 34.84 127.62 49 Yeosu
= SS South Sudan
JUB 4.87 31.60 54 Juba
MAK 9.56 31.65 38 Malakal
WUU 7.73 27.98 37 Wau
= ES Spain
- Andalusia
LEI 36.84 -2.37 46 Almería
ODB 37.84 -4.85 29 Córdoba
GRX 37.19 -3.78 46 Granada
XRY 36.74 -6.06 44 Jerez de la Frontera
AGP 36.68 -4.50 64 Málaga
SVQ 37.42 -5.89 59 Seville | Sevilla
- Aragón
ZAZ 41.67 -1.04 47 Zaragoza
- Asturias
OVD 43.56 -6.03 44 Oviedo | Asturias, Gijón, Ranón
- Balearic Islands
IBZ 38.87 1.37 47 Ibiza | Eivissa
PMI 39.55 2.74 64 Mallorca | Palma, Majorca
MAH 39.86 4.22 48 Menorca | Minorca, Mahón
- Basque Country
BIO 43.30 -2.91 57 Bilbao
EAS 43.36 -1.79 42 San Sebastián | Donostia, Hondarribia
VIT 42.88 -2.72 40 Vitoria-Gasteiz | Alava
- Canary Islands
VDE 27.81 -17.89 23 El Hierro | Valverde
FUE 28.45 -13.86 46 Fuerteventura | Puerto del Rosario, El Matorral
LPA 27.93 -15.39 59 Gran Canaria | Las Palmas
GMZ 28.03 -17.21 16 La Gomera | Alajero
SPC 28.63 -17.76 33 La Palma
ACE 28.95 -13.61 50 Lanzarote | Arrecife, San Bartolomé
TFN,TFS 28.48 -16.34 59 Tenerife
- Cantabria
SDR 43.43 -3.82 42 Santander
- Castile and León
RGS 42.36 -3.62 31 Burgos
LEN 42.59 -5.65 37 León | La Virgen del Camino
SLM 40.95 -5.50 37 Salamanca
VLL 41.71 -4.85 41 Valladolid
- Catalonia
BCN 41.30 2.08 78 Barcelona
GRO 41.90 2.76 38 Girona | Costa Brava
LEU 42.34 1.41 0 La Seu d’Urgell | Andorra
ILD 41.73 0.54 37 Lleida
REU 41.15 1.17 38 Reus | Costa Daurada, Salou
- Ceuta
JCU 35.89 -5.31 0 Ceuta
- Extremadura
BJZ 38.89 -6.82 38 Badajoz
- Galicia
LCG 43.30 -8.38 44 A Coruña | Culleredo
SCQ 42.90 -8.42 43 Santiago de Compostela
VGO 42.23 -8.63 43 Vigo
- La Rioja
RJL 42.46 -2.32 25 Logroño
- Madrid
MAD 40.49 -3.57 80 Madrid
- Melilla
MLN 35.28 -2.96 43 Melilla
- Murcia
RMU 37.80 -1.12 47 Murcia | Corvera
- Navarre
PNA 42.77 -1.65 42 Pamplona
- Valencia
ALC 38.28 -0.56 58 Alicante
CDT 40.21 0.07 39 Castellón de la Plana | Castelló de la Plana
VLC 39.49 -0.48 61 Valencia
= LK Sri Lanka
BTC 7.71 81.68 39 Batticaloa
BJT 6.43 80.00 18 Bentota
CMB,RML,DWO 7.18 79.88 67 Colombo | Sri Jayewardenepura Kotte, Sri Jayawardenepura Kotte
HRI,HBT 6.28 81.12 27 Hambantota | Mattala
JAF 9.79 80.07 43 Jaffna
KDZ 7.33 80.64 23 Kandy
KCT 5.99 80.32 24 Koggala | Galle
TTW 6.29 81.29 0 Tissamaharama
TRR 8.54 81.18 41 Trincomalee
= SD Sudan
DOG 19.15 30.43 20 Dongola
ELF 13.61 25.32 40 El Fasher
EBD 13.15 30.23 42 El Obeid
EGN 13.48 22.47 31 Geneina | Al-Junaynah
KSL 15.39 36.33 43 Kassala
KRT 15.59 32.55 65 Khartoum
UYL 12.05 24.96 44 Nyala
PZU 19.43 37.23 46 Port Sudan
= SR Suriname
DRJ 4.11 -54.67 0 Drietabbetje
MOJ 5.61 -54.40 12 Moengo
PBM,EAX,ORG 5.45 -55.19 42 Paramaribo | Kwatta
AGI 5.84 -56.67 7 Wageningen
= SE Sweden
- Blekinge
RNB 56.27 15.27 29 Ronneby
- Dalarna
BLE 60.42 15.52 19 Borlänge
MXX 60.96 14.51 33 Mora
SCR 61.17 12.83 15 Sälen
- Gävleborg
SOO 61.26 17.10 28 Söderhamn
- Gotland
VBY 57.66 18.35 32 Visby
- Halland
HAD 56.69 12.82 35 Halmstad
- Jämtland
OSD 63.19 14.50 38 Östersund
EVG 62.05 14.42 18 Sveg
- Jönköping
JKG 57.76 14.07 23 Jönköping
- Kalmar
KLR 56.69 16.29 31 Kalmar
- Kronoberg
VXO 56.93 14.73 36 Växjö
- Norrbotten
AJR 65.59 19.28 27 Arvidsjaur
GEV 67.13 20.81 29 Gällivare
KRN 67.82 20.34 30 Kiruna
LLA 65.54 22.12 44 Luleå
PJA 67.24 23.07 18 Pajala
- Örebro
ORB 59.22 15.04 25 Örebro
- Östergötland
LPI 58.40 15.68 48 Linköping
NRK 58.59 16.25 35 Norrköping
- Skåne
AGH 56.30 12.85 40 Helsingborg | Ängelholm
MMX 55.54 13.38 50 Malmö
- Södermanland
NYO 58.79 16.91 19 Nyköping | Skavsta
- Stockholm
ARN,BMA 59.65 17.93 77 Stockholm
- Värmland
HFS 60.02 13.58 27 Hagfors | Råda
KSD 59.44 13.34 32 Karlstad
TYF 60.16 12.99 25 Torsby
- Västerbotten
HMV 65.81 15.08 18 Hemavan
LYC 64.55 18.72 30 Lycksele
SFT 64.62 21.08 31 Skellefteå
UME 63.79 20.28 40 Umeå
VHM 64.58 16.83 25 Vilhelmina
- Västernorrland
KRF 63.05 17.77 29 Kramfors | Nyland
OER 63.41 18.99 30 Örnsköldsvik
SDL 62.53 17.44 37 Sundsvall
- Västmanland
VST 59.59 16.63 24 Västerås
- Västra Götaland
GOT 57.66 12.28 61 Gothenburg | Göteborg
THN 58.32 12.35 19 Trollhättan
= CH Switzerland
BSL 47.60 7.52 57 Basel | Mulhouse, Freiburg, Bâle
BRN 46.91 7.50 36 Bern | Berne
GVA 46.24 6.11 64 Geneva | Genève
LUG 46.00 8.91 21 Lugano | Agno
SIR 46.22 7.33 33 Sion | Sitten
ACH 47.49 9.56 13 St. Gallen | Altenrhein, Liechtenstein, Vaduz
ZRH 47.46 8.55 71 Zurich
= SY Syria
KAC 37.02 41.19 26 Al-Qamishli
ALP 36.18 37.23 50 Aleppo
DAM 33.41 36.52 51 Damascus
= TW Taiwan
MFK 26.22 120.00 17 Beigan | Matsu, Mazucun
CYI 23.46 120.39 46 Chiayi | Shuishang
HUN 24.02 121.62 38 Hualien
KHH 22.58 120.35 64 Kaohsiung
KNH 24.43 118.36 40 Kinmen | Shang-I
LZN 26.16 119.96 33 Nangan | Matsu
KYD 22.03 121.54 0 Orchid Island | Lanyu, Lan Yu
MZG 23.57 119.63 43 Penghu | Magong, Huxi
RMQ 24.26 120.62 61 Taichung
TNN 22.95 120.21 62 Tainan
TPE,TSA 25.08 121.23 81 Taipei | Taoyuan
TTT 22.75 121.10 35 Taitung
= TJ Tajikistan
KQT 37.87 68.86 35 Bokhtar
DYU 38.54 68.82 48 Dushanbe
LBD 40.22 69.69 40 Khujand
TJU 37.99 69.81 40 Kulob
= TZ Tanzania
- Arusha
ARK -3.37 36.63 54 Arusha
JRO -3.43 37.07 26 Kilimanjaro | Moshi, Arusha
- Dar es Salaam
DAR -6.87 39.21 77 Dar es Salaam
- Dodoma
DOD -6.17 35.76 49 Dodoma
- Geita
GIT -2.81 32.17 35 Geita
- Iringa
IRI -7.67 35.75 35 Iringa | Nduli
- Kagera
BKZ -1.33 31.82 42 Bukoba
- Kigoma
TKQ -4.89 29.67 42 Kigoma
- Manyara
LKY -3.38 35.82 16 Lake Manyara
- Mara
MUZ -1.50 33.80 46 Musoma
SEU -2.46 34.82 26 Serengeti | Seronera
- Mbeya
MBI -8.92 33.27 47 Mbeya
- Mtwara
MYW -10.34 40.18 40 Mtwara
- Mwanza
MWZ -2.45 32.94 61 Mwanza
- Pwani
MFA -7.92 39.67 16 Mafia Island | Kilindoni
- Rukwa
NPY -6.36 31.08 32 Mpanda
- Ruvuma
SGX -10.68 35.58 34 Songea
- Shinyanga
KBH -3.85 32.69 37 Kahama
SHY -3.61 33.50 24 Shinyanga
- Tabora
TBO -5.08 32.83 45 Tabora
- Tanga
PMA -5.26 39.81 40 Pemba South | Kusini Pemba, Chake Chake
TGT -5.09 39.07 52 Tanga
- Zanzibar
ZNZ -6.22 39.22 63 Zanzibar
= TH Thailand
- Bangkok
DMK,BKK 13.91 100.61 88 Bangkok
- Buriram
BFV 15.23 103.25 32 Buriram | Buri Ram
- Chiang Mai
CNX 18.77 98.96 53 Chiang Mai
- Chiang Rai
CEI 19.95 99.88 42 Chiang Rai
- Chumphon
CJM 10.71 99.36 34 Chumphon
- Khon Kaen
KKC 16.47 102.78 45 Khon Kaen
- Krabi
KBV 8.10 98.99 40 Krabi
- Lampang
LPT 18.27 99.50 43 Lampang
- Loei
LOE 17.44 101.72 32 Loei
- Mae Hong Son
HGN 19.30 97.98 24 Mae Hong Son
- Nakhon Phanom
KOP 17.38 104.64 34 Nakhon Phanom
- Nakhon Si Thammarat
NST 8.54 99.94 40 Nakhon Si Thammarat
- Nan
NNT 18.81 100.78 32 Nan
- Narathiwat
NAW 6.52 101.74 35 Narathiwat
- Phetchabun
PHY 16.68 101.19 20 Phetchabun
- Phetchaburi
HHQ 12.64 99.95 38 Hua Hin
- Phitsanulok
PHS 16.78 100.28 36 Phitsanulok
- Phrae
PRH 18.13 100.17 25 Phrae
- Phuket
HKT 8.11 98.32 52 Phuket
- Ranong
UNN 9.78 98.59 30 Ranong
- Rayong
UTP 12.68 101.00 43 Pattaya | U-Tapao, Rayong
- Roi Et
ROI 16.12 103.77 36 Roi Et
- Sakon Nakhon
SNO 17.20 104.12 36 Sakon Nakhon
- Songkhla
HDY 6.93 100.39 52 Hat Yai
- Sukhothai
THS 17.24 99.82 33 Sukhothai
- Surat Thani
USM 9.55 100.06 46 Koh Samui | Ko Samui, Na Thon
URT 9.13 99.14 44 Surat Thani
- Surin
PXR 14.87 103.50 19 Surin
- Tak
MAQ 16.70 98.55 36 Mae Sot
- Trang
TST 7.51 99.62 37 Trang
- Trat
TDX 12.27 102.32 31 Trat | Laem Ngop
- Ubon Ratchathani
UBP 15.25 104.87 44 Ubon Ratchathani
- Udon Thani
UTH 17.39 102.79 47 Udon Thani
= TL Timor-Leste | East Timor
BCH -8.49 126.40 14 Baucau | Baukau
DIL -8.55 125.52 41 Dili
OEC -9.20 124.34 22 Oecusse | Oecussi-Ambeno
UAI -9.30 125.29 15 Suai
= TG Togo
LFW 6.17 1.25 66 Lomé
= TO Tonga
EUA -21.38 -174.96 0 Eua
HPA -19.78 -174.34 0 Lifuka
NTT -15.98 -173.79 0 Niuatoputapu
TBU -21.24 -175.15 32 Nuku’alofa | Tongatapu
VAV -18.59 -173.96 14 Vava’u
= TT Trinidad and Tobago
POS 10.60 -61.34 61 Port of Spain | Trinidad
TAB 11.15 -60.83 48 Tobago | Scarborough
= TN Tunisia
DJE 33.88 10.78 42 Djerba | Mellita
NBE 36.08 10.44 26 Enfidha
GAE 33.73 9.92 29 Gabès
GAF 34.42 8.82 28 Gafsa
MIR 35.76 10.75 40 Monastir
SFA 34.72 10.69 43 Sfax
TBJ 36.98 8.88 15 Tabarka
TOE 33.94 8.11 30 Tozeur
TUN 36.85 10.23 64 Tunis
= TR Turkey | Türkiye
- Adıyaman
ADF 37.73 38.47 43 Adıyaman
- Ağrı
AJI 39.66 43.03 40 Ağrı
- Amasya
MZH 40.83 35.52 38 Amasya
- Ankara
ESB 40.13 33.00 74 Ankara
- Antalya
GZP 36.30 32.30 34 Alanya | Gazipaşa
AYT 36.90 30.80 69 Antalya
- Balıkesir
BZI 39.62 27.93 29 Balıkesir
EDO 39.55 27.01 33 Edremit
- Batman
BAL 37.93 41.12 46 Batman
- Bingöl
BGG 38.86 40.59 39 Bingöl
- Bursa
YEI 40.26 29.56 53 Bursa | Yenişehir
- Çanakkale
CKZ 40.14 26.43 39 Çanakkale
- Denizli
DNZ 37.79 29.70 43 Denizli
- Diyarbakır
DIY 37.89 40.20 57 Diyarbakır
- Elazığ
EZS 38.60 39.28 47 Elâzığ
- Erzincan
ERC 39.71 39.53 40 Erzincan
- Erzurum
ERZ 39.96 41.17 52 Erzurum
- Eskişehir
AOE 39.81 30.52 47 Eskişehir
- Gaziantep
GZT 36.95 37.48 60 Gaziantep
- Hakkâri
YKO 37.55 44.24 36 Yüksekova
- Hatay
HTY 36.36 36.29 55 Hatay | Antakya
- Iğdır
IGD 39.98 43.88 38 Iğdır
- Isparta
ISE 37.86 30.37 39 Isparta
- Istanbul
IST,SAW 41.27 28.73 99 Istanbul | Pendik
- Izmir
ADB 38.29 27.16 69 Izmir | Gaziemir
- Kahramanmaraş
KCM 37.54 36.95 46 Kahramanmaraş
- Kars
KSY 40.56 43.12 38 Kars
- Kastamonu
KFS 41.31 33.80 37 Kastamonu
- Kayseri
ASR 38.77 35.50 56 Kayseri
- Konya
KYA 37.98 32.56 53 Konya
- Kütahya
KZR 39.11 30.13 40 Kütahya | Altıntaş
- Malatya
MLX 38.44 38.09 50 Malatya
- Mardin
MQM 37.22 40.63 41 Mardin
- Mersin
COV 36.89 35.07 62 Adana | Mersin, Tarsus, ADA
- Muğla
BJV 37.25 27.66 42 Bodrum | Milas
DLM 36.71 28.79 38 Dalaman | Marmaris, Fethiye
- Muş
MSR 38.75 41.66 40 Muş
- Nevşehir
NAV 38.77 34.53 36 Nevşehir | Cappadocia
- Ordu
OGU 40.97 38.09 44 Ordu
- Rize
RZV 41.18 40.85 24 Rize
- Samsun
SZF 41.25 36.57 47 Samsun
- Şanlıurfa
GNY 37.45 38.90 48 Şanlıurfa
- Siirt
SXZ 37.98 41.84 30 Siirt
- Sinop
NOP 42.02 35.07 32 Sinop
- Sivas
VAS 39.81 36.90 42 Sivas
- Şırnak
NKT 37.36 42.06 40 Cizre
- Tekirdağ
TEQ 41.14 27.92 48 Tekirdağ | Çorlu
- Tokat
TJK 40.32 36.39 24 Tokat
- Trabzon
TZX 41.00 39.79 51 Trabzon
- Uşak
USQ 38.68 29.47 35 Uşak
- Van
VAN 38.47 43.33 51 Van
- Zonguldak
ONQ 41.51 32.09 35 Zonguldak
= TM Turkmenistan
ASB 37.99 58.36 59 Ashgabat
BKN 39.68 54.21 14 Balkanabat | Jebel
TAZ 41.76 59.84 42 Daşoguz
MYP 37.62 61.90 41 Mary
CRZ 38.93 63.56 43 Turkmenabat
KRW 40.06 53.01 42 Türkmenbaşy
= TC Turks and Caicos Islands
GDT 21.44 -71.14 20 Grand Turk | Cockburn Town
NCA 21.92 -71.94 0 North Caicos
PLS 21.77 -72.27 45 Providenciales | Provo
SLX 21.33 -71.20 12 Salt Cay
XSC 21.52 -71.53 16 South Caicos
= TV Tuvalu
FUN -8.52 179.20 23 Funafuti
= VI U.S. Virgin Islands
STX,SSB 17.70 -64.80 47 Saint Croix | Christiansted
STT,SPB 18.34 -64.97 51 Saint Thomas | Charlotte Amalie
= UG Uganda
RUA 3.05 30.91 21 Arua
EBB 0.04 32.44 55 Entebbe | Kampala
ULU 2.81 32.27 26 Gulu
JIN 0.45 33.19 28 Jinja
KSE 0.18 30.10 34 Kasese
KHX -0.72 29.70 35 Kihihi
KXO -1.28 29.72 14 Kisoro
MBQ -0.56 30.60 37 Mbarara
SRT 1.73 33.62 20 Soroti
= UA Ukraine
CWC 48.26 25.98 33 Chernivtsi
DNK 48.36 35.10 41 Dnipro
IFO 48.88 24.69 33 Ivano-Frankivsk
HRK 49.93 36.29 48 Kharkiv
KHE 46.68 32.51 28 Kherson
KBP,IEV 50.35 30.89 65 Kyiv | Kiev, Boryspil
LWO 49.81 23.96 48 Lviv
NLV 47.06 31.92 36 Mykolaiv | Mykolayiv
ODS 46.43 30.67 48 Odesa | Odessa
SIP 45.05 33.98 48 Simferopol
VIN 49.24 28.61 35 Vinnytsia | Vinnytsya, Vinnitsa
OZH 47.87 35.31 42 Zaporizhzhia | Zaporizhzhya, Zaporizhia
= AE United Arab Emirates | UAE, Emirates
AUH 24.44 54.65 74 Abu Dhabi
AAN 24.26 55.61 46 Al Ain
ZDY 24.51 52.34 0 Delma Island | Dalma
DXB,DWC 25.25 55.37 84 Dubai
FJR 25.11 56.33 24 Fujairah
RKT 25.61 55.94 46 Ras al-Khaimah
SHJ 25.33 55.52 70 Sharjah
= GB United Kingdom | UK, Great Britain, England
- England
BHX 52.45 -1.75 70 Birmingham
BOH 50.78 -1.84 47 Bournemouth
BRS 51.38 -2.72 62 Bristol
CBG 52.21 0.17 34 Cambridge
EMA 52.83 -1.33 51 East Midlands | Nottingham, Derby, Leicester
EXT 50.73 -3.41 45 Exeter
GLO 51.89 -2.17 33 Gloucester | Staverton
HUY 53.58 -0.35 17 Humberside | Hull, Grimsby, Scunthorpe
ISC 49.91 -6.29 6 Isles of Scilly | St. Mary’s
LEQ 50.10 -5.67 5 Land’s End | St Just
LBA 53.87 -1.66 60 Leeds | Bradford
LPL 53.33 -2.85 56 Liverpool
LHR,LGW,LTN,STN,LCY,SEN 51.47 -0.46 97 London | Heathrow, Gatwick, Stansted, Luton, Southend, Southend-on-Sea
MAN 53.35 -2.28 69 Manchester
NCL 55.04 -1.69 60 Newcastle
NQY 50.44 -5.00 30 Newquay | Cornwall
NWI 52.68 1.28 45 Norwich
OXF 51.84 -1.32 39 Oxford | Kidlington
PZE 50.13 -5.51 0 Penzance
SOU 50.95 -1.36 54 Southampton
MME 54.51 -1.43 39 Teesside | Middlesbrough, Darlington, Durham
- Northern Ireland
BFS,BHD 54.66 -6.22 61 Belfast
LDY 55.04 -7.16 38 Derry | Londonderry
- Scotland
ABZ 57.20 -2.20 54 Aberdeen
BRR 57.02 -7.44 18 Barra | Eoligarry
BEB 57.48 -7.36 16 Benbecula | Balivanich
CAL 55.44 -5.69 22 Campbeltown
COL 56.60 -6.62 0 Coll
CSA 56.06 -6.24 0 Colonsay
DND 56.45 -3.03 39 Dundee
EOI 59.19 -2.77 0 Eday
EDI 55.95 -3.37 63 Edinburgh | Ingliston
FIE 59.53 -1.63 0 Fair Isle
FOA 60.12 -2.05 0 Foula
GLA 55.87 -4.43 64 Glasgow
INV 57.54 -4.05 40 Inverness
ILY 55.68 -6.26 14 Islay
KOI 58.96 -2.91 29 Kirkwall | Orkney
NRL 59.37 -2.43 0 North Ronaldsay
OBN 56.46 -5.40 11 Oban | North Connel
PPW 59.35 -2.90 0 Papa Westray
PIK 55.50 -4.58 0 Prestwick
NDY 59.25 -2.58 0 Sanday
LSI,LWK 59.88 -1.30 34 Shetland | Sumburgh, Lerwick
SYY 58.22 -6.33 30 Stornoway | Lewis, Harris
SOY 59.16 -2.64 0 Stronsay
TRE 56.50 -6.87 14 Tiree | Balemartine
WRY 59.35 -2.95 0 Westray
WIC 58.46 -3.09 10 Wick
- Wales
VLY 53.25 -4.54 28 Anglesey | Angelsey
CWL 51.40 -3.34 51 Cardiff
SWS 51.60 -4.07 40 Swansea
= US United States | USA, America
- Alabama
BHM 33.56 -86.75 52 Birmingham
DHN 31.32 -85.45 43 Dothan
HSV 34.64 -86.77 53 Huntsville
MOB 30.69 -88.24 47 Mobile
MGM 32.30 -86.39 45 Montgomery
MSL 34.75 -87.61 30 Muscle Shoals
- Alaska
ADK 51.88 -176.64 14 Adak Island
AKK 56.94 -154.18 18 Akhiok
KKI 60.91 -161.49 23 Akiachak
AKI 60.90 -161.23 23 Akiak
KQA 54.14 -165.60 26 Akutan
AUK 62.68 -164.72 28 Alakanuk
WKK 59.28 -158.62 1 Aleknagik
ALZ 56.90 -154.25 20 Alitak | Lazy Bay
AET 66.55 -152.62 20 Allakaket
ABL 67.11 -157.86 23 Ambler
AOS 57.47 -153.82 17 Amook Bay | Amook Island
AKP 68.13 -151.74 24 Anaktuvuk Pass
ANC,MRI 61.18 -149.99 68 Anchorage
AGN 57.50 -134.57 18 Angoon
ANI 61.58 -159.54 31 Aniak
ANV 62.65 -160.19 22 Anvik
ARC 68.11 -145.58 19 Arctic Village
AKB 52.22 -174.21 16 Atka
ATT 60.87 -162.27 26 Atmautluak
ATK 70.47 -157.44 23 Atqasuk
BTI 70.13 -143.58 22 Barter Island
WBQ 66.36 -147.41 19 Beaver
BET 60.78 -161.84 51 Bethel
BTT 66.91 -151.53 18 Bettles
KBC 66.27 -145.82 20 Birch Creek
KTS 65.33 -166.47 25 Brevig Mission
BKF 58.55 -155.78 0 Brooks Camp | Katmai
BKC 65.98 -161.15 24 Buckland
LUR 68.88 -166.11 13 Cape Lisburne
CYT 60.08 -142.49 0 Cape Yakataga
CEM 65.57 -144.78 18 Central
CIK 66.64 -143.74 19 Chalkyitsik
CYM 57.51 -134.95 0 Chatham
CYF 60.14 -164.28 22 Chefornak
NCN 60.08 -147.99 16 Chenega
VAK 61.54 -165.60 27 Chevak
CKX 64.07 -141.95 14 Chicken
KCG 56.31 -158.37 20 Chignik
KCQ 56.26 -158.77 20 Chignik Lake
CHU 61.58 -159.22 18 Chuathbaluk
IRC 65.83 -144.08 19 Circle
CLP 58.83 -158.53 20 Clarks Point
KCC 56.01 -132.84 16 Coffman Cove
CDB 55.21 -162.73 30 Cold Bay
CDV 60.49 -145.48 27 Cordova
CGA 55.48 -133.15 34 Craig
CKD 61.87 -158.14 19 Crooked Creek
SCC 70.19 -148.46 32 Deadhorse
DRG 66.07 -162.77 22 Deering
DLG 59.04 -158.51 40 Dillingham
DIO 65.76 -168.95 0 Diomede
DUT 53.90 -166.54 39 Dutch Harbor | Unalaska
EAA 64.78 -141.15 17 Eagle
EDA 55.95 -133.66 21 Edna Bay
EEK 60.21 -162.04 26 Eek
EGX 58.18 -157.37 18 Egegik
ELV 58.20 -136.35 14 Elfin Cove
ELI 64.61 -162.27 23 Elim
EMK 62.79 -164.49 29 Emmonak
EXI 58.42 -135.45 13 Excursion Inlet
FAI 64.82 -147.86 56 Fairbanks
KFP 54.85 -163.41 19 False Pass
FYU 66.57 -145.25 29 Fort Yukon
FNR 58.25 -134.90 0 Funter
GAL 64.74 -156.94 32 Galena
GAM 63.77 -171.73 26 Gambell
GLV 64.55 -163.01 23 Golovin
GNU 59.12 -161.58 21 Goodnews Bay
KGX 62.90 -160.07 23 Grayling
GKN 62.16 -145.45 1 Gulkana
GST 58.43 -135.71 22 Gustavus
HNS 59.24 -135.52 25 Haines
HYL 55.48 -132.65 1 Hollis
HCR 62.19 -159.77 21 Holy Cross
HOM 59.64 -151.48 38 Homer
HNH 58.10 -135.41 22 Hoonah
HPB 61.52 -166.15 29 Hooper Bay
HUS 66.04 -154.26 19 Hughes
HSL 65.70 -156.35 23 Huslia
HYG 55.21 -132.83 17 Hydaburg
WHD 55.90 -130.01 0 Hyder
IGG 59.32 -155.90 17 Igiugig
ILI 59.75 -154.91 26 Iliamna
JNU 58.35 -134.57 53 Juneau
KAE 56.97 -133.95 20 Kake
KLG 61.54 -160.34 21 Kalskag
KAL 64.32 -158.74 19 Kaltag
KYK 57.57 -154.45 18 Karluk
KXA 55.54 -132.40 13 Kasaan
KUK 60.87 -162.52 26 Kasigluk
ENA 60.57 -151.25 35 Kenai
KTN,WFB 55.36 -131.71 45 Ketchikan
IAN 66.98 -160.44 23 Kiana
KVC 55.12 -162.27 26 King Cove
AKN 58.68 -156.65 34 King Salmon
KPN 59.93 -164.03 23 Kipnuk
KKB 58.19 -152.37 16 Kitoi Bay
KVL 67.73 -164.56 24 Kivalina
KLW 55.58 -133.08 36 Klawock
OBU 66.91 -156.90 23 Kobuk
ADQ 57.75 -152.49 47 Kodiak
KNK 59.43 -154.80 19 Kokhanok
KGK 59.73 -157.26 21 Koliganek
KKH 59.96 -162.88 24 Kongiganak
KOT 63.03 -163.53 28 Kotlik
OTZ 66.88 -162.60 42 Kotzebue
KKA 64.94 -161.15 25 Koyuk
KYU 64.88 -157.73 20 Koyukuk
KWT 60.79 -161.44 23 Kwethluk
KWK 59.88 -163.17 24 Kwigillingok
LMA 63.89 -152.30 14 Lake Minchumina
KLN 57.54 -153.98 26 Larsen Bay
MLY 64.99 -150.64 17 Manley Hot Springs
KMO 58.93 -158.90 22 Manokotak
MLL 61.86 -162.03 25 Marshall
MYK 61.34 -142.69 0 May Creek
MCG 62.95 -155.61 21 McGrath
MYU 60.37 -166.27 16 Mekoryuk
WWT 60.81 -164.50 24 Mertarvik | Newtok
MTM 55.13 -131.58 25 Metlakatla
MNT 65.15 -149.37 21 Minto
KMY 57.03 -154.15 19 Moser Bay
MOU 62.10 -163.68 28 Mountain Village
KEB 59.35 -151.93 24 Nanwalek
WNA 60.69 -161.98 21 Napakiak
PKA 60.70 -161.78 22 Napaskiak
NKI 55.85 -133.23 19 Naukati Bay | Tuxekan Island
NLG 56.01 -161.16 17 Nelson Lagoon
KNW 59.45 -157.37 25 New Stuyahok
NME 60.47 -164.70 21 Nightmute
NIB 63.02 -154.36 18 Nikolai
IKO 52.94 -168.85 15 Nikolski
WTK 67.56 -162.98 23 Noatak
OME 64.51 -165.45 41 Nome
ORV 66.82 -161.02 24 Noorvik
ORT 62.96 -141.93 14 Northway
NUI 70.21 -151.01 25 Nuiqsut
NUL 64.73 -158.07 23 Nulato
SXP 62.52 -164.85 26 Nunam Iqua
NUP 60.91 -162.44 26 Nunapitchuk
OLH 57.22 -153.27 27 Old Harbor
KOY 57.16 -154.23 18 Olga Bay
KOZ 57.94 -152.46 27 Ouzinkie
PDB 59.80 -154.13 17 Pedro Bay
PEC 57.96 -136.24 17 Pelican
KPV 55.91 -159.16 21 Perryville
PSG 56.80 -132.95 28 Petersburg
PIP 57.58 -157.57 21 Pilot Point
PQS 61.96 -162.94 25 Pilot Station
PTU 59.02 -161.83 21 Platinum
KPB 56.35 -133.62 14 Point Baker
PHO 68.35 -166.80 24 Point Hope
PIZ 69.73 -163.01 19 Point Lay
PTD 56.25 -134.65 0 Port Alexander
PTA 60.20 -154.33 19 Port Alsworth
KPY 57.93 -153.04 17 Port Bailey
PGM 59.35 -151.83 28 Port Graham
PTH 56.96 -158.63 22 Port Heiden
ORI 57.88 -152.85 27 Port Lions
PPV 56.33 -133.61 17 Port Protection
KPR 58.49 -152.58 20 Port William
KWN 59.76 -161.84 26 Quinhagak
RMP 65.51 -150.14 19 Rampart
RDV 61.79 -157.35 20 Red Devil
RBY 64.73 -155.47 23 Ruby
RSH 61.78 -161.32 25 Russian Mission
SDP 55.31 -160.52 19 Sand Point
SVA 63.69 -170.49 26 Savoonga
SCM 61.84 -165.58 27 Scammon Bay
SYB 58.37 -152.20 18 Seal Bay
WLK 66.60 -159.99 24 Selawik
SOV 59.44 -151.71 24 Seldovia
SKK 64.37 -161.22 24 Shaktoolik
SHH 66.25 -166.09 23 Shishmaref
SHG 66.89 -157.16 24 Shungnak
SIT 57.05 -135.36 37 Sitka
SGY 59.46 -135.32 24 Skagway
SLQ 61.70 -157.17 21 Sleetmute
WSN 58.70 -157.01 22 South Naknek
STG 56.58 -169.66 20 St. George
KSM 62.06 -163.30 29 St. Mary’s
SMK 63.49 -162.11 25 St. Michael
SNP 57.17 -170.22 21 St. Paul
WBB 63.52 -162.28 25 Stebbins
SVS 66.02 -149.06 17 Stevens Village
SRV 61.79 -156.59 22 Stony River
TCT 62.99 -156.03 19 Takotna
TAL 65.17 -152.11 24 Tanana
TEK 60.87 -146.69 17 Tatitlek
TLA 65.24 -166.34 24 Teller
TKE 57.78 -135.22 18 Tenakee Springs
KTB 55.68 -132.53 23 Thorne Bay
TNC 65.56 -167.92 13 Tin City
TOG 59.05 -160.40 24 Togiak
TKJ 63.33 -142.95 23 Tok
OOK 60.54 -165.09 24 Toksook Bay
TLT 61.09 -160.92 23 Tuluksak
WTL 60.35 -162.65 21 Tuntutuliak
TNK 60.57 -165.25 23 Tununak
TWA 59.07 -160.27 21 Twin Hills
UGI 57.73 -153.32 18 Uganik | San Juan
UNK 63.89 -160.80 29 Unalakleet
UTO 65.99 -153.70 0 Utopia Creek
BRW 71.29 -156.77 37 Utqiagvik
VDZ 61.13 -146.25 23 Valdez
VEE 67.01 -146.37 24 Venetie
AIN 70.64 -159.99 24 Wainwright
WAA 65.62 -168.09 22 Wales
KWP 57.77 -153.55 20 West Point
WWP 56.12 -133.12 16 Whale Pass
WMO 64.69 -163.41 23 White Mountain
WRG 56.48 -132.37 28 Wrangell
YAK 59.51 -139.66 24 Yakutat
KZB 57.55 -153.75 18 Zachar Bay
- Arizona
FLG 35.14 -111.67 22 Flagstaff
GCN 35.95 -112.15 25 Grand Canyon
HII 34.57 -114.36 38 Lake Havasu City
AZA 33.31 -111.65 54 Mesa
PGA 36.92 -111.45 31 Page
PHX 33.44 -112.01 80 Phoenix
PRC 34.65 -112.42 38 Prescott
SOW 34.26 -110.01 29 Show Low
TUS 32.12 -110.94 60 Tucson
YUM 32.65 -114.61 40 Yuma
- Arkansas
ELD 33.22 -92.81 31 El Dorado
XNA 36.28 -94.31 47 Fayetteville | Bentonville
FSM 35.34 -94.37 39 Fort Smith
HRO 36.26 -93.15 31 Harrison
HOT 34.48 -93.10 37 Hot Springs
JBR 35.83 -90.65 37 Jonesboro
LIT 34.73 -92.22 48 Little Rock
TXK 33.45 -93.99 33 Texarkana
- California
ACV 40.98 -124.11 37 Arcata
BFL 35.43 -119.06 55 Bakersfield
BIH 37.37 -118.36 26 Bishop
BUR 34.20 -118.36 53 Burbank
CLD 33.13 -117.28 48 Carlsbad
CCR 37.99 -122.06 45 Concord
CEC 41.78 -124.24 31 Crescent City
FAT 36.78 -119.72 60 Fresno
HHR 33.92 -118.33 47 Hawthorne
IPL 32.84 -115.57 31 Imperial
LGB 33.82 -118.15 57 Long Beach
LAX 33.94 -118.41 86 Los Angeles | LA
MMH 37.63 -118.84 33 Mammoth Lakes
MCE 37.28 -120.51 42 Merced
MRY 36.59 -121.84 46 Monterey
OAK 37.72 -122.22 63 Oakland
ONT 34.06 -117.60 54 Ontario
SNA 33.68 -117.87 63 Orange County | Santa Ana, Anaheim
PSP 33.83 -116.51 48 Palm Springs
RDD 40.51 -122.29 45 Redding
SMF 38.70 -121.59 64 Sacramento
SBD 34.10 -117.24 45 San Bernardino
SQL 37.51 -122.25 44 San Carlos
SAN 32.73 -117.19 72 San Diego
SFO 37.62 -122.37 78 San Francisco | SF
SJC 37.36 -121.93 68 San Jose
SBP 35.24 -120.64 48 San Luis Obispo
SBA 34.43 -119.84 52 Santa Barbara
SMX 34.90 -120.46 42 Santa Maria
STS 38.51 -122.81 53 Santa Rosa
SCK 37.89 -121.24 19 Stockton
TKF 39.32 -120.14 38 Truckee
- Colorado
ALS 37.43 -105.87 27 Alamosa
ASE 39.22 -106.87 37 Aspen
COS 38.81 -104.70 54 Colorado Springs
CEZ 37.30 -108.63 26 Cortez
DEN 39.86 -104.67 81 Denver
DRO 37.15 -107.75 39 Durango
GJT 39.13 -108.53 46 Grand Junction
GUC 38.53 -106.93 28 Gunnison
MTJ 38.51 -107.89 33 Montrose | Telluride
PUB 38.29 -104.50 40 Pueblo
HDN 40.48 -107.22 20 Steamboat Springs | Hayden
TEX 37.95 -107.91 26 Telluride
EGE 39.64 -106.92 30 Vail | Eagle
- Connecticut
BDL 41.94 -72.69 52 Hartford
HVN 41.26 -72.89 47 New Haven
- Delaware
DOV 39.13 -75.47 34 Dover
ILG 39.68 -75.61 43 Wilmington
- Florida
DAB 29.18 -81.06 41 Daytona Beach
VPS,DSI 30.48 -86.52 42 Destin | Fort Walton Beach, Valparaiso
FLL 26.07 -80.15 65 Fort Lauderdale
RSW 26.53 -81.75 52 Fort Myers
GNV 29.69 -82.27 49 Gainesville
JAX 30.49 -81.69 65 Jacksonville
EYW 24.56 -81.76 45 Key West
LAL 27.99 -82.02 40 Lakeland
MLB 28.10 -80.64 45 Melbourne
MIA,OPF 25.80 -80.29 73 Miami
APF 26.15 -81.78 41 Naples
MCO,SFB 28.43 -81.31 71 Orlando
ECP 30.36 -85.80 44 Panama City
PNS 30.47 -87.19 45 Pensacola
PGD 26.92 -81.99 39 Punta Gorda
SRQ 27.39 -82.55 47 Sarasota
UST 29.96 -81.34 13 St. Augustine
PIE 27.91 -82.69 54 St. Petersburg | Clearwater, Pinellas Park
TLH 30.40 -84.35 52 Tallahassee
TPA 27.98 -82.53 64 Tampa
VRB 27.66 -80.42 32 Vero Beach
DJT 26.68 -80.10 24 West Palm Beach
- Georgia
ABY 31.53 -84.20 37 Albany
ATL,PDK 33.64 -84.43 79 Atlanta
AGS 33.37 -81.96 38 Augusta
BQK 31.26 -81.47 29 Brunswick
CSG 32.52 -84.94 46 Columbus
MCN 32.69 -83.65 41 Macon
SAV 32.13 -81.20 54 Savannah
VLD 30.78 -83.28 35 Valdosta
- Hawaii
HNM 20.80 -156.01 19 Hana
ITO 19.72 -155.05 37 Hilo | Big Island
HNL 21.32 -157.93 65 Honolulu | Oahu, Waikiki
LUP 21.21 -156.97 18 Kalaupapa
JHM 20.96 -156.67 19 Kapalua | Maui, Lahaina
LIH 21.97 -159.34 34 Kauai | Lihue
KOA 19.74 -156.05 38 Kona | Big Island, Kailua-Kona
LNY 20.79 -156.95 29 Lanai
OGG 20.90 -156.43 50 Maui | Kahului
MKK 21.15 -157.10 33 Molokai | Kaunakakai, Ho’olehua
MUE 20.00 -155.67 27 Waimea
- Idaho
BOI 43.56 -116.22 56 Boise
IDA 43.51 -112.07 45 Idaho Falls
LWS 46.37 -117.01 37 Lewiston
MYL 44.89 -116.10 24 McCall
PIH 42.91 -112.60 37 Pocatello
SMN 45.12 -113.88 21 Salmon
SUN 43.50 -114.30 33 Sun Valley | Hailey
TWF 42.48 -114.49 38 Twin Falls
- Illinois
BLV 38.55 -89.84 37 Belleville
BMI 40.48 -88.92 46 Bloomington
CMI 40.04 -88.28 42 Champaign | Savoy
ORD,MDW 41.98 -87.90 90 Chicago
DEC 39.83 -88.87 40 Decatur
MWA 37.75 -89.02 34 Marion
MLI 41.45 -90.51 44 Moline | Quad Cities, Davenport
PIA 40.66 -89.69 47 Peoria
UIN 39.94 -91.19 35 Quincy
RFD 42.20 -89.10 44 Rockford
SPI 39.84 -89.68 45 Springfield
- Indiana
EVV 38.04 -87.53 46 Evansville
FWA 40.98 -85.19 53 Fort Wayne
GYY 41.62 -87.41 22 Gary
IND 39.72 -86.29 65 Indianapolis
LAF 40.41 -86.94 39 Lafayette
MGC 41.70 -86.82 35 Michigan City
SBN 41.71 -86.32 49 South Bend
- Iowa
BRL 40.78 -91.13 33 Burlington
CID 41.88 -91.71 48 Cedar Rapids
DSM 41.53 -93.66 53 Des Moines
DBQ 42.40 -90.71 37 Dubuque
FOD 42.55 -94.19 34 Fort Dodge
MCW 43.16 -93.33 35 Mason City
SUX 42.40 -96.38 42 Sioux City
ALO 42.56 -92.40 38 Waterloo
- Kansas
DDC 37.76 -99.97 34 Dodge City
GCK 37.93 -100.72 35 Garden City
HYS 38.84 -99.27 31 Hays
LBL 37.04 -100.96 33 Liberal
MHK 39.14 -96.67 40 Manhattan
SLN 38.79 -97.65 36 Salina
ICT 37.65 -97.43 54 Wichita
- Kentucky
CVG,LUK 39.05 -84.67 60 Cincinnati
LEX 38.04 -84.61 54 Lexington
SDF 38.17 -85.74 63 Louisville
OWB 37.74 -87.17 40 Owensboro
PAH 37.06 -88.77 34 Paducah
- Louisiana
AEX 31.33 -92.55 40 Alexandria
BTR 30.53 -91.15 51 Baton Rouge
LFT 30.21 -91.99 49 Lafayette
LCH 30.13 -93.22 40 Lake Charles
MLU 32.51 -92.04 41 Monroe
MSY 29.99 -90.26 59 New Orleans
SHV 32.44 -93.83 49 Shreveport
- Maine
AUG 44.32 -69.80 34 Augusta
BGR 44.81 -68.83 40 Bangor
BHB 44.45 -68.36 27 Bar Harbor | Acadia
PWM 43.65 -70.31 51 Portland
PQI 46.69 -68.04 28 Presque Isle
RKD 44.06 -69.10 32 Rockland
- Maryland
BWI 39.18 -76.67 69 Baltimore
HGR 39.71 -77.73 37 Hagerstown
OCE 38.31 -75.12 29 Ocean City
SBY 38.34 -75.51 40 Salisbury
- Massachusetts
BED 42.47 -71.29 46 Bedford
BOS 42.36 -71.01 77 Boston
HYA 41.67 -70.28 36 Hyannis | Cape Cod
MVY 41.39 -70.61 35 Martha’s Vineyard
ACK 41.25 -70.06 42 Nantucket
EWB 41.68 -70.96 44 New Bedford
ORH 42.27 -71.88 47 Worcester
- Michigan
APN 45.08 -83.56 28 Alpena
DTW 42.21 -83.35 77 Detroit
ESC 45.72 -87.09 30 Escanaba
FNT 42.97 -83.74 45 Flint
GRR 42.88 -85.52 53 Grand Rapids
CMX 47.17 -88.49 27 Hancock
IMT 45.82 -88.11 28 Iron Mountain | Kingsford
IWD 46.53 -90.13 24 Ironwood
AZO 42.23 -85.55 42 Kalamazoo
LAN 42.78 -84.59 42 Lansing
MBL 44.27 -86.25 28 Manistee
MQT 46.35 -87.40 34 Marquette | Gwinn
MKG 43.17 -86.24 37 Muskegon
PLN 45.57 -84.80 23 Pellston
MBS 43.53 -84.08 37 Saginaw | Midland, Bay City, Freeland
CIU 46.24 -84.46 30 Sault Ste. Marie | Kincheloe
TVC 44.74 -85.58 37 Traverse City
- Minnesota
BRD 46.40 -94.13 31 Brainerd
DLH 46.84 -92.20 44 Duluth
HIB 47.38 -92.84 30 Hibbing
INL 48.57 -93.40 27 International Falls
MSP 44.88 -93.22 76 Minneapolis
RST 43.91 -92.50 45 Rochester
STC 45.55 -94.06 42 St. Cloud
TVF 48.07 -96.18 25 Thief River Falls
- Mississippi
GTR 33.45 -88.59 31 Columbus
GLH 33.48 -90.99 37 Greenville
GPT 30.41 -89.07 42 Gulfport
JAN 32.31 -90.08 49 Jackson
PIB 31.47 -89.34 31 Laurel | Moselle
MEI 32.33 -88.75 34 Meridian
TUP 34.27 -88.77 35 Tupelo
- Missouri
BKG 36.53 -93.20 25 Branson
CGI 37.23 -89.57 37 Cape Girardeau
COU 38.82 -92.22 44 Columbia
TBN 37.74 -92.14 29 Fort Leonard Wood
JLN 37.15 -94.50 39 Joplin
MCI 39.30 -94.71 61 Kansas City
IRK 40.09 -92.54 31 Kirksville
SGF 37.25 -93.39 51 Springfield
STL 38.75 -90.37 73 St. Louis
- Montana
BIL 45.81 -108.54 54 Billings
BZN 45.78 -111.15 56 Bozeman | Yellowstone, Big Sky
BTM 45.95 -112.50 35 Butte
GGW 48.21 -106.61 25 Glasgow
GDV 47.14 -104.81 27 Glendive
GTF 47.48 -111.37 43 Great Falls
HVR 48.54 -109.76 29 Havre
HLN 46.61 -111.98 37 Helena
FCA 48.31 -114.26 39 Kalispell | Glacier, Whitefish
MSO 46.92 -114.09 47 Missoula
SDY 47.71 -104.19 31 Sidney
WYS 44.69 -111.12 23 West Yellowstone
OLF 48.09 -105.57 24 Wolf Point
- Nebraska
AIA 42.05 -102.80 25 Alliance
CDR 42.84 -103.10 25 Chadron
GRI 40.97 -98.31 40 Grand Island
EAR 40.73 -99.01 34 Kearney
LNK 40.84 -96.76 50 Lincoln
MCK 40.21 -100.59 24 McCook
LBF 41.13 -100.68 32 North Platte
OMA 41.30 -95.89 60 Omaha
BFF 41.87 -103.60 29 Scottsbluff
- Nevada
BLD 35.95 -114.86 20 Boulder City
EKO 40.82 -115.79 32 Elko
LAS 36.08 -115.15 76 Las Vegas
RNO 39.50 -119.77 57 Reno
- New Hampshire
LEB 43.63 -72.30 35 Lebanon
MHT 42.93 -71.44 47 Manchester
PSM 43.08 -70.82 38 Portsmouth
- New Jersey
ACY 39.46 -74.58 46 Atlantic City
EWR 40.69 -74.17 73 Newark
TEB 40.85 -74.06 36 Teterboro
TTN 40.28 -74.81 47 Trenton | Ewing Township
- New Mexico
ABQ 35.04 -106.61 60 Albuquerque
CNM 32.34 -104.26 32 Carlsbad
CVN 34.43 -103.08 34 Clovis
GUP 35.51 -108.79 31 Gallup
HOB 32.69 -103.22 36 Hobbs
LRU 32.29 -106.92 39 Las Cruces
ROW 33.30 -104.53 39 Roswell
SAF 35.62 -106.09 44 Santa Fe
SVC 32.64 -108.15 27 Silver City
TSM 36.45 -105.68 23 Taos
- New York
ALB 42.75 -73.80 52 Albany
BGM 42.21 -75.98 40 Binghamton
BUF 42.94 -78.73 55 Buffalo
ELM 42.16 -76.89 39 Elmira
ISP 40.80 -73.10 43 Islip | Long Island
ITH 42.49 -76.46 44 Ithaca
MSS 44.94 -74.84 30 Massena
MTP 41.08 -71.92 33 Montauk
JFK,LGA,NYS,JRA,TSS 40.64 -73.78 94 New York | NYC
SWF 41.50 -74.11 39 Newburgh
IAG 43.11 -78.95 39 Niagara Falls
OGS 44.68 -75.47 30 Ogdensburg
PBG 44.65 -73.47 34 Plattsburgh
ROC 43.12 -77.67 52 Rochester
SLK 44.39 -74.20 31 Saranac Lake
SYR 43.11 -76.11 53 Syracuse
ART 43.99 -76.02 38 Watertown
HPN 41.07 -73.71 58 White Plains | Westchester
- North Carolina
AVL 35.44 -82.54 48 Asheville
CLT 35.21 -80.94 79 Charlotte
USA 35.39 -80.71 38 Concord
FAY 34.99 -78.88 45 Fayetteville
GSO 36.10 -79.94 53 Greensboro
PGV 35.64 -77.38 42 Greenville
OAJ 34.83 -77.61 37 Jacksonville | Richlands
EWN 35.07 -77.04 37 New Bern
RDU 35.88 -78.79 65 Raleigh | Durham
ILM 34.27 -77.91 46 Wilmington
- North Dakota
BIS 46.77 -100.75 45 Bismarck
DVL 48.12 -98.91 29 Devils Lake
DIK 46.80 -102.80 31 Dickinson
FAR 46.92 -96.82 47 Fargo
GFK 47.95 -97.18 35 Grand Forks
JMS 46.93 -98.68 33 Jamestown
MOT 48.26 -101.28 40 Minot
XWA 48.26 -103.75 35 Williston
- Ohio
CAK 40.92 -81.44 46 Akron
CLE 41.41 -81.85 59 Cleveland
CMH,LCK 40.00 -82.89 67 Columbus
DAY 39.90 -84.22 52 Dayton
TOL 41.59 -83.81 48 Toledo
- Oklahoma
LAW 34.57 -98.42 39 Lawton
OKC 35.39 -97.60 60 Oklahoma City
SWO 36.16 -97.09 35 Stillwater
TUL 36.20 -95.89 55 Tulsa
- Oregon
EUG 44.12 -123.21 53 Eugene
MFR 42.37 -122.87 60 Medford
OTH 43.42 -124.25 31 North Bend
PDT 45.70 -118.84 32 Pendleton
PDX 45.59 -122.60 70 Portland
RDM 44.25 -121.15 44 Redmond
SLE 44.91 -123.00 45 Salem
- Pennsylvania
ABE 40.65 -75.44 51 Allentown
AOO 40.30 -78.32 25 Altoona | Martinsburg
BFD 41.80 -78.64 29 Bradford
DUJ 41.18 -78.90 29 DuBois
ERI 42.08 -80.17 45 Erie
MDT 40.19 -76.76 46 Harrisburg
JST 40.32 -78.83 33 Johnstown
LNS 40.12 -76.30 45 Lancaster
LBE 40.28 -79.40 32 Latrobe
PHL 39.87 -75.24 76 Philadelphia | Philly
PIT 40.49 -80.23 63 Pittsburgh
AVP 41.34 -75.72 46 Scranton | Wilkes-Barre
SCE 40.85 -77.85 43 State College
IPT 41.24 -76.92 34 Williamsport
- Rhode Island
BID 41.17 -71.58 23 Block Island
NPT 41.53 -71.28 39 Newport
PVD 41.73 -71.43 55 Providence
WST 41.35 -71.80 36 Westerly
- South Carolina
CAE 33.94 -81.12 50 Columbia
FLO 34.19 -79.72 38 Florence
GSP 34.90 -82.22 46 Greenville
HHH 32.22 -80.70 42 Hilton Head
MYR 33.68 -78.93 43 Myrtle Beach
CHS 32.90 -80.04 54 North Charleston
- South Dakota
ABR 45.45 -98.42 33 Aberdeen
PIR 44.38 -100.29 30 Pierre
RAP 44.05 -103.06 45 Rapid City
FSD 43.59 -96.74 50 Sioux Falls
ATY 44.91 -97.15 33 Watertown
- Tennessee
TRI 36.48 -82.41 22 Bristol | Johnson City, Kingsport, Tri-Cities Regional TN, Blountville
CHA 35.04 -85.20 49 Chattanooga
MKL 35.60 -88.92 37 Jackson
TYS 35.81 -83.99 55 Knoxville
MEM 35.04 -89.98 60 Memphis
BNA 36.12 -86.68 68 Nashville
- Texas
ABI 32.41 -99.68 41 Abilene
AMA 35.22 -101.71 49 Amarillo
AUS 30.20 -97.66 67 Austin
BPT 29.95 -94.02 40 Beaumont
BRO 25.91 -97.43 44 Brownsville
CLL 30.59 -96.36 44 College Station
CRP 27.77 -97.50 46 Corpus Christi
DFW,DAL 32.90 -97.04 85 Dallas | Fort Worth
ELP 31.81 -106.38 58 El Paso
FTW 32.82 -97.36 53 Fort Worth
HRL 26.23 -97.65 38 Harlingen
IAH,HOU 29.98 -95.34 86 Houston
GRK 31.07 -97.83 42 Killeen | Fort Cavazos
LRD 27.54 -99.46 47 Laredo
GGG 32.38 -94.71 38 Longview
LBB 33.66 -101.82 50 Lubbock
MFE 26.18 -98.24 47 McAllen
MAF 31.94 -102.20 49 Midland | Odessa
MWL 32.78 -98.06 28 Mineral Wells
SJT 31.36 -100.50 39 San Angelo
SAT 29.53 -98.47 65 San Antonio
TYR 32.35 -95.40 38 Tyler
VCT 28.85 -96.92 38 Victoria
ACT 31.61 -97.23 39 Waco
SPS 33.99 -98.49 38 Wichita Falls
- Utah
CDC 37.70 -113.10 35 Cedar City
CNY 38.76 -109.75 27 Moab
OGD 41.20 -112.01 39 Ogden
PVU 40.22 -111.72 43 Provo
SLC 40.79 -111.98 68 Salt Lake City
SGU 37.04 -113.51 46 St. George
VEL 40.44 -109.51 29 Vernal
- Vermont
BTV 44.47 -73.15 47 Burlington
RUT 43.53 -72.95 34 Rutland
- Virginia
CHO 38.14 -78.45 45 Charlottesville
LYH 37.33 -79.20 44 Lynchburg
PHF 37.13 -76.49 46 Newport News
ORF 36.90 -76.20 56 Norfolk | Virginia Beach
RIC 37.51 -77.32 56 Richmond
ROA 37.33 -79.98 49 Roanoke
SHD 38.26 -78.90 25 Shenandoah | Weyers Cave
IAD,DCA 38.94 -77.46 81 Washington | Dulles, DC
- Washington
OTS 48.50 -122.66 15 Anacortes
BLI 48.79 -122.54 43 Bellingham
BYW 48.58 -122.82 0 Blakely Island
CWS 48.49 -122.83 0 Center Island
DTR 48.50 -122.81 0 Decatur Island
DHB 48.62 -123.00 0 Deer Harbor Bay
ESD 48.71 -122.91 21 Eastsound
PAE 47.91 -122.28 49 Everett
FRD,FBS 48.52 -123.02 28 Friday Harbor
KEH 47.75 -122.26 16 Kenmore
LPS 48.48 -122.94 0 Lopez Island
OLM 46.97 -122.90 36 Olympia
PSC 46.26 -119.12 47 Pasco | Tri-Cities, Kennewick, Richland
PUW 46.74 -117.11 36 Pullman
RCE 48.61 -123.14 0 Roche Harbor
RSJ 48.65 -122.87 0 Rosario
SEA,BFI,LKE 47.45 -122.31 79 Seattle
GEG 47.62 -117.53 58 Spokane
SSW 48.67 -123.18 0 Stuart Island
TIW 47.27 -122.58 44 Tacoma
WDN 48.71 -123.02 0 Waldron Island
ALW 46.09 -118.29 37 Walla Walla
EAT 47.40 -120.21 36 Wenatchee
WSX 48.62 -122.96 0 West Sound
YKM 46.57 -120.54 41 Yakima
- West Virginia
BKW 37.79 -81.12 35 Beckley
CRW 38.37 -81.59 42 Charleston
CKB 39.30 -80.23 33 Clarksburg | Bridgeport
HTS 38.37 -82.56 40 Huntington
LWB 37.86 -80.40 30 Lewisburg
MGW 39.64 -79.92 37 Morgantown
PKB 39.35 -81.44 35 Parkersburg
- Wisconsin
ATW 44.26 -88.52 47 Appleton
EAU 44.87 -91.48 42 Eau Claire
GRB 44.48 -88.13 44 Green Bay
LSE 43.88 -91.26 40 La Crosse
MSN 43.14 -89.34 57 Madison
MKE 42.95 -87.90 62 Milwaukee
RHI 45.63 -89.47 33 Rhinelander
CWA 44.78 -89.67 38 Wausau | Mosinee
- Wyoming
CPR 42.91 -106.46 43 Casper
CYS 41.16 -104.81 36 Cheyenne
COD 44.52 -109.02 28 Cody
GCC 44.35 -105.54 35 Gillette
JAC 43.61 -110.74 40 Jackson | Jackson Hole, Grand Teton
LAR 41.31 -105.68 35 Laramie
RIW 43.06 -108.46 30 Riverton
RKS 41.59 -109.07 33 Rock Springs
SHR 44.77 -106.98 33 Sheridan
= UY Uruguay
MVD -34.84 -56.03 60 Montevideo | Ciudad de la Costa
PDP -34.86 -55.09 26 Punta del Este
RVY -30.97 -55.48 22 Rivera
= UZ Uzbekistan
AZN 40.73 72.29 46 Andijan | Andijon
BHK 39.78 64.48 42 Bukhara
FEG 40.36 71.75 44 Fergana
OQN 40.45 70.99 28 Kokand | Qo’qon
NMA 40.98 71.56 46 Namangan
NVI 40.12 65.17 37 Navoiy
NCU 42.49 59.62 43 Nukus
KSQ 38.80 65.77 40 Qarshi | Karshi
SKD 39.70 66.98 50 Samarkand
RBZ 39.03 66.78 0 Shahrisabz Shahri
TAS 41.26 69.28 65 Tashkent
TMJ 37.29 67.31 39 Termez
UGC 41.58 60.64 41 Urgench | Khiva, Urganch
OMN 40.01 68.41 17 Zomin
= VU Vanuatu
- Malampa
CCV -16.26 167.92 20 Craig Cove
LPM -16.46 167.83 16 Lamap
NUS -16.08 167.40 35 Norsup
PBJ -16.43 168.24 23 Paama
- Penama
LOD -15.31 167.97 22 Longana
LNE -15.87 168.17 22 Lonorore
SSR -15.47 168.15 31 Pentecost
WLH -15.41 167.69 19 Walaha
- Sanma
SON -15.51 167.22 48 Luganville
OLJ -14.88 166.56 0 Olpoï
- Shefa
LNB -16.58 168.16 17 Lamen
VLI -17.70 168.32 54 Port Vila | Efate
TGH -16.89 168.55 22 Tongoa
VLS -16.80 168.18 17 Valesdir | Epi
- Tafea
FTA -19.52 170.23 20 Futuna
TAH -19.46 169.22 46 Tanna
- Torba
ZGU -14.22 167.59 10 Gaua
SLH -13.85 167.54 27 Sola
= VE Venezuela
- Anzoátegui
BLA 10.11 -64.69 49 Barcelona
SOM 8.95 -64.15 0 San Tomé | El Tigre
- Barinas
BNS 8.62 -70.21 30 Barinas
- Bolívar
CAJ 6.23 -62.85 14 Canaima
PZO 8.29 -62.76 52 Puerto Ordaz | Ciudad Guayana
SNV 4.55 -61.15 17 Santa Elena de Uairén
- Carabobo
VLN 10.15 -67.93 53 Valencia
- Falcón
CZE 11.41 -69.68 27 Coro
LSP 11.78 -70.15 25 Punto Fijo | Paraguaná
- Federal Dependencies
LRV 11.95 -66.67 21 Los Roques | Gran Roque
- La Guaira
CCS 10.60 -66.99 73 Caracas | Maiquetía
- Lara
BRM 10.04 -69.36 49 Barquisimeto
- Mérida
VIG 8.62 -71.67 43 El Vigía
- Monagas
MUN 9.75 -63.15 32 Maturín
- Nueva Esparta
ICC 10.79 -63.98 0 Coche Island | Isla de Coche
PMV 10.91 -63.97 49 Porlamar | Isla Margarita
- Sucre
CUP 10.66 -63.26 25 Carúpano
CUM 10.45 -64.13 30 Cumaná
- Táchira
LFR 8.24 -72.27 29 La Fría
SVZ 7.84 -72.44 21 San Antonio del Táchira
STD 7.57 -72.04 12 Santo Domingo
- Trujillo
VLV 9.34 -70.58 27 Valera
- Zulia
MAR 10.56 -71.73 57 Maracaibo
= VN Vietnam
- Central Highlands
BMV 12.67 108.12 51 Buon Ma Thuot
DLI 11.75 108.37 50 Da Lat
PXU 14.00 108.02 41 Pleiku
- North Central
VDH 17.52 106.59 41 Dong Hoi
HUI 16.40 107.70 57 Hue
THD 19.90 105.47 54 Thanh Hoa
VII 18.74 105.67 57 Vinh
- Northeast
VDO 21.12 107.42 41 Van Don | Ha Long Bay
- Northwest
DIN 21.40 103.01 37 Dien Bien Phu
- Red River Delta
HPH 20.82 106.72 63 Haiphong
HAN 21.22 105.81 78 Hanoi
- South Central Coast
VCL 15.40 108.71 18 Chu Lai | Tam Nghĩa
DAD 16.04 108.20 61 Da Nang
CXR 12.00 109.22 58 Nha Trang | Cam Ranh
UIH 13.96 109.04 52 Quy Nhon | Qui Nhon, Quy Nohn
TBB 13.05 109.33 41 Tuy Hoa
- Southeast
VCS 8.73 106.63 26 Con Dao | Côn Sơn
SGN 10.82 106.65 85 Ho Chi Minh City | Saigon
- Southwest
CAH 9.18 105.18 41 Ca Mau
VCA 10.08 105.71 58 Can Tho
PQC 10.17 103.99 50 Phu Quoc
VKG 9.96 105.13 45 Rach Gia
= WF Wallis and Futuna
FUT -14.31 -178.07 21 Futuna
WLS -13.24 -176.20 34 Wallis
= EH Western Sahara
VIL 23.72 -15.93 39 Dakhla
EUN 27.14 -13.22 42 Laayoune | El Aaiún
SMW 26.73 -11.68 0 Smara
= YE Yemen
ADE 12.83 45.03 51 Aden
AAY 16.19 52.17 12 Al Ghaydah | Al Ghayzah
RIY 14.66 49.38 45 Mukalla
SAH 15.48 44.22 49 Sanaa
GXF 15.97 48.79 17 Seiyun
SCT 12.63 53.91 35 Socotra | Mori
TAI 13.69 44.14 34 Taiz
= ZM Zambia
KAA -10.21 31.12 26 Kasama
LVI -17.82 25.82 46 Livingstone | Victoria Falls
LUN -15.33 28.45 66 Lusaka
MNS -11.14 28.87 31 Mansa
MFU -13.26 31.94 18 Mfuwe
NLA -12.97 28.52 56 Ndola
SLI -12.17 26.37 42 Solwezi | Solwesi
= ZW Zimbabwe
BUQ -20.02 28.62 48 Bulawayo
HRE -17.93 31.09 61 Harare
KAB -16.52 28.89 17 Kariba
VFA -18.10 25.84 37 Victoria Falls
`;
