'use strict';

// Makes public/js/land.js, the coastlines for the map in your thicket. The page doesn't use this file.
//
// 1. Download ne_50m_land.geojson from Natural Earth:
//    https://github.com/nvkelso/natural-earth-vector/tree/master/geojson
// 2. node tools/land.js the/downloaded/file.geojson

const fs = require('node:fs');
const path = require('node:path');

const ROUGH = 0.12; // how far a coast may be off, in degrees. Nobody can see that on a map this small
const SMALLEST = 0.2; // the smallest island that gets drawn, in degrees by degrees

const file = process.argv[2];
if (!file) {
  console.error('Which file? For example: node tools/land.js downloads/ne_50m_land.geojson');
  process.exit(1);
}

// Leaves out every point that's close to the line between its neighbours.
function thin(points) {
  const [[x1, y1], [x2, y2]] = [points[0], points.at(-1)];
  const long = Math.hypot(x2 - x1, y2 - y1);
  let [most, at] = [0, 0];
  points.slice(1, -1).forEach(([x, y], i) => {
    const off = long
      ? Math.abs((x2 - x1) * (y1 - y) - (x1 - x) * (y2 - y1)) / long
      : Math.hypot(x - x1, y - y1);
    if (off > most) [most, at] = [off, i + 1];
  });
  if (most < ROUGH) return [points[0], points.at(-1)];
  return [...thin(points.slice(0, at + 1)).slice(0, -1), ...thin(points.slice(at))];
}

const reach = (list) => Math.max(...list) - Math.min(...list);

const lines = [];
for (const { geometry } of JSON.parse(fs.readFileSync(file, 'utf8')).features) {
  const shapes = geometry.type == 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  for (const ring of shapes.flat()) {
    const points = thin(ring).map((point) => point.map((v) => Math.round(v * 10)).join());
    const fresh = points.filter((point, i) => point != points[i - 1]);
    const [lons, lats] = [0, 1].map((i) => ring.map((point) => point[i]));
    if (fresh.length > 3 && reach(lons) * reach(lats) > SMALLEST) lines.push(fresh.join(' '));
  }
}

fs.writeFileSync(
  path.join(__dirname, '..', 'public', 'js', 'land.js'),
  `'use strict';

// The coastlines of the world, for the map in your thicket. tools/land.js makes this file, so change that one
// instead.
//
// Every line goes around a piece of land, or around a sea that's in the middle of one. It's longitude and
// latitude, in tenths of a degree.
//
// From Natural Earth (public domain, https://www.naturalearthdata.com).
const COASTS = \`
${lines.join('\n')}
\`;
`,
);
console.log(`${lines.length} coastlines`);
