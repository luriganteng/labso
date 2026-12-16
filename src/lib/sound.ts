let ctx: AudioContext | null = null;

function tone(freq: number, start: number, dur: number, type: OscillatorType = "sine", vol = 0.06) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, ctx.currentTime + start);
  g.gain.linearRampToValueAtTime(vol, ctx.currentTime + start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
  o.connect(g).connect(ctx.destination);
  o.start(ctx.currentTime + start);
  o.stop(ctx.currentTime + start + dur + 0.02);
}

/** Efek suara kecil lewat WebAudio. Tidak melakukan apa-apa jika tidak didukung. */
export function playSound(kind: "ok" | "bad" | "done" | "tap") {
  try {
    if (typeof window === "undefined") return;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    if (ctx.state === "suspended") void ctx.resume();
    if (kind === "ok") {
      tone(660, 0, 0.12);
      tone(880, 0.1, 0.18);
    } else if (kind === "bad") {
      tone(220, 0, 0.2, "triangle", 0.07);
      tone(165, 0.14, 0.26, "triangle", 0.07);
    } else if (kind === "done") {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.22));
    } else tone(520, 0, 0.05, "sine", 0.03);
  } catch {
    /* suara bersifat opsional */
  }
}
