"use client";

import { useRef, useState } from "react";
import { svgaLib } from "./ArtPreview";
import { fileInput } from "./ui";

const ICON = 256; // px, square: the gift box icon
const sleep = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

// The gift's SVGA, and its gift box icon made from it: a frame from the middle of the animation, cropped to what's
// drawn, saved as a PNG in a hidden "icon" field. So a gift needs only its SVGA; the app shows the icon still and
// plays the SVGA when the gift is tapped or sent.
export function SvgaGiftInput({ required }: { required?: boolean }) {
  const icon = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<{ busy?: boolean; error?: string; preview?: string }>({});

  async function choose(file: File | undefined) {
    if (icon.current) icon.current.value = "";
    setState({});
    if (!file) return;
    setState({ busy: true });
    try {
      const png = await stillOf(file);
      const dt = new DataTransfer();
      dt.items.add(new File([png], "icon.png", { type: "image/png" }));
      icon.current!.files = dt.files;
      setState({ preview: URL.createObjectURL(png) });
    } catch {
      setState({ error: "Couldn't read this SVGA. Check it's an SVGA 2.x file." });
    }
  }

  return (
    <div className="grid gap-1">
      <input name="effect" type="file" required={required} accept=".svga" onChange={(e) => choose(e.target.files?.[0])} className={fileInput} />
      <input ref={icon} name="icon" type="file" accept="image/png" hidden tabIndex={-1} aria-hidden />
      {state.busy && <span className="text-xs text-muted">Making the icon…</span>}
      {state.error && <span className="text-xs text-danger" role="alert">{state.error}</span>}
      {state.preview && (
        <span className="flex items-center gap-2 text-xs text-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={state.preview} alt="Gift box icon made from the SVGA" className="h-10 w-10 rounded bg-black/40 object-contain" />
          Icon in the gift box
        </span>
      )}
    </div>
  );
}

// Draws frames from 30-70% of the animation off screen and keeps the one with the most drawn, cropped and centred.
async function stillOf(file: File): Promise<Blob> {
  const SVGA = await svgaLib();
  const box = document.createElement("div");
  box.style.cssText = "position:fixed;left:-10000px;top:0;width:480px;height:480px";
  document.body.appendChild(box);
  const url = URL.createObjectURL(file);
  try {
    const item = await new Promise<{ frames: number }>((ok, fail) => new SVGA.Parser(box).load(url, (v) => ok(v as { frames: number }), fail));
    const player = new SVGA.Player(box);
    player.setContentMode("AspectFit");
    player.setVideoItem(item);
    const canvas = box.querySelector("canvas");
    if (!canvas || item.frames < 1) throw new Error("nothing to draw");
    const frames = [0.3, 0.4, 0.5, 0.6, 0.7].map((p) => Math.floor(p * (item.frames - 1)));
    let best: { n: number; frame: number; box: [number, number, number, number] } | null = null;
    // Its pictures decode in the background: try again for a few seconds until a frame shows something.
    for (let tries = 0; tries < 10 && !best; tries++) {
      await sleep(300);
      for (const frame of frames) {
        player.stepToFrame(frame, false);
        const drawn = drawnBox(canvas);
        if (drawn && (!best || drawn.n > best.n)) best = { ...drawn, frame };
      }
    }
    if (!best) throw new Error("blank");
    player.stepToFrame(best.frame, false);
    const [x, y, w, h] = best.box;
    const out = document.createElement("canvas");
    out.width = out.height = ICON;
    const k = ICON / Math.max(w, h);
    out.getContext("2d")!.drawImage(canvas, x, y, w, h, (ICON - w * k) / 2, (ICON - h * k) / 2, w * k, h * k);
    return await new Promise<Blob>((ok, fail) => out.toBlob((b) => (b ? ok(b) : fail(new Error("no png"))), "image/png"));
  } finally {
    URL.revokeObjectURL(url);
    box.remove();
  }
}

// How many pixels are drawn on the canvas, and the box around them (null if it's empty).
function drawnBox(canvas: HTMLCanvasElement) {
  const { width: W, height: H } = canvas;
  const px = canvas.getContext("2d")!.getImageData(0, 0, W, H).data;
  let n = 0, x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (px[(y * W + x) * 4 + 3]! > 16) {
        n++;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  return n ? { n, box: [x0, y0, x1 - x0 + 1, y1 - y0 + 1] as [number, number, number, number] } : null;
}
