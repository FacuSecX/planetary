/* Measured lunar assets; quality selection never creates additional surface detail. */
(function (root) {
  const sizes = [2048, 4096, 8192, 16384];
  function choose(
    request,
    {
      touch = false,
      maxTextureSize = 4096,
      compatible = false,
      angularRadiusPx = 0,
    } = {},
  ) {
    let wanted =
      request === "full"
        ? 16384
        : request === "high"
          ? 8192
          : compatible || touch
            ? 4096
            : angularRadiusPx >= 260
              ? 16384
              : 8192;
    const size =
      sizes.filter((x) => x <= Math.min(wanted, maxTextureSize)).pop() ||
      Math.min(2048, maxTextureSize);
    return {
      size,
      normalSize: Math.min(8192, size),
      segments: compatible
        ? 192
        : touch
          ? 384
          : size >= 16384
            ? 1024
            : size >= 8192
              ? 768
              : size >= 4096
                ? 384
                : 192,
      ppd: size >= 16384 ? 16 : size >= 8192 ? 8 : 4,
    };
  }
  function decode(buffer, width = 0) {
    const data = new Int16Array(buffer);
    if (width)
      for (let i = 0; i < data.length; i++)
        if (i % width) data[i] += data[i - 1];
    return data;
  }
  function sample(data, w, h, u, v) {
    const x = (((u % 1) + 1) % 1) * w - 0.5,
      y = Math.max(0, Math.min(h - 1, (1 - v) * h - 0.5)),
      ix = Math.floor(x),
      iy = Math.floor(y),
      fx = x - ix,
      fy = y - iy;
    const at = (xx, yy) => data[Math.min(h - 1, yy) * w + (((xx % w) + w) % w)];
    return (
      ((1 - fy) * ((1 - fx) * at(ix, iy) + fx * at(ix + 1, iy)) +
        fy * ((1 - fx) * at(ix, iy + 1) + fx * at(ix + 1, iy + 1))) *
      0.0005
    );
  }
  root.LunarDetail = Object.freeze({ sizes, choose, decode, sample });
})(globalThis);
