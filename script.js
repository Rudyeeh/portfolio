const canvas = document.querySelector("#field");
const context = canvas.getContext("2d");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const pointer = { x: 0, y: 0 };
let width = 0;
let height = 0;
let frame = 0;

function draw(time) {
  const phase = reducedMotion.matches ? 0 : time * 0.00085;
  context.clearRect(0, 0, width, height);
  const radius = Math.min(width, height) * 0.37;
  const centerX = width / 2 + pointer.x * 10;
  const centerY = height / 2 + pointer.y * 10;
  for (let row = 0; row < 21; row += 1) {
    for (let col = 0; col < 48; col += 1) {
      const angle = (col / 48) * Math.PI * 2 + row * 0.13;
      const ring = radius * (0.58 + 0.28 * Math.cos(row * 0.31 + angle * 3 + phase));
      const x = Math.cos(angle) * ring * 1.38;
      const y = Math.sin(angle) * ring * 0.62 + (row - 10) * radius * 0.037;
      const alpha = 0.24 + 0.56 * ((Math.sin(angle + row * 0.19 + phase) + 1) / 2);
      context.fillStyle = `rgba(210, 255, 96, ${alpha})`;
      const size = 1.05 + alpha * 1.25;
      context.fillRect(centerX + x - y * 0.38, centerY + y + x * 0.24, size, size);
    }
  }
}

function animate(time) {
  draw(time);
  frame = requestAnimationFrame(animate);
}

function resize() {
  const bounds = canvas.getBoundingClientRect();
  const scale = Math.min(devicePixelRatio, 2);
  width = bounds.width;
  height = bounds.height;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  context.setTransform(scale, 0, 0, scale, 0, 0);
  draw(0);
}

function updateMotion() {
  cancelAnimationFrame(frame);
  if (reducedMotion.matches) {
    pointer.x = 0;
    pointer.y = 0;
    draw(0);
  } else if (!document.hidden) {
    frame = requestAnimationFrame(animate);
  }
}

if (context) {
  canvas.addEventListener("pointermove", (event) => {
    if (reducedMotion.matches) return;
    const bounds = canvas.getBoundingClientRect();
    pointer.x = (event.clientX - bounds.left) / bounds.width - 0.5;
    pointer.y = (event.clientY - bounds.top) / bounds.height - 0.5;
  });
  canvas.addEventListener("pointerleave", () => {
    pointer.x = 0;
    pointer.y = 0;
  });
  new ResizeObserver(resize).observe(canvas);
  reducedMotion.addEventListener("change", updateMotion);
  document.addEventListener("visibilitychange", updateMotion);
  resize();
  updateMotion();
}
