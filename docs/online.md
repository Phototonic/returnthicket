# Putting it online

It's online at [returnthicket.com](https://returnthicket.com). It's made for [Cloudflare's free plan](https://developers.cloudflare.com/workers/platform/limits/), which hands out the page for nothing and allows 100,000 requests a day to the server.

## One of your own

You need a Cloudflare account, a domain in it, and [Node](https://nodejs.org) 22.13 or newer.

1. `npm install`, and then `npx cf auth login`
2. `npx cf d1 create --name return-thicket --jurisdiction eu` makes the database and shows its ID. It's locked to the EU, which can only be done now and not later.
3. `npx cf d1 migrations apply <that ID> --dir server/migrations` makes the tables.
4. Make a file outside this folder with one line in it: `EMAIL_KEY=` and then a long random password with only letters and numbers. Emails get scrambled with it, so keep it safe and never change it. With another key, nobody can find their trees anymore.
5. Put your own domain under `domains` in [`cloudflare.config.ts`](../cloudflare.config.ts). Then `npx cf deploy --secrets-file <that file>` puts it online.

The rest is in Cloudflare's dashboard:

6. Turn on [Always Use HTTPS](https://developers.cloudflare.com/ssl/edge-certificates/additional-options/always-use-https/). Without it, whoever ends up on the `http` address can't share a picture.
7. To make `www` work too, add a proxied `AAAA` record for it that points to `100::`, and [a rule](https://developers.cloudflare.com/rules/url-forwarding/examples/redirect-www-to-root/) that sends everybody to the address without it.
8. Add a [rate limiting rule](https://developers.cloudflare.com/waf/rate-limiting-rules/create-zone-dashboard/) for every path that starts with `/api/`: after 20 requests in 10 seconds from one IP, block for 10 seconds. Have it answer with status 429 and the JSON `{"error":"Easy there. Try again in a minute."}`, because that's what the page can read.
9. Turn off [Web Analytics](https://developers.cloudflare.com/speed/observatory/rum-beacon/) for the domain. Cloudflare slips its own measuring script into the page otherwise.
10. Google finds the page by itself. It's quicker if you hand in `sitemap.xml` at [Search Console](https://search.google.com/search-console).

Some lines need the full address, so they only work at returnthicket.com. They're at the top of `public/index.html` and `public/how-many-trees.html`, in `public/robots.txt` and `public/sitemap.xml`, and `SITE` in `public/js/share.js`. If it moves in somewhere else, change them all.

## Putting a change online

If there's a new file in `server/migrations/`, do step 3 again first. Then `npx cf deploy` does it, every time. On a new computer, do step 1 first. The database and its key stay as they are.

The first time you do that for returnthicket.com itself, it warns you that the site was last updated "via the script API". That's how it got there, so say yes.
