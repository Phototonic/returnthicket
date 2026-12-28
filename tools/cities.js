'use strict';

// Makes public/js/cities.js, the list of every city you can fly from. The page doesn't use this file.
// To bring the list up to date, put these in a folder and run: node tools/cities.js <folder>
//
//   airports.csv, countries.csv and regions.csv
//     from https://github.com/davidmegginson/ourairports-data
//   optd_por_public.csv
//     from https://github.com/opentraveldata/opentraveldata/tree/master/opentraveldata
//
// OurAirports says which airports there are, where, and which have scheduled flights.
// OpenTravelData says which city each one belongs to, how many people live there and how busy it is.

const fs = require('node:fs');
const path = require('node:path');

const folder = process.argv[2];
if (!folder) {
  console.error('Which folder are the four files in? For example: node tools/cities.js downloads');
  process.exit(1);
}

/* ---------- corrections ---------- */

// The two lists use official names, and some of those aren't what anyone would look for.
// Each line is an airport, the name to use, and other names that should find it.
const NAMES = `
AE ZDY Delma Island
AF MZR Mazar-i-Sharif
AG ANU Antigua | Saint John’s
AG BBQ Barbuda
AI AXA Anguilla
AL TIA Tirana | Tiranë
AO DUE Dundo
AO MSZ Moçâmedes
AO NBJ Luanda
AO SSY Mbanza Congo
AT VIE Vienna | Wien
AU AVV Geelong | Avalon
AU AYQ Uluru | Yulara, Ayers Rock
AU BNE Brisbane
AU CNC Coconut Island
AU CNS Cairns | Great Barrier Reef
AU CUQ Coen
AU GIC Boigu Island
AU GOV Nhulunbuy | Gove
AU GYZ Gruyere Mine
AU HOK Lajamanu | Hooker Creek
AU HTI Hamilton Island | Whitsundays
AU KFG Kalkarindji
AU KGC Kangaroo Island | Kingscote
AU KGI Kalgoorlie
AU LEA Exmouth | Learmonth, Ningaloo
AU LEL Lake Evella | Gapuwiyak
AU MCV McArthur River Mine
AU MCY Sunshine Coast | Maroochydore, Noosa
AU MGT Milingimbi
AU MJK Monkey Mia | Denham, Shark Bay
AU OOD Gudai-Darri Mine
AU PPP Proserpine | Whitsundays, Airlie Beach
AU RAM Ramingining
AU SGO St George
AU SYU Warraber Island | Sue Islet
AU THG Biloela | Thangool
AU UBB Mabuiag Island
AU WOL Wollongong | Shellharbour
AW AUA Aruba | Oranjestad
AZ LHL Lachin
AZ NAJ Nakhchivan
BB BGI Barbados | Bridgetown
BE ANR Antwerp | Antwerpen, Anvers
BE BRU Brussels | Bruxelles, Brussel
BE CRL Charleroi
BH BAH Bahrain | Manama
BJ COO Cotonou | Porto-Novo
BL SBH Saint Barthélemy | Saint Barts, Gustavia
BM BDA Bermuda | Hamilton
BO TDD Trinidad
BQ BON Bonaire | Kralendijk
BQ EUX Sint Eustatius | Statia
BQ SAB Saba
BR FEN Fernando de Noronha | Noronha
BR IRZ Santa Isabel do Rio Negro
BR JJD Jericoacoara | Cruz
BR VCP Campinas
BS BIM Bimini
BS ELH North Eleuthera
BS GGT Exuma | George Town
BS GHB Governor’s Harbour | Eleuthera
BS NSB Bimini
BT PBH Paro | Thimphu
BY GME Gomel
BY MVQ Mogilev
BZ CYC Caye Chapel
BZ INB Independence
BZ SPR San Pedro | Ambergris Caye
CA YDV Bloodvein River
CA YFJ Wekweètì
CA YHM Hamilton
CA YHP Poplar Hill
CA YIV Island Lake
CA YKF Kitchener | Waterloo
CA YLH Lansdowne House
CA YND Gatineau
CA YNL Points North Landing
CA YOG Ogoki Post
CA YQA Muskoka
CA YQB Quebec City
CA YQY Sydney | Cape Breton, Glace Bay
CA YRS Red Sucker Lake
CA YSB Sudbury
CA YSG Lutselk’e
CA YTE Kinngait | Cape Dorset
CA YTL Big Trout Lake
CA YUX Sanirajak | Hall Beach
CA YVV Wiarton
CA YWJ Deline
CA YXX Abbotsford
CA YYR Goose Bay | Happy Valley
CA ZRJ Round Lake
CC CCK Cocos Islands | Keeling
CD FDU Bandundu
CH ACH St. Gallen | Altenrhein, Liechtenstein, Vaduz
CH BRN Bern | Berne
CH BSL Basel | Mulhouse, Freiburg
CH GVA Geneva | Genève
CK MHX Manihiki
CL BBA Balmaceda | Coyhaique
CL IPC Easter Island | Rapa Nui, Hanga Roa
CL PMC Puerto Montt
CN AAT Altay
CN ACF Aral
CN AKU Aksu
CN BZX Bazhong
CN CKG Chongqing | Jiangbei
CN CNI Changhai
CN CQW Wulong
CN CWJ Cangyuan
CN DCY Daocheng
CN DDR Tingri
CN DIG Shangri-La | Diqing
CN DXJ Xiangxi
CN FOC Fuzhou | Changle
CN GMQ Golog
CN GXH Xiahe
CN GZG Garzê
CN HBQ Qilian
CN HLD Hulunbuir | Hailar
CN HNY Hengyang | Nanyue
CN HQL Tashkurgan
CN HTN Hotan
CN HUO Holingol
CN HYN Taizhou
CN IQN Qingyang
CN JHG Jinghong | Xishuangbanna
CN JMJ Lancang
CN KCA Kuqa
CN KJH Kaili | Huangping
CN LFQ Linfen
CN LLB Libo
CN LUM Mangshi | Dehong
CN LZO Luzhou
CN LZY Nyingchi
CN NGQ Ngari | Gar, Shiquanhe
CN NLH Ninglang
CN RKZ Shigatse | Xigaze
CN RLK Bayannur
CN SHS Jingzhou | Shashi
CN SQJ Sanming | Shaxian
CN SWA Shantou | Jieyang
CN TCZ Tengchong
CN WGN Shaoyang | Wugang
CN WXN Wanzhou
CN XIL Xilinhot
CN YIE Arxan
CN YTW Yutian
CN ZZH Zaozhuang
CO IBE Ibagué
CO PDA Inírida
CO PVA Providencia
CO SVI San Vicente del Caguán
CO TCD Tarapacá
CR LIR Liberia | Guanacaste
CR PJM Puerto Jiménez
CR SJO San José
CR XQP Quepos | Manuel Antonio
CU CCC Cayo Coco
CU CYO Cayo Largo
CU HAV Havana | La Habana
CV BVC Boa Vista
CV MMO Maio
CV RAI Praia | Santiago
CV SFL Fogo | São Filipe
CV SID Sal
CV SNE São Nicolau
CV VXE São Vicente | Mindelo
CW CUR Curaçao | Willemstad
CX XCH Christmas Island
CY ECN Ercan | Northern Cyprus, Nicosia, Famagusta
CY LCA Larnaca | Larnaka, Nicosia
CZ PRG Prague | Praha
DE AGE Wangerooge
DE FKB Karlsruhe | Baden-Baden
DE FRA Frankfurt
DE GWT Sylt | Westerland
DE HDF Heringsdorf | Usedom
DE HHN Frankfurt-Hahn
DE MUC Munich | München
DE NRN Weeze
DE NUE Nuremberg | Nürnberg
DK AAR Aarhus
DK CPH Copenhagen | København
DK RNN Bornholm | Rønne
DM DCF Dominica
DM DOM Dominica | Roseau
DO AZS Samaná
DO BRX Barahona
DO STI Santiago
DZ ALG Algiers | Alger
DZ ELU El Oued | Guemar
DZ IAM In Amenas
DZ TMR Tamanrasset
EC GPS Baltra Island | Galápagos
EC IBB Isabela Island | Galápagos
EC OCC Coca | Puerto Francisco de Orellana
EC SCY San Cristóbal Island | Galápagos
EE CHE Tallinn
EE TAY Tartu
EG AAC El Arish
EG ATZ Asyut
EG DBB El Alamein
EG MUH Marsa Matruh
EH EUN Laayoune
EH SMW Smara
EH VIL Dakhla
ER ASM Asmara | Asmera
ES ACE Lanzarote | Arrecife
ES CDT Castellón de la Plana
ES EAS San Sebastián | Donostia
ES FUE Fuerteventura | Puerto del Rosario
ES GMZ La Gomera
ES GRO Girona | Costa Brava
ES IBZ Ibiza | Eivissa
ES LEU La Seu d’Urgell | Andorra
ES LPA Gran Canaria | Las Palmas
ES MAH Menorca | Minorca, Mahón
ES OVD Oviedo | Asturias, Gijón
ES PMI Mallorca | Palma, Majorca
ES REU Reus | Costa Daurada, Salou
ES RMU Murcia
ES SPC La Palma
ES SVQ Seville | Sevilla
ES TFN Tenerife
ES TFS Tenerife
ES VDE El Hierro
ES VIT Vitoria-Gasteiz
ET AWA Hawassa
ET AXU Axum
ET BCO Jinka
ET DBM Debre Markos
ET DEM Dembidollo
ET GDQ Gondar
ET HIL Shilavo
ET MQX Mekelle
ET SHC Shire
ET SZE Semera
ET TIE Tippi
FI HEL Helsinki | Helsingfors
FI KOK Kokkola
FI RVN Rovaniemi | Lapland
FI TKU Turku | Åbo
FJ KDV Kadavu | Vunisea
FJ PTF Malolo Lailai | Plantation Island
FJ VBV Vanua Balavu
FM KSA Kosrae
FM PNI Pohnpei | Ponape
FM TKK Chuuk | Truk
FM YAP Yap
FO FAE Vágar | Tórshavn
FR BVA Beauvais
FR GNB Grenoble
FR LDE Lourdes | Tarbes, Pyrénées
FR LTT Saint-Tropez | La Môle
FR MLH Mulhouse | EuroAirport
FR NCE Nice | Côte d’Azur
FR OUI Ushant | Ouessant
GB BEB Benbecula
GB BRR Barra
GB COL Coll
GB EMA East Midlands | Nottingham, Derby, Leicester
GB HUY Humberside | Hull, Grimsby, Scunthorpe
GB ISC Isles of Scilly
GB KOI Kirkwall | Orkney
GB LBA Leeds | Bradford
GB LDY Derry | Londonderry
GB LEQ Land’s End
GB LHR London | Heathrow, Gatwick, Stansted, Luton, Southend
GB LSI Shetland | Sumburgh, Lerwick
GB LWK Shetland
GB MME Teesside | Middlesbrough, Darlington, Durham
GB NCL Newcastle
GB NDY Sanday
GB NQY Newquay | Cornwall
GB PIK Prestwick
GB PPW Papa Westray
GB PZE Penzance
GB SYY Stornoway | Lewis, Harris
GD CRU Carriacou
GD GND Grenada | Saint George’s
GE SUI Sukhumi
GG ACI Alderney
GG GCI Guernsey
GH TKD Takoradi
GL CNP Nerlerit Inaat | Constable Point, Scoresbysund
GL GOH Nuuk | Godthåb
GL NAQ Qaanaaq | Thule
GP DSD La Désirade
GP GBJ Marie-Galante
GR EFL Kefalonia | Cephalonia
GR GPA Patras | Araxos
GR HER Heraklion
GR JIK Ikaria
GR JSH Sitia
GR JSY Syros
GR JTR Santorini | Thira, Fira
GR KIT Kythira
GR KZS Kastellorizo
GR MJT Mytilene | Lesbos
GR PVK Preveza | Lefkada
GR SKU Skyros
GR ZTH Zakynthos | Zante
GT FRS Flores | Tikal, Santa Elena
GT GUA Guatemala City
GU GUM Guam | Hagåtña
GY KAI Kaieteur
HK HHP Hong Kong
HK HKG Hong Kong
HN RTB Roatán | Coxen Hole
HR BWK Brač
HU SOB Balaton | Hévíz, Sármellék, Keszthely
ID BUI Bokondini
ID BUW Baubau
ID BXB Babo
ID DEX Dekai
ID DJJ Jayapura | Sentani
ID DPS Bali | Denpasar
ID DTB Siborong-Borong | Lake Toba, Silangit
ID DTD Datah Dawai
ID KBU Kotabaru
ID KJT Majalengka
ID KRC Sungai Penuh
ID KSR Selayar
ID KXB Kolaka
ID LBJ Labuan Bajo | Komodo
ID LKI Simeulue
ID LKM Lolak
ID LOP Lombok | Mataram, Gili Islands
ID LSR Kutacane
ID MOH Morowali
ID MPC Mukomuko
ID NAH Tahuna
ID NPO Nanga Pinoh
ID PGK Pangkal Pinang
ID PKN Pangkalan Bun
ID RJM Raja Ampat | Waisai
ID RKI Mentawai Islands
ID RTI Rote Island
ID SOC Surakarta | Solo
ID TBM Tumbang Samba
ID TIM Timika
ID TJG Tanjung
ID TJQ Tanjung Pandan | Belitung
ID TRT Toraja
ID UGU Bilorai
ID UOL Buol
IE IIA Inishmaan
IE INQ Inisheer
IE IOR Inishmore
IE KIR Kerry | Killarney, Tralee
IE NNR Connemara
IE NOC Knock | Mayo
IE SNN Shannon | Limerick
IL TLV Tel Aviv | Jerusalem
IM IOM Isle of Man | Douglas
IN AVR Amravati
IN BBI Bhubaneswar
IN BLR Bengaluru | Bangalore
IN BOM Mumbai | Bombay
IN CCJ Kozhikode | Calicut
IN CCU Kolkata | Calcutta
IN CNN Kannur
IN COK Kochi | Cochin
IN DHM Dharamshala
IN DXN Noida | Jewar
IN GBI Kalaburagi | Gulbarga
IN GOI Goa
IN GOX Goa
IN HBX Hubballi | Hubli
IN HGI Itanagar
IN HSR Rajkot
IN HWR Ludhiana
IN ISK Nashik
IN IXB Bagdogra | Siliguri, Darjeeling
IN IXE Mangaluru | Mangalore
IN IXP Pathankot
IN IXU Aurangabad | Sambhajinagar
IN IXZ Port Blair | Andaman
IN KUU Kullu | Manali
IN MAA Chennai | Madras
IN MYQ Mysuru | Mysore
IN PAB Bilaspur
IN PNY Puducherry | Pondicherry
IN RJA Rajahmundry
IN SDW Sindhudurg
IN TCR Thoothukudi | Tuticorin
IN TRV Thiruvananthapuram | Trivandrum
IN TRZ Tiruchirappalli | Trichy
IN VNS Varanasi | Benares
IN VTZ Visakhapatnam | Vizag
IR AFZ Sabzevar
IR BDH Bandar Lengeh
IR BJB Bojnord
IR GCH Gachsaran
IR LVP Lavan Island
IR MRX Mahshahr
IR OMH Urmia
IR PGU Asaluyeh
IR SXI Sirri Island
IS HFN Höfn
IS IFJ Ísafjörður
IS VPN Vopnafjörður
IT BGY Bergamo
IT EBA Elba
IT FCO Rome | Roma, Vatican City
IT FLR Florence | Firenze
IT GOA Genoa | Genova
IT MXP Milan | Milano
IT NAP Naples | Napoli
IT OLB Olbia | Costa Smeralda
IT PMF Parma
IT RMI Rimini | San Marino
IT TRN Turin | Torino
IT TSF Treviso
IT VBS Brescia
IT VCE Venice | Venezia
JE JER Jersey | Saint Helier
JP FUJ Fukue | Goto Islands
JP HAC Hachijojima
JP IKI Iki
JP KIX Osaka
JP KKX Kikaijima
JP KTD Kita Daito
JP KUM Yakushima
JP MBE Monbetsu
JP MMB Memanbetsu | Abashiri
JP MMD Minami Daito
JP MMY Miyakojima
JP MYE Miyakejima
JP OGN Yonaguni
JP OIM Izu Oshima
JP OKA Okinawa | Naha
JP OKE Okinoerabu
JP OKI Oki Islands
JP RIS Rishiri
JP SDS Sado
JP SHI Miyakojima
JP SYO Shonai | Sakata, Tsuruoka
JP TKN Tokunoshima
JP TNE Tanegashima
JP TRA Tarama
JP TTJ Tottori
JP UKB Kobe
KE ASV Amboseli
KE LAU Lamu
KE MRE Maasai Mara
KE UKA Diani | Ukunda
KG IKU Issyk-Kul | Tamchy
KH DSY Dara Sakor
KH KTI Phnom Penh
KH SAI Siem Reap | Angkor Wat
KI AAK Aranuka
KM AJN Anjouan | Ouani
KN NEV Nevis
KN SKB Saint Kitts | Basseterre
KP DSO Sondok
KR CJJ Cheongju
KR CJU Jeju
KR HIN Jinju | Sacheon
KR ICN Seoul | Incheon
KR WJU Wonju
KY CYB Cayman Brac
KY GCM Grand Cayman | George Town
KZ AKX Aktobe | Aqtobe
KZ BXH Balkhash
KZ DZN Zhezkazgan
KZ HSA Turkistan
KZ KGF Karaganda
KZ KSN Kostanay | Qostanay
KZ KZO Kyzylorda | Qyzylorda
KZ NQZ Astana | Nur-Sultan
KZ SCO Aktau | Aqtau
KZ URA Oral | Uralsk
LA BOR Bokeo | Houayxay
LA ODY Oudomxay
LC SLU Saint Lucia
LC UVF Saint Lucia | Castries, Vieux Fort
LK DWO Colombo
LY BEN Benghazi | Benina
LY LAQ Al Bayda
MA FEZ Fes | Fez
MA RAK Marrakesh | Marrakech
MA TNG Tangier | Tanger
MC MCM Monaco | Fontvieille
MF SFG Saint Martin | Marigot, Grand Case
MH ENT Enewetak
MH LIK Likiep
MH MIJ Mili
MH RNP Rongelap
MH UJE Ujae
MH UTK Utirik
MM BMO Bhamo
MM HEH Heho | Inle Lake
MM KHM Khamti
MM NYT Naypyidaw
MM NYU Bagan | Nyaung-U
MM RGN Yangon | Rangoon
MM THL Tachileik
MN AVK Arvaikheer
MN BYN Bayankhongor
MN DLZ Dalanzadgad
MN HVD Khovd | Hovd
MN MXW Mandalgovi
MN UBN Ulaanbaatar | Ulan Bator
MN ULZ Uliastai
MO MFM Macau
MS MNI Montserrat
MT MLA Malta | Valletta
MU MRU Mauritius | Port Louis
MU RRG Rodrigues
MV GKK Kooddoo
MV KDM Kaadedhdhoo
MV MLE Malé
MV NMF Maafaru
MV RUL Maavaarulaa
MV VAM Maamigili
MX ACA Acapulco
MX BJX León | Guanajuato
MX CZM Cozumel
MX MAM Matamoros
MX MEX Mexico City | Ciudad de México, CDMX
MX SJD Los Cabos | San José del Cabo, Cabo San Lucas
MX TLC Toluca
MX ZIH Zihuatanejo | Ixtapa
MY AOR Alor Setar
MY BKM Bakalalan
MY KBR Kota Bharu
MY KUL Kuala Lumpur | KL
MY LGK Langkawi
MY MZV Mulu
MY PEN Penang | George Town
MY TOD Tioman Island
NC BMY Belep Islands
NC ILP Isle of Pines | Île des Pins
NC LIF Lifou
NC MEE Maré
NG ENU Enugu
NI RNI Corn Islands
NO EVE Harstad | Narvik, Evenes
NO LKN Leknes | Lofoten
NO SVJ Svolvær | Lofoten
NO TRF Sandefjord | Torp
NP BWA Bhairahawa | Lumbini
NP JKR Janakpur
NP KTM Kathmandu | Katmandu
NP LUA Lukla | Everest
NP SIF Simara
NP SIH Silgadhi
NP TMI Tumlingtar
NP TPJ Taplejung
NR INU Nauru
NZ CHT Chatham Islands
NZ PPQ Kapiti Coast | Paraparaumu
NZ WAG Whanganui | Wanganui
OM OHS Sohar
PA BLB Panama City
PE CUZ Cusco | Cuzco, Machu Picchu
PF AHE Ahe
PF AUQ Hiva Oa | Atuona
PF GMR Gambier Islands | Totegegie, Mangareva
PF NAU Napuka
PF NHV Nuku Hiva | Marquesas
PF PKP Puka-Puka
PF PPT Papeete | Tahiti
PF RFP Raiatea | Uturoa
PF RGI Rangiroa
PG GMI Gasmata
PG GUR Alotau | Gurney
PG KIE Kieta | Bougainville
PG LNV Lihir Island
PG TDS Sasereme
PH CGY Cagayan de Oro
PH CRK Clark | Angeles
PH DRP Legazpi
PH EUQ Antique
PH IAO Siargao
PH KLO Kalibo | Boracay
PH MPH Boracay | Caticlan
PH PPS Puerto Princesa | Palawan
PH SFS Subic Bay
PH TAG Tagbilaran | Bohol, Panglao
PH USU Coron | Busuanga
PL SZY Olsztyn | Mazury, Szymany
PL WAW Warsaw | Warszawa
PL WMI Warsaw
PR SJU San Juan
PT CAT Cascais
PT CVU Corvo
PT FAO Faro | Algarve
PT FLW Flores
PT GRW Graciosa
PT HOR Horta | Faial
PT LIS Lisbon | Lisboa
PT PDL Ponta Delgada | São Miguel
PT PIX Pico
PT PXO Porto Santo
PT SJZ São Jorge
PT SMA Santa Maria
PT TER Terceira
PW ROR Koror
RE RUN Saint-Denis
RO CND Constanța
RO OTP Bucharest | București
RS BEG Belgrade | Beograd
RU ARH Arkhangelsk
RU DPT Deputatsky
RU EKS Shakhtyorsk
RU ITU Iturup
RU KVX Kirov
RU LED Saint Petersburg
RU NER Neryungri | Chulman
RU NLI Nikolayevsk-on-Amur
RU NOZ Novokuznetsk
RU NSK Norilsk
RU PEZ Penza
RU PKC Petropavlovsk-Kamchatsky | Kamchatka, Yelizovo
RU SVO Moscow | Moskva
RU UUA Bugulma
SA AJF Sakaka | Al-Jawf
SA DWD Dawadmi
SA ELQ Al-Qassim | Buraidah
SA HOF Hofuf | Al-Ahsa
SA KMC King Khalid Military City
SA MED Medina
SA RSI Red Sea
SA TIF Taif
SA ULH AlUla
SA WAE Wadi al-Dawasir
SB BAS Ballalae
SB BNY Bellona Island
SB CHY Choiseul Bay
SB FRE Fera
SB KGE Kagau Island
SB SCZ Santa Cruz Islands
SC SEZ Mahé | Victoria
SD EBD El Obeid
SD ELF El Fasher
SE NYO Nyköping | Skavsta
SE VST Västerås
SE VXO Växjö
SH ASI Ascension Island
SH HLE Saint Helena | Jamestown
SO GGR Garowe
SO GLK Galkayo
SO HGA Hargeisa
SO MGQ Mogadishu
ST PCP Príncipe
SX SXM Sint Maarten | Philipsburg
SZ SHO Manzini | Mbabane
TC GDT Grand Turk
TC PLS Providenciales | Provo
TH THS Sukhothai
TH USM Koh Samui
TH UTP Pattaya | U-Tapao, Rayong
TJ KQT Bokhtar
TL BCH Baucau
TM BKN Balkanabat
TN DJE Djerba
TO TBU Nuku’alofa | Tongatapu
TO VAV Vava’u
TR BGG Bingöl
TR BJV Bodrum | Milas
TR BZI Balıkesir
TR COV Adana | Mersin, Tarsus
TR DLM Dalaman | Marmaris, Fethiye
TR GNY Şanlıurfa
TR GZP Alanya | Gazipaşa
TR NAV Nevşehir | Cappadocia
TR TJK Tokat
TR YEI Bursa | Yenişehir
TT POS Port of Spain | Trinidad
TT TAB Tobago
TW KHH Kaohsiung
TW KNH Kinmen
TW KYD Orchid Island | Lanyu
TW LZN Nangan | Matsu
TW MFK Beigan | Matsu
TW MZG Penghu | Magong
TZ JRO Kilimanjaro | Moshi, Arusha
TZ SEU Serengeti
UA IEV Kyiv | Kiev
UA KBP Kyiv | Kiev
UA NLV Mykolaiv
UA ODS Odesa | Odessa
UA OZH Zaporizhzhia
UG EBB Entebbe | Kampala
US ACK Nantucket
US ALZ Alitak
US AOO Altoona
US AOS Amook Bay
US AZA Mesa
US BHB Bar Harbor | Acadia
US BKF Brooks Camp | Katmai
US BLD Boulder City
US BWI Baltimore
US BYW Blakely Island
US BZN Bozeman | Yellowstone, Big Sky
US CLD Carlsbad
US DAL Dallas
US DCA Washington | DC
US DFW Dallas | Fort Worth
US DOV Dover
US DSI Destin
US EGE Vail | Eagle
US EWR Newark
US FCA Kalispell | Glacier, Whitefish
US FLG Flagstaff
US GAM Gambell
US HDN Steamboat Springs | Hayden
US HNL Honolulu | Oahu, Waikiki
US HPN White Plains | Westchester
US HYA Hyannis | Cape Cod
US IAD Washington | Dulles
US ISP Islip | Long Island
US ITO Hilo | Big Island
US JAC Jackson | Jackson Hole, Grand Teton
US JFK New York | NYC
US JHM Kapalua | Maui, Lahaina
US KCG Chignik
US KCQ Chignik Lake
US KOA Kona | Big Island, Kailua-Kona
US LAX Los Angeles | LA
US LIH Kauai | Lihue
US LNY Lanai
US LUR Cape Lisburne
US MAF Midland | Odessa
US MBS Saginaw | Midland, Bay City
US MKK Molokai | Kaunakakai
US MLI Moline | Quad Cities, Davenport
US MTJ Montrose | Telluride
US MVY Martha’s Vineyard
US OCE Ocean City
US OGG Maui | Kahului
US ONT Ontario
US ORF Norfolk | Virginia Beach
US PAE Everett
US PHL Philadelphia | Philly
US PIE St. Petersburg | Clearwater
US PSC Pasco | Tri-Cities, Kennewick, Richland
US PSM Portsmouth
US RDU Raleigh | Durham
US RFD Rockford
US SBY Salisbury
US SCK Stockton
US SFO San Francisco | SF
US SNA Orange County | Santa Ana, Anaheim
US SNP St. Paul
US STG St. George
US SUN Sun Valley | Hailey
US SWF Newburgh
US TRI Bristol | Johnson City, Kingsport
US TTN Trenton
US UGI Uganik
US UST St. Augustine
US VPS Destin | Fort Walton Beach
US WHD Hyder
US WWT Mertarvik
US XNA Fayetteville | Bentonville
UZ OMN Zomin
UZ OQN Kokand
UZ TMJ Termez
UZ UGC Urgench | Khiva
VC BQU Bequia
VC CIW Canouan
VC SVD Saint Vincent | Kingstown
VE ICC Coche Island
VE LRV Los Roques
VE PMV Porlamar | Isla Margarita
VE PZO Puerto Ordaz | Ciudad Guayana
VG EIS Tortola | Road Town, Beef Island
VI SPB Saint Thomas
VI SSB Saint Croix
VI STT Saint Thomas | Charlotte Amalie
VI STX Saint Croix | Christiansted
VN CXR Nha Trang | Cam Ranh
VN HUI Hue
VN SGN Ho Chi Minh City | Saigon
VN THD Thanh Hoa
VN UIH Quy Nhon
VN VCS Con Dao
VN VDO Van Don | Ha Long Bay
VU VLI Port Vila | Efate
YE AAY Al Ghaydah
YT DZA Mayotte | Dzaoudzi, Mamoudzou
ZA MBD Mahikeng | Mafikeng
ZA MQP Mbombela | Nelspruit, Kruger
ZA PLZ Gqeberha | Port Elizabeth
ZA SZK Skukuza | Kruger
ZM LVI Livingstone | Victoria Falls
ZM SLI Solwezi
`;

// Basel's airport is on French soil and serves Mulhouse too, so it goes in the lists of both countries.
const MOVED = { BSL: 'CH' };
const TWICE = { MLH: ['BSL', 'FR'] };

// OurAirports gives the code for Óbidos, in Brazil, to an airstrip 455 km away in the same district.
const RECODED = { SNTI: 'OBI', SBTS: '' };

// Airports with a new code, often because a new one was built, and their old code. People still type
// the old ones, and the lists only have numbers for those.
const REPLACED = {
  BER: 'TXL',
  BSZ: 'FRU',
  COV: 'ADA',
  DRP: 'LGP',
  HSR: 'RAJ',
  HWR: 'LUH',
  KTI: 'PNH',
  NBJ: 'LAD',
  NQZ: 'TSE',
  RMO: 'KIV',
  SAI: 'REP',
  UBN: 'ULN',
};

// Country names, where the page already uses another one or the official one is a mouthful.
const COUNTRIES = {
  CC: 'Cocos Islands',
  CD: 'DR Congo',
  CG: 'Congo',
  CI: 'Côte d’Ivoire',
  CZ: 'Czechia',
  EH: 'Western Sahara',
  SH: 'Saint Helena and Ascension',
  ST: 'São Tomé and Príncipe',
};

// Other names people type for a country.
const ALSO = {
  AE: 'UAE, Emirates',
  CD: 'Democratic Republic of the Congo, DRC, Congo-Kinshasa, Zaire',
  CG: 'Congo-Brazzaville',
  CI: 'Ivory Coast',
  CV: 'Cabo Verde',
  CZ: 'Czech Republic',
  FO: 'Faeroe Islands',
  GB: 'UK, Great Britain, England',
  KM: 'Comoro Islands',
  KR: 'Korea',
  MM: 'Burma',
  MO: 'Macao',
  NL: 'Holland',
  SZ: 'Swaziland',
  TL: 'East Timor',
  TR: 'Türkiye',
  US: 'USA, America',
};

// Other names in the lists that would send people to the wrong place. Guyana is a country, and the
// Marigot people mean is on Saint Martin.
const WRONG = { DOM: 'Marigot', PZO: 'Guyana' };

// How many thousand people live in cities the lists have no number for. These are rough, because they
// only decide which cities come first.
const PEOPLE = Object.fromEntries(
  `
AAR 290   BVA 55    BWA 75    BZI 340   CLD 115   CRL 200   CYZ 140   DRP 210   DXN 640   GOQ 220
GPA 170   HPN 60    HYN 1900  IXP 160   KET 170   MLH 110   MMY 55    NSK 180   OVD 220   PAB 330
PIE 260   PLS 35    PMF 195   POS 540   RUN 150   SKH 150   SMR 500   TAB 60    TIM 140   TMJ 180
TPP 180   TRF 65    TTE 205   TTN 90    UKB 1500  USM 65    UTP 120   VBS 200   VCP 1140  VST 130
YIN 540
`
    .match(/\w{3} \d+/g)
    .map((entry) => [entry.slice(0, 3), entry.slice(4) * 1000]),
);

/* ---------- reading the lists ---------- */

const rows = (file, split) => {
  const [names, ...lines] = fs.readFileSync(path.join(folder, file), 'utf8').trim().split(/\r?\n/).map(split);
  return lines.map((cells) => Object.fromEntries(names.map((name, i) => [name, cells[i]])));
};
const commas = (line) =>
  [...line.matchAll(/(?:^|,)("(?:[^"]|"")*"|[^,]*)/g)].map(([, cell]) =>
    cell.replace(/^"|"$/g, '').replaceAll('""', '"'),
  );
const hats = (line) => line.split('^');

const airports = rows('airports.csv', commas)
  .map((a) => ({ ...a, iata_code: RECODED[a.ident] ?? a.iata_code }))
  .filter((a) => a.iata_code && a.type != 'closed');
const countries = Object.fromEntries(rows('countries.csv', commas).map((c) => [c.code, c.name]));
const regions = Object.fromEntries(rows('regions.csv', commas).map((r) => [r.code, r.name]));

// OpenTravelData has separate rows for airports (A) and cities (C), and some codes have several cities.
// Rows with an envelope are out of date.
const extra = { airports: {}, cities: {} };
for (const row of rows('optd_por_public.csv', hats)) {
  if (+row.envelope_id) continue;
  if (row.location_type.includes('A')) extra.airports[row.iata_code] ??= row;
  if (row.location_type.includes('C')) (extra.cities[row.iata_code] ??= []).push(row);
}

const corrections = {};
for (const line of NAMES.trim().split('\n')) {
  const [, country, code, name, also = ''] = line.match(/^(\w\w) (\w{3}) ([^|]+?)(?: \| (.+))?$/);
  corrections[code] = { country, name, also: also ? also.split(', ') : [] };
}

/* ---------- names ---------- */

// lower case, no accents or punctuation, so that spellings can be compared
const LETTERS = { ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', ł: 'l', đ: 'd', ð: 'd', þ: 'th', ı: 'i' };
const plain = (text) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f’'.]/g, '')
    .replace(/[ßæœøłđðþı]/g, (letter) => LETTERS[letter])
    .replace(/[^\p{L}\d]+/gu, ' ')
    .trim();

const tidy = (name) =>
  name
    .replace(/[ʻ‘’ʼ'`´]/g, '’')
    .replace(/ ?[(,/].*|-(Borneo|Sumatra) Island.*/, '')
    .trim();

// Names in these countries are spelled out from another alphabet, so accents only get in the way.
const NOT_LATIN =
  /^(AE|AF|BD|BG|BH|BY|CN|EG|ET|GE|GR|IL|IN|IQ|IR|JO|JP|KH|KP|KR|KW|LA|LB|LK|LY|MM|NP|OM|PK|QA|RU|SA|SD|SY|TH|TJ|TW|UA|YE)$/;
// "Cebu City" is just Cebu and "Kos Island" is just Kos, but Salt Lake City and Flinders Island need theirs.
const KEEP_CITY = /^(BZ|CA|GT|KW|NG|PA|US|VN)$/;
const KEEP_ISLAND = /^(AU|BS|CA|CC|CL|EC|GB|HN|KY|MY|NF|NZ|SB|SH|TW|TZ|US|VC)$/;

function shorten(name, country) {
  if (country == 'JP') name = name.replace(/[ -](shi|gun|chō|son)$/i, '');
  if (country == 'CN') name = name.replace(/ (shi|xian|county|district|prefecture|province)$/i, '');
  if (country == 'KR') name = name.replace(/-si$/, '');
  if (country == 'RU') name = name.replaceAll('’', '');
  if (country == 'US') name = name.replace(/^(Saint|St) /, 'St. ');
  if (!KEEP_CITY.test(country) && name != 'Mexico City') name = name.replace(/ city$/i, '');
  if (!KEEP_ISLAND.test(country)) name = name.replace(/ (island|atoll)$/i, '').replace(/^atoll /i, '');
  if (NOT_LATIN.test(country)) name = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return name;
}

const notAPlace =
  /airport|airstrip|airfield|aerodrome|heliport|seaplane|air (base|force)|autonomous|kabupaten|regency/i;

// The name English speakers use for a city, if there is one.
function english(city) {
  const names = city.alt_name_section
    .split('=')
    .map((entry) => entry.split('|'))
    .filter(([language, , flags]) => language == 'en' && !/[ch]/.test(flags));
  const preferred = names.filter(([, , flags]) => flags.includes('p'));
  const best =
    preferred.find(([, , flags]) => !flags.includes('s')) ??
    preferred[0] ??
    (names.some(([, name]) => name == city.name) ? null : names[0]);
  return tidy(best ? best[1] : city.name);
}

// The first row for a code can be the village next to the airport, so this looks for the city itself.
function peopleIn(name, city, serves) {
  if (!city) return 0;
  const towns = serves.filter((c) => c.iata_code == city.iata_code && !/ county$/i.test(c.name));
  const itself = towns.find((c) => [c.name, english(c)].some((n) => plain(n) == plain(name)));
  const biggest = Math.max(0, ...towns.filter((c) => c.fclass == 'P').map((c) => +c.population || 0));
  return +itself?.population || biggest || +towns[0]?.population || 0; // the last is for islands
}

function describe(airport) {
  const code = airport.iata_code;
  const country = MOVED[code] ?? airport.iso_country;
  const known = extra.airports[code];
  const fixed = corrections[code];
  if (fixed && fixed.country != country) throw Error(`${code} is in ${country}, not ${fixed.country}`);

  // most airports serve one city, but some list a few
  const serves = (known?.city_code_list ?? '').split(',').flatMap((c) => extra.cities[c] ?? []);
  const town = tidy(airport.municipality);
  let city = serves.find((c) => fixed && plain(english(c)) == plain(fixed.name)) ?? serves[0];
  if (city && city.country_code != country) city = null; // a code that has been used twice
  let name = fixed?.name ?? (city ? english(city) : town);
  if (notAPlace.test(name) || !name) name = town || tidy(airport.name.replace(notAPlace, ''));
  if (!fixed) name = shorten(name, country);

  // other spellings, for the search box
  const also = [...(fixed?.also ?? [])];
  const before = REPLACED[code];
  if (before) also.push(before);
  for (const other of [city && shorten(tidy(city.name), country), shorten(town, country)]) {
    if (!other || notAPlace.test(other) || other == WRONG[code]) continue;
    const spelling = plain(other);
    const known = [name, ...also].map(plain);
    if (!known.some((k) => k.includes(spelling) || spelling.includes(k))) also.push(other);
  }
  return {
    code,
    country,
    region: airport.iso_region,
    name,
    city: city?.iata_code,
    cityName: city && shorten(english(city), country),
    also,
    lat: +airport.latitude_deg,
    lon: +airport.longitude_deg,
    size: { large_airport: 3, medium_airport: 2 }[airport.type] ?? 1,
    busy: +(known?.page_rank || extra.airports[before]?.page_rank || 0),
    people: Math.max(
      peopleIn(name, city, serves),
      peopleIn(name, extra.cities[before]?.[0], extra.cities[before]),
    ),
    scheduled: airport.scheduled_service == 'yes',
  };
}

/* ---------- from airports to cities ---------- */

const km = (a, b) => {
  const rad = Math.PI / 180;
  const cos =
    Math.sin(a.lat * rad) * Math.sin(b.lat * rad) +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.cos((a.lon - b.lon) * rad);
  return 6371 * Math.acos(Math.min(1, cos));
};

// Left out: small American military islands, and the joke airport at the North Pole.
const all = airports.filter((a) => a.iso_country != 'UM' && a.iata_code != 'XXX').map(describe);
for (const [code, [original, country]] of Object.entries(TWICE))
  all.push({ ...all.find((a) => a.code == original), code, country, ...corrections[code] });

const cities = [];
const sameName = (city, airport) =>
  city.country == airport.country && plain(city.name) == plain(airport.name);
function add(airport) {
  const city = cities.find((c) => sameName(c, airport) && km(c.airports[0], airport) < 120);
  if (city) city.airports.push(airport);
  else cities.push({ name: airport.name, country: airport.country, airports: [airport] });
}
all.filter((a) => a.scheduled).forEach(add);

// The flag for scheduled flights has gaps, and airports closed by a war lose it. So this adds airports
// that have been in airline timetables, unless their city is here already. Not in the United States,
// where nearly all of those are for private jets.
all
  .filter((a) => !a.scheduled && a.busy > 0 && a.country != 'US' && (a.size > 1 || a.people >= 20000))
  .sort((a, b) => b.busy - a.busy)
  .filter((a) => !cities.some((c) => sameName(c, a) || (c.country == a.country && km(c.airports[0], a) < 25)))
  .forEach(add);

// The main airport comes first: the biggest kind, and then the busiest.
for (const { airports } of cities)
  airports.sort((a, b) => b.size - a.size || b.busy - a.busy || a.code.localeCompare(b.code));

// Several airports can belong to one city in the lists, and some of them are really somewhere else,
// like Newark, which is under New York. Only the city itself gets to count the people who live there.
const owner = {};
const isItself = (a) => plain(a.cityName) == plain(a.name);
for (const { airports } of cities)
  for (const a of airports) {
    const other = owner[a.city];
    if (
      a.city &&
      (!other || isItself(a) > isItself(other) || (isItself(a) == isItself(other) && a.busy > other.busy))
    )
      owner[a.city] = a;
  }

// How big a city is, from 0 to 99: half for how many people live there and half for how busy it is.
function sizeOf(city) {
  const people = Math.max(
    ...city.airports.map((a) => PEOPLE[a.code] ?? (owner[a.city]?.name == city.name ? a.people : 0)),
  );
  const busy = city.airports.reduce((sum, a) => sum + a.busy * (a.scheduled ? 1 : 0.25), 0);
  return Math.min(99, Math.round(11.4 * Math.log10(1 + people / 1000) + 16.7 * Math.log10(1 + busy * 1000)));
}

/* ---------- regions ---------- */

// Only countries with long lists get these. They tell two places with the same name apart,
// and let you search for "Tasmania" or "Sicily".
const LONG_LIST = 15;
const REGIONS = {
  'AR-C': 'Buenos Aires',
  'BS-FP': 'Grand Bahama',
  'CL-RM': 'Santiago',
  'CO-ANT': 'Antioquia',
  'CO-CES': 'Cesar',
  'CO-DC': 'Bogotá',
  'CO-SAP': 'San Andrés and Providencia',
  'CU-03': 'Havana',
  'ES-AN': 'Andalusia',
  'ES-CL': 'Castile and León',
  'ES-IB': 'Balearic Islands',
  'ES-NC': 'Navarre',
  'ET-SN': 'Southern Ethiopia',
  'ET-SW': 'South West Ethiopia',
  'ID-JK': 'Jakarta',
  'IR-16': 'Ilam',
  'IT-65': 'Abruzzo',
  'MX-CMX': 'Mexico City',
  'MX-DIF': 'Mexico City',
  'MX-MEX': 'State of Mexico',
  'MY-04': 'Malacca',
  'NG-FC': 'Abuja',
  'PE-CUS': 'Cusco',
  'PG-NCD': 'Port Moresby',
  'PH-00': 'Manila',
  'PT-20': 'Azores',
  'PT-30': 'Madeira',
  'RU-SA': 'Yakutia',
  'SA-02': 'Mecca',
  'SA-03': 'Medina',
  'SA-04': 'Eastern Province',
  'SA-08': 'Northern Borders',
  'SA-09': 'Jizan',
  'SA-11': 'Al Bahah',
  'TR-34': 'Istanbul',
  'TR-35': 'Izmir',
  'TZ-02': 'Dar es Salaam',
  'TZ-07': 'Zanzibar',
  'TZ-08': 'Kigoma',
  'ZA-NL': 'KwaZulu-Natal',
  'ZA-NW': 'North West',
};
const KIND =
  / (Autonomous (Region|Okrug)|Province|Prefecture|Region|Department|Governorate|District|Municipality|Republic|Division|State|County)$/;

function regionName(code, country) {
  if (REGIONS[code]) return REGIONS[code];
  let name = (regions[code] ?? '').replace(/[ʻ‘’ʼ'`´]/g, '’');
  // the part in brackets is either the English name or what kind of region it is
  const [, local, note] = name.match(/^(.*?) ?\((.+)\)$/) ?? [];
  if (note) name = /^(North|South|East|West|Central|Highland|Riau)/.test(note) ? note : local;
  name = name.replace(/^(Autonomous Region of|Republic of) /, '').replace(KIND, '');
  if (country == 'SE') name = name.replace(/s? län$/, '').replace(/(?<=land|berg|borg|botten)[ae]$/, '');
  if (country == 'KE' || country == 'KZ' || country == 'PH') name = name.replace(/ City$/, '');
  if (NOT_LATIN.test(country)) name = name.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return name;
}

/* ---------- writing it out ---------- */

const byName = (a, b) => a.name.localeCompare(b.name, 'en');
const lines = [];
const nations = [...new Set(cities.map((c) => c.country))]
  .map((code) => ({ code, name: (COUNTRIES[code] ?? tidy(countries[code])).replace(/^The /, '') }))
  .sort(byName);

for (const { code, name } of nations) {
  const here = cities.filter((c) => c.country == code).sort(byName);
  lines.push(`= ${code} ${name}${ALSO[code] ? ` | ${ALSO[code]}` : ''}`);
  const regionOf = ({ airports: [main] }) => (here.length > LONG_LIST ? regionName(main.region, code) : '');
  const taken = new Set(here.flatMap((c) => [plain(c.name), plain(regionOf(c))]));

  const byRegion = {};
  for (const city of here) {
    const [main] = city.airports;

    // other names for it, unless they're really another city or a region
    const also = [];
    for (const airport of city.airports)
      for (const other of airport.also) {
        const byHand = corrections[airport.code]?.also.includes(other);
        const known = [city.name, ...also].some((n) => plain(n) == plain(other));
        if (!known && (byHand || !taken.has(plain(other)))) also.push(other);
      }

    const codes = city.airports.map((a) => a.code).join();
    const place = `${main.lat.toFixed(2)} ${main.lon.toFixed(2)} ${sizeOf(city)}`;
    (byRegion[regionOf(city)] ??= []).push(
      `${codes} ${place} ${city.name}${also.length ? ` | ${also.join(', ')}` : ''}`,
    );
  }
  for (const region of Object.keys(byRegion).sort((a, b) => a.localeCompare(b, 'en'))) {
    if (region) lines.push(`- ${region}`);
    lines.push(...byRegion[region]);
  }
}

const file = path.join(__dirname, '..', 'public', 'js', 'cities.js');
fs.writeFileSync(
  file,
  `'use strict';

// Every city with airline flights, now or not long ago. tools/cities.js makes this file, so change that
// one instead.
//
// = is a country, with its code, its name and other names for it.
// - is a region, in countries with a long list.
// The rest are cities: airports with the main one first, latitude, longitude, size from 0 to 99, name
// and other names. The size is about half people and half flights.
//
// From OurAirports (public domain) and OpenTravelData (CC BY 4.0, https://github.com/opentraveldata).
const CITY_LIST = \`
${lines.join('\n')}
\`;
`,
);
console.log(`${cities.length} cities in ${nations.length} countries`);
