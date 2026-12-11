import { useEffect, useRef } from "react";

// Tiny sprites on a shared two-pixel grid. Only the occasional bright star grows rays.
const sprites = [
  ["#"],
  [" # ", "###", " # "],
  ["# #", " # ", "# #"],
  [" # ", "# #", " # "],
  ["  #  ", "  #  ", "#####", "  #  ", "  #  "],
];
const colors = ["#fff", "#fff", "#fff", "#ffefb6", "#637aca", "#f7faff"];

function spark(ctx: CanvasRenderingContext2D, x: number, y: number, shape: number) {
  const sprite = sprites[shape]!;
  const center = Math.floor(sprite.length / 2);
  for (const [j, row] of sprite.entries()) {
    for (let i = 0; i < row.length; i++) {
      if (row[i] === "#") ctx.fillRect(x + i - center, y + j - center, 1, 1);
    }
  }
}

function makeStar() {
  return {
    x: Math.random(),
    y: Math.random(),
    shape: Math.random() < 0.78 ? 0 : 1 + Math.floor(Math.random() * (sprites.length - 1)),
    brightness: 0.45 + Math.random() * 0.55,
    phase: Math.random() * Math.PI * 2,
    frequency: 0.8 + Math.random() * 2.1,
    color: colors[Math.floor(Math.random() * colors.length)]!,
  };
}

function makeComet(start: number) {
  return {
    start,
    x: 0.25 + Math.random() * 0.85,
    y: 0.04 + Math.random() * 0.5,
    angle: -0.28 - Math.random() * 0.36,
    duration: 1600 + Math.random() * 1200,
    length: 47 + Math.random() * 53,
  };
}

function drawComet(
  ctx: CanvasRenderingContext2D,
  comet: ReturnType<typeof makeComet>,
  progress: number,
  width: number,
  height: number,
) {
  const distance = Math.min(width * 0.65, comet.length * 3);
  const length = Math.min(width * 0.36, comet.length);
  const dx = Math.cos(comet.angle),
    dy = Math.sin(comet.angle);
  const x = Math.round(comet.x * width - distance * progress * dx);
  const y = Math.round(comet.y * height - distance * progress * dy);
  const alpha = Math.sin(Math.PI * progress);
  for (let i = 0; i < length; i++) {
    const age = i / length;
    ctx.globalAlpha = alpha * (1 - age);
    ctx.fillStyle = age < 0.35 ? "#fff" : "#cef1ff";
    ctx.fillRect(x + Math.round(i * dx), y + Math.round(i * dy), 1, age < 0.24 ? 2 : 1);
  }
  for (let i = 0; i < 16; i++) {
    const age = (progress * 3 + i * 0.618) % 1;
    ctx.globalAlpha = alpha * (1 - age);
    ctx.fillRect(x + Math.round(age * length * dx), y + Math.round(age * (length * dy + Math.sin(i * 17) * 7)), 1, 1);
  }
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#fff";
  spark(ctx, x, y, 4);
}

export function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const stars: ReturnType<typeof makeStar>[] = [];
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0,
      height = 0,
      count = 0;
    let frame = 0,
      last = 0,
      visible = false;

    let comet = makeComet(performance.now() + 650);
    const paint = (now: number) => {
      ctx.clearRect(0, 0, width, height);
      for (let i = 0; i < count; i++) {
        const star = stars[i]!;
        const wave = 0.5 + 0.5 * Math.sin(star.phase + now * 0.001 * star.frequency);
        const level = Math.round(wave * 4);
        const sprite = level >= 3 ? star.shape : 0;
        ctx.fillStyle = star.color;
        ctx.globalAlpha = star.brightness * (0.16 + 0.21 * level);
        spark(ctx, Math.floor(star.x * width), Math.floor(star.y * height), sprite);
      }
      if (reduced.matches || now < comet.start) return;
      const progress = (now - comet.start) / comet.duration;
      if (progress >= 1) comet = makeComet(now + 1100 + Math.random() * 3000);
      else drawComet(ctx, comet, progress, width, height);
    };
    const animate = (now: number) => {
      if (now - last >= 1000 / 24) {
        paint(now);
        last = now;
      }
      frame = requestAnimationFrame(animate);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      if (!visible || document.hidden) return;
      paint(performance.now());
      if (!reduced.matches) frame = requestAnimationFrame(animate);
    };
    const resize = new ResizeObserver(() => {
      // Integer drawing coordinates and nearest-neighbor upscaling keep every edge crisp.
      width = canvas.width = Math.ceil(canvas.clientWidth / 2);
      height = canvas.height = Math.ceil(canvas.clientHeight / 2);
      count = Math.min(240, Math.round((width * height) / 1750));
      while (stars.length < count) stars.push(makeStar());
      update();
    });
    const observer = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      update();
    });
    resize.observe(canvas);
    observer.observe(canvas);
    document.addEventListener("visibilitychange", update);
    reduced.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      document.removeEventListener("visibilitychange", update);
      reduced.removeEventListener("change", update);
    };
  }, []);
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="starfield pixel pointer-events-none absolute inset-x-0 top-0 -z-1 w-full"
    />
  );
}
