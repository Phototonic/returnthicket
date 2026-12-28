# Return Thicket

Doodle a tree, see when it pays off your flight.

A real-looking tree grows into whatever shape you drew, and the page tells you which year it would finish soaking up the CO₂ from a return flight, 10,000 km of driving or a year of living. Flights can go between any two of about 4,200 cities, including two in the same country.

| You draw this | You get this |
| --- | --- |
| ![A heart on a stick, drawn with a few quick lines](docs/doodle.jpg) | ![The same heart as a leafy tree with six smaller copies behind it, above the words "Paid off in 2044"](docs/tree.jpg) |

## Open it

Open `index.html` in a browser. There's nothing to install or build.

It needs WebGL2, which up-to-date browsers have. The only things it loads from the internet are two Google fonts. Your drawing stays in your browser.

## How it gets the answer

1. A 1.7 m person stands next to the tree as a ruler. The page measures how tall your drawing is and how wide the leafy part is.
2. Those two numbers give the weight of the wood, using an equation built from real trees that were cut down and weighed.
3. The weight gives the CO₂. Roots add 24%, 47% of dry wood is carbon, and each kilo of carbon came from 3.67 kg of CO₂.
4. The same two numbers give the width of the trunk. How fast trunks grow then gives the number of years.

Flights go by the real distance between the two airports, and the UK government's rates per km turn that into CO₂. The rates already have 8% added for detours and circling. There are only three, for short, medium and long flights. The page takes them as right at 500, 1,500 and 6,500 km and fills in between, so the answer doesn't jump where one rate takes over from the next.

A tree does most of its work late. Half grown, it has soaked up only 18% of its CO₂. So planting ten trees doesn't get you there ten times sooner: a London to New York return takes the opening tree 39 years by itself, ten of them 15 years, and a hundred of them 6.

## What it can't tell you

- Real trees vary wildly and plenty die young, so the year is a rough guide.
- The growth rates are British rules of thumb, used for the whole world. Giving wide trees the fast rate and narrow ones the slow rate is this page's own shortcut.
- Flights go straight there and straight back, whether or not anyone sells that ticket. Changing planes would add more.
- The three distances the flight rates are pinned to are this page's own choice.
- A city with several airports counts as its main one.
- Flights count CO₂ only. Contrails and other effects add about 70% more warming, but no tree can soak up a contrail.
- A country's figure for a year of living leaves out international flights and cleared land.
- For nearly half the countries it leaves out imported goods too, because the source has no figure with those in. That's usually too low. "How it works" names the country you picked if it's one of them.
- A tree only holds its CO₂ while it's standing. Burn it, or let it rot, and most of it goes back up.

## Where the figures come from

| What | Source | Used in |
| --- | --- | --- |
| Weight and trunk width | [Jucker et al. 2017](https://doi.org/10.1111/gcb.13388) | `js/tree.js` |
| Roots | [Jiang and Wang 2017](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5528249/) | `js/tree.js` |
| How fast trunks grow | [Royal Forestry Society](https://rfs.org.uk/learning/tremendous-trees/tree-age/) | `js/tree.js` |
| Flying, 2026 | UK government rates, [republished here](https://climatacompensata.com/flight-co2-emissions-per-passenger-by-distance/) | `js/tree.js` |
| Driving, 2026 | [The average British car](https://bloccarbon.com/factors/average-car) | `js/app.js` |
| CO₂ per person, 2024 | [Our World in Data](https://github.com/owid/co2-data), from the Global Carbon Budget 2026 (CC BY 4.0) | `js/data.js` |
| Which airports have airline flights, and where they are | [OurAirports](https://github.com/davidmegginson/ourairports-data) (public domain) | `js/cities.js` |
| What cities are called, and which are the biggest | [OpenTravelData](https://github.com/opentraveldata/opentraveldata) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), tidied up by hand | `js/cities.js` |
| How the branches find their way | [Runions et al. 2007](https://doi.org/10.2312/NPH/NPH07/063-070) | `js/tree.js` |

The rows with a year in them will go out of date. If you change one, change the "How it works" text in `index.html` too.

## What's in each file

| File | What it does |
| --- | --- |
| `index.html` | The page and the "How it works" text |
| `style.css` | How the page looks around the scene |
| `js/data.js` | CO₂ per person |
| `js/cities.js` | Every city with an airport. `tools/cities.js` makes this one, so don't edit it by hand |
| `js/places.js` | Reading that list, and searching it |
| `js/tree.js` | The sums, and growing a tree from a doodle |
| `js/state.js` | What the page is doing right now |
| `js/shaders.js` | The small programs that draw the sky, hills, bark, leaves and weather |
| `js/scene.js` | Colours, and putting the scene together |
| `js/picker.js` | The card where you pick a city |
| `js/app.js` | The pencil, the buttons and the words |
| `tools/cities.js` | Makes `js/cities.js`. How to run it is at the top of the file |

## Tests

They need Node 22 or newer.

```
npm install
npx playwright install chromium
npm test
```

`test/sums.test.js` checks the sums and grows a lot of odd drawings. `test/page.test.js` opens the page in Chromium and tries every control. Other browsers aren't covered.
