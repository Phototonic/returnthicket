'use strict';

// How the page comes in, and how one view turns into the other. Until the scripts are here there's only
// what style.css has under "the opening": the sky, a hill, the name and a sprout.

/* ---------- fading ---------- */

// Puts a picture of the scene, as it is now, on top of the scene. thaw() takes it away again.
function freeze() {
  const { width, height } = canvas;
  const frozen = Object.assign(document.createElement('canvas'), { className: 'frozen', width, height });
  render(); // or there might be nothing left to copy
  frozen.getContext('2d').drawImage(canvas, 0, 0);
  canvas.after(frozen);
  return frozen;
}
function thaw() {
  for (const frozen of document.querySelectorAll('.frozen')) frozen.remove();
}

// Goes from one view to the other, and fades from what was there to what's there now. Browsers that can't do
// that go there straight away. The others take a moment before they do it, so whatever depends on it has to
// wait. Nothing can be pressed while it fades, so it can't take long. style.css says how long.
function fade(change) {
  if (still || !state.time || !document.startViewTransition) {
    thaw(); // there's one while it gets dark
    return change();
  }
  freeze(); // in Safari 18 the scene itself is gone for a moment when this starts
  const { ready, updateCallbackDone } = document.startViewTransition(() => {
    thaw();
    change();
    tick(0); // so that the scene changes at the same moment as the words
    render();
  });
  ready.catch(() => {}); // that's only because something else came in between
  return updateCallbackDone;
}

// Goes from day to night, or the other way round. That takes a few seconds, and everything has to keep working
// while it does. So a picture of how it was goes on top of the scene and fades. The words are dark on a light
// sky or the other way round, so they turn quickly halfway, or you couldn't read them for a while.
function dusk(change) {
  const frozen = freeze();
  const words = () => {
    const style = getComputedStyle(stage);
    return { color: style.color, '--chevron': style.getPropertyValue('--chevron') };
  };
  const was = words();
  change();
  const is = words();
  const how = { duration: 4000, easing: 'ease-in-out' };
  const turn = [was, { ...was, offset: 0.4 }, { ...is, offset: 0.6 }, is];
  stage.animate(turn, how);
  frozen.animate({ opacity: 0 }, how).finished.then(() => frozen.remove());
}

// Lets parts of the page fade in after so many seconds, from a few pixels further down.
function appear(what, wait = 0, rise = 0) {
  if (still) return;
  const how = { id: 'appear', duration: 800, delay: 1000 * wait, easing: 'ease-out', fill: 'backwards' };
  for (const one of document.querySelectorAll(what)) {
    one.animate([{ opacity: 0, translate: `0 ${rise}px`, offset: 0 }], how);
    // you can't tap what you can't see yet. This one can only move when the scripts aren't busy, so it's kept
    // apart from the one that has to be smooth
    one.animate([{ pointerEvents: 'none', offset: 0 }], how);
  }
}

/* ---------- your tree, every time you're here ---------- */

const RISING = 3; // seconds until it's back up

// The tree you drew grows again, a lot quicker than the first time. The answer doesn't wait for it.
function regrow() {
  if (still || state.mode != 'grown') return;
  Object.assign(state, { risen: 0, growth: 0, head: 0, paid: 0, extra: 0 });
  state.tag.out = -(RISING + 0.3) / 0.35; // the tag drops once it's up
}

// Slow at both ends, so that it comes out of the ground at the pace of the sprout.
function rise(dt) {
  state.risen = Math.min(1, state.risen + dt / RISING);
  state.growth = ease(state.risen) ** 1.6;
}

// For when somebody needs all of it right now.
function finishRising() {
  if (state.risen == 1) return;
  const [count, { kg }] = [howMany(), state.tree];
  const paid = Math.min(1, (count * kg) / debt().kg);
  Object.assign(state, { risen: 1, growth: 1, head: 99, paid, extra: shown(count) - 1 });
}

/* ---------- the first few seconds ---------- */

// Takes over from the name and the sprout. The scene comes first and then the words, one after the other.
function takeOver() {
  tick(0);
  render();
  // The first time can take a while, and until it's done there would only be black. Asking for a pixel is
  // what makes it wait for that.
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  document.documentElement.classList.remove('opening');
  if (still) {
    $('hello').remove();
    return;
  }
  appear('#gl, #you');
  if (thicket.open) {
    appear('h1, #left, #outside', 0.3);
    sayGoodbye(0, 0);
    return;
  }
  if (state.mode == 'draw') appear('#ink', 0.4);
  appear('h1', 1, 10);
  appear('#small, #outside', 1.2, 10);
  appear('#big, #sub', 1.4, 10);
  appear('#dial', 1.5, 10);
  appear('#left, #right', 1.7);
  sayGoodbye(0.6, state.pause || 0.5); // the sprout is there until the tree is
}

function sayGoodbye(...waits) {
  const fades = [$('logo'), $('sprout')].map((one, i) => {
    const { opacity } = getComputedStyle(one); // on the way to your thicket the name may only just be coming in
    const how = { duration: 500, delay: 1000 * waits[i], easing: 'ease-in-out', fill: 'forwards' };
    return one.animate({ opacity: [opacity, 0] }, how).finished;
  });
  Promise.all(fades).then(() => $('hello')?.remove());
}

// Whoever can't wait gets all the words with the first tap or key.
function hurry() {
  $('hello')?.remove();
  for (const one of document.getAnimations()) if (one.id == 'appear') one.finish();
}
for (const what of ['pointerdown', 'keydown']) addEventListener(what, hurry, { capture: true, once: true });
