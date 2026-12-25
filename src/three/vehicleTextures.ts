import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function toTex(c: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeatX > 1 || repeatY > 1) t.repeat.set(repeatX, repeatY);
  t.needsUpdate = true;
  return t;
}

/** Realistic 20-inch machined multi-spoke alloy wheel with tire sidewall & visible red/silver brake caliper */
export function createAlloyWheelTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  const cx = 128;
  const cy = 128;

  // Rubber tire base
  const tireGrad = ctx.createRadialGradient(cx, cy, 80, cx, cy, 128);
  tireGrad.addColorStop(0, '#111827');
  tireGrad.addColorStop(0.6, '#1E293B');
  tireGrad.addColorStop(0.95, '#0F172A');
  tireGrad.addColorStop(1, '#020617');
  ctx.fillStyle = tireGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 128, 0, Math.PI * 2);
  ctx.fill();

  // Inner dark wheel barrel & subtle metallic brake rotor
  ctx.fillStyle = '#0B1120';
  ctx.beginPath();
  ctx.arc(cx, cy, 88, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.stroke();

  // Red performance brake caliper
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(cx, cy, 60, -0.55, 0.55);
  ctx.arc(cx, cy, 42, 0.55, -0.55, true);
  ctx.closePath();
  ctx.fill();

  // Outer machined chrome rim ring
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, 84, 0, Math.PI * 2);
  ctx.stroke();

  // 10 sharp twin Y-spokes
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    [-0.18, 0.18].forEach((offset) => {
      const ang = a + offset;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      const grad = ctx.createLinearGradient(0, -8, 82, 8);
      grad.addColorStop(0, '#94A3B8');
      grad.addColorStop(0.5, '#F8FAFC');
      grad.addColorStop(1, '#64748B');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(18, -5);
      ctx.lineTo(84, -7.5);
      ctx.lineTo(84, 7.5);
      ctx.lineTo(18, 5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
  }

  // Center hub & 5 chrome lug nuts
  ctx.fillStyle = '#1E293B';
  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  return toTex(c);
}

/** Weave pattern for carbon-fiber spoilers, splitters, and side skirts */
export function createCarbonTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64, 64);
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#1F2937' : '#0F172A';
      ctx.fillRect(x, y, 8, 4);
      ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#273449' : '#162032';
      ctx.fillRect(x, y + 4, 8, 4);
    }
  }
  return toTex(c, 4, 4);
}

/** Modern diamond honeycomb front radiator grille texture */
export function createGrilleTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 64);
  ctx.fillStyle = '#090D16';
  ctx.fillRect(0, 0, 128, 64);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  for (let y = -16; y < 80; y += 10) {
    for (let x = -16; x < 144; x += 14) {
      ctx.beginPath();
      ctx.moveTo(x, y + 5);
      ctx.lineTo(x + 7, y);
      ctx.lineTo(x + 14, y + 5);
      ctx.lineTo(x + 7, y + 10);
      ctx.closePath();
      ctx.stroke();
    }
  }
  return toTex(c, 2, 1);
}

/** Crisp Royal Police side livery texture (burgundy-maroon stripe, golden shield, "191 POLICE") */
export function createPoliceLiveryTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 160);
  // Pearlescent white paint base with subtle vertical metallic sheen
  const bodyGrad = ctx.createLinearGradient(0, 0, 0, 160);
  bodyGrad.addColorStop(0, '#FFFFFF');
  bodyGrad.addColorStop(0.45, '#F1F5F9');
  bodyGrad.addColorStop(1, '#E2E8F0');
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(0, 0, 512, 160);

  // Authentic deep burgundy-maroon waist band + gold accent pinstripe
  ctx.fillStyle = '#6E1D2A';
  ctx.fillRect(0, 56, 512, 52);
  ctx.fillStyle = '#D9A033';
  ctx.fillRect(0, 50, 512, 6);
  ctx.fillRect(0, 108, 512, 5);

  // Reflective diagonal safety chevrons at rear corner
  ctx.fillStyle = 'rgba(234, 179, 8, 0.9)';
  for (let x = 398; x < 490; x += 26) {
    ctx.beginPath();
    ctx.moveTo(x, 56);
    ctx.lineTo(x + 13, 56);
    ctx.lineTo(x + 2, 108);
    ctx.lineTo(x - 11, 108);
    ctx.closePath();
    ctx.fill();
  }

  // Door crest emblem (simplified golden-silver star shield)
  ctx.fillStyle = '#D9A033';
  ctx.beginPath();
  ctx.arc(218, 82, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6E1D2A';
  ctx.beginPath();
  ctx.arc(218, 82, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FDE68A';
  ctx.beginPath();
  ctx.arc(218, 82, 8, 0, Math.PI * 2);
  ctx.fill();

  // Bold crisp typography
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('POLICE', 250, 74);
  ctx.fillStyle = '#FDE68A';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('191 · PATRULLA', 250, 96);

  // Subtle door seam lines
  ctx.strokeStyle = 'rgba(15,23,42,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(170, 0);
  ctx.lineTo(170, 160);
  ctx.moveTo(356, 0);
  ctx.lineTo(356, 160);
  ctx.stroke();

  return toTex(c);
}

/** Crisp modern license plate texture */
export function createPlateTexture(text: string, isPolice = false): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(160, 64);
  ctx.fillStyle = isPolice ? '#6E1D2A' : '#F8FAFC';
  ctx.fillRect(0, 0, 160, 64);
  ctx.strokeStyle = isPolice ? '#FDE68A' : '#334155';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 152, 56);
  ctx.fillStyle = isPolice ? '#FFFFFF' : '#0F172A';
  ctx.font = 'bold 28px system-ui, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 80, 34);
  return toTex(c);
}
