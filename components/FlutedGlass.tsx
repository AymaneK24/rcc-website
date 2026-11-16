"use client";

import { useEffect, useRef } from "react";
import { isDark, THEME_EVENT } from "./theme";

type Spot = [x: number, y: number, radius: number];
type Preset = { signal: boolean; phase?: number; spots: Spot[] };

const PRESETS: Record<"hero" | "band", Preset> = {
  hero: { signal: true, spots: [[0.32, 0.25, 0.55], [0.6, 0.62, 0.5], [0.8, 0.34, 0.42], [0.95, 0.85, 0.4], [0.15, 0.75, 0.45]] },
  band: { signal: false, phase: 9000, spots: [[0.7, 0.3, 0.6], [0.45, 0.7, 0.5], [0.92, 0.55, 0.45], [0.2, 0.2, 0.4], [0.6, 0.1, 0.4]] },
};

/*
 * Fluted (reeded) glass.
 * 1. A low-resolution scene is painted: soft color fields in the console's palette, plus a
 *    glowing metric line with a latency spike. Upscaling the scene blurs it for free.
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
  private base = "#141518"; private fields: [string, number][] = []; private lineColor = "#fff";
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
    this.base = dark ? "#141518" : "#dfe1e8";
    this.fields = dark
      ? [["#3987e5", 0.95], ["#9085e9", 0.9], ["#e5484d", 1], ["#d95926", 0.85], ["#2a78d6", 0.7]]
      : [["#5b9cf0", 0.9], ["#a79cf5", 0.85], ["#f0666b", 0.9], ["#f08a57", 0.8], ["#7fb2f5", 0.7]];
    this.lineColor = dark ? "rgba(255,255,255,.95)" : "rgba(255,255,255,1)";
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
      const x = (sp[0] + Math.sin(t * 0.00011 * (i + 1) + i) * 0.06) * W;
      const y = (sp[1] + Math.cos(t * 0.00009 * (i + 2) + i * 2) * 0.08) * H;
      const r = sp[2] * Math.max(W, H);
      const g = s.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)");
      s.globalAlpha = a * 0.8; s.fillStyle = g; s.fillRect(0, 0, W, H);
    });
    s.globalAlpha = 1; s.globalCompositeOperation = "source-over";
  }

  /** The incident: a steady metric line that spikes. Drawn sharp, then refracted with the rest. */
  private paintSignal(ctx: CanvasRenderingContext2D, t: number) {
    if (!this.opts.signal) return;
    const W = this.w, H = this.h, base = H * 0.6, amp = H * 0.3;
    const shift = (t * 0.018) % W;
    ctx.save();
    if (W < 700) ctx.globalAlpha = 0.4;
    ctx.lineWidth = 3; ctx.lineJoin = "round";
    const fade = ctx.createLinearGradient(W * 0.5, 0, W * 0.66, 0); // keeps the line off the copy
    fade.addColorStop(0, "rgba(255,255,255,0)"); fade.addColorStop(1, this.lineColor);
    ctx.strokeStyle = fade;
    ctx.shadowColor = "#ff6b70"; ctx.shadowBlur = 28;
    ctx.beginPath();
    for (let x = -20; x <= W + 20; x += 8) {
      const u = ((x + shift) % W) / W;
      const spike = Math.exp(-Math.pow((u - 0.74) / 0.035, 2)) + Math.exp(-Math.pow((u - 0.8) / 0.02, 2)) * 0.45;
      const noise = Math.sin(x * 0.045 + t * 0.001) * 0.025 + Math.sin(x * 0.013) * 0.04;
      const y = base - (spike + noise) * amp;
      if (x === -20) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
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
      const stretch = 1.06 + 0.06 * Math.sin(i * 1.7 + t * 0.0004);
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
    ctx.fillStyle = isDark() ? "rgba(255,255,255,.22)" : "rgba(255,255,255,.6)";
    for (let x0 = rib; x0 < canvas.width; x0 += rib) ctx.fillRect(Math.round(x0) - 1, 0, Math.max(1, dpr * 0.75), H);
  }

  private draw() { if (this.w) this.frame(this.t); }

  private loop() {
    if (this.reduce || this.running || this.stopped) return;
    this.running = true;
    const step = (now: number) => {
      if (!this.visible || this.stopped) { this.running = false; return; }
      if (now - this.last > 33) { this.t += now - (this.last || now); this.last = now; this.frame(this.t); }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
}

export default function FlutedGlass({ preset }: { preset: "hero" | "band" }) {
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
