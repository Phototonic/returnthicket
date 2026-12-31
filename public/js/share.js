'use strict';

// Showing your tree to somebody else: a picture of it, and a link that asks them the same question.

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

async function picture() {
  const { width, height, dpr, ground, dip, words } = view;
  finishRising(); // nobody wants a picture of half a tree
  render();
  const sheet = document.createElement('canvas');
  sheet.width = canvas.width;
  sheet.height = canvas.height;
  const pen = sheet.getContext('2d');
  pen.drawImage(canvas, 0, 0);
  pen.scale(dpr, dpr);

  // the person
  const you = $('you').cloneNode(true);
  // style.css hides these here
  const hidden = ['#can', '#drops', you.matches('.wet') ? '#side' : '#brolly'];
  you.querySelectorAll(hidden).forEach((thing) => thing.remove());
  const [left, top, wide, high] = [-10, -50, 112, 222]; // or the umbrella would be cut off
  you.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  you.setAttribute('viewBox', [left, top, wide, high].join(' '));
  you.setAttribute('width', wide);
  you.setAttribute('height', high);
  you.removeAttribute('style');
  const image = new Image();
  const soil = state.dark ? '#0c1a18' : '#17302b';
  image.src = 'data:image/svg+xml,' + encodeURIComponent(you.outerHTML.replaceAll('var(--ground)', soil));
  await image.decode();
  const at = new DOMMatrix($('you').style.transform);
  pen.drawImage(image, at.e + left * at.a, at.f + top * at.d, wide * at.a, high * at.d);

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
$('share').onclick = async () => {
  if (making) return;
  making = true;
  try {
    shot = new File([await picture()], 'my-tree.png', { type: 'image/png' });
    $('shot').src = URL.createObjectURL(shot);
    $('shot').alt = `The picture. ${verdict().join('. ')}`;
    await $('shot').decode();
  } finally {
    making = false;
  }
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
