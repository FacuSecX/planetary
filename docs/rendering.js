/* Visual effects use camera-relative coordinates. No absolute solar-system
   position is added in the atmosphere vertex shader, avoiding float32 jitter. */
(function (root) {
  "use strict";
  const atmosphereVertex = `
varying vec3 viewPoint;
varying vec3 viewNormal;
void main() {
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  viewPoint = p.xyz;
  viewNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * p;
}`;
  // Front-facing aerial perspective: a faint surface contribution plus a
  // stronger, smoothly extinguished limb. Sun direction controls both.
  const atmosphereFragment = `
uniform vec3 tint;
uniform vec3 sunDirectionView;
uniform float density;
uniform float surfaceGlow;
varying vec3 viewPoint;
varying vec3 viewNormal;
void main() {
  vec3 n = normalize(viewNormal);
  vec3 eye = normalize(-viewPoint);
  float mu = clamp(dot(n, eye), 0.0, 1.0);
  float rim = pow(1.0 - mu, 2.2);
  float lit = smoothstep(-0.14, 0.25, dot(n, normalize(sunDirectionView)));
  float edgeFade = smoothstep(0.0, 0.12, mu);
  float limb = rim * density * (0.035 + 0.965 * lit);
  float aerial = surfaceGlow * (0.12 + 0.88 * pow(1.0 - mu, 1.4)) * lit;
  gl_FragColor = vec4(tint, clamp((limb + aerial) * edgeFade, 0.0, 0.62));
}`;
  const atmospheres = {
    earth: {
      color: "#69a7ff",
      scale: 1.025,
      density: 0.48,
      surfaceGlow: 0.035,
      bodyGain: 1.025,
    },
    venus: {
      color: "#e8d5ad",
      scale: 1.022,
      density: 0.48,
      surfaceGlow: 0.055,
      bodyGain: 1.025,
    },
    mars: {
      color: "#d6a083",
      scale: 1.012,
      density: 0.2,
      surfaceGlow: 0.012,
      bodyGain: 1.008,
    },
    jupiter: {
      color: "#d6c6b0",
      scale: 1.012,
      density: 0.25,
      surfaceGlow: 0.022,
      bodyGain: 1.015,
    },
    saturn: {
      color: "#dbcba8",
      scale: 1.014,
      density: 0.25,
      surfaceGlow: 0.025,
      bodyGain: 1.015,
    },
    uranus: {
      color: "#a3d3da",
      scale: 1.018,
      density: 0.3,
      surfaceGlow: 0.025,
      bodyGain: 1.018,
    },
    neptune: {
      color: "#80b5e8",
      scale: 1.02,
      density: 0.3,
      surfaceGlow: 0.022,
      bodyGain: 1.018,
    },
    m606: {
      color: "#d8b17b",
      scale: 1.03,
      density: 0.48,
      surfaceGlow: 0.045,
      bodyGain: 1.025,
    },
    pluto: {
      color: "#8dbae9",
      scale: 1.04,
      density: 0.22,
      surfaceGlow: 0.004,
      bodyGain: 1.003,
    },
  };
  const smooth = (a, b, x) => {
    const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  function flareStrength(distanceAu, alignmentCos) {
    if (
      !Number.isFinite(distanceAu) ||
      distanceAu < 0 ||
      !Number.isFinite(alignmentCos) ||
      distanceAu >= 70
    )
      return 0;
    const angle =
      (Math.acos(Math.max(-1, Math.min(1, alignmentCos))) * 180) / Math.PI;
    if (angle >= 32) return 0;
    const facing = 1 - smooth(4, 32, angle),
      fade = 1 - smooth(40, 70, distanceAu);
    return (0.98 * facing * fade) / (1 + 0.38 * Math.log1p(distanceAu / 0.5));
  }
  function atmosphereAlpha(mu, lightDot, profile) {
    mu = Math.max(0, Math.min(1, mu));
    const lit = smooth(-0.14, 0.25, lightDot),
      rim = Math.pow(1 - mu, 2.2),
      edge = smooth(0, 0.12, mu);
    return Math.min(
      0.62,
      edge *
        (rim * profile.density * (0.035 + 0.965 * lit) +
          profile.surfaceGlow * (0.12 + 0.88 * Math.pow(1 - mu, 1.4)) * lit),
    );
  }
  // Optical beam is rendered once, in screen pixels, at the projected Sun.
  // No frame-wide veil or ghost circles. Exposure may exceed 1 at 200% gain.
  function flareAlpha(radiusFraction, exposure) {
    const r = Math.max(0, radiusFraction);
    if (r >= 1 || !Number.isFinite(exposure) || exposure <= 0) return 0;
    const profile =
      5 * Math.exp(-r / 0.028) +
      0.8 * Math.exp(-r / 0.16) +
      0.08 * Math.pow(1 - r, 3);
    return 1 - Math.exp(-exposure * profile);
  }
  function paintFlare(ctx, x, y, radius, exposure) {
    if (!(exposure > 0) || !(radius > 0)) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const halo = ctx.createRadialGradient(x, y, 0, x, y, radius);
    for (let i = 0; i <= 40; i++) {
      const r = i / 40,
        alpha = flareAlpha(r, exposure);
      const green = Math.round(250 - 50 * Math.min(1, r * 2)),
        blue = Math.round(229 - 112 * Math.min(1, r * 2));
      halo.addColorStop(r, `rgba(255,${green},${blue},${alpha})`);
    }
    ctx.fillStyle = halo;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.translate(x, y);
    for (const [angle, length, weight] of [
      [-0.3, 1.45, 1],
      [1.27, 0.82, 0.5],
    ]) {
      ctx.save();
      ctx.rotate(angle);
      const len = radius * length,
        w = Math.min(4, 1.3 + exposure) * weight;
      const ray = ctx.createLinearGradient(-len, 0, len, 0),
        alpha = 1 - Math.exp(-exposure * 0.85 * weight);
      ray.addColorStop(0, "rgba(255,234,189,0)");
      ray.addColorStop(0.46, `rgba(255,234,189,${alpha * 0.48})`);
      ray.addColorStop(0.5, `rgba(255,251,226,${alpha})`);
      ray.addColorStop(0.54, `rgba(255,234,189,${alpha * 0.48})`);
      ray.addColorStop(1, "rgba(255,234,189,0)");
      ctx.fillStyle = ray;
      ctx.beginPath();
      ctx.moveTo(-len, 0);
      ctx.lineTo(-len * 0.12, -w * 0.3);
      ctx.lineTo(0, -w);
      ctx.lineTo(len * 0.12, -w * 0.3);
      ctx.lineTo(len, 0);
      ctx.lineTo(len * 0.12, w * 0.3);
      ctx.lineTo(0, w);
      ctx.lineTo(-len * 0.12, w * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
  function sampleHeight(data, width, height, u, v) {
    const x = (((u % 1) + 1) % 1) * width - 0.5,
      y = Math.max(0, Math.min(height - 1, (1 - v) * height - 0.5)),
      ix = Math.floor(x),
      iy = Math.floor(y),
      fx = x - ix,
      fy = y - iy;
    const at = (xx, yy) =>
      data[Math.min(height - 1, yy) * width + (((xx % width) + width) % width)];
    return (
      (1 - fy) * ((1 - fx) * at(ix, iy) + fx * at(ix + 1, iy)) +
      fy * ((1 - fx) * at(ix, iy + 1) + fx * at(ix + 1, iy + 1))
    );
  }
  root.Visuals = Object.freeze({
    atmosphereVertex,
    atmosphereFragment,
    atmospheres,
    flareStrength,
    sampleHeight,
    flareAlpha,
    paintFlare,
    atmosphereAlpha,
  });
})(globalThis);
