/* Desktop lunar detail restored; independent moderate planet and light mobile profiles. */
(function (root) {
  const sizes = [1024, 2048, 4096, 8192, 16384];
  function choose(
    request,
    {
      touch = false,
      maxTextureSize = 4096,
      compatible = false,
      angularRadiusPx = 0,
      body = "m301",
    } = {},
  ) {
    const lunar = body === "m301";
    // Preserve desktop lunar quality from v6. Planet profiles are independent.
    const moderateMobile =
      touch && ["mercury"].includes(body) && request === "high";
    const originalMars = body === "mars";
    const wanted = originalMars
      ? touch || request === "eco"
        ? 1024
        : 2048
      : moderateMobile
        ? 2048
        : touch || request === "eco"
          ? 1024
          : request === "preview"
            ? 2048
            : !lunar
              ? request === "high"
                ? 4096
                : 2048
              : request === "full"
                ? 16384
                : request === "high"
                  ? 8192
                  : compatible
                    ? 4096
                    : angularRadiusPx >= 260
                      ? 16384
                      : 8192;
    const size =
      sizes.filter((x) => x <= Math.min(wanted, maxTextureSize)).pop() ||
      Math.min(1024, maxTextureSize);
    const normalSize = Math.min(
      touch || request === "eco" ? 1024 : lunar ? 8192 : 2048,
      size,
    );
    return {
      size,
      normalSize,
      segments:
        touch || request === "eco"
          ? 96
          : !lunar
            ? 160
            : compatible
              ? 192
              : size >= 16384
                ? 1024
                : size >= 8192
                  ? 768
                  : size >= 4096
                    ? 384
                    : 192,
      ppd:
        touch || request === "eco"
          ? 1
          : !lunar
            ? 2
            : size >= 16384
              ? 16
              : size >= 8192
                ? 8
                : 4,
      textureBytes: Math.ceil(
        (((size * size) / 2 + (normalSize * normalSize) / 2) * 4 * 4) / 3,
      ),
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
