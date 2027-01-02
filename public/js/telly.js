'use strict';

// Your thicket as a picture that moves, with everything else hidden. For a telly, or any screen you're not
// using.

const telly = {
  isOn: false,
  isComing: false, // it's about to be
  lock: null, // keeps the screen from going to sleep
  timer: 0, // until the words go away again

  // How the scene is laid out meanwhile. See layout() in scene.js
  frame() {
    if (!this.isOn) return null;
    const { clientWidth: width, clientHeight: height } = stage;
    return { width, height, top: height * 0.05, soil: height * 0.09 };
  },

  on() {
    // it has to ask at once, because browsers only allow this right after a tap. iPhones never do, and there
    // it just fills the page
    document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).catch(() => {});
    this.isComing = true;
    brag.close();
    fade(() => {
      this.isComing = false;
      this.isOn = true;
      document.body.classList.add('telly');
      $('telly-off').hidden = false;
      $('telly-off').focus({ preventScroll: true });
      hush();
      measure();
      this.hint();
      this.stayAwake();
    });
  },

  off() {
    if (!this.isOn) return;
    this.isOn = false;
    clearTimeout(this.timer);
    this.lock?.release();
    this.lock = null;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    document.body.classList.remove('telly');
    $('telly-off').hidden = true;
    measure();
    $('share').focus({ preventScroll: true });
  },

  // How to get back, for a few seconds.
  hint() {
    $('telly-off').classList.add('hint');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => $('telly-off').classList.remove('hint'), 4000);
  },

  async stayAwake() {
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (this.isOn) this.lock = lock;
      else lock.release();
    } catch {
      // not every browser can, and it isn't always allowed
    }
  },
};

$('fill').onclick = () => telly.on();
$('telly-off').onclick = () => fade(() => telly.off());
$('telly-off').onpointermove = () => telly.hint();
addEventListener('keydown', (e) => {
  if (!telly.isOn) return;
  if (e.key == 'Escape') fade(() => telly.off());
  else telly.hint();
});
// Browsers leave the full screen by themselves when you press Escape. And it takes them a moment to fill it, so
// if you're quick you've already gone back by then.
document.addEventListener('fullscreenchange', () => {
  const isFull = !!document.fullscreenElement;
  if (telly.isOn && !isFull) fade(() => telly.off());
  if (!telly.isOn && isFull && !telly.isComing) document.exitFullscreen().catch(() => {});
});
// and they let go of the lock whenever you look at something else
document.addEventListener('visibilitychange', () => {
  if (telly.isOn && !document.hidden) telly.stayAwake();
});
