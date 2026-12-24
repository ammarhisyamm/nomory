import {
  MEAL_TYPES,
  formatDateLabel,
  formatTimeLabel,
  mealImage,
  mealThumb,
  type Meal,
} from "./meals";
import type { Recap } from "./recap";

// 9:16 so the card drops straight into an Instagram / WhatsApp story.
const WIDTH = 1080;
const HEIGHT = 1920;

const COLORS = {
  cream: "#FFF7EE",
  orange: "#FF5A1F",
  sunny: "#FFC400",
  ink: "#2B1D14",
  muted: "#7A6658",
  card: "#FFFFFF",
};

function loadImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  size: number,
) {
  const scale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  ctx.drawImage(img, x + (size - w) / 2, y + (size - h) / 2, w, h);
}

/** Shortens text with an ellipsis so it fits on one line. */
function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}

/** Wraps text into at most `maxLines` lines. */
function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth || !line) {
      line = next;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = fitText(
    ctx,
    `${kept[maxLines - 1]} ${lines.slice(maxLines).join(" ")}`,
    maxWidth,
  );
  return kept;
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  filled: boolean,
) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? r : r * 0.45;
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    ctx.lineTo(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
  }
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = COLORS.sunny;
    ctx.fill();
  } else {
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#E8DCCD";
    ctx.stroke();
  }
}

async function ensureFonts() {
  if (typeof document === "undefined" || !document.fonts) return;
  try {
    await Promise.all([
      document.fonts.load('800 96px "Baloo 2"'),
      document.fonts.load('700 40px "Baloo 2"'),
      document.fonts.load('500 36px "Satoshi"'),
    ]);
  } catch {
    // System fonts are a fine fallback for the card.
  }
}

/** Renders a story-sized PNG card for one meal. */
export async function renderMealShareCard(meal: Meal): Promise<Blob> {
  await ensureFonts();
  const [photo, logo] = await Promise.all([
    loadImage(mealImage(meal)),
    loadImage("/icons/icon-192.png?v=3"),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable");

  paintBackground(ctx);

  const display = '"Baloo 2", "Satoshi", system-ui, sans-serif';
  const body = '"Satoshi", "Baloo 2", system-ui, sans-serif';

  // Header: logo + wordmark.
  if (logo) {
    ctx.save();
    roundedRect(ctx, 90, 120, 96, 96, 28);
    ctx.clip();
    ctx.drawImage(logo, 90, 120, 96, 96);
    ctx.restore();
  }
  ctx.fillStyle = COLORS.ink;
  ctx.font = `800 64px ${display}`;
  ctx.textBaseline = "middle";
  ctx.fillText("nomory", logo ? 208 : 90, 172);

  const typeLabel = MEAL_TYPES.find((type) => type.value === meal.mealType)?.label ?? "Meal";
  ctx.font = `700 34px ${display}`;
  const pillText = typeLabel.toUpperCase();
  const pillWidth = ctx.measureText(pillText).width + 64;
  roundedRect(ctx, WIDTH - 90 - pillWidth, 136, pillWidth, 72, 36);
  ctx.fillStyle = COLORS.orange;
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.fillText(pillText, WIDTH - 90 - pillWidth / 2, 174);
  ctx.textAlign = "left";

  // Photo sticker with white border and soft shadow, slightly tilted.
  const size = 820;
  const px = (WIDTH - size) / 2;
  const py = 300;
  ctx.save();
  ctx.translate(WIDTH / 2, py + size / 2);
  ctx.rotate((-2.5 * Math.PI) / 180);
  ctx.translate(-WIDTH / 2, -(py + size / 2));
  ctx.shadowColor = "rgba(80, 40, 10, 0.22)";
  ctx.shadowBlur = 60;
  ctx.shadowOffsetY = 24;
  roundedRect(ctx, px - 24, py - 24, size + 48, size + 48, 88);
  ctx.fillStyle = COLORS.card;
  ctx.fill();
  ctx.shadowColor = "transparent";
  roundedRect(ctx, px, py, size, size, 68);
  ctx.clip();
  if (photo) {
    drawCover(ctx, photo, px, py, size);
  } else {
    ctx.fillStyle = "#FFE7D6";
    ctx.fillRect(px, py, size, size);
  }
  ctx.restore();

  // Title + details.
  let y = py + size + 150;
  ctx.fillStyle = COLORS.ink;
  ctx.font = `800 92px ${display}`;
  ctx.textBaseline = "alphabetic";
  const title = meal.mealName.trim() || `${typeLabel} memory`;
  for (const line of wrapText(ctx, title, WIDTH - 180, 2)) {
    ctx.fillText(line, 90, y);
    y += 96;
  }

  ctx.font = `500 40px ${body}`;
  ctx.fillStyle = COLORS.muted;
  const when = `${formatDateLabel(meal.mealDate, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · ${formatTimeLabel(meal.mealTime)}`;
  ctx.fillText(fitText(ctx, when, WIDTH - 180), 90, y + 4);
  y += 84;

  if (meal.rating > 0) {
    for (let i = 0; i < 5; i += 1) drawStar(ctx, 122 + i * 72, y - 4, 30, i < meal.rating);
    y += 84;
  }

  const facts: string[] = [];
  if (meal.location.trim()) facts.push(meal.location.trim());
  if (meal.price > 0) facts.push(`Rp${new Intl.NumberFormat("id-ID").format(meal.price)}`);
  ctx.font = `700 40px ${body}`;
  ctx.fillStyle = COLORS.ink;
  for (const fact of facts) {
    ctx.beginPath();
    ctx.arc(104, y - 14, 12, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.orange;
    ctx.fill();
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(fitText(ctx, fact, WIDTH - 220), 136, y);
    y += 60;
  }

  if (meal.note.trim() && y < HEIGHT - 260) {
    ctx.font = `500 38px ${body}`;
    ctx.fillStyle = COLORS.muted;
    const maxLines = Math.max(1, Math.min(3, Math.floor((HEIGHT - 240 - y) / 52)));
    y += 10;
    for (const line of wrapText(ctx, `“${meal.note.trim()}”`, WIDTH - 180, maxLines)) {
      ctx.fillText(line, 90, y);
      y += 52;
    }
  }

  // Footer.
  ctx.font = `700 36px ${display}`;
  ctx.fillStyle = COLORS.orange;
  ctx.textAlign = "center";
  ctx.fillText("Your meals, remembered · nomory.site", WIDTH / 2, HEIGHT - 110);
  ctx.textAlign = "left";

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Export failed"))),
      "image/png",
    );
  });
}

function slug(value: string) {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "meal"
  );
}

export type ShareResult = "shared" | "downloaded" | "cancelled";

/**
 * Opens the native share sheet with an image when the browser can share
 * files (most phones), otherwise downloads the PNG.
 */
export async function shareImage(
  blob: Blob,
  fileName: string,
  title: string,
): Promise<ShareResult> {
  const file = new File([blob], fileName, { type: "image/png" });
  const shareData: ShareData = { files: [file], title };
  if (typeof navigator !== "undefined" && navigator.canShare?.(shareData)) {
    try {
      await navigator.share(shareData);
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
      // Fall through to download when the share sheet fails for other reasons.
    }
  }
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return "downloaded";
}

export async function shareMealCard(meal: Meal): Promise<ShareResult> {
  const blob = await renderMealShareCard(meal);
  const fileName = `nomory-${slug(meal.mealName || meal.mealType)}-${meal.mealDate}.png`;
  return shareImage(blob, fileName, meal.mealName || "My Nomory memory");
}

/** Soft colour field: a radial blob whose alpha falls off smoothly (no hard rings). */
function paintBlob(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rgb: [number, number, number],
  alpha: number,
) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  for (let step = 0; step <= 8; step += 1) {
    const t = step / 8;
    const falloff = (1 - t) * (1 - t) * (3 - 2 * (1 - t)) * (1 - t * 0.15);
    glow.addColorStop(t, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(alpha * falloff).toFixed(3)})`);
  }
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

let grainTile: HTMLCanvasElement | null = null;

/** Monochrome film grain, laid over the gradient so it never bands. */
function paintGrain(ctx: CanvasRenderingContext2D, opacity: number) {
  if (!grainTile) {
    grainTile = document.createElement("canvas");
    grainTile.width = 256;
    grainTile.height = 256;
    const tileCtx = grainTile.getContext("2d");
    if (!tileCtx) return;
    const data = tileCtx.createImageData(256, 256);
    for (let i = 0; i < data.data.length; i += 4) {
      const v = Math.random() * 255;
      data.data[i] = v;
      data.data[i + 1] = v;
      data.data[i + 2] = v;
      data.data[i + 3] = 255;
    }
    tileCtx.putImageData(data, 0, 0);
  }
  const pattern = ctx.createPattern(grainTile, "repeat");
  if (!pattern) return;
  ctx.save();
  ctx.globalCompositeOperation = "overlay";
  ctx.globalAlpha = opacity;
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.restore();
}

function paintBackground(ctx: CanvasRenderingContext2D, backdrop?: HTMLImageElement | null) {
  if (backdrop) {
    // Codex-generated grain gradient, cropped to fill the 9:16 card.
    const scale = Math.max(WIDTH / backdrop.width, HEIGHT / backdrop.height);
    const w = backdrop.width * scale;
    const h = backdrop.height * scale;
    ctx.drawImage(backdrop, (WIDTH - w) / 2, (HEIGHT - h) / 2, w, h);
    return;
  }
  ctx.fillStyle = "#F6F1EC";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  paintBlob(ctx, WIDTH * 0.92, 60, 980, [236, 90, 46], 0.62);
  paintBlob(ctx, WIDTH * 0.45, 260, 760, [244, 173, 92], 0.42);
  paintBlob(ctx, -60, HEIGHT * 0.78, 1000, [168, 154, 216], 0.4);
  paintBlob(ctx, WIDTH * 0.9, HEIGHT * 0.96, 760, [236, 158, 211], 0.3);
  paintGrain(ctx, 0.16);
}

/** Story-sized recap: photo collage plus the headline numbers. */
export async function renderRecapCard(recap: Recap): Promise<Blob> {
  await ensureFonts();
  const photos = await Promise.all(
    recap.collage.slice(0, 6).map((meal) => loadImage(mealThumb(meal) || mealImage(meal))),
  );
  const [logo, backdrop] = await Promise.all([
    loadImage("/icons/icon-192.png?v=3"),
    loadImage("/recap-bg/bg-glow.jpg"),
  ]);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable");
  paintBackground(ctx, backdrop);
  const display = '"Baloo 2", "Satoshi", system-ui, sans-serif';
  const body = '"Satoshi", "Baloo 2", system-ui, sans-serif';

  if (logo) {
    ctx.save();
    roundedRect(ctx, 90, 120, 96, 96, 28);
    ctx.clip();
    ctx.drawImage(logo, 90, 120, 96, 96);
    ctx.restore();
  }
  ctx.fillStyle = COLORS.ink;
  ctx.textBaseline = "middle";
  ctx.font = `800 64px ${display}`;
  ctx.fillText("nomory", logo ? 208 : 90, 172);

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = COLORS.orange;
  ctx.font = `700 44px ${display}`;
  ctx.fillText(recap.period.kind === "year" ? "MY YEAR IN FOOD" : "MY MONTH IN FOOD", 90, 330);
  ctx.fillStyle = COLORS.ink;
  ctx.font = `800 104px ${display}`;
  ctx.letterSpacing = "-2.5px";
  ctx.fillText(fitText(ctx, recap.label, WIDTH - 180), 90, 440);
  ctx.letterSpacing = "0px";

  // 3x2 tilted photo collage.
  const tile = 270;
  const gap = 30;
  const startX = (WIDTH - (tile * 3 + gap * 2)) / 2;
  photos.forEach((photo, index) => {
    const col = index % 3;
    const row = Math.floor(index / 3);
    const x = startX + col * (tile + gap);
    const y = 520 + row * (tile + gap);
    ctx.save();
    ctx.translate(x + tile / 2, y + tile / 2);
    ctx.rotate(((index % 2 === 0 ? -1 : 1) * (2 + (index % 3)) * Math.PI) / 180);
    ctx.translate(-(x + tile / 2), -(y + tile / 2));
    ctx.shadowColor = "rgba(80, 40, 10, 0.18)";
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    roundedRect(ctx, x - 10, y - 10, tile + 20, tile + 20, 48);
    ctx.fillStyle = COLORS.card;
    ctx.fill();
    ctx.shadowColor = "transparent";
    roundedRect(ctx, x, y, tile, tile, 38);
    ctx.clip();
    if (photo) drawCover(ctx, photo, x, y, tile);
    else {
      ctx.fillStyle = "#FFE7D6";
      ctx.fillRect(x, y, tile, tile);
    }
    ctx.restore();
  });

  const statsTop = photos.length > 3 ? 1180 : photos.length ? 880 : 560;
  const stats: [string, string][] = [
    [String(recap.totalMeals), recap.totalMeals === 1 ? "meal saved" : "meals saved"],
    [String(recap.daysLogged), recap.daysLogged === 1 ? "day logged" : "days logged"],
    [String(recap.longestStreak), "day best streak"],
    [
      recap.totalSpent
        ? `Rp${new Intl.NumberFormat("id-ID", { notation: "compact" }).format(recap.totalSpent)}`
        : "—",
      "spent on food",
    ],
  ];
  const cardW = (WIDTH - 180 - 30) / 2;
  stats.forEach(([value, label], index) => {
    const x = 90 + (index % 2) * (cardW + 30);
    const y = statsTop + Math.floor(index / 2) * 200;
    roundedRect(ctx, x, y, cardW, 170, 40);
    ctx.fillStyle = index === 0 ? COLORS.orange : COLORS.card;
    ctx.fill();
    ctx.fillStyle = index === 0 ? "#FFFFFF" : COLORS.ink;
    ctx.font = `800 76px ${display}`;
    ctx.letterSpacing = "-3px";
    ctx.fillText(fitText(ctx, value, cardW - 60), x + 32, y + 92);
    ctx.letterSpacing = "0px";
    ctx.font = `500 32px ${body}`;
    ctx.fillStyle = index === 0 ? "rgba(255,255,255,0.88)" : COLORS.muted;
    ctx.fillText(label, x + 32, y + 140);
  });

  let y = statsTop + 440;
  ctx.font = `700 40px ${body}`;
  ctx.fillStyle = COLORS.ink;
  const lines: string[] = [];
  if (recap.topDish) lines.push(`Can't stop eating: ${recap.topDish.name}`);
  if (recap.topPlace) lines.push(`Go-to spot: ${recap.topPlace.place}`);
  if (recap.topRated?.mealName) lines.push(`Best bite: ${recap.topRated.mealName}`);
  for (const line of lines.slice(0, 3)) {
    if (y > HEIGHT - 180) break;
    ctx.beginPath();
    ctx.arc(104, y - 14, 12, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.orange;
    ctx.fill();
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(fitText(ctx, line, WIDTH - 220), 136, y);
    y += 64;
  }

  ctx.font = `700 36px ${display}`;
  ctx.fillStyle = COLORS.orange;
  ctx.textAlign = "center";
  ctx.fillText("Your meals, remembered · nomory.site", WIDTH / 2, HEIGHT - 110);
  ctx.textAlign = "left";

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Export failed"))),
      "image/png",
    );
  });
}

export async function shareRecapCard(recap: Recap): Promise<ShareResult> {
  const blob = await renderRecapCard(recap);
  return shareImage(blob, `nomory-recap-${slug(recap.label)}.png`, `My ${recap.label} in food`);
}
