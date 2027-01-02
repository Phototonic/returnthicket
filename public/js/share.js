'use strict';

// Showing your tree to somebody else: its boarding pass from pass.js or just a picture of it, and a link that
// asks them the same question. In your thicket it's a picture of that, in the shape of your screen.

const SITE = 'returnthicket.com';

/* ---------- the picture ---------- */

// Breaks a text into lines, with what the pen is set to.
function wrap(pen, text, widest) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const longer = `${lines.at(-1)} ${word}`.trim();
    if (pen.measureText(longer).width > widest) lines.push(word);
    else lines[lines.length - 1] = longer;
  }
  return lines;
}

// The sheet everything goes on, with the scene already on it.
function newSheet() {
  render();
  const sheet = document.createElement('canvas');
  sheet.width = canvas.width;
  sheet.height = canvas.height;
  const pen = sheet.getContext('2d');
  pen.drawImage(canvas, 0, 0);
  pen.scale(view.dpr, view.dpr);
  return [sheet, pen];
}

// Gets something from the page ready to go on a sheet, the way it looks at this moment. "box" is how much of it
// there is, in its own units, and "at" turns those into places on the page.
function sticker(svg, box, at) {
  const [left, top, wide, high] = box;
  const size = Math.hypot(at.a, at.b) * view.dpr; // Safari makes it a blur if it has to enlarge it
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svg.setAttribute('viewBox', box.join(' '));
  svg.setAttribute('width', Math.ceil(wide * size));
  svg.setAttribute('height', Math.ceil(high * size));
  svg.removeAttribute('style');
  const image = new Image();
  const soil = state.dark ? '#0c1a18' : '#17302b';
  image.src = 'data:image/svg+xml,' + encodeURIComponent(svg.outerHTML.replaceAll('var(--ground)', soil));
  return async (pen) => {
    await image.decode();
    pen.save();
    pen.transform(at.a, at.b, at.c, at.d, at.e, at.f);
    pen.drawImage(image, left, top, wide, high);
    pen.restore();
  };
}

function person() {
  const you = $('you').cloneNode(true);
  // style.css hides these
  const hidden = thicket.open
    ? ['#drops', '#brolly']
    : ['#can', '#drops', you.matches('.wet') ? '#side' : '#brolly'];
  you.querySelectorAll(hidden).forEach((thing) => thing.remove());
  // or the umbrella would be cut off
  return sticker(you, [-32, -50, 134, 222], new DOMMatrix($('you').style.transform));
}

async function picture() {
  const { width, height, ground, dip, words } = view;
  finishRising(); // nobody wants a picture of half a tree
  const [sheet, pen] = newSheet();
  await person()(pen);

  // the sentence
  const { fontFamily: serif, fontSize } = getComputedStyle($('big'));
  const chosen = (id) => $(id).selectedOptions[0].text;
  let sentence = `Draw a tree to soak up ${chosen('what')}`;
  if (state.what == 'fly') {
    sentence += ` from ${state.from.name} to ${state.to.name} ${unbroken(`in ${chosen('seat')}`)}`;
  }
  if (state.what == 'live') sentence += ` in ${$('the').hidden ? '' : 'the '}${chosen('land')}`;
  if (state.what == 'jets') sentence += `, courtesy of ${chosen('who')}`;
  const head = getComputedStyle($('head'));
  const size = parseFloat(head.fontSize);
  const widest = $('head').clientWidth - 2 * parseFloat(head.paddingLeft);
  pen.textAlign = 'center';
  pen.fillStyle = state.dark ? '#fdf3e4' : '#17302b';
  pen.font = `${size}px ${serif}`;
  const lines = wrap(pen, sentence, widest);
  const under = $('amount').offsetHeight + 6; // the small line goes below it
  lines.forEach((line, i) => {
    pen.fillText(line, width / 2, words - under - (lines.length - 1 - i) * size * 1.26 - size * 0.25);
  });
  pen.globalAlpha = 0.86;
  pen.font = getComputedStyle($('amount')).font;
  pen.fillText($('amount').textContent, width / 2, words - 6);
  pen.globalAlpha = 1;

  // the answer
  const [big, sub] = verdict();
  const y = ground + dip + (height - ground - dip) * 0.42;
  pen.fillStyle = '#fdf3e4';
  pen.font = `${fontSize} ${serif}`;
  pen.fillText(big, width / 2, y);
  pen.font = `${clamp(width * 0.018, 14, 18)}px ${getComputedStyle(document.body).fontFamily}`;
  pen.globalAlpha = 0.8;
  const small = sub.split('\n').flatMap((line) => wrap(pen, line, width - 32));
  small.forEach((line, i) => pen.fillText(line, width / 2, y + 34 + i * 24));

  // and where it's from
  pen.textAlign = 'right';
  pen.fillText(SITE, width - 18, height - 18);
  return new Promise((done) => sheet.toBlob(done, 'image/png'));
}

/* ---------- the wallpaper ---------- */

// The size of your screen. A phone counts as upright, however you're holding it.
function screenFrame() {
  let [width, height] = [screen.width, screen.height];
  const isPhone = matchMedia('(pointer: coarse)').matches && Math.min(width, height) < 600;
  if (isPhone && width > height) [width, height] = [height, width];
  const isUpright = height > width; // so there's a clock at the top, and a few buttons at the bottom
  const [top, soil] = (isUpright ? [0.36, 0.13] : [0.08, 0.12]).map((share) => share * height);
  return { width, height, dpr: window.devicePixelRatio || 1, top, soil };
}

// One of the animals, or the bowl, with some room for whatever sticks out.
function guestSticker(svg, button, { px, middle }) {
  const [left, top, wide, high] = svg.getAttribute('viewBox').split(' ').map(Number);
  const [x, y] = [(wide * px) / 2, high * px * middle]; // what it turns around
  const at = new DOMMatrix(button.style.transform)
    .translate(x, y)
    .multiply(new DOMMatrix(svg.style.transform))
    .translate(-x, -y)
    .scale(px)
    .translate(-left, -top);
  const box = [left - wide / 2, top - high / 2, wide * 2, high * 2];
  return sticker(svg.cloneNode(true), box, at);
}

// The sign, if they have a name. Otherwise it would say "Name us" on your phone for months.
function signSticker() {
  const tag = $('tag');
  const { left, top, wide } = thicket.sign;
  const high = tag.offsetHeight;
  const words = [...tag.children].map((one) => {
    const { fontSize, fontFamily } = getComputedStyle(one);
    const y = one.offsetTop + one.offsetHeight / 2;
    return { text: one.textContent, font: `${fontSize} ${fontFamily}`, y };
  });
  const board = new Image();
  board.src = getComputedStyle(tag)
    .backgroundImage.match(/^url\("(.*)"\)$/)[1]
    .replaceAll('\\"', '"');
  return async (pen) => {
    await board.decode();
    pen.fillStyle = '#7d4b35';
    pen.fillRect(left + wide / 2 - 2.5, top + high - 2, 5, 34);
    pen.drawImage(board, left, top, wide, high);
    pen.fillStyle = '#17302b';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    for (const { text, font, y } of words) {
      pen.font = font;
      pen.fillText(text, left + wide / 2, top + y);
    }
  };
}

// Your thicket as it is now, or as far ahead as you're looking, without the words. For a moment the page thinks
// it has the size of the screen, and it's back to normal before anybody can see that.
async function wallpaper() {
  const named = !!chosenGrove()?.name;
  const stickers = [];
  let sheet, pen;
  try {
    layout(screenFrame());
    arrangeThicket();
    placeThicket(0, true);
    tickVisitors(0);
    [sheet, pen] = newSheet();
    stickers.push(...familyStickers());
    if (named) stickers.push(signSticker());
    stickers.push(person());
    if (yard.shown >= 1) {
      const bowl = $('bowl');
      const svg = bowl.firstElementChild;
      const px = parseFloat(bowl.style.width) / svg.viewBox.baseVal.width;
      if (bowl.dataset.menu) stickers.push(guestSticker(svg, bowl, { px, middle: 1 }));
      for (const { svg, button, px, spot, trip, leaving, who } of yard.here) {
        if (trip < 1 || leaving || (!named && SIGN.includes(spot))) continue;
        stickers.push(guestSticker(svg, button, { px, middle: FLOATING.includes(who.sits) ? 0.5 : 1 }));
      }
    }
  } finally {
    measure();
    tick(0);
    render();
  }
  for (const stick of stickers) await stick(pen);
  return new Promise((done) => sheet.toBlob(done, 'image/png'));
}

/* ---------- the link ---------- */

// Such as https://returnthicket.com/?from=LHR&to=JFK
function questionLink() {
  const { what, from, to, oneWay, seat } = state;
  let asks = { from: from.code, to: to.code };
  if (oneWay) asks.way = 'one';
  if (seat != 'economy') asks.seat = seat;
  if (what == 'drive') asks = { drive: DRIVING.all };
  if (what == 'live') asks = { live: $('land').value };
  if (what == 'jets') asks = { jets: $('who').value };
  return `https://${SITE}/?${new URLSearchParams(asks)}`;
}

// What a link like that asks, in the same shape as what the page remembers. Null if it doesn't ask
// anything. Whatever it says gets checked in start(), because anybody can write a link.
function linkedQuestion() {
  const asks = new URLSearchParams(location.search);
  const names = ['from', 'to', 'way', 'seat', 'live', 'jets'];
  const [from, to, way, seat, land, who] = names.map((name) => asks.get(name));
  const what = way == 'one' ? 'one-way' : 'fly';
  if (from && to) return { what, from, to, seat: seat ?? 'economy', many: 0 };
  if (land) return { what: 'live', land, many: 0 };
  if (who) return { what: 'jets', who, many: 0 };
  return asks.has('drive') ? { what: 'drive', many: 0 } : null;
}

/* ---------- the card ---------- */

const brag = $('brag');
let shot = null; // the picture, as a file

// The picture is ready before the card opens. iPhones only share what's there the moment you tap.
let making = false;
async function takeShot(draw, name, alt) {
  if (making) return false;
  making = true;
  try {
    shot = new File([await draw()], name, { type: 'image/png' });
    URL.revokeObjectURL($('shot').src);
    $('shot').src = URL.createObjectURL(shot);
    $('shot').alt = alt;
    await $('shot').decode();
  } finally {
    making = false;
  }
  return true;
}
const takePass = () => takeShot(boardingPass, 'boarding-pass.png', passAloud());
const takePicture = () => takeShot(picture, 'my-tree.png', `The picture. ${verdict().join('. ')}`);
const takeWallpaper = () => takeShot(wallpaper, 'my-thicket.png', 'The picture: your thicket');

// The boarding pass, or the same tree without one.
let isPass = true;
const nameSwap = () => write('swap', isPass ? 'Just the tree, please' : 'Make it a boarding pass');
$('swap').onclick = async () => {
  if (!(await (isPass ? takePicture : takePass)())) return;
  isPass = !isPass;
  nameSwap();
};

$('share').onclick = async () => {
  if (!(await (thicket.open ? takeWallpaper : takePass)())) return;
  isPass = true;
  nameSwap();
  const canSend = !!navigator.canShare?.({ files: [shot] });
  $('send').hidden = !canSend;
  $('keep').classList.toggle('main', !canSend);
  $('link').href = questionLink();
  $('link').textContent = questionLink().slice('https://'.length);
  write('copy', 'Copy');
  brag.showModal();
};
brag.addEventListener('close', () => {
  URL.revokeObjectURL($('shot').src);
  $('shot').removeAttribute('src'); // with the old picture still in there, Firefox can refuse the next one
});

function keepShot() {
  const link = document.createElement('a');
  link.href = $('shot').src;
  link.download = shot.name;
  link.click();
}
$('keep').onclick = keepShot;

$('send').onclick = async () => {
  try {
    await navigator.share({ files: [shot] }); // iPhones leave out the picture if there's a link with it
  } catch (error) {
    if (error.name != 'AbortError') keepShot(); // that one means you changed your mind
  }
};

$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('link').href);
    write('copy', 'Copied');
  } catch {
    getSelection().selectAllChildren($('link')); // it isn't allowed to, but you are
  }
};
