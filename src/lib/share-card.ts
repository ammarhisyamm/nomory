import { MEAL_TYPES, formatDateLabel, formatTimeLabel, mealImage, type Meal } from "./meals";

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

  // Background: cream with warm glows.
  ctx.fillStyle = COLORS.cream;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const glow = ctx.createRadialGradient(WIDTH * 0.85, 120, 40, WIDTH * 0.85, 120, 900);
  glow.addColorStop(0, "rgba(255, 196, 0, 0.42)");
  glow.addColorStop(1, "rgba(255, 196, 0, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  const glow2 = ctx.createRadialGradient(80, HEIGHT - 200, 40, 80, HEIGHT - 200, 800);
  glow2.addColorStop(0, "rgba(255, 90, 31, 0.22)");
  glow2.addColorStop(1, "rgba(255, 90, 31, 0)");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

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
 * Opens the native share sheet with the card image when the browser can
 * share files (most phones), otherwise downloads the PNG.
 */
export async function shareMealCard(meal: Meal): Promise<ShareResult> {
  const blob = await renderMealShareCard(meal);
  const fileName = `nomory-${slug(meal.mealName || meal.mealType)}-${meal.mealDate}.png`;
  const file = new File([blob], fileName, { type: "image/png" });
  const shareData: ShareData = {
    files: [file],
    title: meal.mealName || "My Nomory memory",
  };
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
