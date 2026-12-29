import React, { useEffect, useRef } from "react";

export default function Paper({ finish }) {
  const canvas = useRef(null);
  useEffect(() => {
    const el = canvas.current;
    el.focus({ preventScroll: true });
    const ctx = el.getContext("2d");
    const w = (el.width = innerWidth),
      h = (el.height = innerHeight);
    // Cache the paper grain once so it stays still as the edge moves.
    const sheet = document.createElement("canvas");
    sheet.width = w;
    sheet.height = h;
    const paper = sheet.getContext("2d");
    const pixels = paper.createImageData(w, h);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const grain = Math.random() * 22;
      pixels.data[i] = 253 - grain;
      pixels.data[i + 1] = 238 - grain;
      pixels.data[i + 2] = 204 - grain;
      pixels.data[i + 3] = 255;
    }
    paper.putImageData(pixels, 0, 0);
    paper.textAlign = "center";
    paper.fillStyle = "#164333";
    const size = Math.min(105, w / 7);
    paper.font = "italic " + size + "px Georgia";
    paper.fillText("Food Rescue", w / 2, h * 0.47);
    paper.font = "bold " + Math.min(16, w / 28) + "px system-ui";
    paper.fillText(
      "S H A R E   •   R E S C U E   •   R E P E A T",
      w / 2,
      h * 0.47 + 52,
    );
    paper.strokeStyle = "#86512077";
    paper.setLineDash([6, 5]);
    paper.strokeRect(18, 18, w - 36, h - 36);
    const readingTime = 3000;
    const burnDuration = 3200;
    let start;
    function begin() {
      if (start !== undefined) return;
      clearTimeout(timer);
      start = performance.now();
      el.style.cursor = "default";
      frame = requestAnimationFrame(draw);
    }
    const timer = setTimeout(begin, readingTime);
    el.addEventListener("click", begin);
    el.style.cursor = "pointer";
    let frame;
    function draw(now) {
      const t = Math.max(0, (now - start) / burnDuration);
      if (t >= 1) {
        finish();
        return;
      }
      ctx.drawImage(sheet, 0, 0);
      if (t > 0) {
        const edge = new Path2D();
        const radius = Math.hypot(w, h) * 0.85 * t;
        for (let i = 0; i < 960; i++) {
          const a = (i * Math.PI) / 480;
          const wave =
            Math.sin(a * 7 + t * 3) * 0.07 +
            Math.sin(a * 13 - t * 5) * 0.043 +
            Math.cos(a * 35 + t * 7) * 0.023 +
            Math.sin(a * 89 - t * 12) * 0.013 +
            Math.cos(a * 211) * 0.008;
          const r = radius * (1 + wave);
          edge.lineTo(w * 0.5 + r * Math.cos(a), h * 0.52 + r * Math.sin(a));
        }
        edge.closePath();
        ctx.save();
        ctx.lineJoin = "round";
        for (const [width, color] of [
          [68, "#8c491e27"],
          [44, "#a14b1c77"],
          [30, "#542712"],
          [21, "#271309"],
          [11, "#ef5210"],
          [5, "#ffda66"],
        ]) {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.stroke(edge);
        }
        ctx.globalCompositeOperation = "destination-out";
        ctx.fill(edge);
        ctx.restore();
      }
      frame = requestAnimationFrame(draw);
    }
    ctx.drawImage(sheet, 0, 0);
    return () => {
      clearTimeout(timer);
      el.removeEventListener("click", begin);
      cancelAnimationFrame(frame);
    };
  }, [finish]);
  return (
    <div className="paper">
      <canvas
        ref={canvas}
        role="button"
        tabIndex={0}
        aria-label="Start intro animation"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            e.currentTarget.click();
          }
        }}
      />
    </div>
  );
}
