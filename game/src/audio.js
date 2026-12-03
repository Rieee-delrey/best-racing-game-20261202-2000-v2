// Switchback Grand Prix — sound, kept tiny.
//
// A WebAudio engine hum whose pitch follows speed, a filtered-noise skid
// while drifting, and two short beeps for the countdown and the flag.
// Everything is guarded: no gesture, no audio context, no crash. The game
// is fully playable silent, and headless runs never touch this file's
// context because nothing calls unlock() without a keypress.

export function createAudio() {
  const audio = { ctx: null, engine: null, skid: null, muted: false };
  audio.unlock = function unlock() {
    if (audio.ctx || audio.muted) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audio.ctx = new Ctx();
      audio.engine = audio.ctx.createOscillator();
      audio.engine.type = 'sawtooth';
      audio.engine.frequency.value = 60;
      const engineGain = audio.ctx.createGain();
      engineGain.gain.value = 0.03;
      const engineFilter = audio.ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 420;
      audio.engine.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(audio.ctx.destination);
      audio.engine.start();
      const buffer = audio.ctx.createBuffer(1, audio.ctx.sampleRate, audio.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      const noise = audio.ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const noiseFilter = audio.ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.value = 900;
      audio.skid = audio.ctx.createGain();
      audio.skid.gain.value = 0;
      noise.connect(noiseFilter);
      noiseFilter.connect(audio.skid);
      audio.skid.connect(audio.ctx.destination);
      noise.start();
    } catch (e) {
      audio.ctx = null;
    }
  };
  audio.setSpeed = function setSpeed(speed, drifting) {
    if (!audio.ctx) return;
    audio.engine.frequency.value = 55 + Math.abs(speed) * 0.32;
    if (audio.skid) audio.skid.gain.value = drifting ? 0.05 : 0;
  };
  audio.beep = function beep(high) {
    if (!audio.ctx) return;
    try {
      const osc = audio.ctx.createOscillator();
      osc.frequency.value = high ? 880 : 440;
      const gain = audio.ctx.createGain();
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(audio.ctx.destination);
      osc.start();
      osc.stop(audio.ctx.currentTime + 0.12);
    } catch (e) {
      // A missed beep never breaks the race.
    }
  };
  return audio;
}
