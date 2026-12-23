import type { PerspectiveCamera, Vector3 } from "three";

/** One blow on a bell: when, in seconds after the minute starts, and the note in Hz. */
export type Blow = { at: number; hz: number };
/** Something that rings: where it is, and all its blows in the minute that contains `now`. */
export type Chime = { from: Vector3; blows(now: Date): Blow[] };

/** The partials of a tuned bell: hum, prime, tierce, quint, nominal and up. [ratio to the strike note, loudness, seconds to fade] */
const PARTIALS = [[0.5, 0.3, 4.5], [1, 0.45, 2.6], [1.2, 0.4, 2.2], [1.5, 0.12, 1.4], [2, 0.5, 1.5], [2.67, 0.2, 0.7], [3, 0.2, 0.55], [4.1, 0.14, 0.3], [5.4, 0.1, 0.14]];

/** Plays chimes from where they stand. Silent until wake(), because a browser allows sound only after a click. */
export class Bells {
  private chimes: Chime[];
  private audio?: AudioContext;
  private outs: AudioNode[] = [];
  private minute = NaN;

  constructor(chimes: Chime[]) { this.chimes = [...chimes]; }

  /** Adds chimes from tiles that finish loading later. */
  add(chimes: Chime[]) {
    for (const c of chimes) {
      this.chimes.push(c);
      if (this.audio) {
        const p = new PannerNode(this.audio, { panningModel: "HRTF", distanceModel: "inverse", refDistance: 7, rolloffFactor: 1.5, positionX: c.from.x, positionY: c.from.y, positionZ: c.from.z });
        p.connect(this.audio.destination);
        this.outs.push(p);
      }
    }
  }

  wake() {
    if (!this.audio) {
      const audio = new AudioContext();
      this.audio = audio;
      this.outs = this.chimes.map(({ from }) => {
        const p = new PannerNode(audio, { panningModel: "HRTF", distanceModel: "inverse", refDistance: 7, rolloffFactor: 1.5, positionX: from.x, positionY: from.y, positionZ: from.z });
        p.connect(audio.destination);
        return p;
      });
    }
    this.audio.resume().catch(() => {});
  }

  /** Moves the ears to the camera. Books the rest of this minute's blows the first time it is called in that minute. */
  hear(camera: PerspectiveCamera, now: Date) {
    const audio = this.audio;
    if (audio?.state !== "running") return;
    const e = camera.matrixWorld.elements, l = audio.listener, p = camera.position;
    if (l.positionX) {
      [l.positionX.value, l.positionY.value, l.positionZ.value] = [p.x, p.y, p.z];
      [l.forwardX.value, l.forwardY.value, l.forwardZ.value] = [-e[8], -e[9], -e[10]];
      [l.upX.value, l.upY.value, l.upZ.value] = [e[4], e[5], e[6]];
    } else { // Firefox
      l.setPosition(p.x, p.y, p.z);
      l.setOrientation(-e[8], -e[9], -e[10], e[4], e[5], e[6]);
    }
    const minute = Math.floor(now.getTime() / 60_000), t = (now.getTime() % 60_000) / 1000;
    if (minute === this.minute) return;
    this.minute = minute;
    this.chimes.forEach((c, i) => {
      for (const { at, hz } of c.blows(now)) if (at >= t) toll(audio, this.outs[i], audio.currentTime + at - t, hz);
    });
  }
}

function toll(audio: AudioContext, out: AudioNode, when: number, hz: number) {
  for (const [ratio, loud, fade] of PARTIALS) {
    const o = new OscillatorNode(audio, { frequency: hz * ratio }), g = new GainNode(audio, { gain: 0 });
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(loud * 0.35, when + 0.003);
    g.gain.setTargetAtTime(0, when + 0.003, fade / 3);
    o.connect(g).connect(out);
    o.start(when);
    o.stop(when + fade * 2.5);
  }
}
