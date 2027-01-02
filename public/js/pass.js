'use strict';

// The boarding pass for your tree: what you get to save or send once it has grown. It leaves now, and it lands
// in the year your flight is paid off.

const PASS = { width: 1080, height: 1350, edge: 40, tear: 1034 }; // tall, so it's big in a chat
const PASS_INK = '#17302b';
const PASS_FAINT = '#17302bb0';

/* ---------- what's on it ---------- */

// What it's all for, such as "London to New York and back".
function tripLine() {
  const { what, from, to, oneWay, seat } = state;
  const chosen = (id) => $(id).selectedOptions[0].text;
  if (what == 'drive') return `${digits(DRIVING.all)} km in a car`;
  if (what == 'live') return `A year in ${$('the').hidden ? '' : 'the '}${chosen('land')}`;
  if (what == 'jets') return `A year of ${chosen('who')}’s jets`;
  const where = `${from.name} to ${to.name}${oneWay ? ', one way' : ' and back'}`;
  return seat == 'economy' ? where : `${where}, ${unbroken(`in ${chosen('seat')}`)}`;
}

// The same answer as on the page, in airport.
function passWords() {
  const { what, tree } = state;
  const { kg } = debt();
  const count = howMany();
  const share = (count * tree.kg) / kg;
  const pass = {
    trip: tripLine(),
    lands: 'Arrives',
    end: 'Please remain seated.',
    who: count > 1 ? `Party of ${digits(count)}` : capital(withA(NATIVE.name)),
    seat: count > 1 ? 'All outdoors' : '1A, outdoors',
    bags: `${weight(kg)} of CO₂`,
  };
  if (share >= 1) {
    const years = payday();
    const orSo = Math.round(years * GIVE_OR_TAKE);
    const about = `Give or take ${orSo ? plural(orSo, 'year') : 'a few months'}`;
    return { ...pass, when: `${Math.floor(today() + years)}`, about };
  }
  if (what == 'jets') {
    const times = digits(Math.ceil(1 / share));
    const about = count > 1 ? `${times} times over` : `${times} trees in a row`;
    return { ...pass, when: calendar(today() + payday()), about };
  }
  const end = { fly: 'bring a parachute', drive: 'bring good shoes', live: 'hold your breath' }[what];
  return {
    ...pass,
    lands: 'Terminates',
    when: `${percentCovered(share)}%`,
    about: `of the ${what == 'live' ? 'year' : 'way there'}, by ${Math.floor(today() + tree.years)}`,
    end: `Please ${share < 0.02 ? 'mind the gap' : end}.`,
  };
}

/* ---------- drawing it ---------- */

// Writes something, in smaller letters if it's wider than "fit".
function letter(pen, text, x, y, size, { face, colour = PASS_INK, align = 'left', fit = Infinity } = {}) {
  const family = getComputedStyle(face == 'sans' ? document.body : $('big')).fontFamily;
  pen.font = `${size}px ${family}`;
  const { width } = pen.measureText(text);
  if (width > fit) pen.font = `${(size * fit) / width}px ${family}`;
  pen.fillStyle = colour;
  pen.textAlign = align;
  pen.fillText(text, x, y);
}

function passField(pen, name, value, x, y, fit) {
  letter(pen, name, x, y, 26, { face: 'sans', colour: PASS_FAINT });
  letter(pen, value, x, y + 47, 42, { fit });
}

function tinySprout(pen, x, y, high) {
  pen.lineWidth = Math.max(3, high * 0.1);
  pen.beginPath();
  pen.moveTo(x, y);
  pen.lineTo(x, y - high * 0.6);
  pen.stroke();
  pen.beginPath();
  pen.ellipse(x - high * 0.24, y - high * 0.72, high * 0.28, high * 0.13, 0.6, 0, 7);
  pen.ellipse(x + high * 0.24, y - high * 0.78, high * 0.28, high * 0.13, -0.6, 0, 7);
  pen.fill();
}

function tinyTree(pen, x, y, high) {
  const r = high * 0.3;
  const lumps = [
    [-0.55, 0.52, 0.72],
    [0.55, 0.55, 0.7],
    [0, 0.72, 0.95],
    [-0.2, 0.5, 0.8],
  ];
  pen.beginPath();
  for (const [across, up, much] of lumps) {
    pen.moveTo(x + across * r + much * r, y - up * high);
    pen.arc(x + across * r, y - up * high, much * r, 0, 7);
  }
  pen.rect(x - high * 0.045, y - high * 0.5, high * 0.09, high * 0.5);
  pen.fill();
}

// From now to then, in five trees.
function growingRow(pen, left, right, y) {
  pen.fillRect(left, y - 2, right - left, 5);
  const [from, to] = [left + 25, right - 38];
  for (let i = 0; i < 5; i++) {
    const high = 84 * (0.24 + 0.76 * (i / 4) ** 1.2);
    (i < 2 ? tinySprout : tinyTree)(pen, from + ((to - from) * i) / 4, y, high);
  }
}

// A barcode, except that the thick lines are trunks. It doesn't say anything, but it's always the same one for
// the same pass.
function barcode(pen, x, y, wide, high, text) {
  let seed = [...text].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7) % 2147483647;
  const next = () => (seed = (seed * 48271 + 11) % 2147483647) / 2147483647;
  const one = (list) => list[Math.floor(next() * list.length)];
  for (let at = x + 12; at < x + wide - 20;) {
    const thick = one([4, 4, 7, 11]);
    const top = high * (0.86 + 0.14 * next());
    pen.fillRect(at, y - top * 0.72, thick, top * 0.72);
    if (thick > 4) {
      const r = thick * (1.15 + 0.5 * next());
      const [middle, crown] = [at + thick / 2, y - top * 0.76];
      pen.beginPath();
      for (const [across, up] of [
        [-0.55, 0],
        [0.55, 0],
        [0, 0.75],
      ]) {
        pen.moveTo(middle + (across + 0.8) * r, crown - up * r);
        pen.arc(middle + across * r, crown - up * r, r * 0.8, 0, 7);
      }
      pen.fill();
    }
    at += thick + one([5, 6, 9, 13]);
  }
}

// Your tree without the words, in the shape of the top of the pass. Like the wallpaper, it's back to normal
// before anybody can see it.
async function passScene() {
  finishRising();
  const { tag } = state;
  let sheet, pen, you;
  try {
    layout({ width: 540, height: 304, dpr: 2, top: 54, soil: 20 });
    place();
    tick(0);
    [sheet, pen] = newSheet();
    you = person();
  } finally {
    measure();
    state.tag = tag; // it doesn't stop swinging for this
    tick(0);
    render();
  }
  await you(pen);
  return sheet;
}

async function boardingPass() {
  const pass = passWords();
  const isDark = state.dark;
  const scene = await passScene();
  const { width, height, edge, tear } = PASS;
  const sheet = document.createElement('canvas');
  Object.assign(sheet, { width, height });
  const pen = sheet.getContext('2d');
  const around = isDark ? '#31486a' : '#ff6a45';
  pen.fillStyle = around;
  pen.fillRect(0, 0, width, height);

  // the card, with your tree at the top
  const card = new Path2D();
  card.roundRect(edge, edge, width - 2 * edge, height - 2 * edge, 46);
  pen.fillStyle = '#fdf3e4';
  pen.fill(card);
  pen.save();
  pen.clip(card);
  pen.drawImage(scene, edge, edge, width - 2 * edge, 563);
  pen.restore();

  // where it tears
  pen.fillStyle = around;
  for (const x of [edge, width - edge]) {
    pen.beginPath();
    pen.arc(x, tear, 27, 0, 7);
    pen.fill();
  }
  pen.lineCap = 'round';
  pen.lineWidth = 5;
  pen.strokeStyle = '#17302b59';
  pen.setLineDash([2, 17]);
  pen.beginPath();
  pen.moveTo(edge + 48, tear);
  pen.lineTo(width - edge - 40, tear);
  pen.stroke();
  pen.setLineDash([]);

  const [left, right] = [edge + 52, width - edge - 52];
  const sky = isDark ? '#fdf3e4' : PASS_INK;
  letter(pen, 'Boarding pass', left, 116, 50, { colour: sky });
  letter(pen, 'Return Thicket', right, 116, 32, { face: 'sans', colour: sky, align: 'right' });

  letter(pen, 'Departs', left, 668, 30, { face: 'sans', colour: PASS_FAINT });
  letter(pen, pass.lands, right, 668, 30, { face: 'sans', colour: PASS_FAINT, align: 'right' });
  letter(pen, 'NOW', left - 4, 808, 162);
  letter(pen, pass.when, right + 4, 808, 162, { align: 'right', fit: 440 });
  letter(pen, pass.about, right, 862, 30, { face: 'sans', align: 'right' });
  const room = right - left - pen.measureText(pass.about).width - 40;
  const lines = wrap(pen, pass.trip, room);
  const fit = lines.length > 2 ? room * 0.9 : room; // a few pairs of cities have very long names
  if (lines.length > 2) lines.splice(1, lines.length, lines.slice(1).join(' '));
  lines.forEach((line, i) => letter(pen, line, left, 862 + i * 36, 30, { face: 'sans', fit }));

  pen.fillStyle = pen.strokeStyle = PASS_INK;
  growingRow(pen, left, right, 984);

  passField(pen, 'Passenger', pass.who, left, 1092, 300);
  passField(pen, 'Seat', pass.seat, left + 330, 1092, 250);
  passField(pen, 'Baggage', pass.bags, left + 606, 1092, 290);
  letter(pen, pass.end, left, 1244, 56, { fit: 560 });
  letter(pen, SITE, left, 1284, 28, { face: 'sans', colour: PASS_FAINT });
  pen.fillStyle = PASS_INK;
  barcode(pen, left + 606, 1284, 290, 116, pass.trip + pass.who);
  return new Promise((done) => sheet.toBlob(done, 'image/png'));
}

// For whoever can't see it.
function passAloud() {
  const { trip, who, lands, when, about, bags, end } = passWords();
  const arrival = `${when}${/^of/.test(about) ? '' : '.'} ${about}`;
  return `A boarding pass for your tree. ${trip}. Passenger: ${who}. Departs now. ${lands}: ${arrival}. Baggage: ${bags}. ${end}`;
}
