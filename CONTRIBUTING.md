# Helping out

You don't have to be able to program. The best thing you can do for this page is catch it being wrong.

## Telling us something's off

[Open an issue](https://github.com/Phototonic/returnthicket/issues/new/choose) if you find:

- **a figure** that's out of date, or that has a better source,
- **a city, an animal or a jet** that isn't what the page says it is,
- **a tree** that doesn't grow wild where the page puts it,
- or **anything that's broken**, or that you can't work out how to use.

Everybody can read issues, so leave out the email you log in with. Whoever knows it can open your thicket.

## Running it

Open `public/index.html` in a browser. There's nothing to install or build. There's no server either when you open it like that, so your thicket is kept in that browser and the weather is made up. It needs WebGL2, which up-to-date browsers have.

To run the whole site on your own computer, with the server and a database that only exists there, you need [Node](https://nodejs.org) 22.13 or newer:

```
npm install
npm run dev
```

Then go to http://localhost:5173. How to put it online is in [docs/online.md](docs/online.md).

## Changing something

If it's big, open an issue first, so you don't do all that work for nothing. Small fixes can go straight into a pull request.

- **Every figure has a source.** If you change one, change [docs/sources.md](docs/sources.md) and the "How it works" text in `public/index.html` too.
- **No libraries, no trackers, and nothing from other sites.** It's plain HTML, CSS and JavaScript, and it has to keep working from a folder.
- **Nobody gets nagged.** There are no points or streaks, nothing dies if you stay away, and planting real trees is always up to you.
- **Trees don't cancel out a flight**, so the page never says they do.
- **Short, plain words.** A joke is welcome, if it's short too.

Some files are made by a script, so change that one instead. They say so at the top. The code is formatted with [Prettier](https://prettier.io), and its settings are in `package.json`.

Whatever you send in goes under the same [licence](LICENSE) as the rest.

### Adding an animal

Put it in `VISITORS` in `public/js/animals.js`, which explains everything it needs, and in `GUESTS` in `server/worker.mjs`. The tests check that it's complete, and watch it move.

## Testing it

```
npm install
npx playwright install chromium
npm test
```

That takes about ten minutes. GitHub runs the same tests on every pull request, so it's fine to leave it to that. None of them can get to a real website, so nothing gets ordered by accident.

| File | What it does |
| --- | --- |
| `sums.test.js` | Checks the sums, sunsets included, and grows a lot of odd drawings |
| `page.test.js` | Opens the page in Chromium and tries every control. Other browsers aren't covered |
| `opening.test.js` | Watches the page come in, and one view fade into the other |
| `guess.test.js` | Guesses the year, well and badly, and checks that nobody has to |
| `stream.test.js` | Watches the live stream from several places, and skips ahead to the end. Nobody else can |
| `plain.test.js` | Works out every number on the page with the table again, and checks what search engines get |
| `thicket.test.js` | Goes through whole visits to a thicket, once with it kept in the browser and once on the server |
| `route.test.js` | Follows the trees along a flight, in words, on the map and in the sky |
| `checkout.test.js` | Pays for trees at a stand-in for the charity's checkout, and tries to fool the page. The real one was tried by hand on 31 December 2026, in Firefox, with a tree that was really paid for |
| `visitors.test.js` | Meets every animal, on all sorts of screens, watches how it moves, and checks that nobody turns up too soon or minds being ignored |
| `natives.test.js` | Checks that every country has a tree, and draws all of them in every season |
| `weather.test.js` | Tries every kind of weather, real and made up. It never asks the real Open-Meteo |
| `night.test.js` | Checks the moon against the real one, and that the shooting stars fall when they should |
| `family.test.js` | Looks so far ahead that somebody else does the watering, and tries out the swing |
| `shake.test.js` | Shakes the tree until all of it has come down, out of a seedling and out of a big one |
| `pass.test.js` | Hands out boarding passes for all sorts of trips, and checks that they say the same as the page |
| `board.test.js` | Reads the departures board, and takes flights off it |
| `under.test.js` | Goes underground and talks to everybody |
| `share.test.js` | Makes wallpapers for all sorts of screens, and fills one |
| `server.test.js` | Sends the server everything it should and shouldn't get |
| `docs.test.js` | Checks that the links between these pages work, and that every file is in the table below |

The opening, thicket, checkout, weather and server ones run the real server code on a throwaway database.

## What's in each file

| File | What it does |
| --- | --- |
| `public/index.html` | The page and the "How it works" text |
| `public/style.css` | How the page looks around the scene |
| `public/how-many-trees.html` | The answer in a table, with no drawing needed |
| `public/live.html`, `public/live.jpg` | The address of the live stream, and the picture that shows up when somebody shares it. It sends you on to the page itself |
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
| `public/js/trains.js` | Which cities have a direct train between them. `tools/trains.js` makes this one, so don't edit it by hand |
| `public/js/rail.js` | Reading that list, and what a train puts out |
| `public/js/hours.js` | The hours and the seasons real trees keep |
| `public/js/animals.js` | The animals: what they look like, what they say, and where their story is from |
| `public/js/moves.js` | How they move: wings, legs, and what they get up to while they sit there |
| `public/js/natives.js` | Which tree is from where, and what each of them looks like |
| `public/js/state.js` | What the page is doing right now |
| `public/js/shaders.js` | The small programs that draw the sky, hills, bark, leaves and weather |
| `public/js/scene.js` | Colours, and putting the scene together |
| `public/js/store.js` | Where your thicket is kept: on the server, or in the browser if there isn't one |
| `public/js/weather.js` | What the weather's like, or a made-up one, and what that does to the scene |
| `public/js/telly.js` | Your thicket on the whole screen, with everything else hidden |
| `public/js/night.js` | The moon, and the shooting stars |
| `public/js/checkout.js` | The charity's checkout: opening it, and listening to what it says |
| `public/js/land.js` | The coastlines of the world. `tools/land.js` makes this one, so don't edit it by hand |
| `public/js/thicket.js` | Your thicket |
| `public/js/family.js` | The person getting older when you look ahead, the swing, and whoever takes over the can |
| `public/js/cards.js` | The cards for planting, your tab and logging in |
| `public/js/board.js` | Your tab as a departures board |
| `public/js/under.js` | The roots, and who lives there |
| `public/js/visitors.js` | Which animals drop in, where they sit, and the card with the arrivals |
| `public/js/junk.js` | Everything that can fall out of a tree, with its drawing and what it says |
| `public/js/shake.js` | Shaking the tree, how things fall, and the card with what you've found |
| `public/js/picker.js` | The card where you pick a city |
| `public/js/share.js` | The picture to save or send, the wallpaper, and links with a question filled in |
| `public/js/pass.js` | The boarding pass for your tree |
| `public/js/route.js` | How far along your flight the trees have got, and the map of it |
| `public/js/guess.js` | Guessing the year before you get to see it |
| `public/js/stream.js` | The slowest live stream in the world |
| `public/js/opening.js` | How the page comes in, and how one view fades into the other |
| `public/js/app.js` | The pencil, the buttons, the tag and the words |
| `server/worker.mjs` | The server, which looks after thickets and finds out what the weather's like |
| `server/migrations/` | The tables in its database |
| `cloudflare.config.ts`, `vite.config.mjs` | How Cloudflare should run it |
| `tools/cities.js` | Makes `public/js/cities.js`. How to run it is at the top of the file |
| `tools/trains.js` | Makes `public/js/trains.js` out of the railways' timetables. How to run it is at the top of the file |
| `tools/jets.js` | Adds up the flights for `public/js/jets.js`. How to run it is at the top of the file |
| `tools/hours.js` | Works out the typical days in `public/js/hours.js`. How to run it is at the top of the file |
| `tools/zones.js` | Makes `public/js/zones.js`. How to run it is at the top of the file |
| `tools/land.js` | Makes `public/js/land.js`. How to run it is at the top of the file |
| `tools/link.js` | Takes the pictures for shared links |
| `tools/icons.js` | Makes `public/favicon.ico` out of `public/icon.svg`, and `public/icon.png` out of `tools/home-screen.svg` |
