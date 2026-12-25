import * as THREE from 'three';
import type {
  AvatarExpressionId,
  BeautyMarkId,
  BrowStyleId,
  CharacterAppearance,
  EyeStyleId,
  FaceTattooId,
  LashStyleId,
  MouthStyleId,
  NoseStyleId,
} from '../types/game';

function drawHeart(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.4);
  ctx.bezierCurveTo(cx - size * 0.9, cy - size * 0.1, cx - size * 0.55, cy - size * 0.85, cx, cy - size * 0.25);
  ctx.bezierCurveTo(cx + size * 0.55, cy - size * 0.85, cx + size * 0.9, cy - size * 0.1, cx, cy + size * 0.4);
  ctx.closePath();
  ctx.fill();
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, spikes = 5) {
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const rad = i % 2 === 0 ? r : r * 0.42;
    const a = (i * Math.PI) / spikes - Math.PI / 2;
    const x = cx + Math.cos(a) * rad;
    const y = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function drawFaceTattoo(
  ctx: CanvasRenderingContext2D,
  kind: FaceTattooId,
  color: string,
  opacity: number
) {
  if (kind === 'none') return;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'heart') {
    drawHeart(ctx, 378, 308, 16);
  } else if (kind === 'star') {
    drawStar(ctx, 378, 304, 14, 5);
  } else if (kind === 'sakura') {
    const cx = 378;
    const cy = 305;
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * 10, cy + Math.sin(a) * 10, 6, 10, a + Math.PI / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'butterfly') {
    const cx = 382;
    const cy = 306;
    ctx.beginPath();
    ctx.ellipse(cx - 10, cy - 6, 11, 7, -0.4, 0, Math.PI * 2);
    ctx.ellipse(cx + 10, cy - 6, 11, 7, 0.4, 0, Math.PI * 2);
    ctx.ellipse(cx - 8, cy + 7, 8, 5, 0.4, 0, Math.PI * 2);
    ctx.ellipse(cx + 8, cy + 7, 8, 5, -0.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'thai_sak_yant') {
    // Traditional minimal Thai Yant forehead geometric dot & arc mark
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(256, 134, 12, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(256, 108);
    ctx.lineTo(256, 144);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 104, 3.5, 0, Math.PI * 2);
    ctx.fill();
    // Side tiny cheek dots
    [234, 278].forEach((x) => {
      ctx.beginPath();
      ctx.arc(x, 136, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (kind === 'lightning') {
    ctx.beginPath();
    ctx.moveTo(378, 286);
    ctx.lineTo(366, 305);
    ctx.lineTo(376, 305);
    ctx.lineTo(368, 324);
    ctx.lineTo(386, 301);
    ctx.lineTo(376, 301);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'teardrop') {
    ctx.beginPath();
    ctx.moveTo(348, 282);
    ctx.quadraticCurveTo(338, 298, 348, 304);
    ctx.quadraticCurveTo(358, 298, 348, 282);
    ctx.fill();
  } else if (kind === 'tribal') {
    ctx.lineWidth = 3.5;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(256 + side * 124, 288);
      ctx.quadraticCurveTo(256 + side * 144, 302, 256 + side * 130, 324);
      ctx.moveTo(256 + side * 112, 300);
      ctx.quadraticCurveTo(256 + side * 126, 310, 256 + side * 118, 326);
      ctx.stroke();
    });
  }

  ctx.restore();
}

function drawEye(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  flip: number,
  opts: {
    eyeStyle: EyeStyleId;
    eyeColor: string;
    eyeSize: number;
    eyeTilt: number;
    pupilSize: number;
    lashStyle: LashStyleId;
    closedWink: boolean;
    sleepy: boolean;
    kawaii: boolean;
    surprised: boolean;
  }
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(opts.eyeTilt * flip);
  const s = opts.eyeSize;
  ctx.scale(s, s);

  if (opts.closedWink) {
    // Adorable curved happy wink arc!
    ctx.strokeStyle = '#1B1410';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-34, 4);
    ctx.quadraticCurveTo(0, -18, 34, 6);
    ctx.stroke();
    // Cute tiny lower wink crease
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-26, 12);
    ctx.quadraticCurveTo(0, -4, 26, 12);
    ctx.globalAlpha = 0.25;
    ctx.stroke();
    ctx.restore();
    return;
  }

  const rx = opts.eyeStyle === 'cat' ? 40 : opts.eyeStyle === 'round' ? 37 : 38;
  const ry = opts.surprised
    ? 40
    : opts.sleepy || opts.eyeStyle === 'sleepy'
      ? 23
      : opts.eyeStyle === 'almond'
        ? 29
        : opts.eyeStyle === 'round'
          ? 36
          : 34;

  // Crisp sclera
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Clip iris inside sclera
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, rx - 1, ry - 1, 0, 0, Math.PI * 2);
  ctx.clip();

  const irisR = opts.surprised ? 22 : opts.eyeStyle === 'anime' || opts.eyeStyle === 'sparkle' ? 27 : 24;
  const ig = ctx.createLinearGradient(0, -irisR, 0, irisR);
  ig.addColorStop(0, '#1A110C');
  ig.addColorStop(0.32, opts.eyeColor);
  ig.addColorStop(1, '#FFF3E0');
  ctx.fillStyle = ig;
  ctx.beginPath();
  ctx.ellipse(0, 2, irisR, irisR * 1.08, 0, 0, Math.PI * 2);
  ctx.fill();

  // Deeper inner iris rim
  ctx.strokeStyle = 'rgba(0,0,0,0.42)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 2, irisR - 1, irisR * 1.06, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Special shape pupils for kawaii styles
  const pScale = opts.pupilSize * (opts.surprised ? 0.78 : 1);
  ctx.fillStyle = '#120D0A';
  if (opts.eyeStyle === 'heart') {
    ctx.fillStyle = '#EC4899';
    drawHeart(ctx, 0, 6, 15 * pScale);
  } else if (opts.eyeStyle === 'kawaii_star') {
    ctx.fillStyle = '#1E1B4B';
    drawStar(ctx, 0, 2, 13 * pScale, 4);
    ctx.fillStyle = '#FDE047';
    drawStar(ctx, 0, 2, 7.5 * pScale, 4);
  } else {
    ctx.beginPath();
    ctx.ellipse(0, 2, 12.5 * pScale, 14.5 * pScale, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Luminous twin catchlights (plus extra sparkle in sparkle/kawaii mode)
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  ctx.beginPath();
  ctx.arc(-8 * flip, -9, opts.eyeStyle === 'sparkle' || opts.kawaii ? 9 : 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(9 * flip, 11, 4.2, 0, Math.PI * 2);
  ctx.fill();
  if (opts.eyeStyle === 'sparkle' || opts.kawaii) {
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    drawStar(ctx, 11 * flip, -10, 5.5, 4);
  }
  ctx.restore();

  // Upper eyelid & lashes
  if (opts.lashStyle !== 'none') {
    ctx.strokeStyle = '#181210';
    ctx.lineCap = 'round';
    ctx.lineWidth = opts.lashStyle === 'dramatic' ? 12 : opts.lashStyle === 'wispy' ? 8 : 7.5;
    ctx.beginPath();
    ctx.ellipse(0, 3, rx, ry + 1, 0, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();

    if (opts.lashStyle === 'dramatic' || opts.lashStyle === 'wispy' || opts.eyeStyle === 'cat') {
      ctx.lineWidth = opts.lashStyle === 'dramatic' ? 5.5 : 4;
      const ox = flip * (rx - 4);
      ctx.beginPath();
      ctx.moveTo(ox, -ry * 0.35);
      ctx.lineTo(ox + flip * 13, -ry * 0.68);
      ctx.moveTo(ox - flip * 7, -ry * 0.62);
      ctx.lineTo(ox + flip * 5, -ry * 0.95);
      if (opts.lashStyle === 'dramatic') {
        ctx.moveTo(ox + flip * 1, -ry * 0.08);
        ctx.lineTo(ox + flip * 12, -ry * 0.28);
      }
      ctx.stroke();
    }
  }

  // Subtle lower lash whisper
  ctx.strokeStyle = 'rgba(30,20,16,0.26)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, -3, rx - 3, ry + 2, 0, Math.PI * 0.22, Math.PI * 0.78);
  ctx.stroke();

  ctx.restore();
}

function drawBrow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  flip: number,
  style: BrowStyleId,
  color: string,
  thickness: number,
  tilt: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt * flip);
  ctx.strokeStyle = color;
  ctx.lineWidth = style === 'thick' ? Math.max(10, thickness + 3) : thickness;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (style === 'straight') {
    ctx.moveTo(-36, 0);
    ctx.lineTo(36, 0);
  } else if (style === 'arched') {
    ctx.moveTo(-38, 6);
    ctx.quadraticCurveTo(0, -18, 38, 8);
  } else if (style === 'curved') {
    ctx.moveTo(-36, 8);
    ctx.quadraticCurveTo(-4, -14, 36, 2);
  } else if (style === 'cute') {
    ctx.moveTo(-30, 8);
    ctx.quadraticCurveTo(0, -10, 32, -2);
  } else {
    ctx.moveTo(-36, 4);
    ctx.quadraticCurveTo(0, -12, 36, 5);
  }
  ctx.stroke();
  ctx.restore();
}

function drawNose(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  style: NoseStyleId,
  size: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size, size);
  ctx.strokeStyle = 'rgba(128, 76, 54, 0.48)';
  ctx.fillStyle = 'rgba(150, 88, 64, 0.25)';
  ctx.lineCap = 'round';
  ctx.lineWidth = 4;

  if (style === 'cute_dot') {
    ctx.fillStyle = 'rgba(210, 120, 112, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'slim') {
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.quadraticCurveTo(3, 2, -6, 6);
    ctx.stroke();
  } else if (style === 'soft') {
    ctx.beginPath();
    ctx.arc(-5, 3, 2.6, 0, Math.PI * 2);
    ctx.arc(5, 3, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(0, -2, 8.5, Math.PI * 0.22, Math.PI * 0.78);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMouth(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  style: MouthStyleId,
  lipColor: string,
  size: number,
  expression: AvatarExpressionId
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size, size);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const effectiveStyle: MouthStyleId =
    expression === 'kiss'
      ? 'kiss'
      : expression === 'surprised'
        ? 'open_happy'
        : expression === 'kawaii'
          ? 'kawaii_cat'
          : expression === 'wink_right'
            ? 'wink_tongue'
            : expression === 'smile'
              ? 'open_happy'
              : style;

  if (effectiveStyle === 'kawaii_cat') {
    ctx.strokeStyle = 'rgba(110, 44, 48, 0.82)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-26, -2);
    ctx.quadraticCurveTo(-13, 14, 0, 0);
    ctx.quadraticCurveTo(13, 14, 26, -2);
    ctx.stroke();
  } else if (effectiveStyle === 'kiss') {
    ctx.fillStyle = lipColor;
    ctx.beginPath();
    ctx.ellipse(-6, -2, 11, 8, -0.2, 0, Math.PI * 2);
    ctx.ellipse(6, -2, 11, 8, 0.2, 0, Math.PI * 2);
    ctx.ellipse(0, 7, 13, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(-3, 5, 5, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (effectiveStyle === 'open_happy') {
    ctx.fillStyle = '#9F1239';
    ctx.beginPath();
    ctx.moveTo(-30, -4);
    ctx.quadraticCurveTo(0, 4, 30, -4);
    ctx.quadraticCurveTo(0, 38, -30, -4);
    ctx.fill();
    // Cute tongue hint
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.ellipse(0, 14, 15, 8, 0, 0, Math.PI);
    ctx.fill();
    // Teeth highlight
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-18, -2, 36, 6);
    ctx.strokeStyle = lipColor;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-32, -4);
    ctx.quadraticCurveTo(0, 4, 32, -4);
    ctx.quadraticCurveTo(0, 40, -32, -4);
    ctx.stroke();
  } else if (effectiveStyle === 'wink_tongue') {
    ctx.strokeStyle = 'rgba(110, 44, 48, 0.85)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(-26, -2);
    ctx.quadraticCurveTo(0, 16, 26, -2);
    ctx.stroke();
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.ellipse(8, 12, 10, 12, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#BE123C';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (effectiveStyle === 'soft_neutral') {
    ctx.strokeStyle = lipColor;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.quadraticCurveTo(0, 6, 24, 0);
    ctx.stroke();
  } else if (effectiveStyle === 'smirk') {
    ctx.strokeStyle = 'rgba(115, 48, 50, 0.8)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-24, 4);
    ctx.quadraticCurveTo(6, 10, 28, -8);
    ctx.stroke();
  } else {
    // Classic sweet natural lip smile
    ctx.fillStyle = lipColor;
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.moveTo(-38, -4);
    ctx.quadraticCurveTo(0, 20, 38, -4);
    ctx.quadraticCurveTo(0, 36, -38, -4);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(128, 54, 56, 0.65)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-40, -6);
    ctx.quadraticCurveTo(0, 21, 40, -6);
    ctx.stroke();
    // Gloss shine
    ctx.fillStyle = 'rgba(255,255,255,0.48)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 11, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function createCustomFaceCanvas(app: CharacterAppearance): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  const expression: AvatarExpressionId = app.expression ?? 'normal';
  const blushAmt = Math.min(
    1,
    (app.blushIntensity ?? 0.52) + (expression === 'kawaii' ? 0.35 : 0)
  );
  const blushHex = app.blushColor ?? '#F47E86';

  // Soft cheek blush
  if (blushAmt > 0.02) {
    const drawBlush = (cx: number, cy: number) => {
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 48);
      g.addColorStop(0, blushHex);
      g.addColorStop(1, 'rgba(248, 152, 156, 0)');
      ctx.save();
      ctx.globalAlpha = blushAmt * 0.62;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 50, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (expression === 'kawaii') {
        ctx.save();
        ctx.strokeStyle = 'rgba(236,72,153,0.45)';
        ctx.lineWidth = 3;
        [-14, 0, 14].forEach((ox) => {
          ctx.beginPath();
          ctx.moveTo(cx + ox - 3, cy + 4);
          ctx.lineTo(cx + ox + 3, cy - 6);
          ctx.stroke();
        });
        ctx.restore();
      }
    };
    drawBlush(132, 294);
    drawBlush(380, 294);
  }

  // Cute freckles across cheeks & nose bridge
  if (app.freckles) {
    ctx.save();
    ctx.fillStyle = 'rgba(130, 74, 48, 0.52)';
    const pts = [
      [148, 286], [164, 294], [154, 304], [176, 288], [186, 300],
      [364, 286], [348, 294], [358, 304], [336, 288], [326, 300],
      [244, 280], [268, 282], [256, 274],
    ];
    pts.forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, 2.8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  // Beauty mark (lunar)
  const mark: BeautyMarkId = app.beautyMark ?? 'none';
  if (mark !== 'none') {
    ctx.fillStyle = '#312018';
    const [mx, my] =
      mark === 'under_eye' ? [174, 284] : mark === 'left_cheek' ? [146, 318] : [366, 318];
    ctx.beginPath();
    ctx.arc(mx, my, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Face tattoo
  drawFaceTattoo(
    ctx,
    app.faceTattoo ?? 'none',
    app.tattooColor ?? '#1E293B',
    app.tattooOpacity ?? 0.78
  );

  // Eyes
  const spacing = app.eyeSpacing ?? 0;
  const eyeY = 240 + (app.eyeOffsetY ?? 0);
  const eyeOpts = {
    eyeStyle: app.eyeStyle ?? 'anime',
    eyeColor: app.eyeColor ?? '#593722',
    eyeSize: app.eyeSize ?? 1.0,
    eyeTilt: app.eyeTilt ?? 0,
    pupilSize: app.pupilSize ?? 1.0,
    lashStyle: app.lashStyle ?? (app.gender === 'female' ? 'wispy' : 'natural'),
    sleepy: expression === 'sleepy',
    kawaii: expression === 'kawaii',
    surprised: expression === 'surprised',
  };
  drawEye(ctx, 184 - spacing, eyeY, -1, {
    ...eyeOpts,
    closedWink: expression === 'wink_left' || expression === 'sleepy',
  });
  drawEye(ctx, 328 + spacing, eyeY, 1, {
    ...eyeOpts,
    closedWink: expression === 'wink_right' || expression === 'sleepy',
  });

  // Eyebrows
  const browY = 176 + (app.browOffsetY ?? 0);
  const browColor = app.browColor ?? app.hairColor ?? '#2C1E16';
  const browThick = app.browThickness ?? (app.gender === 'male' ? 10 : 7.5);
  const browStyle: BrowStyleId = app.browStyle ?? 'soft';
  const browTilt = app.browTilt ?? 0;
  drawBrow(ctx, 182 - spacing * 0.7, browY, -1, browStyle, browColor, browThick, browTilt);
  drawBrow(ctx, 330 + spacing * 0.7, browY, 1, browStyle, browColor, browThick, browTilt);

  // Nose
  drawNose(
    ctx,
    256,
    288 + (app.noseOffsetY ?? 0),
    app.noseStyle ?? 'button',
    app.noseSize ?? 1.0
  );

  // Mouth
  drawMouth(
    ctx,
    256,
    348 + (app.mouthOffsetY ?? 0),
    app.mouthStyle ?? 'smile',
    app.lipColor ?? (app.gender === 'female' ? '#DE6C76' : '#CD7672'),
    app.mouthSize ?? 1.0,
    expression
  );

  // User-authored pixel details are composited into the real face canvas texture.
  // This remains entirely client-side and is included in the local save data.
  if (app.facePixelPaint) {
    try {
      const paint = JSON.parse(app.facePixelPaint) as Record<string, { color: string; opacity: number }>;
      const cell = 512 / 32;
      for (const [index, stroke] of Object.entries(paint)) {
        const n = Number(index);
        if (!Number.isInteger(n) || n < 0 || n >= 1024 || !stroke?.color) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, Number(stroke.opacity) || 0));
        ctx.fillStyle = stroke.color;
        ctx.fillRect((n % 32) * cell, Math.floor(n / 32) * cell, cell, cell);
        ctx.restore();
      }
    } catch { /* Ignore malformed local paint data without breaking avatar rendering. */ }
  }

  return c;
}

export function buildFaceTextureKey(app: CharacterAppearance): string {
  return [
    app.gender,
    app.hairColor,
    app.eyeStyle ?? 'anime',
    app.eyeColor ?? '#593722',
    (app.eyeSize ?? 1).toFixed(2),
    app.eyeSpacing ?? 0,
    app.eyeOffsetY ?? 0,
    (app.eyeTilt ?? 0).toFixed(2),
    (app.pupilSize ?? 1).toFixed(2),
    app.lashStyle ?? '',
    app.browStyle ?? 'soft',
    app.browColor ?? '',
    app.browThickness ?? '',
    app.browOffsetY ?? 0,
    (app.browTilt ?? 0).toFixed(2),
    app.noseStyle ?? 'button',
    (app.noseSize ?? 1).toFixed(2),
    app.noseOffsetY ?? 0,
    app.mouthStyle ?? 'smile',
    app.lipColor ?? '',
    (app.mouthSize ?? 1).toFixed(2),
    app.mouthOffsetY ?? 0,
    (app.blushIntensity ?? 0.52).toFixed(2),
    app.blushColor ?? '',
    app.freckles ? '1' : '0',
    app.beautyMark ?? 'none',
    app.faceTattoo ?? 'none',
    app.tattooColor ?? '',
    (app.tattooOpacity ?? 0.78).toFixed(2),
    app.expression ?? 'normal',
    app.facePixelPaint ?? '',
  ].join('|');
}

export function buildFaceCanvasTexture(app: CharacterAppearance): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(createCustomFaceCanvas(app));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
