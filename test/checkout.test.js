'use strict';

// Pays for trees, at the stand-in for the charity's checkout in shop.js.

const { after, before, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { AT_ONCE, open, setSlider, step } = require('./browser.js');
const { serve } = require('./local.js');
const { standInForTheShop } = require('./shop.js');
const { DAY, arrive, clock, say } = require('./visit.js');

let server;
before(async () => (server = await serve()));
after(() => server?.close());

const start = (options) => open({ where: server.address, ...options });

// what the open card says
const card = (page) =>
  page.evaluate(() => {
    const texts = (what) =>
      [...document.querySelectorAll(`dialog[open] :is(${what})`)]
        .filter((one) => one.checkVisibility())
        .map((one) => one.textContent.trim())
        .filter(Boolean);
    const [title] = texts('h2');
    return title && { title, words: texts('p').join(' | '), buttons: texts('button, a') };
  });
const titled = (page, title) =>
  page.waitForFunction((title) => order.open && $('order-title').textContent == title, title, {
    polling: 50,
  });
const trees = (page) => page.evaluate(() => thicket.groves.map(({ trees }) => trees));
// how many trees of each lot the server has as paid for. The page never gets to see that
const paidFor = (page) =>
  page
    .evaluate(() => thicket.groves.map(({ id }) => id))
    .then((ids) =>
      ids.map((id) => server.env.DB.db.prepare('SELECT paid FROM groves WHERE id = ?').get(id).paid),
    );
// what the server has for that email
const kept = (page, email) =>
  page.evaluate(async (email) => {
    const { groves, tab } = await store.open(email);
    return [groves.map(({ trees }) => trees), tab.length];
  }, email);

// Goes from the tag to the checkout, and waits until that has said what's in the basket.
async function shop(page) {
  const [till] = await Promise.all([page.waitForEvent('popup'), page.click('#buy')]);
  await page.waitForSelector('#order[open] #price:visible');
  return till;
}
async function grown(options) {
  const page = await start(options);
  await step(page, 9);
  return page;
}
// these pages always think somebody's looking, so they have to be told when somebody looks again
const lookAgain = (page) => page.evaluate(() => dispatchEvent(new Event('focus')));
// whether anything on that website has loaded doesn't matter
const arriveAt = (tab, address) => tab.waitForURL(address, { waitUntil: 'commit' });
// follows a link there. An address that's typed in would cut the window off from the page
async function goTo(till, address) {
  await till.evaluate((address) => void (location = address), address);
  await till.waitForURL(address);
}

describe('the charity’s checkout', { concurrency: AT_ONCE }, () => {
  it('plants what you’ve paid for, without asking whether you did', async () => {
    const page = await grown();
    const sent = [];
    page.on('request', (request) => sent.push(request.postData()));
    await page.click('#tag');
    const till = await shop(page);
    assert.equal(
      till.url(),
      'https://onetreeplanted.org/cart/31367539621950:1?ref=returnthicket&ec_version=2026-08-25',
    );
    assert.equal(await till.evaluate(() => version), '2026-08-25', 'the page has answered');
    assert.deepEqual(await card(page), {
      title: 'At the checkout',
      words:
        'US$1 | One tree is in your basket over there. Once you’ve paid, it turns up here by itself. | I’ve paid already',
      buttons: ['Back to the checkout', 'I’ve paid already'],
    });

    // what counts is what's in the basket in the end
    await till.evaluate(() => change(3));
    await say(
      page,
      'Three trees are in your basket over there. Once you’ve paid, they turn up here by themselves.',
    );
    assert.equal(await page.textContent('#price'), 'US$3');
    await till.evaluate(() => pay());
    await titled(page, 'They’re planted');
    const paid = await card(page);
    assert.match(
      paid.words,
      /^The charity says you’ve paid for three trees\. Now for the slow bit\. \| Your email, so/,
    );
    assert.deepEqual(paid.buttons, ['Watch them grow', 'No thanks']);
    assert.ok(!(await page.isVisible('#number')));

    await page.fill('#new-email', 'one@example.com');
    await page.click('#watch');
    await arrive(page);
    await step(page, 9);
    assert.deepEqual(await trees(page), [3]);
    assert.deepEqual(await kept(page, 'one@example.com'), [[3], 1], 'with the flight on the tab');

    // the message said who was paying, and that's nobody's business
    const memory = await page.evaluate(() =>
      JSON.stringify([localStorage, { ...checkout, window: null }, basket, thicket.groves]),
    );
    assert.doesNotMatch(memory + sent.join() + (await page.content()), /secret/i);

    // saying it twice doesn't plant it twice, and it doesn't come up again
    await till.evaluate(() => pay());
    await page.reload();
    await arrive(page);
    await step(page, 9);
    assert.equal(await card(page), undefined);
    assert.deepEqual(await trees(page), [3]);
    await page.done();
  });

  it('puts them straight into your thicket if you’re logged in', async () => {
    const page = await grown();
    await page.evaluate(() => logIn('two@example.com'));
    await page.click('#tag');
    const till = await shop(page);
    await till.evaluate(() => pay());
    await say(page, 'so it’s in your thicket');
    assert.deepEqual(await kept(page, 'two@example.com'), [[1], 0], 'before anything has been pressed');
    assert.deepEqual((await card(page)).buttons, ['Watch it grow']);
    await page.click('#watch');
    await arrive(page);
    await step(page, 9);
    assert.deepEqual(await kept(page, 'two@example.com'), [[1], 1], 'and now the flight is on the tab');

    // From inside the thicket there's nothing left to ask. It waits until somebody's looking, though
    await page.evaluate(() => (document.hasFocus = () => false));
    await page.click('#more');
    await page.fill('#how-many', '12');
    await page.click('#buy'); // the window from before is still open, and it uses that one
    await say(page, '12 trees are in your basket');
    await till.evaluate(() => pay());
    await say(page, 'paid for 12 trees, so they’re in your thicket');
    assert.deepEqual(await trees(page), [1, 12]);
    await step(page, 3);
    assert.equal((await card(page)).title, 'They’re planted');
    await lookAgain(page);
    await say(page, 'That does it. Paid off in');
    assert.equal(await card(page), undefined);
    assert.equal(await page.evaluate(() => thicket.chosen), 1);
    assert.deepEqual(await kept(page, 'two@example.com'), [[1, 12], 1]);
    assert.deepEqual(await paidFor(page), [1, 12]);
    await page.done();
  });

  it('asks if the window is gone without a word', async () => {
    const page = await grown();
    await page.click('#tag');
    const till = await shop(page);
    await till.evaluate(() => change(2));
    await say(page, 'Two trees are in your basket');
    await lookAgain(page);
    await page.waitForTimeout(200);
    assert.equal((await card(page)).title, 'At the checkout', 'not while it’s open');
    await page.click('#to-checkout'); // that's still there
    assert.equal(page.context().pages().length, 2);
    await till.close();
    const [next] = await Promise.all([page.waitForEvent('popup'), page.click('#to-checkout')]);
    assert.equal(
      next.url(),
      'https://onetreeplanted.org/cart/31367539621950:2?ref=returnthicket&ec_version=2026-08-25',
    );
    await next.close();
    await lookAgain(page);
    await titled(page, 'Did you plant them?');
    assert.match(
      (await card(page)).words,
      /^The charity hasn’t told this page anything, so your word will do\./,
    );
    assert.equal(await page.inputValue('#number'), '2');
    await page.click('#not-now');
    await page.reload();
    await step(page, 9);
    assert.equal(await card(page), undefined, 'no means no');

    // or if they say so themselves
    await page.click('#tag');
    const again = await shop(page);
    await page.click('#have-paid');
    assert.equal((await card(page)).title, 'Nice. How many?');
    await page.fill('#new-email', 'three@example.com');
    await page.click('#watch');
    await arrive(page);
    assert.deepEqual(await paidFor(page), [0], 'that’s only their word so far');
    await again.evaluate(() => pay()); // it's only saying the same thing
    await step(page, 9);
    assert.equal(await card(page), undefined);
    assert.deepEqual(await kept(page, 'three@example.com'), [[1], 1]);
    assert.deepEqual(await paidFor(page), [1], 'and now it’s the charity’s too');
    await page.done();
  });

  it('asks if the other window can’t say anything', async () => {
    // one that has cut itself off from the page that opened it. That looks as if it had been closed
    const page = await grown();
    await page.context().unrouteAll();
    await standInForTheShop(page.context(), { 'Cross-Origin-Opener-Policy': 'same-origin' });
    await page.click('#tag');
    let [till] = await Promise.all([page.waitForEvent('popup'), page.click('#buy')]);
    assert.equal((await card(page)).title, 'At the checkout');
    assert.match((await card(page)).words, /^It’s the charity’s own\. Come back here once you’ve paid\./);
    await till.waitForLoadState();
    await lookAgain(page);
    await titled(page, 'Did you plant it?');
    await till.close();
    await page.done();

    // one that can't be used like this gets the ordinary link
    const other = await grown({ prepare: clock(Date.now()) });
    await other.click('#tag');
    till = await shop(other);
    await till.evaluate(() => say({ method: 'ec.error', params: { error: { messages: [] } } }));
    await till.waitForURL('https://onetreeplanted.org/cart/31367539621950:1?ref=returnthicket');
    await say(other, 'Come back here once you’ve paid');
    assert.ok(!(await other.isVisible('#price')));
    // nobody's this quick, so it waits a bit before it asks
    await lookAgain(other);
    await other.waitForTimeout(200);
    assert.equal((await card(other)).title, 'At the checkout');
    await other.evaluate(() => later(30000));
    await lookAgain(other);
    await titled(other, 'Did you plant it?');
    await other.done();
  });

  it('is an ordinary link where windows aren’t allowed', async () => {
    const page = await grown({ prepare: () => (window.open = () => null) });
    await setSlider(page, 6);
    await page.click('#tag');
    const [till] = await Promise.all([page.context().waitForEvent('page'), page.click('#buy')]);
    await arriveAt(till, 'https://onetreeplanted.org/cart/31367539621950:10?ref=returnthicket');
    assert.equal(await till.evaluate(() => opener), null);
    assert.equal((await card(page)).title, 'Did you plant them?');
    await page.done();
  });

  it('lets you open that link your own way', async () => {
    const page = await grown({ prepare: () => (window.open = () => (window.meddled = true)) });
    await page.click('#tag');
    assert.equal(
      await page.getAttribute('#buy', 'href'),
      'https://onetreeplanted.org/cart/31367539621950:1?ref=returnthicket',
    );
    // From here on it's between you and your browser. Some versions of Chromium give up on such a tab, or keep
    // it away from the stand-in, but only in tests, so this doesn't look at what's in it.
    const click = page.click('#buy', { modifiers: ['ControlOrMeta'] });
    await Promise.all([page.context().waitForEvent('page'), click]);
    assert.equal(await page.evaluate(() => window.meddled), undefined);
    assert.equal((await card(page)).title, 'Did you plant it?');
    await page.done();
  });

  it('doesn’t lose what you’ve paid for', async () => {
    const page = await grown({ prepare: clock(Date.now()) });
    await page.click('#tag');
    const till = await shop(page);
    // even if you'd moved on by then
    await page.keyboard.press('Escape');
    await page.click('#why');
    await till.evaluate(() => (change(2), pay()));
    await titled(page, 'They’re planted');
    await till.close();

    // closing the card isn't an answer
    await page.keyboard.press('Escape');
    const address = new URL(page.url());
    address.searchParams.set('later', 30 * DAY);
    await page.goto(address.href);
    assert.equal((await card(page)).title, 'They’re planted', 'a month later');
    await page.keyboard.press('Escape');
    await step(page, 9);
    await page.click('#tag');
    assert.match(
      (await card(page)).words,
      /^The charity says you’ve paid for two trees\./,
      'before planting more',
    );
    await page.keyboard.press('Escape');

    // it goes along with whoever logs in
    await page.click('#mine');
    await page.fill('#email', 'four@example.com');
    await page.click('#enter');
    await say(page, 'no trees under that email');
    await page.click('#add-some');
    assert.equal((await card(page)).title, 'They’re planted');
    assert.equal(await page.inputValue('#new-email'), 'four@example.com');
    await page.click('#watch');
    await arrive(page);
    assert.deepEqual(await trees(page), [2]);
    await page.done();

    // "no thanks" is
    const other = await grown();
    await other.click('#tag');
    await (await shop(other)).evaluate(() => pay());
    await titled(other, 'It’s planted');
    await other.click('#not-now');
    await other.click('#tag');
    assert.equal((await card(other)).title, 'Plant a tree for real');
    await other.done();
  });

  it('keeps it when it can’t get through, and tries again', async () => {
    const page = await grown();
    await page.evaluate(() => logIn('five@example.com'));
    await page.route('**/api/plant', (route) => route.abort());
    await page.click('#tag');
    await (await shop(page)).evaluate(() => pay());
    await say(page, 'That didn’t get through');
    assert.ok(!(await card(page)).words.includes('in your thicket'), 'it isn’t yet');
    await page.unroute('**/api/plant');
    await page.reload();
    await say(page, 'so it’s in your thicket');
    assert.deepEqual(await kept(page, 'five@example.com'), [[1], 0]);
    await page.done();
  });

  it('plants them when you log in later', async () => {
    const page = await grown();
    await page.evaluate(() => store.plant('six@example.com', newId(), { strokes: DOODLES[0], floor: 0 }, 4));
    await page.click('#tag');
    await (await shop(page)).evaluate(() => pay());
    await titled(page, 'It’s planted');
    await page.keyboard.press('Escape');
    await page.click('#mine');
    await page.fill('#email', 'six@example.com');
    await page.click('#enter');
    await arrive(page);
    await say(page, 'Planted.');
    assert.deepEqual(await trees(page), [4, 1]);
    await page.done();
  });

  it('listens to the shop and Shop Pay, in the window it opened, and to nobody else', async () => {
    const page = await grown();
    const quiet = async (why) => {
      await page.waitForTimeout(150);
      assert.equal((await card(page)).title, 'At the checkout', why);
    };
    await page.click('#tag');
    const till = await shop(page);

    // the right website in another window
    const [other] = await Promise.all([
      page.waitForEvent('popup'),
      page.evaluate(
        () =>
          void open(
            'https://onetreeplanted.org/cart/31367539621950:7?ref=returnthicket&ec_version=2026-08-25',
          ),
      ),
    ]);
    await other.waitForLoadState();
    await other.evaluate(() => pay());
    await quiet('another window');
    await say(page, 'One tree is in your basket');
    // the page itself
    await page.evaluate(() => postMessage({ jsonrpc: '2.0', method: 'ec.complete', params: {} }));
    await quiet('the page itself');
    // things that make no sense
    for (const message of [
      { method: 'ec.complete' },
      { method: 'ec.complete', params: { checkout: null } },
      { method: 'ec.complete', params: { checkout: { line_items: [], totals: [] } } },
      { jsonrpc: '1.0', method: 'ec.error' },
      { result: {} },
    ])
      await till.evaluate((message) => say(message), message);
    await till.evaluate(() => opener.postMessage('hello', '*'));
    for (const odd of [0, -1, 1.5, '3']) await till.evaluate((odd) => (change(odd), pay()), odd);
    await quiet('nonsense');
    // the right window with the wrong website in it
    await goTo(till, 'https://elsewhere.example/?trees=9');
    await till.evaluate(() => pay());
    await quiet('another website');

    // it says no to what it can't do
    await goTo(till, 'https://onetreeplanted-2.myshopify.com/checkouts/1?trees=4');
    await till.evaluate(() => change(4));
    await say(page, 'Four trees are in your basket');
    await goTo(till, 'https://shop.app/pay?trees=2');
    const answer = await till.evaluate(() =>
      askFor('ec.window.open_request', { url: 'https://example.com' }),
    );
    assert.equal(answer.error.code, -32601);
    await till.evaluate(() => pay());
    await titled(page, 'They’re planted');
    assert.match((await card(page)).words, /paid for two trees/);
    await page.done();
  });

  it('goes on answering once it’s been paid, but doesn’t listen anymore', async () => {
    const page = await grown();
    await page.click('#tag');
    const till = await shop(page);
    const address = till.url();
    const isAnybodyThere = async () =>
      (await till.evaluate(() => askFor('ec.ready')))?.result?.ucp.status == 'success';
    await till.evaluate(() => pay());
    await titled(page, 'It’s planted');
    assert.ok(await isAnybodyThere(), 'for the page that says thank you');

    // whatever happens over there now, they've paid for one tree
    await till.evaluate(() => {
      change(5);
      pay();
      say({ method: 'ec.error', params: { error: { messages: [] } } });
    });
    await page.waitForTimeout(300);
    const { title, words } = await card(page);
    assert.equal(title, 'It’s planted');
    assert.match(words, /paid for one tree\./);
    assert.equal(till.url(), address, 'and it doesn’t send them off to pay again');

    await page.reload();
    assert.ok(await isAnybodyThere(), 'even if this page has forgotten about it');
    await page.done();
  });

  it('only counts the trees, and only up to what fits', async () => {
    const page = await grown();
    await page.click('#tag');
    const till = await shop(page);
    // with a sticker on the side, and in euros
    const more = (number) =>
      till.evaluate((number) => {
        change(number);
        const { checkout } = basket();
        const sticker = { id: 'sticker', item: { id: 'gid://shopify/ProductVariant/5' }, quantity: 40 };
        checkout.line_items.unshift(sticker);
        say({ method: 'ec.line_items.change', params: { checkout: { ...checkout, currency: 'EUR' } } });
      }, number);
    await more(6);
    await say(page, 'Six trees are in your basket');
    assert.ok(!(await page.isVisible('#price')), 'those aren’t US dollars');
    // or with a tip
    await till.evaluate(() => {
      const totals = [{ type: 'total', amount: 725 }];
      say({ method: 'ec.totals.change', params: basket({ totals }) });
    });
    await say(page, 'US$7.25');
    await till.evaluate(() => (change(900), pay()));
    await titled(page, 'They’re planted');
    assert.match((await card(page)).words, /paid for 500 trees/);
    await page.done();
  });
});
