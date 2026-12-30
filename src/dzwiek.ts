// Dźwięki z samego Web Audio, bez plików. Przeglądarka gra dopiero po kliknięciu albo klawiszu na telewizorze.
let ctx: AudioContext | null = null;
let glosnosc: GainNode;

function audio(): AudioContext | null {
  if (!ctx && typeof AudioContext !== "undefined") {
    ctx = new AudioContext();
    glosnosc = ctx.createGain();
    glosnosc.gain.value = 0.5;
    glosnosc.connect(ctx.destination);
  }
  return ctx?.state === "running" ? ctx : null;
}

/** Raz na start telewizora: pilnuje zgody na dźwięk i mówi, czy już gra. */
export function odblokujDzwiek(zmiana: (gra: boolean) => void) {
  audio();
  if (!ctx) return zmiana(true); // bez Web Audio nie ma o co prosić
  const powiedz = () => zmiana(ctx!.state === "running");
  ctx.onstatechange = powiedz;
  const wznow = () => { if (ctx!.state !== "running") ctx!.resume().catch(() => {}); };
  for (const z of ["pointerdown", "keydown"]) document.addEventListener(z, wznow);
  powiedz();
}

/** Krótki ton, który może zjechać albo wjechać do innej wysokości. */
export function ton(hz: number, s: number, { doHz = hz, typ = "square" as OscillatorType, glosno = 0.15, za = 0 } = {}) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + za, o = a.createOscillator(), g = a.createGain();
  o.type = typ;
  o.frequency.setValueAtTime(hz, t);
  o.frequency.exponentialRampToValueAtTime(doHz, t + s);
  g.gain.setValueAtTime(glosno, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + s);
  o.connect(g).connect(glosnosc);
  o.start(t);
  o.stop(t + s);
}

/** Szum: stłuczka, wybuch. */
export function szum(s: number, glosno = 0.3, hz = 900) {
  const a = audio();
  if (!a) return;
  const b = a.createBuffer(1, Math.ceil(a.sampleRate * s), a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const z = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  z.buffer = b;
  f.type = "lowpass";
  f.frequency.value = hz;
  g.gain.value = glosno;
  z.connect(f).connect(g).connect(glosnosc);
  z.start();
}

/** Warkot, który trwa do `stop`. `strona` od -1 (lewy głośnik) do 1 (prawy). */
export function silnik(strona: number) {
  let o: OscillatorNode | null = null, g: GainNode;
  return {
    /** predkosc 0..1; bez gazu ciszej. Rusza też wtedy, gdy ktoś odblokuje dźwięk w połowie wyścigu. */
    obroty(predkosc: number, gaz: boolean) {
      const a = audio();
      if (!a) return;
      if (!o) {
        o = a.createOscillator();
        o.type = "sawtooth";
        g = a.createGain();
        g.gain.value = 0;
        const f = a.createBiquadFilter(), p = a.createStereoPanner();
        f.type = "lowpass";
        f.frequency.value = 700;
        p.pan.value = strona;
        o.connect(f).connect(g).connect(p).connect(glosnosc);
        o.start();
      }
      const bieg = (predkosc * 4) % 1; // cztery biegi: obroty rosną i spadają
      o.frequency.setTargetAtTime(45 + predkosc * 70 + bieg * 35, a.currentTime, 0.05);
      g.gain.setTargetAtTime(gaz ? 0.09 : 0.04, a.currentTime, 0.08);
    },
    stop() { o?.stop(); o = null; },
  };
}
