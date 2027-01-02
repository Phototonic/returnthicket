'use strict';

// The parts that run on the graphics card, as pairs of [vertex shader, fragment shader].
// Positions are in CSS pixels with y pointing down, like the rest of the page.
// Colours come out already multiplied by their alpha.

// How many times you can add trees to a thicket. Every time gets its own small picture and its own place
// at the front, and the graphics card has to fit them all in. The server has the same limit.
const MOST_GROVES = 48;

const SHADERS = (() => {
  const NOISE = `
    float hash(vec2 p) {
      p = fract(p * vec2(234.34, 435.345));
      p += dot(p, p + 34.23);
      return fract(p.x * p.y);
    }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f * f * (3. - 2. * f);
      return mix(
        mix(hash(i), hash(i + vec2(1, 0)), f.x),
        mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x),
        f.y);
    }`;

  // For shaders that make up their own points, a random number for each of them.
  const RANDOM = `
    float rnd(float n) { return fract(sin(n * 91.7) * 4375.5); }`;

  // The shape of the land. scene.js has the same curves, so change both together.
  const LAND = `
    uniform vec2 uRes;
    uniform float uGround, uDip;
    float groundLine(float x) {
      float k = x / uRes.x * 2. - 1.;
      return uGround + uDip * k * k;
    }
    float farLine(float x) {
      float k = x / uRes.x;
      return uGround * (.795 - .062 * sin(k * 3.3 + .9) - .010 * sin(k * 8. + 2.));
    }
    float nearLine(float x) {
      float k = x / uRes.x;
      return uGround * (.885 - .050 * sin(k * 2.9 + 3.9));
    }`;

  const CLIP = `
    vec4 clip(vec2 p) { return vec4(p.x / uRes.x * 2. - 1., 1. - p.y / uRes.y * 2., 0., 1.); }`;

  // Somewhere off the page, for things that shouldn't be drawn.
  const NOWHERE = `vec4(2., 2., 0., 1.)`;

  const WHOLE_PAGE = `
    layout(location=0) in vec2 corner;
    uniform vec2 uRes;
    out vec2 p;
    void main() {
      p = (corner * vec2(.5, -.5) + .5) * uRes;
      gl_Position = vec4(corner, 0., 1.);
    }`;

  // Takes a point on the tree, in metres, and puts it on the page with some wind in it.
  // uPlace: x and y of the foot of the tree, pixels per metre, full height in metres
  // uSize: how big it is so far, 0 to 1. uGrown: which parts have appeared, 0 to 1
  // uWind: how much it sways. uLean: how far the wind pushes the top over, as a share of the height
  const TREE = `
    uniform vec2 uRes;
    uniform vec4 uPlace;
    uniform float uGrown, uSize, uTime, uWind, uLean, uTurn, uBlow;
    ${CLIP}
    vec2 toPage(vec3 p) {
      p *= uSize;
      float y = max(p.y, 0.);
      float sway = pow(y / uPlace.w, 1.6) * uPlace.w * (uLean
        + uWind * (sin(uTime * .9 + y * .12) * .010 + sin(uTime * 2.1 + p.x * .5 + y * .31) * .0032));
      return vec2(
        uPlace.x + (p.x * cos(uTurn) + p.z * sin(uTurn) + sway) * uPlace.z,
        uPlace.y - p.y * uPlace.z);
    }`;

  // Under a grey sky everything is a bit greyer and darker. weather.js does the same to the sky and the hills.
  const DULL = `
    uniform float uDull;
    vec3 dull(vec3 c) {
      float grey = dot(c, vec3(.3, .59, .11));
      return mix(c, grey * vec3(.95, 1., 1.05), uDull * .4) * (1. - uDull * .08);
    }`;

  // The line the plane, car or smoke follows, from 0 to 1.
  const TRAIL = `
    uniform vec4 uTrail;
    uniform vec2 uTrailX;
    vec2 trailAt(float x) {
      return vec2(
        mix(uTrailX.x, uTrailX.y, x),
        mix(uTrail.x, uTrail.y, x) - uTrail.z * 4. * x * (1. - x));
    }`;

  return {
    // Sky, sun, stars and the far hills. With uAmount below 2 it only paints a soft patch
    // behind the sentence, so the words stay readable when a tall tree reaches them.
    sky: [
      WHOLE_PAGE,
      `${NOISE}${LAND}
      in vec2 p;
      out vec4 o;
      uniform float uDpr, uTime, uWind, uNight, uAmount, uCloud, uHeat, uFlash;
      uniform vec4 uTitle, uStar;
      uniform vec3 uSun, uTop, uLow, uSunColour, uFar, uMoon;
      uniform float uStarGone;
      void main() {
        float amount = 1.;
        if (uAmount < 2.) {
          vec2 q = (p - uTitle.xy) / uTitle.zw;
          amount = (1. - smoothstep(.55, 1.25, length(vec2(q.x * q.x * q.x, max(q.y, 0.))))) * uAmount;
          if (amount <= 0.) discard;
        }

        float down = p.y / uGround;
        vec3 c = mix(uTop, uLow, smoothstep(0., .86, down));

        // At night it's the moon, and uMoon says which part of that is lit. See moonlight() in night.js
        vec2 m = (p - uSun.xy) / uSun.z;
        float edge = uMoon.z * sqrt(max(0., 1. - pow(m.x * uMoon.y - m.y * uMoon.x, 2.)));
        float lit = mix(1., smoothstep(-.03, .03, dot(m, uMoon.xy) - edge), uNight);
        float shine = mix(1., .25 + .75 * (.5 - .5 * uMoon.z), uNight);

        // the glow of the sun, which goes behind clouds, and in the heat it gets bigger, with rings around it
        float d = length(p - uSun.xy), hot = uHeat * (1. - uNight), moves = min(uWind, 1.);
        c = mix(c, uSunColour, shine * (.42 - .3 * uCloud + .2 * hot) * exp(-d * d / (uSun.z * uSun.z * (14. + 16. * hot))));
        for (float i = 1.; i < 4. && uHeat > 0.; i++) {
          float ring = uSun.z * (1. + i * (.55 + .06 * sin(uTime * .8 - i) * moves));
          c = mix(c, uSunColour, clamp(.5 - (d - ring) * uDpr, 0., 1.) * mix(.2, .07, uNight) * uHeat);
        }
        float disc = clamp(.5 - (d - uSun.z * (1. + .1 * hot)) * uDpr, 0., 1.);
        c = mix(c, uSunColour, disc * mix(.92, 1., uNight) * mix(.075, 1., lit));

        if (uNight > .01) {
          // one possible star in every 34 pixel square, but none behind the words
          vec2 q = p / 34., i = floor(q), f = fract(q) - .5;
          float r = hash(i);
          vec2 at = vec2(hash(i + 7.), hash(i + 13.)) - .5;
          float star = (1. - smoothstep(.3 / 34., 1.3 / 34., length(f - at * .8))) * step(.72, r) * (1. - smoothstep(.35, .8, down));
          vec2 z = (p - uTitle.xy) / uTitle.zw;
          star *= smoothstep(.72, 1.05, max(abs(z.x), abs(z.y)));
          c += star * .55 * uNight * (.6 + .4 * r) * (1. - uCloud) * (1. - disc);

          // and a shooting star, which is brightest at the front
          vec2 whole = uStar.zw - uStar.xy;
          float share = dot(p - uStar.xy, whole) / max(dot(whole, whole), 1.);
          float front = uStarGone * 1.25, tail = front - .55;
          float beside = length(p - uStar.xy - whole * clamp(share, 0., 1.));
          float streak = smoothstep(tail, front, share) * step(share, min(front, 1.)) * (1. - smoothstep(.3, 1.5, beside));
          streak *= smoothstep(0., .15, uStarGone) * (1. - smoothstep(.7, 1., uStarGone)) * (1. - disc);
          c = mix(c, vec3(.96, .98, 1.), streak * (1. - uCloud) * smoothstep(.72, 1.05, max(abs(z.x), abs(z.y))));
        }
        c = mix(c, vec3(.88, .93, 1.), uFlash * mix(.5, .3, uNight) * (1. - .5 * down));

        // the hills shimmer in the heat
        float y = farLine(p.x) + uHeat * moves * 2. * sin(p.x * .05 + uTime * 2.6) * sin(p.x * .017 - uTime * .9);
        vec3 hills = mix(uFar, mix(uFar, uLow, .5), clamp((p.y - y) / (uGround * .17), 0., 1.));
        c = mix(c, hills, clamp((p.y - y) * uDpr + .5, 0., 1.));

        // a little grain, or the sky shows stripes
        o = vec4(c + (hash(p * uDpr + .5) - .5) * .012, 1.) * amount;
      }`,
    ],

    // The near hill.
    hill: [
      WHOLE_PAGE,
      `${NOISE}${LAND}
      in vec2 p;
      out vec4 o;
      uniform float uDpr;
      uniform vec3 uNear, uLow;
      void main() {
        float y = nearLine(p.x), a = clamp((p.y - y) * uDpr + .5, 0., 1.);
        if (a <= 0.) discard;
        vec3 c = mix(mix(uNear, uLow, .16), uNear * .93, clamp((p.y - y) / (uGround * .17), 0., 1.));
        o = vec4(c + (hash(p * uDpr + .5) - .5) * .012, 1.) * a;
      }`,
    ],

    // The dark ground at the bottom.
    front: [
      WHOLE_PAGE,
      `${LAND}
      in vec2 p;
      out vec4 o;
      uniform float uDpr;
      uniform vec3 uColour;
      void main() {
        float a = clamp((p.y - groundLine(p.x) - 2.) * uDpr + .5, 0., 1.);
        if (a <= 0.) discard;
        o = vec4(uColour, 1.) * a;
      }`,
    ],

    // Blades of grass along the ground. blade: x from 0 to 1, height, lean, width.
    // uShift moves it all sideways, in page widths, for when you walk along your thicket.
    grass: [
      `layout(location=1) in vec4 blade;
      ${LAND}${CLIP}
      uniform float uTime, uWind, uLean, uTall, uShift;
      out vec2 edge;
      void main() {
        int k = gl_VertexID;
        float up = k == 4 ? 1. : k > 1 ? .55 : 0.;
        float side = k == 4 ? 0. : float(k % 2) * 2. - 1.;
        float x = fract(blade.x + uShift) * uRes.x, tall = blade.y * uTall;
        float bend = (blade.z + sin(uTime * 1.2 + x * .018) * .13 * uWind + uLean * 9.) * tall;
        edge = vec2(side * (blade.w + 1.), blade.w * (1. - up * .75));
        gl_Position = clip(vec2(x + bend * up * up + edge.x, groundLine(x) + 4. - tall * up));
      }`,
      `in vec2 edge;
      out vec4 o;
      uniform vec3 uColour;
      uniform float uDpr;
      void main() {
        float a = clamp((edge.y - abs(edge.x)) * uDpr + .5, 0., 1.);
        if (a <= 0.) discard;
        o = vec4(uColour, 1.) * a;
      }`,
    ],

    // Flowers at the foot of a tree. bloom: metres from the trunk, height in metres, number, random.
    flower: [
      `layout(location=0) in vec2 corner;
      layout(location=1) in vec4 bloom;
      ${LAND}${CLIP}
      uniform float uFoot, uScale, uShow, uTime, uWind, uLean;
      uniform vec3 uPetals[4];
      out vec2 v, size;
      out vec3 petals;
      out float turn;
      void main() {
        float g = clamp(uShow - bloom.z, 0., 1.);
        if (g <= 0.) { gl_Position = ${NOWHERE}; return; }
        g *= 1. + .5 * sin(g * 3.1416); // it pops up a little too far, then settles
        float x = uFoot + bloom.x * uScale, tall = bloom.y * uScale * g + 3.;
        float R = max(bloom.y * uScale * .3, 1.7) * g;
        float lean = (bloom.w - .5) * .5 + sin(uTime * 1.3 + bloom.w * 40.) * .07 * uWind + uLean * 3.;
        v = vec2(corner.x * (R + 1.5), mix(0., tall + R + 1.5, corner.y * .5 + .5));
        size = vec2(tall, R);
        petals = uPetals[int(fract(bloom.w * 7.3) * 4.)];
        turn = bloom.w * 6.;
        gl_Position = clip(vec2(x + v.x + lean * v.y, groundLine(x) + 4. - v.y));
      }`,
      `in vec2 v, size;
      in vec3 petals;
      in float turn;
      out vec4 o;
      uniform vec3 uColour, uHeart;
      uniform float uDpr;
      void main() {
        vec2 q = v - vec2(0., size.x);
        float d = length(q), edge = size.y * (.62 + .38 * abs(cos(atan(q.y, q.x) * 2.5 + turn)));
        float stem = clamp((max(size.y * .1, .5) - abs(v.x)) * uDpr + .5, 0., 1.) * step(v.y, size.x);
        float flower = clamp((edge - d) * uDpr + .5, 0., 1.), heart = clamp((size.y * .3 - d) * uDpr + .5, 0., 1.);
        o = mix(mix(vec4(uColour, 1.) * stem, vec4(petals, 1.), flower), vec4(uHeart, 1.), heart);
        if (o.a <= 0.) discard;
      }`,
    ],

    // One bit of branch, with rounded ends. size: radius at each end, then when each end appears.
    wood: [
      `layout(location=0) in vec2 corner;
      layout(location=1) in vec3 from;
      layout(location=2) in vec3 to;
      layout(location=3) in vec4 size;
      layout(location=4) in float seed;
      ${TREE}
      uniform float uThinnest, uSlow, uTrunk; // how long wood takes to get thick, and how thick the trunk is
      uniform vec2 uStout;
      out vec2 v, across, skin;
      out vec3 shape;
      out float s;
      // some trees have a trunk much thicker than their branches would need, or even a belly
      float stout(float r, float y) {
        float belly = 1. + uStout.y * exp(-pow((y / uPlace.w - .17) / .13, 2.));
        return r + min(r, uTrunk) * uStout.x * belly * smoothstep(.04, .22, r);
      }
      void main() {
        float grown = clamp((uGrown - size.z) / max(size.w - size.z, 1e-4), 0., 1.);
        if (grown <= 0.) { gl_Position = ${NOWHERE}; return; }
        vec2 A = toPage(from), B = toPage(mix(from, to, grown));
        float thickA = pow(clamp((uGrown - size.z) / (1. - size.z), 0., 1.), uSlow);
        float thickB = pow(clamp((uGrown - size.w) / (1. - size.w), 0., 1.), uSlow);
        float a = max(stout(size.x, from.y) * uSize * uPlace.z * thickA, uThinnest);
        float b = max(stout(size.y, to.y) * uSize * uPlace.z * thickB, uThinnest);
        vec2 d = B - A;
        float L = length(d);
        d = L > 1e-4 ? d / L : vec2(0., -1.);
        vec2 n = vec2(-d.y, d.x);
        float R = max(a, b) + 1.;
        v = vec2(corner.x < 0. ? -R : L + R, corner.y * R);
        shape = vec3(L, a, b);
        across = n;
        s = seed;
        vec2 P = (corner.x < 0. ? A : B) + d * corner.x * R + n * corner.y * R;
        skin = (P - uPlace.xy) / (uPlace.z * uSize);
        gl_Position = clip(P);
      }`,
      `${NOISE}${DULL}
      in vec2 v, across, skin; // skin is where on the tree this is, in metres
      in vec3 shape;
      in float s;
      out vec4 o;
      uniform float uDpr, uSnow, uFade;
      uniform vec3 uBark, uLit, uWhite, uTwig, uMark;
      uniform vec4 uMarks; // how often they come across and up the trunk, how strong they are, how many
      void main() {
        float h = clamp(v.x / max(shape.x, 1e-4), 0., 1.), r = mix(shape.y, shape.z, h);
        float d = length(vec2(v.x - h * shape.x, v.y)) - r, a = clamp(.5 - d * uDpr, 0., 1.);
        if (a <= 0.) discard;
        vec2 facing = across * clamp(v.y / r, -1., 1.);
        float light = dot(facing, vec2(-.55, -.83)) * .5 + .5;
        float thick = smoothstep(1., 3., r * uDpr) * step(s, 1.); // the midribs of palms aren't bark
        vec3 c = mix(uBark, uLit, smoothstep(.42, 1., light) * .85);
        float marked = smoothstep(1. - uMarks.w, 1.12 - uMarks.w, noise(skin * uMarks.xy + 40.));
        c = mix(c, uMark * (.55 + .6 * light), marked * uMarks.z * thick);
        c = mix(uTwig * (.7 + .5 * light), c, thick);
        if (r > 2.5) c *= .9 + .2 * noise(vec2(v.y * 1.2 + s * 20., v.x * .16 + s * 9.));
        c = mix(c, uWhite, uSnow * smoothstep(.12, .42, -facing.y));
        o = vec4(dull(c), 1.) * a * uFade;
      }`,
    ],

    // One leaf. life: when it appears, when it drops, size, a random number.
    // looks: angle, light, another random number, and one from 0 to 2 pi.
    leaf: [
      `layout(location=0) in vec2 corner;
      layout(location=1) in vec3 at;
      layout(location=2) in vec4 life;
      layout(location=3) in vec4 looks;
      ${TREE}
      uniform float uSeason, uSmallest, uFall, uEvergreen, uLoose, uSnow;
      uniform vec4 uLeaf; // how big they are, what share of them there is, how wide, and how many are "others"
      uniform vec2 uTend; // which way they like to point, and how much
      uniform vec4 uBloom, uBloomOther; // whether they're really petals: in spring, summer, autumn and winter
      uniform vec3 uColours[40]; // five for each season, and then five more for the others
      uniform vec3 uWhite;
      out vec2 v;
      out vec3 colour;
      out float roundness, alpha;

      // colours run from shade to light
      vec3 pick(int list, float light) {
        float x = clamp(light, 0., .999) * 4.;
        int i = list * 5 + int(x);
        return mix(uColours[i], uColours[i + 1], smoothstep(.25, .75, fract(x)));
      }

      void main() {
        float here = smoothstep(life.x, life.x + .03, uGrown) * (1. - smoothstep(life.y, life.y + .05, uGrown));
        here *= step(fract(life.w * 31.7), uLeaf.y);
        bool ever = uEvergreen > .5;

        // every leaf runs a little early or late. They let go at different times in autumn,
        // all land before winter, and come back at the end of it
        float season = uSeason + (life.w - .5) * .36;
        float letGo = 2.10 + .50 * fract(life.w * 7.7);
        float fallen = ever || uSeason >= 3.1 ? 0. : clamp((uSeason - letGo) / .36, 0., 1.);
        float size = here * (ever || season < 3.1 ? 1. : smoothstep(3.36, 3.80, season));
        if (looks.z > 1. - .008 * uFall) fallen = max(fallen, fract(uTime * .075 + looks.w));
        // when it's windy some get torn off and fly away, over and over
        float torn = step(1. - .01 * (uWind - 1.), fract(looks.z * 97.)) * (ever ? 1. : step(season, 2.6)) * uLoose;
        float flown = torn * fract(uTime * (.16 + .1 * life.w) + looks.w);
        if (size < .02 || fallen >= .995) { gl_Position = ${NOWHERE}; return; }

        vec2 P = toPage(at);
        P.y += mix(fallen, fallen * fallen, .6) * max(at.y * uSize * uPlace.z, 0.);
        P.x += (sin(fallen * 10. + looks.w) * .035 * uPlace.w + fallen * .09 * uPlace.w) * fallen * uPlace.z;
        P += flown * vec2(uRes.x * .8, uPlace.w * uPlace.z * (.5 * flown - .3 * sin(flown * 9. + looks.w)));
        P += vec2(uBlow * uBlow * (.7 + life.w), (-.22 + .5 * looks.z) * uBlow) * uPlace.w * uPlace.z * vec2(1., -.6);

        // how much of each season there is in this leaf. The ones that dropped come back in their spring colours
        float y = ever || season < 3.1 ? season : 0.;
        vec4 mixed = mix(vec4(1, 0, 0, 0), vec4(0, 1, 0, 0), smoothstep(.25, .75, y));
        mixed = mix(mixed, vec4(0, 0, 1, 0), smoothstep(1.3, 1.85, y));
        if (ever) mixed = mix(mix(mixed, vec4(0, 0, 0, 1), smoothstep(2.3, 2.85, y)), vec4(1, 0, 0, 0), smoothstep(3.3, 3.8, y));
        bool other = looks.z < uLeaf.w;
        roundness = dot(mixed, other ? uBloomOther : uBloom); // blossom is rounder than leaves

        float to = uTend.x > 9. ? (cos(looks.x) < 0. ? 3.1416 : 0.) : uTend.x; // 10 is for left or right
        float angle = to + (mod(looks.x - to + 3.1416, 6.2832) - 3.1416) * (1. - uTend.y * (1. - roundness));
        angle += sin(uTime * (1.4 + looks.z * 2.) + looks.w) * .2 * uWind + (fallen + uBlow + flown * 5.) * 8. * (looks.z - .5);
        float tilt = mix(1., .62 + .38 * sin(uTime * (.8 + life.w * 1.5) + looks.w * 3.), min(.5 * uWind, .8) + .5 * step(.001, fallen));
        float z = max(life.z * mix(uLeaf.x, 1., roundness) * mix(.8, 1., uSize) * uPlace.z, uSmallest) * size;
        vec2 e = corner * vec2(1., mix(uLeaf.z, .86, roundness) * tilt) * z * 1.15, cs = vec2(cos(angle), sin(angle));
        P += vec2(e.x * cs.x - e.y * cs.y, -(e.x * cs.y + e.y * cs.x));
        v = corner * vec2(1.15, fract(looks.z * 13.) < .5 ? 1.15 : -1.15);

        float light = looks.y + (looks.z - .5) * .2;
        int list = other ? 1 : 0;
        colour = mixed.x * pick(list, light) + mixed.y * pick(2 + list, light)
          + mixed.z * pick(4 + list, light) + mixed.w * pick(6 + list, light);
        // snow stays on whatever still has leaves
        colour = mix(colour, uWhite, uSnow * smoothstep(.5, .72, looks.y + (fract(life.w * 5.3) - .5) * .34) * .95);
        alpha = (1. - smoothstep(.86, 1., fallen)) * (1. - smoothstep(.45, 1., uBlow)) * (1. - smoothstep(.7, 1., flown));
        gl_Position = clip(P);
      }`,
      `${DULL}
      in vec2 v;
      in vec3 colour;
      in float roundness, alpha;
      out vec4 o;
      uniform float uKind;

      // How far this point is outside of the leaf. Its stem is at x = -1 and its tip at x = 1.
      float outline(float m) {
        float side = abs(v.y);
        if (uKind < .5) return side - pow(m, .8) * (1. - .26 * v.x); // a plain leaf
        if (uKind < 1.5) // a sickle
          return abs(v.y - .8 * v.x * v.x + .35) - .46 * pow(m, .6) * (1. - .3 * v.x);
        if (uKind < 2.5) { // like a star, with five points
          vec2 p = v + vec2(.3, 0.);
          float turn = abs(atan(p.y, p.x));
          float points = max(1.4 - 2.1 * turn, max(1.15 - 1.9 * abs(turn - .95), .78 - 1.3 * abs(turn - 1.9)));
          return length(p) - max(points, .44);
        }
        if (uKind < 3.5) // wavy
          return side - (.64 + .27 * cos(v.x * 9.5 + .5)) * sqrt(m) * (.86 + .3 * v.x);
        if (uKind < 4.5) // a heart
          return side - 1.02 * pow(max(1. + v.x, 0.), .42) * pow(max(1. - v.x, 0.), .95) * .78;
        if (uKind < 5.5) { // a tuft of needles
          vec2 p = vec2(v.x + 1.1, v.y * .9);
          float turn = atan(p.y, p.x), far = length(p);
          float needle = abs(fract(turn / .3 + .5) - .5) * .3 * far - .05;
          return max(needle, max(far - 2.1 + .5 * abs(turn), abs(turn) - .8));
        }
        if (uKind < 6.5) // a twig with short needles
          return side - pow(m, .45) * (1. - .25 * v.x) * (.3 + 1.3 * abs(fract(v.x * 3.5 - side * .6) - .5));
        if (uKind < 7.5) // a feather
          return side - pow(m, .4) * (.12 + .88 * smoothstep(.15, .6, abs(cos(v.x * 7.8))));
        if (uKind > 8.5 && uKind < 9.5) { // a fan
          vec2 p = vec2(v.x + 1., v.y);
          float turn = abs(atan(p.y, p.x));
          return max(length(p) - 1.95 + .55 * exp(-turn * 16.), (turn - .82) * 1.2);
        }
        if (uKind > 10.5) { // what a fan palm has
          vec2 p = v + vec2(.45, 0.);
          float turn = abs(atan(p.y, p.x));
          return max(length(p) - 1.42 + .42 * abs(fract(turn * 3.2) - .5) * 2. + .1 * turn, (turn - 2.2) * length(p));
        }
        // a hand, or a tuft of long blades
        bool blades = uKind > 9.;
        vec2 p = v + vec2(blades ? 1. : .6, 0.);
        float far = 9.;
        for (float i = -2.; i < 2.5; i++) {
          float turn = i * (blades ? .42 : .72), c = cos(turn), s = sin(turn), reach = blades ? 2.05 - .1 * i * i : 1.6 - .16 * i * i;
          vec2 q = vec2(p.x * c + p.y * s, p.y * c - p.x * s) / reach;
          far = min(far, abs(q.y) - (blades ? .065 : .15) * sqrt(max(q.x * (1. - q.x) * 4., 0.)) + step(q.x, 0.) * .2);
        }
        return far;
      }

      void main() {
        float m = max(0., 1. - v.x * v.x);
        float d = mix(outline(m), abs(v.y) - sqrt(m) * .96, roundness);
        float a = clamp(.5 - d / max(fwidth(d), 1e-4), 0., 1.) * alpha;
        if (a <= 0.) discard;
        o = vec4(dull(colour * (.95 + .09 * v.x)), 1.) * a;
      }`,
    ],

    // The extra trees, which are only small pictures. spot: x, y, size, haze. extra: number, random, and
    // which picture it is. uBox has the edges of every picture in metres: left, right, bottom, top.
    // uPart is where it is on the sheet: left, bottom, right, top.
    copy: [
      `layout(location=0) in vec2 corner;
      layout(location=1) in vec4 spot;
      layout(location=2) in vec3 extra;
      uniform vec2 uRes;
      ${CLIP}
      uniform vec4 uBox[${MOST_GROVES}], uPart[${MOST_GROVES}];
      uniform float uScale, uShow, uTime, uWind, uLean, uHeat;
      out vec2 v, t;
      void main() {
        float g = clamp(uShow - extra.x, 0., 1.);
        g = g * g * (3. - 2. * g);
        if (g <= 0.) { gl_Position = ${NOWHERE}; return; }
        int which = int(extra.z + .5);
        vec4 box = uBox[which], part = uPart[which];
        vec2 q = corner * .5 + .5;
        float X = mix(box.x, box.y, q.x), Y = mix(box.z, box.w, q.y);
        float flip = extra.y < .5 ? -1. : 1., s = spot.z * (.8 + .36 * fract(extra.y * 7.)) * g * uScale;
        X += (sin(uTime * .8 + spot.x * .02) * .012 * uWind + uLean * .8) * Y * Y / box.w;
        X += uHeat * min(uWind, 1.) * spot.w * .16 * sin(spot.y * .2 + Y * 1.6 - uTime * 5.);
        gl_Position = clip(vec2(spot.x + X * flip * s, spot.y - Y * s));
        v = mix(part.xy, part.zw, q);
        t = vec2(spot.w, extra.y);
      }`,
      `${DULL}
      in vec2 v, t;
      out vec4 o;
      uniform sampler2D uPicture;
      uniform vec3 uHaze;
      void main() {
        vec4 k = texture(uPicture, v);
        if (k.a < .01) discard;
        o = vec4(mix(dull(k.rgb) * (.94 + .12 * fract(t.y * 13.)), uHaze * k.a, t.x), k.a);
      }`,
    ],

    // A soft shadow under each of them.
    copyShadow: [
      `layout(location=0) in vec2 corner;
      layout(location=1) in vec4 spot;
      layout(location=2) in vec3 extra;
      uniform vec2 uRes;
      ${CLIP}
      uniform vec4 uBox[${MOST_GROVES}];
      uniform float uShow, uScale;
      out vec2 v;
      out float a;
      void main() {
        float g = clamp(uShow - extra.x, 0., 1.);
        if (g <= 0.) { gl_Position = ${NOWHERE}; return; }
        vec4 box = uBox[int(extra.z + .5)];
        float r = (box.y - box.x) * .5 * uScale * spot.z * (.8 + .36 * fract(extra.y * 7.)) * g;
        v = corner;
        a = g * (1. - spot.w * .8);
        gl_Position = clip(spot.xy + vec2(r * .55, -r * .02) + corner * vec2(r, r * .115));
      }`,
      `in vec2 v;
      in float a;
      out vec4 o;
      uniform vec3 uDark;
      uniform float uAmount;
      void main() {
        float k = (1. - smoothstep(.25, 1., length(v))) * a * uAmount;
        if (k <= 0.) discard;
        o = vec4(uDark, 1.) * k;
      }`,
    ],

    // The big tree's own shadow: its small picture, squashed flat and pushed sideways.
    shadow: [
      `layout(location=0) in vec2 corner;
      uniform vec2 uRes;
      ${CLIP}
      uniform vec4 uBox, uPart, uAt;
      out vec2 v;
      void main() {
        vec2 q = corner * .5 + .5;
        float X = mix(uBox.x, uBox.y, q.x), Y = mix(uBox.z, uBox.w, q.y);
        gl_Position = clip(vec2(uAt.x + (X + Y * .62) * uAt.z, uAt.y - Y * uAt.w * uAt.z));
        v = mix(uPart.xy, uPart.zw, q);
      }`,
      `in vec2 v;
      out vec4 o;
      uniform sampler2D uPicture;
      uniform vec3 uDark;
      uniform float uAmount;
      void main() {
        o = vec4(uDark, 1.) * texture(uPicture, v, 2.).a * uAmount;
      }`,
    ],

    // The vapour trail, the car's haze or the chimney smoke. uHead is how far it has got,
    // uPaid how much of it has been soaked up.
    trail: [
      `uniform vec2 uRes;
      ${CLIP}${TRAIL}
      out vec2 v;
      void main() {
        float x = float(gl_VertexID / 2) / 96., side = float(gl_VertexID % 2) * 2. - 1.;
        vec2 a = trailAt(x), b = trailAt(x + .01), n = normalize(vec2(-(b - a).y, (b - a).x));
        v = vec2(x, side);
        gl_Position = clip(a + n * side * uTrail.w);
      }`,
      `${NOISE}
      in vec2 v;
      out vec4 o;
      uniform float uHead, uPaid, uAmount, uSmoke, uHaze;
      uniform vec3 uColour;
      void main() {
        float age = uHead - v.x;
        if (age < 0.) discard;
        // a vapour trail spreads out behind the plane, smoke spreads out from the chimney
        float w = mix(mix(.10, .42, smoothstep(0., .8, age)), mix(.07, .62, smoothstep(0., .55, v.x)), uSmoke);
        w = mix(w, mix(.10, .62, smoothstep(0., .38, age)), uHaze);
        float fine = mix(1., .45, uHaze);
        float n = noise(vec2(v.x * 34. * fine, v.y * 1.6 + 4.)) * .6 + noise(vec2(v.x * 80. * fine + 3., v.y * 3.)) * .4;
        float wobble = (noise(vec2(v.x * 15., 1.)) - .5) * .16;
        float left = smoothstep(-.02, .045, v.x - uPaid * 1.09 + .03 + (n - .5) * .09);
        float d = abs(v.y + wobble) / w, a = exp(-d * d * 2.4) * (.5 + .62 * n) * left * uAmount;
        o = vec4(uColour, 1.) * clamp(a, 0., 1.);
      }`,
    ],

    // Specks drifting from the end of the trail to the leaves, or back if uFlow is below 0. spot: a leaf's
    // xyz, a random number.
    speck: [
      `layout(location=1) in vec4 spot;
      ${TREE}${TRAIL}
      uniform float uFlow, uPaid, uDpr;
      out float alpha;
      void main() {
        float r = fract(spot.w * 17.3), f = fract(uTime * .26 + spot.w * 3.7);
        if (uFlow < 0.) f = 1. - f;
        float t = f * f * (3. - 2. * f);
        vec2 at = mix(trailAt(clamp(uPaid * 1.05 + r * .16 - .02, 0., 1.)), toPage(spot.xyz), t);
        at += vec2(sin(f * 7. + spot.w * 40.), cos(f * 6. + r * 30.)) * 14. * sin(f * 3.14);
        alpha = sin(f * 3.1416) * abs(uFlow) * .95;
        gl_Position = clip(at);
        gl_PointSize = (1.8 + 2.6 * r) * uDpr;
      }`,
      `in float alpha;
      out vec4 o;
      uniform vec3 uColour;
      void main() {
        float a = (1. - smoothstep(.3, .5, length(gl_PointCoord - .5))) * alpha;
        if (a <= 0.) discard;
        o = vec4(uColour, 1.) * a;
      }`,
    ],

    // The planes, the car or the house. uAt: x, y, width, height. uPart: where it is on the sheet, its
    // share of the sheet, the height used, then 1 for a plane, which is held by its nose and not its wheels.
    stamp: [
      `layout(location=0) in vec2 corner;
      uniform vec2 uRes;
      ${CLIP}
      uniform vec4 uAt, uPart;
      uniform float uAngle;
      out vec2 v;
      void main() {
        vec2 q = corner * .5 + .5;
        vec2 p = (q - vec2(uPart.w > .5 ? .88 : .5, uPart.w > .5 ? .5 : 1.)) * uAt.zw;
        float a = cos(uAngle), b = sin(uAngle);
        gl_Position = clip(uAt.xy + vec2(p.x * a - p.y * b, p.x * b + p.y * a));
        v = vec2(uPart.x + q.x * uPart.y, q.y * uPart.z);
      }`,
      `in vec2 v;
      out vec4 o;
      uniform sampler2D uPicture;
      void main() {
        o = texture(uPicture, v);
        if (o.a < .004) discard;
      }`,
    ],

    // Clouds: a row of bumps with a crisp edge at the top, and nothing much at the bottom, like the hills.
    // Each one is a square that's stretched to fit.
    cloud: [
      `uniform vec2 uRes;
      ${CLIP}${RANDOM}
      uniform float uGround, uCloud, uBlown;
      out vec2 v, size;
      out float seed, alpha;
      void main() {
        float i = float(gl_InstanceID), near = fract(i * .7549 + .62);
        alpha = clamp(uCloud * 9. - i, 0., 1.);
        if (alpha <= 0.) { gl_Position = ${NOWHERE}; return; }
        size = max(uRes.x, 640.) * mix(.11, .27, near) * vec2(1., .42 + .16 * rnd(i + 3.));
        float x = fract(i * .618 + .13 + uBlown * mix(.35, 1., near)) * (uRes.x + 2. * size.x) - size.x;
        float base = uGround * (mix(.66, .27, near) + .07 * rnd(i + 8.));
        vec2 corner = vec2(gl_VertexID % 2, gl_VertexID / 2);
        v = vec2((corner.x * 2. - 1.) * size.x, corner.y * size.y);
        seed = i * 7.;
        gl_Position = clip(vec2(x + v.x, base - v.y));
      }`,
      `${RANDOM}
      in vec2 v, size;
      in float seed, alpha;
      out vec4 o;
      uniform float uDpr, uThick;
      uniform vec3 uLight, uShade;
      void main() {
        float d = 1e4;
        for (float k = 0.; k < 7.; k++) {
          float u = (k + .5) / 3.5 - 1., r = size.y * (.42 + .5 * rnd(seed + k)) * (1. - .62 * u * u);
          d = min(d, length(v - vec2(u * (size.x - r), 0.)) - r);
        }
        float up = v.y / size.y, a = clamp(.5 - d * uDpr, 0., 1.) * smoothstep(0., .8, up) * alpha * uThick;
        if (a <= 0.) discard;
        o = vec4(mix(uShade, uLight, smoothstep(.05, .85, up)), 1.) * a;
      }`,
    ],

    // Fog in slow bands. It's thickest near the ground.
    fog: [
      WHOLE_PAGE,
      `${NOISE}${LAND}
      in vec2 p;
      out vec4 o;
      uniform float uFog, uBlown;
      uniform vec3 uColour;
      void main() {
        float up = (groundLine(p.x) - p.y) / uGround;
        float band = noise(vec2(p.x * .0032 - uBlown * 9., up * 7. + 3.)) * .6 + noise(vec2(p.x * .008 - uBlown * 16., up * 17.)) * .4;
        float a = (1. - smoothstep(.0, .62, up + (band - .5) * .34)) * uFog;
        if (a <= 0.) discard;
        o = vec4(uColour, 1.) * a;
      }`,
    ],

    // Rain. Every drop is a streak on its way down, and then two droplets that jump apart. Each time it lands
    // somewhere else.
    drop: [
      `${LAND}${CLIP}${RANDOM}
      uniform float uTime, uRain, uMost, uSlant, uWords;
      out vec2 v, size;
      out float alpha, splash;
      void main() {
        int part = gl_VertexID % 12;
        float i = float(gl_VertexID / 12), near = rnd(i + 1.);
        float show = clamp(uRain * uMost - i, 0., 1.);
        if (show <= 0.) { gl_Position = ${NOWHERE}; return; }
        vec2 corner = vec2(part % 6 == 1 || part % 6 == 2 || part % 6 == 4, part % 6 == 2 || part % 6 == 4 || part % 6 == 5) * 2. - 1.;
        splash = part > 5 ? 1. : 0.;

        float t = uTime * mix(1.05, 1.75, near) + rnd(i + 5.), turn = floor(t) - splash, down = fract(t);
        float x = fract(rnd(i + 9.) + turn * .618) * (uRes.x + uGround * uSlant);
        float ground = groundLine(x) + 1. - 14. * rnd(i + 13.) * (1. - near);
        if (splash > 0.) {
          float s = down * 4.5; // from 0 to 1 while it lasts
          if (s > 1.) { gl_Position = ${NOWHERE}; return; }
          size = vec2(1. + 6. * s, 22. * s * (1. - s)) * mix(.6, 1., near);
          v = corner * vec2(size.x + 2., size.y * .5 + 2.) - vec2(0., size.y * .5);
          alpha = show * (1. - s * s) * mix(.5, .9, near);
          gl_Position = clip(vec2(x, ground) + v);
          return;
        }
        float len = mix(9., 24., near);
        vec2 way = normalize(vec2(uSlant, 1.)), at = vec2(x, ground) - way * (1. - down) * (ground + len) / way.y;
        size = vec2(mix(.42, .8, near), len * .5);
        v = corner * (size + 1.);
        alpha = show * mix(.3, .75, near) * mix(.6, 1., uRain) * mix(.35, 1., smoothstep(uWords * .5, uWords * 1.15, at.y));
        gl_Position = clip(at - way * len * .5 + way * v.y + vec2(way.y, -way.x) * v.x);
      }`,
      `in vec2 v, size;
      in float alpha, splash;
      out vec4 o;
      uniform float uDpr;
      uniform vec3 uColour;
      void main() {
        vec2 q = clamp((size - abs(v)) * uDpr + .5, 0., 1.);
        float droplet = clamp((.9 - length(vec2(abs(v.x) - size.x, v.y + size.y))) * uDpr + .5, 0., 1.);
        float a = (splash > .5 ? droplet : q.x * q.y) * alpha;
        if (a <= 0.) discard;
        o = vec4(uColour, 1.) * a;
      }`,
    ],

    // Lightning, from the clouds down to behind the hills, with one branch. uBolt: x, where the branch leaves,
    // a random number, and how much of it is left.
    bolt: [
      `${LAND}${CLIP}${RANDOM}
      uniform vec4 uBolt;
      uniform float uWords;
      out float across, thin;
      vec2 point(float t, bool isBranch) {
        float k = t * 15., i = floor(k), s = uBolt.z * 50.;
        float jag = mix(rnd(s + i), rnd(s + i + 1.), fract(k)) - .5;
        float x = uBolt.x + (jag * .045 + (t - .5) * (rnd(s) - .5) * .16) * uGround, y = mix(uWords + 8., uGround * .8, t);
        if (!isBranch) return vec2(x, y);
        float from = uBolt.y, u = max(t - from, 0.);
        jag = mix(rnd(s + i + 40.), rnd(s + i + 41.), fract(k)) - .5;
        return vec2(x + (rnd(s) < .5 ? 1. : -1.) * u * uGround * .5 + jag * .03 * uGround * step(.001, u), y - u * uGround * .16);
      }
      void main() {
        bool isBranch = gl_InstanceID % 2 == 1, isGlow = gl_InstanceID > 1;
        float t = float(gl_VertexID / 2) / 30., side = float(gl_VertexID % 2) * 2. - 1.;
        if (isBranch) t = mix(uBolt.y, uBolt.y + .34, t);
        vec2 a = point(t, isBranch), b = point(t + .008, isBranch), n = normalize(vec2(-(b - a).y, (b - a).x));
        float w = (isGlow ? 9. : 1.7) * (isBranch ? .6 * (1.05 - (t - uBolt.y) / .34) : 1. - .4 * t);
        across = side;
        thin = isGlow ? .22 : 1.;
        gl_Position = clip(a + n * side * w);
      }`,
      `in float across, thin;
      out vec4 o;
      uniform vec4 uBolt;
      void main() {
        float a = (1. - smoothstep(thin < 1. ? 0. : .5, 1., abs(across))) * thin * uBolt.w;
        if (a <= 0.) discard;
        o = vec4(1., .985, .92, 1.) * a;
      }`,
    ],

    // Falling snow. The nearest flakes are the biggest, and the wind takes them along.
    flake: [
      `uniform vec2 uRes;
      ${CLIP}${RANDOM}
      uniform float uTime, uDpr, uGround, uSnow, uMost, uBlown;
      out float alpha;
      void main() {
        float i = float(gl_VertexID), r = rnd(i + 1.), y = fract(rnd(i + 5.) + uTime * (.018 + .03 * r));
        float x = fract(rnd(i + 9.) + sin(uTime * .4 + i) * .012 + uTime * .006 + uBlown * (.6 + .8 * r));
        gl_Position = clip(vec2(x * uRes.x, y * uGround * 1.02));
        gl_PointSize = (1.6 + 2.8 * r) * uDpr;
        alpha = .9 * smoothstep(0., .08, y) * clamp(uSnow * uMost - i, 0., 1.);
      }`,
      `in float alpha;
      out vec4 o;
      void main() {
        float a = (1. - smoothstep(.25, .5, length(gl_PointCoord - .5))) * alpha;
        if (a <= 0.) discard;
        o = vec4(a);
      }`,
    ],
  };
})();
