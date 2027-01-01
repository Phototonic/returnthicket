'use strict';

// The charity's checkout. It opens in a window of its own, and from there it can tell this page what's in the
// basket and when that has been paid for. The shop runs on Shopify, and this is the standard it goes by:
// https://ucp.dev/2026-08-25/specification/shopping/checkout/embedded/
// It's no proof. Anyone who knows their way around a browser could fake it, but they'd only be fooling their
// own thicket.

const STANDARD = '2026-08-25'; // its version

// The number of the charity's one-dollar tree. If this ever stops working, look for a new one in
// https://onetreeplanted.org/products/one-dollar.json.
const ONE_TREE = '31367539621950';

// Goes straight to the checkout with that many of them. Adding &storefront=true would stop at the basket
// first, but its shop swaps that page for its homepage. "ref" tells the charity which site the order came from,
// and nothing about who it's from: https://shopify.dev/docs/apps/build/checkout/create-cart-permalinks
const plantLink = (count) => `https://onetreeplanted.org/cart/${ONE_TREE}:${count}?ref=returnthicket`;

// Where it may speak from: the shop, which has two addresses, and Shopify's own pages, because that's where
// people pay with Shop Pay.
const SHOP =
  /^https:\/\/(onetreeplanted\.org|onetreeplanted-2\.myshopify\.com|([a-z0-9-]+\.)*shop\.(app|com))$/;

// The window, how many trees it was opened for, who wants to know, since when, whether it has said anything
// yet, and whether it has been paid.
let checkout = null;

// Opens it, and gives back whether that worked. Browsers only allow it straight from a click. "hear" is told
// how many trees there are in the basket, what it all comes to in cents if those are US ones, and whether
// that has been paid. Or null, if it can't say anything after all.
function openCheckout(count, hear) {
  if (!SERVER) return false; // it couldn't answer a page from a folder
  const width = Math.min(520, outerWidth * 0.9);
  const height = Math.min(820, outerHeight * 0.9);
  // on the right, so that the card stays in view. Phones make it a tab, whatever this says
  const place = { width, height, left: screenX + outerWidth - width - 16, top: screenY + 60 };
  const how = Object.entries(place).map(([what, pixels]) => `${what}=${Math.round(pixels)}`);
  const link = `${plantLink(count)}&ec_version=${STANDARD}`; // that's what gets it to talk
  const opened = window.open(link, 'checkout', `popup,${how}`);
  if (!opened) return false;
  opened.focus(); // it can be one from before that's behind everything else
  checkout = { window: opened, count, hear, since: Date.now(), isTalking: false, isPaid: false };
  return true;
}

const isCheckoutGone = () => !checkout || checkout.window.closed;

// Whether there's nothing left to wait for. In the first 20 seconds it may just be slow, and nobody can have
// paid by then.
const isCheckoutSilent = () =>
  isCheckoutGone() || (!checkout.isTalking && Date.now() - checkout.since > 20000);

// The message can also say who's buying. That's none of this page's business, so it doesn't look.
function readBasket({ line_items: lines, totals, currency, status }) {
  const isTree = ({ item }) => `${item.id}`.includes(ONE_TREE);
  const trees = lines.filter(isTree).reduce((sum, { quantity }) => sum + quantity, 0);
  const { amount } = totals.find(({ type }) => type == 'total');
  return { trees, cents: currency == 'USD' ? amount : null, isPaid: status == 'completed' };
}

addEventListener('message', ({ source, origin, data }) => {
  if (!SHOP.test(origin) || data?.jsonrpc != '2.0') return;
  const { id, method, params } = data;

  // It starts by asking whether anybody's there, and only waits ten seconds for the answer. The page that says
  // thank you may ask again. So this goes on for as long as that window is open, even once it's been paid or
  // if this page has been loaded again since. Whatever else it asks for, it has to do itself.
  if (method && id !== undefined) {
    const yes = { result: { ucp: { version: STANDARD, status: 'success' } } };
    const no = { error: { code: -32601, message: 'Method not found.' } };
    source?.postMessage({ jsonrpc: '2.0', id, ...(method == 'ec.ready' ? yes : no) }, origin);
    return;
  }
  if (!checkout || source != checkout.window || checkout.isPaid) return;

  // Sometimes it can't be used like this. Then it gets the ordinary link, and the page has to ask.
  const { hear, count } = checkout;
  if (method == 'ec.error') {
    checkout.isTalking = false;
    source.location = plantLink(count);
    hear(null);
    return;
  }

  let news;
  try {
    news = readBasket(params.checkout);
  } catch {
    return; // it isn't about the basket
  }
  if (!Number.isInteger(news.trees) || news.trees < 1) return;
  if (method == 'ec.complete') news.isPaid = true;
  Object.assign(checkout, { isTalking: true, isPaid: news.isPaid });
  hear(news);
});
