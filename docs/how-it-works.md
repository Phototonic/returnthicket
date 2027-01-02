# How it works

The long version, for whoever wants to check the sums or is simply that curious. Where every figure comes from is in [sources.md](sources.md).

- [From a doodle to a year](#from-a-doodle-to-a-year)
- [Planting real ones](#planting-real-ones)
- [Your thicket](#your-thicket): [how far they’ve got](#how-far-theyve-got), [real hours](#real-hours), [arrivals](#arrivals), [looking ahead](#looking-ahead), [on your wall](#on-your-wall) and [what it keeps](#what-it-keeps)
- [Day, night and the seasons](#day-night-and-the-seasons): [the moon and the shooting stars](#the-moon-and-the-shooting-stars)
- [The weather](#the-weather)
- [Native trees](#native-trees)
- [Links that ask a question](#links-that-ask-a-question)
- [What it can't tell you](#what-it-cant-tell-you)

## From a doodle to a year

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

### Or take the train

If a direct train goes the whole way, the page says how long that takes and when your tree would be done with it instead. It knows about 2,900 pairs of cities. Most come from the railways' own timetables, and the rest from [a list of well-known trains](https://worldtrainmap.com/dataset/) all over the world. [`tools/trains.js`](../tools/trains.js) puts them together.

- **Direct means you can stay in your seat.** It takes the quickest train that goes at least once a week. If you'd have to change, the page keeps quiet, even if that would be easy.
- **The CO₂ is an average**, and how long the tracks are is an estimate. Most trains get the UK's rate for 2026, 31 grams per km for each passenger. That one is for all British trains together, and some of those still burn diesel.
- **America has its own rates**: 14 grams between Boston and Washington, where the trains are electric, and 93 everywhere else. That's hardly better than flying, so there the page keeps quiet, as it does wherever a train saves less than a quarter.
- **In Australia it's 45 grams, if the train is full.** Nobody publishes how full they really are, so the page says so.
- **It can be out of date.** Most timetables are from 2026, and those for France and Austria are older. Look it up before you go.
- **Some places hardly have any**, because there was no timetable that anybody may use. India is the biggest gap.

Your flight doesn't go anywhere for this. The whole list comes with the page.

### A tree works late

A tree does most of its work late. Half grown, it has soaked up only 18% of its CO₂. So planting ten trees doesn't get you there ten times sooner: a London to New York return takes a round, 16 m tall tree 39 years by itself, ten of them 15 years, and a hundred of them 6.

Every one of those comes with a give or take of a third, because no two trees grow alike. Two sets of real measurements come out near that:

- **7,796 broadleaf street trees** in 17 US cities, aged 10 to 60. Two in three are as thick as a typical one that's between 31% younger and 43% older.
- **Forests growing back by themselves**, from 158 studies around the world. Two in three hold between half and two and a half times as much carbon as a typical one of the same age in the same sort of climate. At the pace trees put it on here, that's 30% fewer or 35% more years.

So the page works the year out again with trees that take a third longer and trees that take a third less, and halves the difference.

### Guess first

There's a slider for it while you draw. Leave it alone and you won't hear about it again. If you do guess, the page says how far out you were. Anything within the give or take counts as right, because the page could be that far out itself.

## The slowest live stream

[returnthicket.com/live](https://returnthicket.com/live) is one oak, planted on 2 January 2027 at noon, paying off one flight from London to New York and back. That's 770 kg of CO₂, and it should be done in 2065.

- **It's the same for everybody.** Nothing is stored anywhere and no server keeps it going. Every browser works out the same tree from the same date.
- **It stands in Greenwich.** So it gets dark when it does there, and the seasons are the English ones. The weather is made up, a new kind every three hours, but everybody gets the same.
- **It keeps real hours.** That works the way it does [in your thicket](#real-hours). It does next to nothing in winter, which is when it was planted. The timing could have been better.
- **It can't die.** In your thicket a tree only counts for 56% of one, because many real ones don't make it. This one is a drawing with a job to do, so it counts in full.

Somebody else is doing this with a real tree. [Tree-001](https://sunjoolee.cargo.site/Tree-001-detail) is an art project by Sunjoo Lee, Timm Donke and Seokyung Kim, who want to stream a living oak for as long as it lives. That could be 600 years.

## Planting real ones

The tag opens [One Tree Planted](https://onetreeplanted.org/)'s own checkout with that many trees in it, at a dollar each. The link ends in `ref=returnthicket`, so the charity can tell which site an order came from. This page never touches the money and isn't connected to the charity.

The checkout runs on Shopify, and opens in a window of its own. From there it tells this page what's in the basket and when it's been paid for, by [an open standard](https://ucp.dev/2026-08-25/specification/shopping/checkout/embedded/) that needs no key, no account and none of Shopify's code. Paid trees turn up in your thicket by themselves. If you're not logged in, it asks for your email first.

- **It only looks at the number of trees, the total and whether it's paid.** The message can say who's buying as well, and the page leaves that alone.
- **If nothing comes, it asks.** Some browsers don't allow windows, and somebody might close it too soon. Then the page wants to know if you planted them, and your word will do. If your phone has dropped the page in the meantime, it still remembers for a week.
- **It isn't proof.** Anyone who knows their way around a browser could fake that message, but they'd only be fooling their own thicket, and the count of paid trees on the server.

The charity has four stars out of four from [Charity Navigator](https://www.charitynavigator.org/ein/464664562) and [checks on each project for three years](https://onetreeplanted.org/pages/faq), but doesn't publish how many of its trees survive. That's why the card says "plant 10 trees" and never says that the flight is cancelled out. Across [176 planted sites in tropical Asia](https://pmc.ncbi.nlm.nih.gov/articles/PMC9661948), 18% of the young trees were dead after a year and 44% after five.

The drawing page is about your drawing, so every tree lives there. The card with the price counts the dead ones too. Before anyone pays, it says how many trees the flight really takes.

## Your thicket

![Maples in autumn colours on a hill, with smaller ones on the hills behind, a person with a watering can, and a sign that says “Barkley, 7 of 15 trees”. Below it: “710 kg of 3.7 tonnes soaked up. Back over Canada. Paid off in 2057, give or take 10 years.”](thicket.jpg)

Once you've planted some, the tag takes you to your own hill, where the trees you drew grow as fast as real ones would. The CO₂ goes up while you watch, unless it's night or winter, and a slider looks ahead.

- **Your flights go on a tab.** The page says which year the trees will have paid it off, or how many trees you're short. A flag on the slider marks the year, and there's [a map](#how-far-theyve-got) of how far they've got.
- **You can plant more**, and it says how much sooner that pays off the tab.
- **You can look after them.** Trees can have a name, and you can water them once a day. That does nothing for the CO₂, but you do get flowers. Nothing dies if you forget.
- **Animals drop in**, because for the first few years there isn't much else to look at.

It's an estimate. The charity can't say which trees are yours, so these are the ones you drew. They go in a year old and grow at the same pace as on the drawing page. Each one counts for 56% of a tree from the first day, because 44% didn't make it through their first five years at the sites above.

### How far they've got

<img src="map.jpg" width="420" alt="A card that says “Back over the Atlantic. London to New York and back.” On a map, an orange line goes from London to New York and part of the way back, where a leaf is flying. Below it: 7,500 km of 11,100 flown, 96 m an hour, landing in 2051. “Faster than a red crab, and it isn’t even going sideways.”">

Say your flight put out 770 kg of CO₂, and the trees have soaked up 77 kg. Then they've paid for a tenth of the way, so that's where they are. The page says what's down there, and if you tap it you get a map, like the screen in the seat in front of you.

- **Flights take turns**, oldest first. Whatever is left over goes to the next one.
- **The first few km are slow.** A tree that has just been planted needs weeks to get to the runway, so the map starts at the airport. The plane does leave in the right direction, and the runway has the right number for it. It just isn't the real airport.
- **Ground speed** is the average over a year, or it would be parked every night. **Altitude** is the top of the tree in the middle.
- **What it's called down there** is the nearest big city, or else the country or the sea. Near a border it can be the wrong side of it.
- **If you don't have enough trees**, it says where they give up.
- **The trail in the sky** is the part that isn't paid for yet.

The line is the shortest way from one airport to the other. Real flights go around storms, mountains and wars.

### The departures board

![A departures board. Lisbon and New York are paid off, Auckland is near London and will be paid back in 2039, and San Francisco is delayed until 2042. Every flight has a button to remove it, and below it there's a place to add one](board.jpg)

Everything on your tab, in the order it gets paid back, with the year that happens. It's also where you add flights and take them off. What you take off waits under Account for 30 days, in case you did go.

- **"Delayed"** means that it's waiting for the ones before it. Nobody has announced why.
- **"Somewhere"** is a flight from before January 2027, when where you went stayed in the browser you added it in. Open the board there and press "Show it everywhere".
- **A row of dashes** means that you don't have enough trees for that one.

### Underground

![The same trees with their roots. Around them are a worm, a mole with glasses, a cicada, a phone, a bone and a suitcase. “617 kg of it is down here”](under.jpg)

Tap the worm in the soil, or pull the soil up. About a fifth of what a tree soaks up goes into its roots. That's in the sums already, so nothing gets added down there.

The roots grow by the same rules as the branches, and they're as thick where they start as the trunk they hold up. Exactly where they run is made up. Most real ones do stay near the surface. So is the web of fungi between them, although real roots have one too. What that passes on from tree to tree is [still being argued about](https://doi.org/10.1038/s41559-023-01986-1), so here it's only little lights.

### Real hours

Trees only work in daylight and with leaves on, so these do too. The total climbs by day, loses about a third of that again on a summer's night, and hardly moves in winter. It goes by the clock and the season where you are. In the southern half of the world everything is six months later, and in the tropics there's no winter.

- **By day** they follow [a tower in Harvard Forest](https://harvardforest1.fas.harvard.edu/exist/apps/datasets/showData.html?id=hf004), an oak and maple wood in Massachusetts. It has kept track of what the leaves take in, hour by hour, since 1991. [`tools/hours.js`](../tools/hours.js) turns that into a typical day for each month. June, July and August do two thirds of the year's work.
- **Day and night** they breathe some of it back out: 54%, the average of [over 200 studies](https://doi.org/10.1093/treephys/tpz034). The tower can't tell the breath of a tree from that of the soil, so that part is worked out, and spread evenly over each month.
- **A whole year still adds up to a whole year**, so none of this moves the date it's all paid off.

Tapping the sun changes the season on your screen, not theirs.

### Arrivals

![A small cherry tree in bloom on a hill. A pigeon stands on the person’s head, a jay is landing on the sign next to a snail, and a swift flies past with a dotted line behind it. Next to a bowl of seeds, a bar-tailed godwit is thinking: “Alaska to Tasmania. Eleven days, no stops. How was your legroom?”](visitors.jpg)

There are 25 animals to meet, and they all get about without burning any fuel. Now and then a new one joins them, and the latest is the red crab. They sit around, and if you tap them they tell you what they think.

- **They take their time.** The first one finds a new thicket in three minutes. The second takes about seven hours, the tenth a day and the last one two, so meeting everybody takes a month or two. The line under the title opens a list of who has been. The others are only an outline and a hint.
- **You choose what to put out for them**: seeds, fruit, water or nothing. That decides who comes next, but not how soon. Flowers, the dark and how long you've been away matter too.
- **They move like themselves.** Birds flap, glide, brake and fold their wings away, and the hummingbird's are a blur. The cat walks in on four legs, the crab comes in sideways on eight, and the penguin does part of it on its belly. While they're here they blink, peck and preen, and now and then one goes off for a bit so that somebody else gets a turn. If your device asks for less motion, they just sit there.
- **One tree is enough to meet them all.** More trees only means more of them at once, from two with a single tree to six with 25, or four on a phone. Some of them do have opinions about how many trees you have.
- **They notice the weather.** When it's raining, snowing, hot or windy, one of them brings it up, and the others have a view on it too. The person with the can wonders whether the trees really need watering. It changes nothing else.
- **Ignoring them costs nothing.** There are no points or streaks, nobody leaves the list, and three of them only dare to come when you've been away for five days.

The visits are made up. How the animals get about isn't, and every story links to where it's from. The cat is a joke.

### Shaking the tree

Tap your tree, or grab it and wag it, and something falls out. A twig, usually. There are 146 things up there and no explanation for most of them.

- **It works with a seedling as well.** That a piano fits in there is between you and the seedling.
- **Some things wait for the right moment**: night, rain, autumn, or trees that are a good deal older than yours are now. Sliding ahead counts.
- **What falls first depends on the tree.** An oak drops acorns and a gum tree drops gumnuts.
- **Lost property**, under the title, has everything you've found. It's the same list on all your devices.

The trees don't mind, and it makes no difference to the sums. If your device asks for less motion, things just lie there.

### Looking ahead

A tree takes longer to grow up than most of us have been around for, so things happen to the person with the can as well if you slide far enough. It's nicer to find out for yourself, but here's what:

- **They get older.** The hair goes grey from about 12 years after the first tree went in, and there's a walking stick by 30.
- **A swing turns up** when a tree is about 16, with a child on it a little later. It needs a branch on the right that's thick enough, because the sign is on the left. Not every drawing has one, and palms never do. Then the child just stands next to them.
- **Somebody takes over.** That child grows up, and has the can at around 40.

It goes by real years, so if this page is still here in 2057 you won't need the slider. None of it touches the sums.

**The people are too big.** The taller a tree gets, the further back you stand, and at the right size you'd hardly see them. So they stop shrinking at some point. On a big screen they never get that far, but on a phone held sideways a full-grown tree looks about a third as tall next to them as it is. The sums only go by what you drew.

### On your wall

The share button in your thicket makes a picture of it that's exactly the shape of your screen, for a wallpaper. On a phone the trees stay low, so the clock has the sky to itself. The sign is only on it if your trees have a name. Slide ahead first and you get them the way they'll be in 30 years.

"Fill the whole screen" hides the words and the buttons and keeps the screen awake, for a telly or a computer you're not using. A tap or any of Escape, Enter and the back button brings them back. iPhones don't let a page have the whole screen, so there it only fills the browser.

### What it keeps

You log in by typing an email. There's no password and nothing gets sent, so **anyone who knows the address can open that thicket**. That's why the server keeps as little as it can:

- A scrambled version of the email. It can't be turned back into the address, and without the server's secret key nobody can even check a guess.
- Your drawings, how many trees there are, how many of those the charity's checkout says are paid for, what they're called, and when they were planted and watered.
- Which animals have dropped in and when they first came, what's on the menu for them, and the last day you looked in.
- What has fallen out of your tree, and when each thing first did.
- What's on your tab: which flight, one way or return, which seat and how heavy, or that it was driving or a year of living. Not when you flew. The page doesn't ask. Flights you added before January 2027 only have how heavy they are, unless you press "Show it everywhere".

Anything you take out can be put back for 30 days. After that it's deleted. One button takes out the lot, and forgets the animals and the lost property straight away.

All of it is stored in the EU, and the server runs there too. Cloudflare is an American company though, so that doesn't put it entirely out of reach of American law. The better protection is how little there is.

The server doesn't listen to other websites. From one address it takes about 60 requests a minute, and about 12 lots of trees. Cloudflare only counts that roughly, so on the real site there's a stricter rule in front of it: whoever asks more than 20 times in 10 seconds has to wait for 10 seconds.

## Day, night and the seasons

It gets dark at sunset and light again at sunrise, on your thicket and on the page where you draw. It doesn't matter whether your device is in dark mode.

Both start out in the season you're really having. In December that's winter in New York and summer in Auckland, and in the tropics it's summer all year. Tapping the sun changes it, but only for looks.

The page never asks where you are. It takes the time zone your clock is set to, and goes by the middle of where the people in it live. With the date, that gives the height of the sun. The sums themselves are good to about three minutes. The middle of a time zone is a rougher guess: for three in four people who live in one of the page's cities it's within half an hour, even on the worst day of the year. In the far west of China, which keeps Beijing's time, it's three hours.

### The moon and the shooting stars

- **The moon is as full as the real one.** The page works that out from the date, and it's never more than half a percent out. In the north a growing moon is lit on the right, in the south on the left, and near the equator it lies on its back. It does stay in the same spot all night, because that's also the button for the seasons. The real one may not be up at all.
- **Shooting stars fall when the real ones do.** There are nine showers a year that you can rely on, such as the Perseids in August and the Geminids in December. The page knows how busy each of them is on the night and how high they are in your sky, so the Perseids are a lot better in Norway than in New Zealand.
- **They're as rare as the real ones, too.** At the very best there's one every half a minute. On most nights there are none. That's for a properly dark place, so you'd see fewer from a city.
- **They don't come through clouds**, and if you've told your computer that you'd like less movement they don't come at all.
- **In your thicket** one of the animals tells you to look up.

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

![Eight trees: a river red gum, a sugar maple in autumn, a mountain cherry in bloom, a red-flowering pōhutukawa, a baobab, a Norway spruce in the snow, a coconut palm and a cedar of Lebanon](natives.jpg)

You draw the shape, and a well-known native tree of your part of the world lends it the leaves, the bark, the flowers and the autumn. In Australia that's a river red gum, in Canada a sugar maple and in Samoa a coconut palm. There are 167 of them, for 255 places.

- **It goes by your clock**, like the sunset. Some countries have more than one, for parts where the usual one doesn't grow: Vancouver gets a bigleaf maple, and Honolulu an ʻōhiʻa lehua.
- **It's only for looks.** The same drawing gives the same answer everywhere, because the sums are made for trees with broad leaves. A real palm or pine would come out differently. Only the tree that the page opens with has a shape of its own in every place, so the first answer is anything from 39 to 47 years.
- **It's not the national tree.** Not every country has one.
- **They really do grow wild there**, according to [Kew Gardens' list of every plant on Earth](https://powo.science.kew.org/), with two exceptions. Kew counts the kapok in West Africa as brought in, but [its genes](https://doi.org/10.1111/j.1365-294X.2007.03341.x) say it crossed the ocean by itself, long before there were ships. And the toromiro of Easter Island only lives on in gardens.

To see the tree from somewhere else, put its two-letter code at the end of the address: `?tree=JP`. The parts have a few letters more, such as `?tree=US-HI`. They're all in [`public/js/natives.js`](../public/js/natives.js), and `?tree=none` is a tree from nowhere in particular. That's what you get in Antarctica, too.

## Links that ask a question

The share button gives your tree a boarding pass, to save or send. It departs now and arrives in the year it's all paid off. If it can't get that far, it says where it comes down. The scene on it is yours as it looks at that moment, with the season, the weather and the time of day. The barcode is made of tree trunks, and it doesn't scan.

![A boarding pass for an English oak, with a picture of it in autumn. Departs: now, London to New York and back. Arrives: 2066, give or take 13 years. Seat: 1A, outdoors. Baggage: 770 kg of CO₂. Please remain seated.](pass.jpg)

If you'd rather have only the tree, there's a button for that. Under it is a link that asks the next person the same question:

| Link ends in | Question |
| --- | --- |
| `?from=LHR&to=JFK&seat=business` | London to New York and back, in business class |
| `?from=LHR&to=JFK&way=one` | London to New York, and that's it |
| `?drive=10000` | 10,000 km of driving |
| `?live=France` | A year of living in France |
| `?jets=Taylor+Swift` | A year of Taylor Swift's jets |

There's also a page without a scene, `how-many-trees`, for whoever would rather have a table. Search engines would, because they can't draw.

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
