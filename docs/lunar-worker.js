/* Displaces the lunar mesh from signed LOLA measurements in a background worker. */
importScripts("lunar-detail.js");
self.onmessage = (e) => {
  const { positions, uvs, heights, width, height, radius } = e.data,
    p = new Float32Array(positions),
    uv = new Float32Array(uvs),
    data = new Int16Array(heights);
  for (let i = 0; i < p.length / 3; i++) {
    const h = LunarDetail.sample(data, width, height, uv[2 * i], uv[2 * i + 1]),
      j = i * 3,
      n = Math.hypot(p[j], p[j + 1], p[j + 2]),
      s = (1 + h / radius) / n;
    p[j] *= s;
    p[j + 1] *= s;
    p[j + 2] *= s;
  }
  self.postMessage({ positions: p.buffer }, [p.buffer]);
};
