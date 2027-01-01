# Return Thicket

Doodle a tree, see when it pays off your flight: [returnthicket.com](https://returnthicket.com)

A real-looking tree grows into whatever shape you drew, dressed up as one that's native to your part of the world. The page tells you which year it would finish soaking up the CO₂ from a flight, 10,000 km of driving or a year of living. Flights can be return or one way, between any two of about 4,200 cities, including two in the same country.

Once the tree has grown, a tag on it offers to plant as many real ones, through a charity. If you do, you get your own thicket to watch them grow in, with a tab for all your flights and animals that drop in to comment. You can also try a year of a famous person's private jets, which takes a tree or two more.

| You draw this | You get this |
| --- | --- |
| ![A heart on a stick, drawn with a few quick lines](docs/doodle.jpg) | ![The same heart as a leafy tree with six smaller copies behind it and a tag that says "Plant 7 for real, US$7", above the words "Paid off in 2045"](docs/tree.jpg) |

## Open it

Open `public/index.html` in a browser. There's nothing to install or build. There's no server either when you open it like that, so your thicket is kept in that browser.

To run the whole site on your own computer, with the server and a database that only exists there:

```
npm install
npm run dev
```

Then go to http://localhost:5173.

It needs WebGL2, which up-to-date browsers have. It loads nothing from anybody else's site. Your drawing stays in your browser until you put it in your thicket. It grows back up every time you open the page.

## How it gets the answer

1. A 1.7 m person stands next to the tree as a ruler. The page measures how tall your drawing is and how wide the leafy part is.
2. Those two numbers give the weight of the wood, using an equation built from real trees that were cut down and weighed.
3. The weight gives the CO₂. Roots add 24%, 47% of dry wood is carbon, and each kilo of carbon came from 3.67 kg of CO₂.
4. The same two numbers give the width of the trunk. How fast trunks grow then gives the number of years.

Flights go by the real distance between the two airports, and the UK government's rates per km turn that into CO₂. The rates already have 8% added for detours and circling. There are only three, for short, medium and long flights. The page takes them as right at 500, 1,500 and 6,500 km and fills in between, so the answer doesn't jump where one rate takes over from the next.

A better seat counts for more, because it takes up more of the plane. The UK rates go by the room each one gets:

| Seat | Short hop | Medium flight | Long flight |
| --- | --- | --- | --- |
| Economy | 1 | 1 | 1 |
| Premium economy | 1 | 1 | 1.6 |
| Business class | 1 | 1.5 | 2.9 |
| First class | 1 | 1.5 | 4 |

Medium flights have no rate for premium economy, so it counts as economy there.

A tree does most of its work late. Half grown, it has soaked up only 18% of its CO₂. So planting ten trees doesn't get you there ten times sooner: a London to New York return takes a round, 16 m tall tree 39 years by itself, ten of them 15 years, and a hundred of them 6.

Every one of those comes with a give or take of a third, because no two trees grow alike. Two sets of real measurements come out near that:

- **7,796 broadleaf street trees** in 17 US cities, aged 10 to 60. Two in three are as thick as a typical one that's between 31% younger and 43% older.
- **Forests growing back by themselves**, from 158 studies around the world. Two in three hold between half and two and a half times as much carbon as a typical one of the same age in the same sort of climate. At the pace trees put it on here, that's 30% fewer or 35% more years.

So the page works the year out again with trees that take a third longer and trees that take a third less, and halves the difference.

## Real trees

The tag opens [One Tree Planted](https://onetreeplanted.org/)'s own checkout with that many trees in it, at a dollar each. This page never touches the money and isn't connected to the charity.

The checkout runs on Shopify, and opens in a window of its own. From there it tells this page what's in the basket and when it's been paid for, by [an open standard](https://ucp.dev/2026-08-25/specification/shopping/checkout/embedded/) that needs no key, no account and none of Shopify's code. Paid trees turn up in your thicket by themselves. If you're not logged in, it asks for your email first.

- **It only looks at the number of trees, the total and whether it's paid.** The message can say who's buying as well, and the page leaves that alone.
- **If nothing comes, it asks.** Some browsers don't allow windows, and somebody might close it too soon. Then the page wants to know if you planted them, and your word will do. If your phone has dropped the page in the meantime, it still remembers for a week.
- **It isn't proof.** Anyone who knows their way around a browser could fake that message, but they'd only be fooling their own thicket.

It has four stars out of four from [Charity Navigator](https://www.charitynavigator.org/ein/464664562) and [checks on each project for three years](https://onetreeplanted.org/pages/faq), but doesn't publish how many of its trees survive. That's why the card says "plant 10 trees" and never says that the flight is cancelled out. Across [176 planted sites in tropical Asia](https://pmc.ncbi.nlm.nih.gov/articles/PMC9661948), 18% of the young trees were dead after a year and 44% after five.

The drawing page is about your drawing, so every tree lives there. The card with the price counts the dead ones too. Before anyone pays, it says how many trees the flight really takes.

## Showing it off

The share button takes a picture of your tree, with the answer and the address on it, to save or send. Under it is a link that asks the next person the same question:

| Link ends in | Question |
| --- | --- |
| `?from=LHR&to=JFK&seat=business` | London to New York and back, in business class |
| `?from=LHR&to=JFK&way=one` | London to New York, and that's it |
| `?drive=10000` | 10,000 km of driving |
| `?live=France` | A year of living in France |
| `?jets=Taylor+Swift` | A year of Taylor Swift's jets |

There's also a page without a scene, `how-many-trees`, for whoever would rather have a table. Search engines would, because they can't draw.

## Day, night and the seasons

It gets dark at sunset and light again at sunrise, on your thicket and on the page where you draw. It doesn't matter whether your device is in dark mode.

Both start out in the season you're really having. In December that's winter in New York and summer in Auckland, and in the tropics it's summer all year. Tapping the sun changes it, but only for looks.

The page never asks where you are. It takes the time zone your clock is set to, and goes by the middle of where the people in it live. With the date, that gives the height of the sun. The sums themselves are good to about three minutes. The middle of a time zone is a rougher guess: for three in four people who live in one of the page's cities it's within half an hour, even on the worst day of the year. In the far west of China, which keeps Beijing's time, it's three hours.

## The weather

It's doing on the page what it's doing outside, roughly where you are: clouds, fog, rain, thunder, snow, wind or a heatwave. A small line at the top says what it's like and who says so. When it rains, the person next to the tree gets an umbrella out.

- **Where you are is a guess.** Cloudflare tells the server roughly where each connection comes from, as it does for every site it runs. The server rounds that to half a degree, which is about 50 km, and asks [Open-Meteo](https://open-meteo.com/) what it's like there. They get to know the spot, but not the address it's for. The server doesn't keep any of it.
- **A VPN can put you anywhere.** If that's more than 30 degrees from where your clock belongs, about 3,300 km, the server goes by the clock instead. Anything closer than that gets somebody else's rain.
- **It belongs to the season you're really having.** Tap the sun, and real rain falls as snow in winter, or the other way round.
- **If nobody knows, the page makes something up.** That's also what happens when you open it from a folder. Now and then there's something that suits the season, and then it's quiet again. The line at the top stays away, because it isn't true.
- **If your device asks for less motion**, you get the clouds, the fog and the umbrella. Nothing falls, blows about or flashes.

To see one of them whenever you like, put it at the end of the address: `?weather=storm`, or `clear`, `cloud`, `rain`, `snow`, `fog`, `wind` or `heat`.

Open-Meteo needs no key. It's [free for sites without ads or subscriptions](https://open-meteo.com/en/terms), up to 10,000 questions a day. Everybody around the same spot gets the same answer for 15 minutes, so that goes a long way. The page asks the server once when you come in, and then every half hour for as long as you're looking.

## Native trees

![Eight trees: a river red gum, a sugar maple in autumn, a mountain cherry in bloom, a red-flowering pōhutukawa, a baobab, a Norway spruce in the snow, a coconut palm and a cedar of Lebanon](docs/natives.jpg)

You draw the shape, and a well-known native tree of your part of the world lends it the leaves, the bark, the flowers and the autumn. In Australia that's a river red gum, in Canada a sugar maple and in Samoa a coconut palm. There are 167 of them, for 255 places.

- **It goes by your clock**, like the sunset. Some countries have more than one, for parts where the usual one doesn't grow: Vancouver gets a bigleaf maple, and Honolulu an ʻōhiʻa lehua.
- **It's only for looks.** The same drawing gives the same answer everywhere, because the sums are made for trees with broad leaves. A real palm or pine would come out differently. Only the tree that the page opens with has a shape of its own in every place, so the first answer is anything from 39 to 47 years.
- **It's not the national tree.** Not every country has one.
- **They really do grow wild there**, according to [Kew Gardens' list of every plant on Earth](https://powo.science.kew.org/), with two exceptions. Kew counts the kapok in West Africa as brought in, but [its genes](https://doi.org/10.1111/j.1365-294X.2007.03341.x) say it crossed the ocean by itself, long before there were ships. And the toromiro of Easter Island only lives on in gardens.

To see the tree from somewhere else, put its two-letter code at the end of the address: `?tree=JP`. The parts have a few letters more, such as `?tree=US-HI`. They're all in `public/js/natives.js`, and `?tree=none` is a tree from nowhere in particular. That's what you get in Antarctica, too.

## Your thicket

![Three trees in a row on a hill, with smaller ones on the hills behind, a person with a watering can, and a sign that says "Barkley, 7 of 15 trees". Below it: "675 kg soaked up by then, out of 3.5 tonnes. Paid off in 2056, give or take 10 years."](docs/thicket.jpg)

Once you've planted some, the tag takes you to your own hill, where the trees you drew grow as fast as real ones would. The CO₂ goes up while you watch, unless it's night or winter, and a slider looks ahead.

- **Your flights go on a tab.** The page says which year the trees will have paid it off, or how many trees you're short. A flag on the slider marks the year.
- **You can plant more**, and it says how much sooner that pays off the tab.
- **You can look after them.** Trees can have a name, and you can water them once a day. That does nothing for the CO₂, but you do get flowers. Nothing dies if you forget.
- **Animals drop in**, because for the first few years there isn't much else to look at.

It's an estimate. The charity can't say which trees are yours, so these are the ones you drew. They go in a year old and grow at the same pace as on the drawing page. Each one counts for 56% of a tree from the first day, because 44% didn't make it through their first five years at the sites above.

### Real hours

Trees only work in daylight and with leaves on, so these do too. The total climbs by day, loses about a third of that again on a summer's night, and hardly moves in winter. It goes by the clock and the season where you are. In the southern half of the world everything is six months later, and in the tropics there's no winter.

- **By day** they follow [a tower in Harvard Forest](https://harvardforest1.fas.harvard.edu/exist/apps/datasets/showData.html?id=hf004), an oak and maple wood in Massachusetts. It has kept track of what the leaves take in, hour by hour, since 1991. `tools/hours.js` turns that into a typical day for each month. June, July and August do two thirds of the year's work.
- **Day and night** they breathe some of it back out: 54%, the average of [over 200 studies](https://doi.org/10.1093/treephys/tpz034). The tower can't tell the breath of a tree from that of the soil, so that part is worked out, and spread evenly over each month.
- **A whole year still adds up to a whole year**, so none of this moves the date it's all paid off.

Tapping the sun changes the season on your screen, not theirs.

### Arrivals

![A small tree on a hill in the evening sun. A pigeon stands on the person's head, a jay is landing on the sign next to a snail, and a swift flies past with a dotted line behind it. Next to a bowl of seeds, a bar-tailed godwit is thinking: "Alaska to Tasmania. Eleven days, no stops. How was your legroom?"](docs/visitors.jpg)

There are 24 animals to meet, and they all get about without burning any fuel. They sit around, and if you tap them they tell you what they think.

- **They take their time.** The first one finds a new thicket in three minutes. The second takes about seven hours, the tenth a day and the last one two, so meeting everybody takes a month or two. The line under the title opens a list of who has been. The others are only an outline and a hint.
- **You choose what to put out for them**: seeds, fruit, water or nothing. That decides who comes next, but not how soon. Flowers, the dark and how long you've been away matter too.
- **They move like themselves.** Birds flap, glide, brake and fold their wings away, and the hummingbird's are a blur. The cat walks in on four legs, and the penguin does part of it on its belly. While they're here they blink, peck and preen, and now and then one goes off for a bit so that somebody else gets a turn. If your device asks for less motion, they just sit there.
- **One tree is enough to meet them all.** More trees only means more of them at once, from two with a single tree to six with 25, or four on a phone. Some of them do have opinions about how many trees you have.
- **Ignoring them costs nothing.** There are no points or streaks, nobody leaves the list, and three of them only dare to come when you've been away for five days.

The visits are made up. How the animals get about isn't, and every story links to where it's from. The cat is a joke.

To add an animal, put it in `VISITORS` in `public/js/animals.js`, which explains everything it needs, and in `GUESTS` in `server/worker.mjs`. The tests check that it's complete, and watch it move.

### What it keeps

You log in by typing an email. There's no password and nothing gets sent, so **anyone who knows the address can open that thicket**. That's why the server keeps as little as it can:

- A scrambled version of the email. It can't be turned back into the address, and without the server's secret key nobody can even check a guess.
- Your drawings, how many trees there are, what they're called, and when they were planted and watered.
- Which animals have dropped in and when they first came, what's on the menu for them, and the last day you looked in.
- How heavy each thing on the tab is, and whether it was a flight, driving or a year of living. Not which flight. That stays in your browser, so on another device it only says "A flight".

Anything you take out can be put back for 30 days. After that it's deleted. One button takes out the lot, and forgets the animals straight away.

All of it is stored in the EU, and the server runs there too. Cloudflare is an American company though, so that doesn't put it entirely out of reach of American law. The better protection is how little there is.

The server doesn't listen to other websites. From one address it takes about 60 requests a minute, and about 12 lots of trees. Cloudflare only counts that roughly, so on the real site there's a stricter rule in front of it: whoever asks more than 20 times in 10 seconds has to wait for 10 seconds.

## Private jets

The flights and their CO₂ come from [an open record of the world's private jets](https://doi.org/10.5281/zenodo.24051265) by Gössling, Humpe and Leitão ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), the one behind [their study](https://www.nature.com/articles/s43247-024-01775-z). `tools/jets.js` adds up a year for each person. As a check, these two jets of Elon Musk's come to 5,508 tonnes for 2023, and Oxfam [published 5,497](https://www.oxfam.org/en/press-releases/billionaires-emit-more-carbon-pollution-90-minutes-average-person-does-lifetime).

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

## What it can't tell you

- The give or take is only about how fast trees grow. One in three falls outside of it, and it doesn't count fires, droughts or chainsaws.
- One wood in Massachusetts stands in for every tree on Earth. Evergreens and dry places keep other hours.
- The trees go by the clock, not by the sun, so they work as long in Norway as they do in Spain, and in some months a bit after dark.
- The growth rates are British rules of thumb, used for the whole world. Giving wide trees the fast rate and narrow ones the slow rate is this page's own shortcut.
- Flights go straight there, whether or not anyone sells that ticket. Changing planes would add more.
- The three distances the flight rates are pinned to are this page's own choice.
- A city with several airports counts as its main one.
- Flights count CO₂ only. Contrails and other effects add about 70% more warming, but no tree can soak up a contrail.
- A country's figure for a year of living leaves out international flights and cleared land.
- For nearly half the countries it leaves out imported goods too, because the source has no figure with those in. That's usually too low. "How it works" names the country you picked if it's one of them.
- A tree only holds its CO₂ while it's standing. Burn it, or let it rot, and most of it goes back up.

## Where the figures come from

| What | Source | Used in |
| --- | --- | --- |
| Weight and trunk width | [Jucker et al. 2017](https://doi.org/10.1111/gcb.13388) | `public/js/tree.js` |
| Roots | [Jiang and Wang 2017](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5528249/) | `public/js/tree.js` |
| How many planted trees survive | [176 sites in tropical Asia](https://pmc.ncbi.nlm.nih.gov/articles/PMC9661948) | `public/js/tree.js` |
| How fast trunks grow | [Royal Forestry Society](https://rfs.org.uk/learning/tremendous-trees/tree-age/) | `public/js/tree.js` |
| Give or take a third | [Urban Tree Database](https://doi.org/10.2737/RDS-2016-0005) of the US Forest Service (from a public copy of it), and [forests growing back](https://doi.org/10.5281/zenodo.3983644), from [Cook-Patton et al. 2020](https://doi.org/10.1038/s41586-020-2686-x) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) | `public/js/tree.js` |
| The hours trees keep | [Harvard Forest HF004](https://harvardforest1.fas.harvard.edu/exist/apps/datasets/showData.html?id=hf004) (CC0) | `public/js/hours.js` |
| How much they breathe out again | [Collalti and Prentice 2019](https://doi.org/10.1093/treephys/tpz034) | `public/js/hours.js` |
| Flying, and what each seat counts for, 2026 | [UK government](https://www.gov.uk/government/publications/greenhouse-gas-reporting-conversion-factors-2026) | `public/js/tree.js` |
| Driving an average British car, 2026 | The same file | `public/js/app.js` |
| CO₂ per person, 2024 | [Our World in Data](https://ourworldindata.org/datasets/emissions/owid-co2), from the Global Carbon Budget 2026 (CC BY 4.0) | `public/js/data.js` |
| Which airports have airline flights, and where they are | [OurAirports](https://github.com/davidmegginson/ourairports-data) (public domain) | `public/js/cities.js` |
| What cities are called, and which are the biggest | [OpenTravelData](https://github.com/opentraveldata/opentraveldata) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), tidied up by hand | `public/js/cities.js` |
| When the sun goes down | [NOAA](https://gml.noaa.gov/grad/solcalc/solareqns.PDF) | `public/js/light.js` |
| What the weather's like, at the moment you look | [Open-Meteo](https://open-meteo.com/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) | `server/worker.mjs` |
| Which trees grow wild where | [World Checklist of Vascular Plants](https://doi.org/10.1038/s41597-021-00997-6) from Kew Gardens, version 16 | `public/js/natives.js` |
| Where each time zone is | [The tz database](https://www.iana.org/time-zones) (public domain), and OpenTravelData for where the people in it live | `public/js/zones.js` |
| How the animals get about | One link for each, in the file and in the list of arrivals | `public/js/animals.js` |
| Private jets | [Gössling, Humpe and Leitão](https://doi.org/10.5281/zenodo.24051265) (CC BY 4.0), and see above | `public/js/jets.js` |
| Prices, 2026 | See above | `public/js/app.js` |
| How the branches find their way | [Runions et al. 2007](https://doi.org/10.2312/NPH/NPH07/063-070) | `public/js/tree.js` |
| The two typefaces | [Hedvig Letters](https://github.com/KanonFoundry/HedvigLetters), under the SIL Open Font License that comes with them | `public/fonts/` |

The rows with a year in them will go out of date, and so will the private jets. If you change one, change the "How it works" text in `public/index.html` too, and whatever `test/plain.test.js` then says about `public/how-many-trees.html`.

## What's in each file

| File | What it does |
| --- | --- |
| `public/index.html` | The page and the "How it works" text |
| `public/style.css` | How the page looks around the scene |
| `public/how-many-trees.html` | The answer in a table, with no drawing needed |
| `public/404.html` | What you get at a wrong address |
| `public/plain.css` | How those two look |
| `public/robots.txt`, `public/sitemap.xml` | What search engines want to know |
| `public/icon.svg`, `public/favicon.ico`, `public/icon.png` | The ticket: in the tab, for programs that can't read the first one, and on a phone's home screen. `tools/icons.js` makes the last two |
| `public/fonts/` | The two typefaces, and their licence |
| `public/link.jpg` | The picture that shows up when somebody shares a link. `tools/link.js` makes it |
| `public/_headers` | What Cloudflare tells browsers: only load things from this site, fetch the typefaces early, and hang on to them |
| `public/js/zones.js` | Roughly where on Earth each time zone is, and in which country. `tools/zones.js` makes this one, so don't edit it by hand |
| `public/js/light.js` | Where the sun is, so whether it's day or night, and which season it is |
| `public/js/data.js` | CO₂ per person |
| `public/js/jets.js` | A year of private jets for eight famous people |
| `public/js/cities.js` | Every city with an airport. `tools/cities.js` makes this one, so don't edit it by hand |
| `public/js/places.js` | Reading that list, and searching it |
| `public/js/tree.js` | The sums, and growing a tree from a doodle |
| `public/js/hours.js` | The hours and the seasons real trees keep |
| `public/js/animals.js` | The animals: what they look like, what they say, and where their story is from |
| `public/js/moves.js` | How they move: wings, legs, and what they get up to while they sit there |
| `public/js/natives.js` | Which tree is from where, and what each of them looks like |
| `public/js/state.js` | What the page is doing right now |
| `public/js/shaders.js` | The small programs that draw the sky, hills, bark, leaves and weather |
| `public/js/scene.js` | Colours, and putting the scene together |
| `public/js/store.js` | Where your thicket is kept: on the server, or in the browser if there isn't one |
| `public/js/weather.js` | What the weather's like, or a made-up one, and what that does to the scene |
| `public/js/checkout.js` | The charity's checkout: opening it, and listening to what it says |
| `public/js/thicket.js` | Your thicket |
| `public/js/cards.js` | The cards for planting, your tab and logging in |
| `public/js/visitors.js` | Which animals drop in, where they sit, and the card with the arrivals |
| `public/js/picker.js` | The card where you pick a city |
| `public/js/share.js` | The picture to save or send, and links with a question filled in |
| `public/js/opening.js` | How the page comes in, and how one view fades into the other |
| `public/js/app.js` | The pencil, the buttons, the tag and the words |
| `server/worker.mjs` | The server, which looks after thickets and finds out what the weather's like |
| `server/migrations/` | The tables in its database |
| `cloudflare.config.ts`, `vite.config.mjs` | How Cloudflare should run it |
| `tools/cities.js` | Makes `public/js/cities.js`. How to run it is at the top of the file |
| `tools/jets.js` | Adds up the flights for `public/js/jets.js`. How to run it is at the top of the file |
| `tools/hours.js` | Works out the typical days in `public/js/hours.js`. How to run it is at the top of the file |
| `tools/zones.js` | Makes `public/js/zones.js`. How to run it is at the top of the file |
| `tools/link.js` | Takes the picture for shared links |
| `tools/icons.js` | Makes `public/favicon.ico` out of `public/icon.svg`, and `public/icon.png` out of `tools/home-screen.svg` |

## Putting it online

It's online at [returnthicket.com](https://returnthicket.com). It's made for [Cloudflare's free plan](https://developers.cloudflare.com/workers/platform/limits/), which hands out the page for nothing and allows 100,000 requests a day to the server.

To put a change online, do `npm install` and `npx cf auth login` once, and then `npx cf deploy` every time. The database and its key stay as they are. The first time, it warns you that the site was last updated "via the script API". That's how it got there, so say yes.

To set it up from scratch:

1. `npx cf auth login`
2. `npx cf d1 create --name return-thicket --jurisdiction eu` makes the database and shows its ID. It's locked to the EU, which can only be done now and not later.
3. `npx cf d1 migrations apply <that ID> --dir server/migrations` makes the tables.
4. Make a file outside this folder with one line in it: `EMAIL_KEY=` and then a long random password with only letters and numbers. Emails get scrambled with it, so keep it safe and never change it. With another key, nobody can find their trees anymore.
5. Put your own domain under `domains` in `cloudflare.config.ts`. Then `npx cf deploy --secrets-file <that file>` puts it online.

The rest is in Cloudflare's dashboard:

6. Turn on [Always Use HTTPS](https://developers.cloudflare.com/ssl/edge-certificates/additional-options/always-use-https/). Without it, whoever ends up on the `http` address can't share a picture.
7. To make `www` work too, add a proxied `AAAA` record for it that points to `100::`, and [a rule](https://developers.cloudflare.com/rules/url-forwarding/examples/redirect-www-to-root/) that sends everybody to the address without it.
8. Add a [rate limiting rule](https://developers.cloudflare.com/waf/rate-limiting-rules/create-zone-dashboard/) for every path that starts with `/api/`: after 20 requests in 10 seconds from one IP, block for 10 seconds. Have it answer with status 429 and the JSON `{"error":"Easy there. Try again in a minute."}`, because that's what the page can read.
9. Turn off [Web Analytics](https://developers.cloudflare.com/speed/observatory/rum-beacon/) for the domain. Cloudflare slips its own measuring script into the page otherwise.
10. Google finds the page by itself. It's quicker if you hand in `sitemap.xml` at [Search Console](https://search.google.com/search-console).

Some lines need the full address, so they only work at returnthicket.com. They're at the top of `public/index.html` and `public/how-many-trees.html`, in `public/robots.txt` and `public/sitemap.xml`, and `SITE` in `public/js/share.js`. If it moves in somewhere else, change them all.

## Tests

They need Node 22.13 or newer.

```
npm install
npx playwright install chromium
npm test
```

- `test/sums.test.js` checks the sums, sunsets included, and grows a lot of odd drawings.
- `test/page.test.js` opens the page in Chromium and tries every control. Other browsers aren't covered.
- `test/opening.test.js` watches the page come in, and one view fade into the other.
- `test/plain.test.js` works out every number on the page with the table again, and checks what search engines get.
- `test/thicket.test.js` goes through whole visits to a thicket, once with it kept in the browser and once on the server.
- `test/checkout.test.js` pays for trees at a stand-in for the charity's checkout, and tries to fool the page. None of the tests go near the real one. That was tried by hand on 31 December 2026, in Firefox, with a tree that was really paid for.
- `test/visitors.test.js` meets every animal, on all sorts of screens, watches how it moves, and checks that nobody turns up too soon or minds being ignored.
- `test/natives.test.js` checks that every country has a tree, and draws all of them in every season.
- `test/weather.test.js` tries every kind of weather, real and made up. It never asks the real Open-Meteo.
- `test/server.test.js` sends the server everything it should and shouldn't get.

The opening, thicket, checkout, weather and server ones run the real server code on a throwaway database.

## Licence

The code is under the [MIT licence](LICENSE), so do what you like with it, as long as that licence stays with it.

What comes from somebody else keeps the licence it came with. That's the two typefaces, and the data in `public/js/cities.js`, `data.js`, `jets.js` and `zones.js`. Most of that data is CC BY 4.0, so if you use it, say where it's from, the way the table under [Where the figures come from](#where-the-figures-come-from) does.
