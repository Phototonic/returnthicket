'use strict';

// Stands in for the charity's checkout, so that the tests never go anywhere near the real one. It talks the way
// a checkout on Shopify does, see public/js/checkout.js.

// Runs in the window. The tests use what it puts there to change the basket and to pay.
function standIn() {
  const { hostname, pathname, search } = location;
  const ask = new URLSearchParams(search);
  let trees = Number(ask.get('trees') ?? pathname.split(':')[1]);
  window.say = (message) => opener.postMessage({ jsonrpc: '2.0', ...message }, '*');
  window.basket = (more) => ({
    checkout: {
      id: 'made up',
      status: 'incomplete',
      currency: 'USD',
      line_items: [
        {
          id: 'gid://shopify/CartLine/made-up',
          item: { id: 'gid://shopify/ProductVariant/31367539621950', title: 'Plant a Tree', price: 100 },
          quantity: trees,
          totals: [{ type: 'total', amount: 100 * trees }],
        },
      ],
      totals: [
        { type: 'subtotal', amount: 100 * trees },
        { type: 'total', amount: 100 * trees },
      ],
      buyer: { first_name: 'Secret', last_name: 'Buyer', email: 'secret-buyer@example.com' },
      ...more,
    },
  });
  window.change = (number) => {
    trees = number;
    say({ method: 'ec.line_items.change', params: basket() });
  };
  window.pay = () =>
    say({ method: 'ec.complete', params: basket({ status: 'completed', order: { id: 'made up' } }) });
  // asks the page for something, and gives back the answer. Or nothing, if there isn't one
  window.askFor = (method, params = {}) =>
    new Promise((resolve) => {
      const id = `${method} ${Math.random()}`;
      addEventListener('message', ({ data }) => data.id == id && resolve(data));
      say({ id, method, params });
      setTimeout(resolve, 1000);
    });

  // It only talks if that's been asked for, and if somebody answers.
  if (hostname != 'onetreeplanted.org' || !ask.has('ec_version')) return;
  addEventListener('message', ({ source, data }) => {
    if (source != opener || data.id != 'ready' || data.result?.ucp?.status != 'success') return;
    window.version = data.result.ucp.version;
    say({ method: 'ec.start', params: basket() });
  });
  say({ id: 'ready', method: 'ec.ready', params: { delegate: [] } });
}

// where people pay, and a website that's got nothing to do with it
const PLACES =
  /^https:\/\/(onetreeplanted\.org|onetreeplanted-2\.myshopify\.com|shop\.app|elsewhere\.example)\//;

async function standInForTheShop(context, headers = {}) {
  await context.route(PLACES, (route) =>
    route.fulfill({
      contentType: 'text/html',
      headers,
      body: `<!doctype html><title>Not the real checkout</title><script>(${standIn})()</script>`,
    }),
  );
}

module.exports = { standInForTheShop };
