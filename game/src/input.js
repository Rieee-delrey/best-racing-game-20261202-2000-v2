// Switchback Grand Prix — keyboard input.
//
// Held keys become the driving input; presses become one-shot actions
// (confirm, pause, change track) that the main loop drains once. WASD
// mirrors the arrows. Nothing here knows about the race; it only reports
// what the player is holding and what they just pressed.

export function createInput() {
  const held = {};
  const actions = [];
  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    Space: 'drift',
  };
  function onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (KEYMAP[e.code]) held[KEYMAP[e.code]] = true;
    if (e.code === 'Enter' && !e.repeat) actions.push('confirm');
    if (e.code === 'KeyP' && !e.repeat) actions.push('pause');
    if (e.code === 'KeyR' && !e.repeat) actions.push('restart');
    if (e.code === 'Digit1' && !e.repeat) actions.push('track0');
    if (e.code === 'Digit2' && !e.repeat) actions.push('track1');
    if (e.code === 'Digit3' && !e.repeat) actions.push('track2');
  }
  function onKeyUp(e) {
    if (KEYMAP[e.code]) held[KEYMAP[e.code]] = false;
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  return {
    // The driving input for this step: 1s and 0s.
    read() {
      return {
        up: held.up ? 1 : 0,
        down: held.down ? 1 : 0,
        left: held.left ? 1 : 0,
        right: held.right ? 1 : 0,
        drift: held.drift ? 1 : 0,
      };
    },
    // One-shot actions since the last drain, in order.
    drainActions() {
      const out = actions.slice();
      actions.length = 0;
      return out;
    },
    // For tests and staged shots: pretend a key is held.
    setHeld(name, value) {
      held[name] = !!value;
    },
  };
}
