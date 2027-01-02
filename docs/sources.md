# Where the figures come from

| What | Source | Used in |
| --- | --- | --- |
| Weight and trunk width | [Jucker et al. 2017](https://doi.org/10.1111/gcb.13388) | [`tree.js`](../public/js/tree.js) |
| Roots | [Jiang and Wang 2017](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5528249/) | [`tree.js`](../public/js/tree.js) |
| The fungi between the roots | [Karst et al. 2023](https://doi.org/10.1038/s41559-023-01986-1) | [`under.js`](../public/js/under.js) |
| How many planted trees survive | [176 sites in tropical Asia](https://pmc.ncbi.nlm.nih.gov/articles/PMC9661948) | [`tree.js`](../public/js/tree.js) |
| How fast trunks grow | [Royal Forestry Society](https://rfs.org.uk/learning/tremendous-trees/tree-age/) | [`tree.js`](../public/js/tree.js) |
| Give or take a third | [Urban Tree Database](https://doi.org/10.2737/RDS-2016-0005) of the US Forest Service (from a public copy of it), and [forests growing back](https://doi.org/10.5281/zenodo.3983644), from [Cook-Patton et al. 2020](https://doi.org/10.1038/s41586-020-2686-x) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) | [`tree.js`](../public/js/tree.js) |
| The hours trees keep | [Harvard Forest HF004](https://harvardforest1.fas.harvard.edu/exist/apps/datasets/showData.html?id=hf004) (CC0) | [`hours.js`](../public/js/hours.js) |
| How much they breathe out again | [Collalti and Prentice 2019](https://doi.org/10.1093/treephys/tpz034) | [`hours.js`](../public/js/hours.js) |
| Flying, and what each seat counts for, 2026 | [UK government](https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026) | [`tree.js`](../public/js/tree.js) |
| Taking a train, 2026 | The same file. For America the [US government's list for 2025](https://www.epa.gov/climateleadership/ghg-emission-factors-hub), and for Australia [the state of New South Wales](https://www.transport.nsw.gov.au/system/files/media/documents/2023/20231219_MR_AITCHISON_Regional%20rail%20travel%20on%20NSW%20TrainLink%20just%20the%20ticket.pdf) | [`rail.js`](../public/js/rail.js) |
| Which trains there are, and how long they take | [See below](#trains) | [`trains.js`](../public/js/trains.js) |
| Driving an average British car, 2026 | The same file | [`app.js`](../public/js/app.js) |
| CO₂ per person, 2024 | [Our World in Data](https://ourworldindata.org/datasets/emissions/owid-co2), from the Global Carbon Budget 2026 (CC BY 4.0) | [`data.js`](../public/js/data.js) |
| Which airports have airline flights, and where they are | [OurAirports](https://github.com/davidmegginson/ourairports-data) (public domain) | [`cities.js`](../public/js/cities.js) |
| What cities are called, and which are the biggest | [OpenTravelData](https://github.com/opentraveldata/opentraveldata) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), tidied up by hand | [`cities.js`](../public/js/cities.js) |
| Coastlines, for the map in your thicket | [Natural Earth](https://github.com/nvkelso/natural-earth-vector) (public domain) | [`land.js`](../public/js/land.js) |
| When the sun goes down | [NOAA](https://gml.noaa.gov/grad/solcalc/solareqns.PDF) | [`light.js`](../public/js/light.js) |
| How full the moon is | Jean Meeus, *Astronomical Algorithms*, chapter 48 | [`night.js`](../public/js/night.js) |
| When shooting stars fall, and how many | [Stellarium's list of showers](https://github.com/Stellarium/stellarium/blob/master/plugins/MeteorShowers/resources/MeteorShowers.json), from the International Meteor Organization and Jenniskens (1994) | [`night.js`](../public/js/night.js) |
| What the weather's like, at the moment you look | [Open-Meteo](https://open-meteo.com/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) | [`worker.mjs`](../server/worker.mjs) |
| Which trees grow wild where | [World Checklist of Vascular Plants](https://doi.org/10.1038/s41597-021-00997-6) from Kew Gardens, version 16 | [`natives.js`](../public/js/natives.js) |
| Where each time zone is | [The tz database](https://www.iana.org/time-zones) (public domain), and OpenTravelData for where the people in it live | [`zones.js`](../public/js/zones.js) |
| How the animals get about | One link for each, in the file and in the list of arrivals | [`animals.js`](../public/js/animals.js) |
| Private jets | [Gössling, Humpe and Leitão](https://doi.org/10.5281/zenodo.24051265) (CC BY 4.0), and [see below](#private-jets) | [`jets.js`](../public/js/jets.js) |
| Prices, 2026 | [See below](#private-jets) | [`app.js`](../public/js/app.js) |
| How the branches find their way | [Runions et al. 2007](https://doi.org/10.2312/NPH/NPH07/063-070) | [`tree.js`](../public/js/tree.js) |
| The two typefaces | [Hedvig Letters](https://github.com/KanonFoundry/HedvigLetters), under the SIL Open Font License that comes with them | [`fonts/`](../public/fonts/) |

The rows with a year in them will go out of date, and so will the private jets. If you change one, change the "How it works" text in `public/index.html` too, and whatever `test/plain.test.js` then says about `public/how-many-trees.html`.

## Private jets

The flights and their CO₂ come from [an open record of the world's private jets](https://doi.org/10.5281/zenodo.24051265) by Gössling, Humpe and Leitão ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), the one behind [their study](https://www.nature.com/articles/s43247-024-01775-z). [`tools/jets.js`](../tools/jets.js) adds up a year for each person. As a check, these two jets of Elon Musk's come to 5,508 tonnes for 2023, and Oxfam [published 5,497](https://www.oxfam.org/en/press-releases/billionaires-emit-more-carbon-pollution-90-minutes-average-person-does-lifetime).

| Who | Jets | Year | Who says so |
| --- | --- | --- | --- |
| Elon Musk | N628TS, N272BG | 2024 | [The War Zone](https://www.twz.com/spacex-appears-to-be-flying-this-slick-looking-737), and the register on FlightAware ([first](https://flightaware.com/resources/registration/N628TS), [second](https://flightaware.com/resources/registration/N272BG)) |
| Jeff Bezos | N11AF, N756LB | 2025 | Business Insider on [the first](https://www.aol.com/jeff-bezos-appears-taken-delivery-103141920.html), the register on the second (see below) |
| Bill Gates | N887WM | 2024 | Gates's office told [Benzinga](https://www.benzinga.com/news/24/12/42592124/bill-gates-owns-4-private-jets-valued-at-194m-flying-more-than-once-a-day-on-average-he-has-one-of-the-highest-carbon-footprints) there's one Gulfstream, and [the register](https://www.regosearch.com/aircraft/us/887WM) has this one under Gates's company |
| Mark Zuckerberg | N68885, N3880 | 2025 | [Simple Flying](https://simpleflying.com/mark-zuckerberg-private-jet-fleet-guide/) on both, [aeroTELEGRAPH](https://aerotelegraph.com/mark-zuckerberg-kauft-sich-eine-gulfstream-g700) on the second |
| Kylie Jenner | N810KJ | 2025 | [SlashGear](https://www.slashgear.com/2012639/celebrities-who-own-bombardier-global-7500-private-jet/), [Simple Flying](https://simpleflying.com/kylie-jenner-private-jet/) |
| Oprah Winfrey | N540W | 2025 | [SlashGear](https://www.slashgear.com/2268558/expensive-jets-owned-by-famous-actors-hollywood-directors/), [Simple Flying](https://simpleflying.com/oprah-winfrey-private-jet-2025/) |
| Kim Kardashian | N1980K | 2025 | [Simple Flying](https://simpleflying.com/most-expensive-celebrity-private-jets-flying-2026-price-tag/) names the company, and the register on [FlightAware](https://www.flightaware.com/resources/registration/N1980K) says it owns this one |
| Taylor Swift | N621MM, N898TS | 2022 | [Business Insider](https://ca.news.yahoo.com/taylor-swifts-private-jets-spent-090401492.html), [KSDK](https://www.ksdk.com/article/news/local/taylor-swift-private-jet-sold-carshield-saint-peters/63-cad64b35-54cf-4618-8b9d-fefda9cd9213) |

On paper these jets belong to companies with names like Falcon Landing, which shares SpaceX's address, and Poplar Glen, [which is Bezos's](https://www.aol.com/jeff-bezos-selling-one-private-192229877.html). N756LB has the same [serial number](https://www.regosearch.com/aircraft/us/756LB) as Poplar Glen's old [N758PB](https://uk.flightaware.com/resources/registration/N758PB), so it's the same plane with a new number. Zuckerberg's N3880 has the same paint, owner on paper, operator and home as N68885, and [Jack Sweeney](https://mastodon.social/@JxckS/113584896840027766), who is known for tracking these jets, has counted it as Zuckerberg's since December 2024. There's no official word on it, but there hardly ever is.

- **Each year is the latest one with a decent record.** Musk's N628TS nearly disappears from it in 2025, and Swift's drop out for months at a time from 2023 on. Gates's N887WM turned into [N887GV](https://flightaware.com/resources/registration/N887GV) in June 2025, and that number isn't in the record.
- **Nobody outside knows who was on board.** Jets get lent out and flown empty. Musk's N272BG is also a SpaceX shuttle: 49 of its 156 flights in 2024 went from one of the company's sites to another. It's still in because it belongs to the same company as N628TS.
- **The totals are on the low side.** Trackers miss flights: Business Insider [counted 355](https://finance.yahoo.com/news/elon-musks-private-jet-travels-100002235.html) by Musk's two jets by the middle of December 2024, and this record has 336 for the whole year. Some jets also aren't counted: Musk's newest two, which aren't in the record, Winfrey's previous one (N54QW), and two more of Bezos's that seem to have changed hands, because their home airports changed in 2025.
- **Old lists get this wrong.** Many still give Gates a second jet, N194WM. It was passed to a trust in 2022, [one tracker](https://www.celebplanes.com/celebrity/melinda-french-gates) now has it as Melinda French Gates's, and away from Seattle the two jets keep different habits. So it isn't in. Before you add a jet, check that its flights look like its owner's.
- **Some big names can't be done.** Airliner-sized jets, like Donald Trump's and Drake's, aren't in the record.
- **What people say about it goes on their card too.** [Gates](https://www.cnbc.com/2023/02/07/private-jet-use-and-climate-campaigning-not-hypocritical-bill-gates-.html), [Bezos](https://www.cnbc.com/amp/2021/11/05/why-bill-gates-and-jeff-bezos-buy-carbon-offsets-how-they-work.html) and [Swift](https://kleinmanenergy.upenn.edu/news-insights/carbon-offsets-taylors-version/) have said they offset theirs. For the others I found nothing either way.
- **The bill uses US$25 a tonne**, in between two 2026 prices for well-rated tree-planting credits: [US$28.55](https://www.sylvera.com/blog/q2-2026-carbon-data-snapshot) for the first half and [US$23.47](https://www.kyroq.com/insights/carbon-credit-prices-2026/) for the third quarter. Machines cost [about US$1,000 a tonne](https://www.insurancejournal.com/news/international/2025/05/22/824741.htm).

## Trains

These are the timetables in [`trains.js`](../public/js/trains.js). Most come by way of the [Mobility Database](https://mobilitydatabase.org/), and [`tools/trains.js`](../tools/trains.js) has the number of each.

- **Europe:** Austria (ÖBB, from 2024), Britain (National Rail, turned into a handier format by [Planar Network](https://github.com/planarnetwork/dtd2mysql)), Denmark (Rejseplanen), Finland (Fintraffic), France (SNCF, from 2025), Germany ([gtfs.de](https://gtfs.de/)), Ireland (Irish Rail), Italy (Trenitalia and Italo, both by way of Clément Desouche, [one](https://github.com/deryclem/trenitalia-gtfs) and [two](https://github.com/deryclem/italo-gtfs), CC BY 4.0), Lithuania (LTG Link), the Netherlands (OVapi), Norway (Entur), Poland (PKP PLK), Portugal (CP), Slovakia (ZSSK), Spain (Renfe), Sweden (Trafiklab), Switzerland ([opentransportdata.swiss](https://opentransportdata.swiss/)) and the night trains of European Sleeper
- **Elsewhere:** Australia (Transport for NSW), Canada (VIA Rail), Taiwan ([TDX](https://tdx.transportdata.tw/)) and the United States (Amtrak and Brightline)
- **Everywhere else**, and wherever those have a gap: the [World Train Map](https://worldtrainmap.com/dataset/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Its times are rounded. Where it has the same train as a timetable, more than half are within 10% and five in six within 25%.

Only the time and the distance of the quickest train between two cities are in there, not the timetables themselves. China, India and Morocco have timetables out there as well, but without a licence that fits, so they only have what's on that last list.

## Whose is what

The code is under the [MIT licence](../LICENSE), so do what you like with it, as long as that licence stays with it.

What comes from somebody else keeps the licence it came with. That's the two typefaces, and the data in `cities.js`, `data.js`, `jets.js`, `land.js`, `trains.js` and `zones.js`. Most of that data is CC BY 4.0, so if you use it, say where it's from, the way the table at the top does.
