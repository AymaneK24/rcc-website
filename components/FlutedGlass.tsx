"use client";

import { useEffect, useRef } from "react";
import { isDark, THEME_EVENT } from "./theme";

type Spot = [x: number, y: number, radius: number];
type Preset = { signal: boolean; phase?: number; spots: Spot[] };

// Where the trace ends: the newest reading, the spike, marked with the red dot from the logo.
const PEAK_X = 0.76;
const PEAK_Y = 0.3;

// Light fields sit around the spike: steel and ink for the night shift, one red field behind the incident.
const PRESETS: Record<"hero", Preset> = {
  hero: { signal: true, spots: [[0.66, 0.56, 0.5], [0.92, 0.18, 0.42], [PEAK_X, PEAK_Y, 0.26], [0.5, 0.9, 0.46], [0.3, 0.25, 0.5]] },
};

/*
 * Fluted (reeded) glass.
 * 1. A low-resolution scene is painted: still fields of steel and ink, one red field behind the
 *    incident, plus a metric trace that rises to a spike and ends in the logo's red dot.
 *    Upscaling the scene blurs it for free. Only the trace's small noise moves, slowly.
 * 2. The scene is cut into vertical ribs, 24 to 40 px wide. Each rib is rebuilt from thin
 *    slices that sample a wider strip behind it, magnified toward the edges the way a reeded
 *    lens bends light, and each rib is stretched a little in height.
 * 3. A shading pass adds a curve inside each rib and a thin highlight on its edge.
 */
class Flute {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private scene = document.createElement("canvas");
  private sctx: CanvasRenderingContext2D;
  private buf: HTMLCanvasElement | null = null;
  private shade!: HTMLCanvasElement;
  private w = 0; private h = 0; private dpr = 1; private rib = 32; private scale = 6;
  private t: number; private last = 0; private visible = true; private running = false; private stopped = false;
  private base = "#0e1015"; private fields: [string, number][] = []; private lineColor = "#eef0f5"; private dotColor = "#e5484d";
  private ro: ResizeObserver; private io: IntersectionObserver;

  constructor(private host: HTMLElement, private opts: Preset, private reduce: boolean) {
    this.canvas = document.createElement("canvas");
    const ctx = this.canvas.getContext("2d");
    const sctx = this.scene.getContext("2d");
    if (!ctx || !sctx) throw new Error("no canvas");
    this.ctx = ctx; this.sctx = sctx;
    host.appendChild(this.canvas);
    this.t = opts.phase ?? 0;
    this.recolor();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(host);
    this.io = new IntersectionObserver((es) => { this.visible = es[0].isIntersecting; if (this.visible) this.loop(); });
    this.io.observe(host);
    this.resize();
    host.classList.add("ready");
  }

  destroy() {
    this.stopped = true;
    this.ro.disconnect(); this.io.disconnect();
    this.canvas.remove();
    this.host.classList.remove("ready");
  }

  recolor() {
    const dark = isDark();
    this.base = dark ? "#0e1015" : "#e9ecf2";
    // [color, strength], in the order of the preset's spots
    this.fields = dark
      ? [["#3a4762", 1], ["#2b3550", 0.9], ["#e5484d", 0.62], ["#40506e", 0.7], ["#1e2536", 0.8]]
      : [["#c3cbdb", 1], ["#b4bed2", 0.9], ["#f3b3b5", 0.8], ["#cdd4e2", 0.8], ["#dde2eb", 0.8]];
    this.lineColor = dark ? "#eef0f5" : "#111827";
    this.dotColor = dark ? "#e5484d" : "#c9262d";
    this.draw();
  }

  private resize() {
    const r = this.host.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.w = Math.max(1, r.width); this.h = Math.max(1, r.height);
    this.canvas.width = Math.round(this.w * this.dpr); this.canvas.height = Math.round(this.h * this.dpr);
    this.scene.width = Math.ceil(this.w / this.scale); this.scene.height = Math.ceil(this.h / this.scale);
    this.rib = Math.max(24, Math.min(40, Math.round(this.w / 40)));
    this.buildShade();
    this.draw();
  }

  private buildShade() {
    const c = (this.shade = document.createElement("canvas"));
    c.width = Math.max(1, Math.round(this.rib * this.dpr)); c.height = 1;
    const g = c.getContext("2d")!;
    const gr = g.createLinearGradient(0, 0, c.width, 0);
    gr.addColorStop(0, "rgba(255,255,255,.34)");
    gr.addColorStop(0.05, "rgba(255,255,255,.10)");
    gr.addColorStop(0.22, "rgba(255,255,255,0)");
    gr.addColorStop(0.62, "rgba(0,0,0,0)");
    gr.addColorStop(0.9, "rgba(0,0,0,.20)");
    gr.addColorStop(0.97, "rgba(0,0,0,.30)");
    gr.addColorStop(1, "rgba(255,255,255,.18)");
    g.fillStyle = gr; g.fillRect(0, 0, c.width, 1);
  }

  private paintScene(t: number) {
    const s = this.sctx, W = this.scene.width, H = this.scene.height, dark = isDark();
    s.globalCompositeOperation = "source-over";
    s.fillStyle = this.base; s.fillRect(0, 0, W, H);
    s.globalCompositeOperation = dark ? "lighter" : "source-over";
    this.fields.forEach(([col, a], i) => {
      const sp = this.opts.spots[i % this.opts.spots.length];
      const x = sp[0] * W;
      const y = sp[1] * H;
      const r = sp[2] * Math.max(W, H);
      const g = s.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)");
      s.globalAlpha = a * (dark ? 0.8 : 0.9); s.fillStyle = g; s.fillRect(0, 0, W, H);
    });
    s.globalAlpha = 1; s.globalCompositeOperation = "source-over";
  }

  /**
   * The incident: a metric trace that runs steady, rises sharply, and ends at the newest reading, the red dot,
   * like the logo. Drawn sharp, then refracted with the rest. Only the small noise moves.
   */
  private paintSignal(ctx: CanvasRenderingContext2D, t: number) {
    if (!this.opts.signal) return;
    const W = this.w, H = this.h, base = H * 0.66, peak = H * PEAK_Y, endX = W * PEAK_X;
    const level = (x: number) => {
      const u = x / endX;                                        // 0 at the left edge, 1 at the newest reading
      const rise = Math.pow(Math.max(0, (u - 0.8) / 0.2), 2.2);  // the last fifth climbs to the spike
      const bump = Math.exp(-Math.pow((u - 0.62) / 0.03, 2)) * 0.12;
      const noise = (Math.sin(x * 0.045 + t * 0.0006) * 0.02 + Math.sin(x * 0.013 + 1.3) * 0.03) * (1 - rise);
      return base - (base - peak) * (rise + bump + noise);
    };
    ctx.save();
    if (W < 700) ctx.globalAlpha = 0.5;
    ctx.lineWidth = 2.5; ctx.lineJoin = "round"; ctx.lineCap = "round";
    const fade = ctx.createLinearGradient(W * 0.44, 0, W * 0.62, 0); // keeps the trace off the copy
    fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(1, this.lineColor);
    ctx.strokeStyle = fade;
    ctx.beginPath();
    for (let x = -20; x <= endX; x += 6) {
      if (x === -20) ctx.moveTo(x, level(x)); else ctx.lineTo(x, level(x));
    }
    ctx.lineTo(endX, level(endX));
    ctx.stroke();
    ctx.fillStyle = this.dotColor;
    ctx.beginPath(); ctx.arc(endX, level(endX), Math.max(7, Math.min(12, W / 120)), 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  private frame(t: number) {
    const { ctx, canvas, dpr } = this;
    if (!canvas.width) return;
    this.paintScene(t);
    if (!this.buf || this.buf.width !== canvas.width || this.buf.height !== canvas.height) {
      this.buf = document.createElement("canvas");
      this.buf.width = canvas.width; this.buf.height = canvas.height;
    }
    const b = this.buf.getContext("2d")!;
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.imageSmoothingEnabled = true; b.imageSmoothingQuality = "high";
    b.drawImage(this.scene, 0, 0, canvas.width, canvas.height);
    b.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.paintSignal(b, t);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const rib = this.rib * dpr, H = canvas.height, slices = 8, sliceW = rib / slices;
    for (let x0 = 0, i = 0; x0 < canvas.width; x0 += rib, i++) {
      const stretch = 1.06 + 0.06 * Math.sin(i * 1.7); // fixed per rib, so the glass itself stays still
      const dy = -(stretch - 1) * H * (0.5 + 0.25 * Math.sin(i * 2.3));
      for (let k = 0; k < slices; k++) {
        const u = ((k + 0.5) / slices) * 2 - 1;
        const bend = Math.asin(u * 0.98) / (Math.PI / 2);
        const sx = x0 + rib / 2 + bend * rib * 1.25 - sliceW * 0.9;
        const sw = sliceW * (1.4 + Math.abs(u) * 1.6);
        ctx.drawImage(this.buf, Math.max(0, Math.min(canvas.width - sw, sx)), 0, sw, H, x0 + k * sliceW, dy, sliceW + 0.6, H * stretch);
      }
      ctx.drawImage(this.shade, 0, 0, this.shade.width, 1, x0, 0, rib, H);
    }
    ctx.fillStyle = isDark() ? "rgba(238,240,245,.14)" : "rgba(255,255,255,.7)";
    for (let x0 = rib; x0 < canvas.width; x0 += rib) ctx.fillRect(Math.round(x0) - 1, 0, Math.max(1, dpr * 0.75), H);
  }

  private draw() { if (this.w) this.frame(this.t); }

  private loop() {
    if (this.reduce || this.running || this.stopped) return;
    this.running = true;
    const step = (now: number) => {
      if (!this.visible || this.stopped) { this.running = false; return; }
      // The trace moves slowly, so 15 frames a second is enough.
      if (now - this.last > 66) { this.t += now - (this.last || now); this.last = now; this.frame(this.t); }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}

export default function FlutedGlass({ preset }: { preset: "hero" }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!host.current) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let flute: Flute | null = null;
    try { flute = new Flute(host.current, PRESETS[preset], reduce); } catch { return; } // the CSS ribs stay
    const recolor = () => flute?.recolor();
    const mq = matchMedia("(prefers-color-scheme: dark)");
    window.addEventListener(THEME_EVENT, recolor);
    mq.addEventListener("change", recolor);
    return () => {
      window.removeEventListener(THEME_EVENT, recolor);
      mq.removeEventListener("change", recolor);
      flute?.destroy();
    };
  }, [preset]);

  return (
    <div className="flute" ref={host} aria-hidden="true">
      <div className="flute-css" />
    </div>
  );
}
