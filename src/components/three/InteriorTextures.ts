"use client";

import * as THREE from "three";

export type InteriorModelKey = "ioniq5" | "neira-ev" | "stargazer-cartenz";

export interface InteriorTextureBundle {
  dualScreen: THREE.CanvasTexture;
  climatePanel: THREE.CanvasTexture;
  swLeft: THREE.CanvasTexture;
  swRight: THREE.CanvasTexture;
  qiUsbPanel: THREE.CanvasTexture;
  v2lOutlet: THREE.CanvasTexture;
  visionRoofSky: THREE.CanvasTexture;
  leatherBump: THREE.CanvasTexture;
  perforatedBump: THREE.CanvasTexture;
  pixelTrim: THREE.CanvasTexture;
  pedalStripe: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  return [canvas, ctx];
}

function toColorTexture(canvas: HTMLCanvasElement, repeat?: [number, number]): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  tex.needsUpdate = true;
  return tex;
}

function toDataTexture(canvas: HTMLCanvasElement, repeat: [number, number]): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Crisp 2048x512 Retina Dual-12.3" Panoramic Display UI authentic to each Hyundai Indonesia model. */
function buildDualScreenCanvas(modelId: InteriorModelKey): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(2048, 512);

  if (modelId === "ioniq5") {
    // EXACT WHITE-THEME HYUNDAI IONIQ 5 DUAL 12.3" DISPLAY (matching real IONIQ 5 OS!)
    const bgGrad = ctx.createLinearGradient(0, 0, 2048, 512);
    bgGrad.addColorStop(0, "#ECEFF2");
    bgGrad.addColorStop(0.5, "#F6F8FA");
    bgGrad.addColorStop(1, "#EAEEF2");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 2048, 512);

    // Subtle matte center bezel divider between left AVNT and right Driver Cluster
    ctx.fillStyle = "#D4D8DC";
    ctx.fillRect(1012, 0, 24, 512);

    // Subtle organic contour wave curves on left AVNT screen
    ctx.strokeStyle = "rgba(180, 190, 202, 0.45)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(24, 240 + i * 32);
      ctx.bezierCurveTo(320, 180 + i * 28, 680, 310 + i * 22, 995, 220 + i * 26);
      ctx.stroke();
    }

    // LEFT 12.3" AVNT SCREEN (0..1012)
    ctx.fillStyle = "#3E4752";
    ctx.font = "600 26px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("IONIQ 5", 52, 68);
    ctx.fillStyle = "#6B7685";
    ctx.font = "500 22px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("Bluelink · Connected", 174, 68);

    // Top-right clock on AVNT
    ctx.textAlign = "right";
    ctx.fillStyle = "#222831";
    ctx.font = "500 44px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("10:35", 930, 72);
    ctx.font = "600 18px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillStyle = "#6B7685";
    ctx.fillText("AM", 968, 56);
    ctx.fillText("Wed, May 12", 968, 96);
    ctx.textAlign = "left";

    // Stylized IONIQ 5 3/4 car illustration with glowing emerald EV battery floor pack
    ctx.save();
    ctx.translate(495, 295);
    // Soft floor shadow
    ctx.fillStyle = "rgba(35, 50, 68, 0.14)";
    ctx.beginPath();
    ctx.ellipse(0, 44, 150, 36, -0.08, 0, Math.PI * 2);
    ctx.fill();
    // Glowing green E-GMP battery pack underneath chassis
    const batGrad = ctx.createLinearGradient(-90, 0, 90, 0);
    batGrad.addColorStop(0, "#10B981");
    batGrad.addColorStop(1, "#38BDF8");
    ctx.fillStyle = batGrad;
    ctx.beginPath();
    ctx.roundRect(-84, 6, 168, 32, 12);
    ctx.fill();
    // Sleek cyber-gray IONIQ 5 body silhouette above pack
    ctx.fillStyle = "#D5DCE3";
    ctx.strokeStyle = "#8C98A6";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-125, 10);
    ctx.lineTo(-92, -38);
    ctx.lineTo(35, -42);
    ctx.lineTo(118, -12);
    ctx.lineTo(132, 14);
    ctx.lineTo(-125, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Glass greenhouse
    ctx.fillStyle = "#4B5868";
    ctx.beginPath();
    ctx.moveTo(-78, -32);
    ctx.lineTo(28, -34);
    ctx.lineTo(74, -12);
    ctx.lineTo(-95, -12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Bottom left & right AVNT readouts
    ctx.fillStyle = "#4A5563";
    ctx.font = "500 24px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("Radio / Media Off", 54, 428);
    ctx.fillStyle = "#6B7685";
    ctx.font = "500 20px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("EV Range", 665, 396);
    ctx.fillStyle = "#111827";
    ctx.font = "700 42px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("343 km", 665, 442);

    // RIGHT 12.3" DRIVER INSTRUMENT CLUSTER (1036..2048)
    const cx = 1542;
    // Perspective ADAS highway lane lines in center of white cluster
    ctx.strokeStyle = "#A0AEBE";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 175, 452);
    ctx.lineTo(cx - 52, 232);
    ctx.moveTo(cx + 175, 452);
    ctx.lineTo(cx + 52, 232);
    ctx.stroke();
    // Center dashed lane guide
    ctx.strokeStyle = "#00AAD2";
    ctx.lineWidth = 4;
    ctx.setLineDash([16, 14]);
    ctx.beginPath();
    ctx.moveTo(cx, 440);
    ctx.lineTo(cx, 255);
    ctx.stroke();
    ctx.setLineDash([]);
    // Mini rear-view IONIQ 5 icon in lane center
    ctx.fillStyle = "#2A3441";
    ctx.beginPath();
    ctx.roundRect(cx - 34, 326, 68, 46, 12);
    ctx.fill();
    ctx.fillStyle = "#EF4444";
    ctx.fillRect(cx - 26, 344, 52, 6);

    // Left cluster arc gauge (Speed)
    ctx.strokeStyle = "#CBD5E1";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(1225, 275, 130, Math.PI * 0.72, Math.PI * 1.92);
    ctx.stroke();
    ctx.strokeStyle = "#00AAD2";
    ctx.beginPath();
    ctx.arc(1225, 275, 130, Math.PI * 0.72, Math.PI * 1.05);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#0F172A";
    ctx.font = "700 92px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("0", 1225, 295);
    ctx.fillStyle = "#64748B";
    ctx.font = "600 22px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("km/h", 1225, 336);
    ctx.fillStyle = "#059669";
    ctx.font = "700 22px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("READY", 1225, 122);

    // Right cluster arc gauge (Power / Regen + 343 km Range)
    ctx.strokeStyle = "#CBD5E1";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(1858, 275, 130, Math.PI * 1.08, Math.PI * 2.28);
    ctx.stroke();
    ctx.strokeStyle = "#10B981";
    ctx.beginPath();
    ctx.arc(1858, 275, 130, Math.PI * 1.12, Math.PI * 1.55);
    ctx.stroke();
    ctx.fillStyle = "#0F172A";
    ctx.font = "700 58px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("343", 1858, 282);
    ctx.fillStyle = "#64748B";
    ctx.font = "600 22px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("km · 86%", 1858, 322);

    // Bottom status bar (P R N D + Outside Temp)
    ctx.fillStyle = "#334155";
    ctx.font = "700 24px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("P   R   N   D", cx, 482);
    ctx.fillStyle = "#002C5F";
    ctx.fillRect(cx + 46, 488, 26, 5);
    ctx.textAlign = "left";
    ctx.fillStyle = "#475569";
    ctx.font = "600 22px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("27°C · Jakarta", 1075, 480);
    return canvas;
  }

  // DARK-MODE HYUNDAI ccNC / PANORAMIC DISPLAY (NEIRA EV & STARGAZER Cartenz)
  const isEv = modelId === "neira-ev";
  const bg = ctx.createLinearGradient(0, 0, 2048, 512);
  bg.addColorStop(0, "#0A101A");
  bg.addColorStop(0.5, "#111A29");
  bg.addColorStop(1, "#0B111C");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 2048, 512);

  // Subtle divider between left AVNT and right cluster
  ctx.fillStyle = "#1E293B";
  ctx.fillRect(1018, 0, 12, 512);

  // LEFT AVNT: Jakarta Senayan / Sudirman Navigation Map + Bluelink Media Tiles
  ctx.fillStyle = "#101B2D";
  ctx.beginPath();
  ctx.roundRect(36, 42, 620, 428, 18);
  ctx.fill();
  // Map road grid
  ctx.strokeStyle = "#22344D";
  ctx.lineWidth = 5;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(36, 110 + i * 62);
    ctx.lineTo(656, 86 + i * 64);
    ctx.stroke();
  }
  for (let j = 0; j < 5; j++) {
    ctx.beginPath();
    ctx.moveTo(120 + j * 118, 42);
    ctx.lineTo(155 + j * 112, 470);
    ctx.stroke();
  }
  // Highlighted blue navigation route on Jl. Jend. Sudirman
  ctx.strokeStyle = isEv ? "#00AAD2" : "#3B82F6";
  ctx.lineWidth = 12;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(210, 440);
  ctx.lineTo(295, 290);
  ctx.lineTo(440, 240);
  ctx.lineTo(540, 115);
  ctx.stroke();
  // Car GPS chevron
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.moveTo(295, 266);
  ctx.lineTo(314, 306);
  ctx.lineTo(295, 296);
  ctx.lineTo(276, 306);
  ctx.closePath();
  ctx.fill();
  // Map turn banner
  ctx.fillStyle = "rgba(0, 44, 95, 0.92)";
  ctx.beginPath();
  ctx.roundRect(56, 62, 340, 74, 12);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 24px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("Jl. Jend. Sudirman", 78, 96);
  ctx.fillStyle = "#93C5FD";
  ctx.font = "500 18px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("350 m · Bundaran Senayan", 78, 122);

  // Right widgets on AVNT
  ctx.fillStyle = "#162235";
  ctx.beginPath();
  ctx.roundRect(680, 42, 310, 200, 16);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "600 44px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("10:35", 708, 108);
  ctx.fillStyle = "#94A3B8";
  ctx.font = "500 20px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText(isEv ? "Hyundai NEIRA EV" : "STARGAZER Cartenz", 708, 146);
  ctx.fillStyle = isEv ? "#34D399" : "#38BDF8";
  ctx.font = "600 20px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText(isEv ? "Battery 88% · 460 km" : "Built-in Nav · Bluelink", 708, 206);

  ctx.fillStyle = "#162235";
  ctx.beginPath();
  ctx.roundRect(680, 266, 310, 204, 16);
  ctx.fill();
  ctx.fillStyle = "#E2E8F0";
  ctx.font = "600 22px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("BOSE Premium Audio", 708, 316);
  ctx.fillStyle = "#94A3B8";
  ctx.font = "500 18px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("Wireless Apple CarPlay", 708, 352);
  ctx.fillStyle = "#00AAD2";
  ctx.fillRect(708, 396, 170, 8);
  ctx.fillStyle = "#334155";
  ctx.fillRect(878, 396, 84, 8);

  // RIGHT DRIVER INSTRUMENT CLUSTER (1030..2048)
  const cx = 1540;
  // Twin glowing dial rings
  const accent = isEv ? "#00AAD2" : "#38BDF8";
  for (const [gx, val, unit, label] of [
    [1220, "0", "km/h", isEv ? "READY" : "DRIVE"],
    [1860, isEv ? "88%" : "0.8", isEv ? "460 km" : "x1000 RPM", isEv ? "REGEN LV2" : "NORMAL"],
  ] as const) {
    ctx.strokeStyle = "#1E293B";
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(gx, 268, 134, Math.PI * 0.75, Math.PI * 2.25);
    ctx.stroke();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(gx, 268, 134, Math.PI * 0.75, Math.PI * (isEv ? 1.85 : 1.18));
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 80px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(val, gx, 286);
    ctx.fillStyle = "#94A3B8";
    ctx.font = "600 22px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(unit, gx, 326);
    ctx.fillStyle = isEv ? "#34D399" : "#38BDF8";
    ctx.font = "700 20px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(label, gx, 110);
  }

  // SmartSense center ADAS lane guidance
  ctx.strokeStyle = "#00AAD2";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 115, 435);
  ctx.lineTo(cx - 38, 195);
  ctx.moveTo(cx + 115, 435);
  ctx.lineTo(cx + 38, 195);
  ctx.stroke();
  ctx.fillStyle = "#E2E8F0";
  ctx.beginPath();
  ctx.roundRect(cx - 28, 305, 56, 42, 10);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "700 22px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText(isEv ? "P  R  N  D" : "P  R  N  D  S", cx, 475);
  ctx.textAlign = "left";
  return canvas;
}

/** Crisp 1024x256 Capacitive Climate & Shortcut Control Panel texture per model. */
function buildClimatePanelCanvas(modelId: InteriorModelKey): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(1024, 256);

  if (modelId === "ioniq5") {
    // Top row: brushed aluminum shortcut strip (exact match to IMG_0705.jpeg!)
    const aluGrad = ctx.createLinearGradient(0, 0, 1024, 0);
    aluGrad.addColorStop(0, "#9CA3AF");
    aluGrad.addColorStop(0.5, "#C7CDD4");
    aluGrad.addColorStop(1, "#9BA2AE");
    ctx.fillStyle = aluGrad;
    ctx.fillRect(0, 0, 1024, 72);

    ctx.fillStyle = "#22272E";
    ctx.font = "700 20px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "center";
    const shortcuts = ["MAP", "NAV", "★", "RADIO", "MEDIA", "SEEK", "TRACK", "SETUP"];
    shortcuts.forEach((lbl, i) => {
      ctx.fillText(lbl, 86 + i * 118, 44);
    });

    // Bottom row: deep gloss-black capacitive climate bar (18.0° ... AUTO ... 23.0° + EV START/STOP circle!)
    ctx.fillStyle = "#0C0F14";
    ctx.fillRect(0, 72, 1024, 184);

    // Left temp readout (18.0°)
    ctx.fillStyle = "#E2F1FF";
    ctx.font = "600 54px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("18.0°", 42, 182);
    // Blue/red capacitive arrows
    ctx.fillStyle = "#38BDF8";
    ctx.fillRect(190, 168, 22, 6);
    ctx.fillStyle = "#F87171";
    ctx.fillRect(190, 134, 22, 6);

    // Center climate icons
    ctx.textAlign = "center";
    ctx.fillStyle = "#94A3B8";
    ctx.font = "600 22px 'Plus Jakarta Sans', system-ui, sans-serif";
    const icons = ["FRONT", "REAR", "FAN -", "FAN +", "AUTO", "A/C", "SYNC"];
    icons.forEach((ic, idx) => {
      ctx.fillStyle = ic === "AUTO" || ic === "A/C" ? "#38BDF8" : "#CBD5E1";
      ctx.fillText(ic, 285 + idx * 72, 174);
    });

    // Right temp readout (23.0°)
    ctx.fillStyle = "#E2F1FF";
    ctx.font = "600 54px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("23.0°", 812, 182);

    // Circular EV START / STOP button on far right
    ctx.strokeStyle = "#CBD5E1";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(954, 164, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#18202C";
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "700 18px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("EV", 954, 156);
    ctx.font = "600 13px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText("START/STOP", 954, 178);
    ctx.textAlign = "left";
    return canvas;
  }

  // NEIRA EV & STARGAZER Cartenz glossy dark dual-zone climate panel
  ctx.fillStyle = "#0B0E14";
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = "#1F2937";
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 1008, 240);

  ctx.textAlign = "center";
  ctx.fillStyle = "#E0F2FE";
  ctx.font = "600 62px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText(modelId === "neira-ev" ? "21.5°" : "22.0°", 185, 148);
  ctx.fillText(modelId === "neira-ev" ? "22.0°" : "AUTO", 840, 148);

  ctx.fillStyle = "#00AAD2";
  ctx.font = "700 24px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText(modelId === "neira-ev" ? "AUTO  ·  A/C  ·  SYNC  ·  IONIZER" : "FRONT  ·  A/C  ·  REAR AC  ·  CLEAN AIR", 512, 112);

  // Crisp illuminated fan speed bar
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = i < 4 ? "#00AAD2" : "#334155";
    ctx.fillRect(388 + i * 36, 152, 24, 34);
  }
  ctx.textAlign = "left";
  return canvas;
}

/** Crisp Steering Wheel Button Pod micro-icon texture (left = audio/voice, right = SmartSense ADAS). */
function buildSteeringPodCanvas(side: "left" | "right"): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(256, 192);
  ctx.fillStyle = "#12151B";
  ctx.fillRect(0, 0, 256, 192);
  ctx.strokeStyle = "#2A303B";
  ctx.lineWidth = 4;
  ctx.strokeRect(8, 8, 240, 176);

  // Subtle metallic rocker divider lines
  ctx.fillStyle = "#4B5563";
  ctx.fillRect(88, 26, 4, 140);
  ctx.fillRect(164, 26, 4, 140);

  ctx.fillStyle = "#E5E7EB";
  ctx.font = "700 22px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.textAlign = "center";
  if (side === "left") {
    ctx.fillText("MODE", 48, 68);
    ctx.fillText("VOL", 126, 68);
    ctx.fillText("SEEK", 206, 68);
    ctx.fillStyle = "#9CA3AF";
    ctx.fillText("VOICE", 48, 140);
    ctx.fillText("+ / -", 126, 140);
    ctx.fillText("CALL", 206, 140);
  } else {
    ctx.fillText("CRUISE", 48, 68);
    ctx.fillText("RES+", 126, 68);
    ctx.fillText("LFA", 206, 68);
    ctx.fillStyle = "#9CA3AF";
    ctx.fillText("MENU", 48, 140);
    ctx.fillText("SET-", 126, 140);
    ctx.fillText("DIST", 206, 140);
  }
  return canvas;
}

/** Organic fine automotive leatherette micro-grain bump map (kills flat cartoon plastic instantly!). */
function buildLeatherGrainBump(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(256, 256);
  const img = ctx.createImageData(256, 256);
  // Deterministic hash noise for smooth leather pebble cells
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const n1 = Math.sin(x * 0.42 + Math.cos(y * 0.37) * 2.1) * Math.cos(y * 0.45 + Math.sin(x * 0.31) * 1.9);
      const n2 = Math.sin((x + y) * 0.85) * 0.35;
      const v = Math.max(0, Math.min(255, Math.floor(128 + (n1 * 0.65 + n2 * 0.35) * 48)));
      const idx = (y * 256 + x) * 4;
      img.data[idx] = v;
      img.data[idx + 1] = v;
      img.data[idx + 2] = v;
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** Perforated Nappa automotive seat leather bump map (for seats & steering grips). */
function buildPerforatedLeatherBump(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = "#9A9A9A";
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = "#2E2E2E";
  const step = 12;
  for (let y = 6; y < 256; y += step) {
    for (let x = 6; x < 256; x += step) {
      const ox = (Math.floor(y / step) % 2) * (step / 2);
      ctx.beginPath();
      ctx.arc((x + ox) % 256, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return canvas;
}

/** IONIQ 5 signature silver-gray pixel-perforated lower door trim texture (visible in IMG_0705.jpeg!). */
function buildPixelTrimCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(512, 64);
  ctx.fillStyle = "#484E57";
  ctx.fillRect(0, 0, 512, 64);
  ctx.fillStyle = "#B8C0CA";
  for (let x = 10; x < 502; x += 12) {
    for (let y = 14; y < 52; y += 12) {
      ctx.fillRect(x, y, 6, 6);
    }
  }
  return canvas;
}

/** Brushed stainless steel pedal texture with crisp black rubber anti-slip grip bars. */
function buildPedalStripeCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(128, 256);
  ctx.fillStyle = "#B8BFC8";
  ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = "#181B20";
  for (let y = 18; y < 240; y += 26) {
    ctx.beginPath();
    ctx.roundRect(14, y, 100, 12, 5);
    ctx.fill();
  }
  return canvas;
}

/** Photo 4: Universal Island twin circular USB-A charging ports + amber Qi wireless indicator LED. */
function buildQiUsbPanelCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(512, 128);
  ctx.fillStyle = "#14161A";
  ctx.fillRect(0, 0, 512, 128);

  // Twin circular recessed USB-A ports (left & right)
  for (const cx of [104, 408]) {
    ctx.strokeStyle = "#2F3540";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, 64, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#0E1014";
    ctx.fill();
    // Metallic USB-A slot
    ctx.fillStyle = "#B8C0CC";
    ctx.fillRect(cx - 22, 46, 44, 18);
    ctx.fillStyle = "#1E2430";
    ctx.fillRect(cx - 17, 50, 34, 10);
    ctx.fillStyle = "#E2E8F0";
    ctx.fillRect(cx - 14, 52, 28, 4);
    // Charging icon below port
    ctx.strokeStyle = "#CBD5E1";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 10, 74, 20, 14);
    ctx.fillStyle = "#E2E8F0";
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("⚡", cx, 85);
  }

  // Center recessed Qi indicator badge with warm glowing amber charging LED
  ctx.fillStyle = "#0B0D11";
  ctx.strokeStyle = "#2E343E";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(198, 36, 116, 56, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#E5E7EB";
  ctx.font = "600 28px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("qi", 238, 74);
  // Glowing amber charging LED dot
  ctx.fillStyle = "#F59E0B";
  ctx.shadowColor = "#F59E0B";
  ctx.shadowBlur = 12;
  ctx.fillRect(274, 57, 14, 14);
  ctx.shadowBlur = 0;
  return canvas;
}

/** Photo 2: Row 2 under-seat Indoor 220V V2L Power Outlet (hinged V2L flap + Schuko 220V socket). */
function buildV2lOutletCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.fillStyle = "#16181D";
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = "#2C313B";
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 492, 236);

  // Left protective V2L icon flap
  ctx.fillStyle = "#1D2128";
  ctx.beginPath();
  ctx.roundRect(34, 38, 194, 180, 12);
  ctx.fill();
  ctx.strokeStyle = "#3A414E";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#E2E8F0";
  ctx.font = "700 32px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("V2L", 131, 116);
  ctx.fillStyle = "#94A3B8";
  ctx.font = "600 20px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("220V · 16A", 131, 156);
  ctx.fillStyle = "#38BDF8";
  ctx.fillRect(88, 178, 86, 6);

  // Right recessed circular Schuko 220V twin-pin power outlet
  ctx.fillStyle = "#0B0D10";
  ctx.beginPath();
  ctx.arc(368, 128, 82, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#3C4452";
  ctx.lineWidth = 5;
  ctx.stroke();
  // Grounding clips (top & bottom)
  ctx.fillStyle = "#C5CCD6";
  ctx.fillRect(360, 52, 16, 18);
  ctx.fillRect(360, 186, 16, 18);
  // Twin circular 220V pin sockets
  ctx.fillStyle = "#020304";
  ctx.beginPath();
  ctx.arc(334, 128, 14, 0, Math.PI * 2);
  ctx.arc(402, 128, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#64748B";
  ctx.lineWidth = 2;
  ctx.stroke();
  return canvas;
}

/** Photo 3 & 7: Single-pane Panoramic Vision Roof tinted sky glass with soft sunlit clouds. */
function buildVisionRoofSkyCanvas(): HTMLCanvasElement {
  const [canvas, ctx] = makeCanvas(1024, 1024);
  // Tinted panoramic glass cerulean daylight-to-horizon sky gradient (matches Photo 3 & 7!)
  const grad = ctx.createLinearGradient(0, 0, 1024, 1024);
  grad.addColorStop(0, "#4B7AA8");
  grad.addColorStop(0.45, "#6E9CC4");
  grad.addColorStop(0.8, "#94B7D1");
  grad.addColorStop(1, "#B8C7D4");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Soft warm sunlit wispy cirrus clouds across the tinted Vision Roof glass
  for (const [cx, cy, rx, ry, col] of [
    [340, 320, 290, 68, "rgba(255, 232, 214, 0.34)"],
    [680, 490, 330, 82, "rgba(255, 224, 206, 0.30)"],
    [470, 690, 270, 62, "rgba(245, 248, 255, 0.28)"],
    [760, 250, 220, 50, "rgba(255, 240, 230, 0.24)"],
  ] as const) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.18);
    const rg = ctx.createRadialGradient(0, 0, 10, 0, 0, rx);
    rg.addColorStop(0, col);
    rg.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = rg;
    ctx.scale(1, ry / rx);
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle dark perimeter ceramic frit border around glass edge (real automotive Vision Roof detail!)
  ctx.strokeStyle = "rgba(18, 22, 28, 0.72)";
  ctx.lineWidth = 36;
  ctx.strokeRect(18, 18, 988, 988);
  return canvas;
}

export function createInteriorTextureBundle(modelId: InteriorModelKey): InteriorTextureBundle {
  const dualScreen = toColorTexture(buildDualScreenCanvas(modelId));
  const climatePanel = toColorTexture(buildClimatePanelCanvas(modelId));
  const swLeft = toColorTexture(buildSteeringPodCanvas("left"));
  const swRight = toColorTexture(buildSteeringPodCanvas("right"));
  const qiUsbPanel = toColorTexture(buildQiUsbPanelCanvas());
  const v2lOutlet = toColorTexture(buildV2lOutletCanvas());
  const visionRoofSky = toColorTexture(buildVisionRoofSkyCanvas());
  const leatherBump = toDataTexture(buildLeatherGrainBump(), [6, 6]);
  const perforatedBump = toDataTexture(buildPerforatedLeatherBump(), [10, 10]);
  const pixelTrim = toColorTexture(buildPixelTrimCanvas(), [3, 1]);
  const pedalStripe = toColorTexture(buildPedalStripeCanvas(), [1, 1]);

  return {
    dualScreen,
    climatePanel,
    swLeft,
    swRight,
    qiUsbPanel,
    v2lOutlet,
    visionRoofSky,
    leatherBump,
    perforatedBump,
    pixelTrim,
    pedalStripe,
    dispose: () => {
      dualScreen.dispose();
      climatePanel.dispose();
      swLeft.dispose();
      swRight.dispose();
      qiUsbPanel.dispose();
      v2lOutlet.dispose();
      visionRoofSky.dispose();
      leatherBump.dispose();
      perforatedBump.dispose();
      pixelTrim.dispose();
      pedalStripe.dispose();
    },
  };
}
