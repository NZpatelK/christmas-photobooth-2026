"use client";

import { heart, sparkle, star } from "./draw";

/**
 * Illustrated placeholder "photos" used for the homepage preview and template
 * thumbnails — so we never ship stock photos of real people.
 */
const SCENES = [
  ["#f7c9b6", "#e88e7a"],
  ["#cfe3d6", "#7fb79a"],
  ["#f5dfa7", "#e2a95a"],
  ["#e8c6d6", "#c47a9a"],
  ["#c9dcef", "#7ea6cf"],
  ["#f3d1c1", "#d5876d"],
  ["#d7e6c6", "#94b878"],
  ["#f2d7a8", "#d79b56"],
];

export function makeSamplePhoto(index: number, owner: "host" | "guest"): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 480;
  c.height = 360;
  const ctx = c.getContext("2d")!;
  const [a, b] = SCENES[(index + (owner === "guest" ? 4 : 0)) % SCENES.length];
  const g = ctx.createLinearGradient(0, 0, 480, 360);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 480, 360);

  // bokeh lights
  for (let i = 0; i < 14; i++) {
    const x = (i * 97 + index * 53) % 480;
    const y = (i * 61 + index * 29) % 150;
    ctx.fillStyle = `rgba(255,255,255,${0.12 + (i % 4) * 0.05})`;
    ctx.beginPath();
    ctx.arc(x, y, 8 + (i % 5) * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // a friendly silhouette, leaning toward the seam where the two photos meet
  const seamX = owner === "host" ? 480 : 0;
  const cx = owner === "host" ? 300 : 180;
  ctx.fillStyle = "rgba(43,32,27,0.82)";
  ctx.beginPath();
  ctx.arc(cx, 170, 62, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx, 380, 130, 140, 0, Math.PI, 0);
  ctx.fill();
  // santa / bobble hat
  ctx.fillStyle = owner === "host" ? "#c42a45" : "#17523e";
  ctx.beginPath();
  ctx.moveTo(cx - 66, 140);
  ctx.quadraticCurveTo(cx, 40, cx + 80, 92);
  ctx.lineTo(cx + 64, 140);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#fbf6ec";
  ctx.beginPath();
  ctx.roundRect(cx - 72, 130, 144, 26, 13);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + 82, 92, 16, 0, Math.PI * 2);
  ctx.fill();

  // pose props — each one lines up with the partner's photo across the seam
  const pose = index % 4;
  const toward = owner === "host" ? 1 : -1;
  if (pose === 0) {
    // half a heart each: the two halves meet at the seam
    heart(ctx, seamX, 250, 150, "#ff5c7a"); // the canvas edge cuts it in half
  }
  if (pose === 1) {
    ctx.strokeStyle = "#fbf6ec";
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, 176, 30, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
    sparkle(ctx, seamX - toward * 40, 90, 22, "#fff6d5");
  }
  if (pose === 2) {
    ctx.fillStyle = "#fbf6ec";
    ctx.beginPath();
    ctx.arc(cx - 22, 162, 11, 0, Math.PI * 2);
    ctx.arc(cx + 22, 168, 7, 0, Math.PI * 2);
    ctx.fill();
    star(ctx, cx - toward * 140, 100, 20, "#ffe29a");
  }
  if (pose === 3) {
    // a kiss blown across the seam
    for (let k = 0; k < 3; k++) {
      const x = owner === "host" ? 380 + k * 45 : 20 + k * 45;
      heart(ctx, x, 150 - k * 22, 26 + k * 4, k % 2 ? "#ff8aa0" : "#ff5c7a", 0.2 * toward);
    }
  }
  return c;
}

export function samplePhotos() {
  return {
    host: [0, 1, 2, 3].map((i) => makeSamplePhoto(i, "host")),
    guest: [0, 1, 2, 3].map((i) => makeSamplePhoto(i, "guest")),
  };
}
