/* Radios aproximados: las fuentes y sus incertidumbres acompañan cada ficha. */
(function (root) {
  "use strict";
  const SOLAR_RADIUS_KM = 695700;
  const stars = [
    { id: "star-proxima", name: "Próxima Centauri", type: "Enana roja", solarRadius: 0.14, temperatureK: 3050, color: "#ffad78", note: "Radio aproximado; estrella de baja masa con actividad magnética.", sources: ["https://arxiv.org/abs/1609.03449"] },
    { id: "sun", name: "Sol", type: "Estrella de secuencia principal", solarRadius: 1, temperatureK: 5772, color: "#fff0d5", note: "Se usa el radio solar nominal de 695.700 km como referencia.", sources: ["https://science.nasa.gov/sun/facts/", "https://arxiv.org/abs/1510.07674"] },
    { id: "star-sirius", name: "Sirio A", type: "Estrella de secuencia principal", solarRadius: 1.713, temperatureK: 9845, color: "#dce9ff", note: "Radio 1,713 ± 0,009 radios solares; temperatura 9.845 ± 64 K (Davis y colaboradores).", sources: ["https://arxiv.org/abs/1010.3790"] },
    { id: "star-zeta-puppis", name: "Zeta Puppis (Naos)", type: "Supergigante azul · O4", solarRadius: 18.6, temperatureK: 40000, color: "#a8c4ff", note: "Ejemplo de estrella O muy caliente. Temperatura aproximada de 40.000 ± 1.000 K (Bouret y colaboradores). Se adopta un radio de 18,6 radios solares del modelo de Cohen y colaboradores; el radio depende del modelo y de la distancia.", sources: ["https://arxiv.org/abs/1205.3075", "https://academic.oup.com/mnras/article/405/4/2391/1046502"] },
    { id: "star-arcturus", name: "Arturo", type: "Gigante roja", solarRadius: 25.4, temperatureK: 4286, color: "#ffd09a", note: "Radio 25,4 ± 0,2 radios solares; temperatura 4.286 ± 30 K (Ramírez y Allende Prieto).", sources: ["https://arxiv.org/abs/1109.4425"] },
    { id: "star-antares", name: "Antares", type: "Supergigante roja", solarRadius: 680, temperatureK: 3700, color: "#ffb583", note: "Radio aproximado de 680 radios solares en el estudio interferométrico citado. Su atmósfera es extensa y variable; la temperatura se muestra redondeada.", sources: ["https://doi.org/10.1051/0004-6361/201321063"] },
    { id: "star-betelgeuse", name: "Betelgeuse", type: "Supergigante roja", solarRadius: 764, temperatureK: 3650, color: "#ffad79", note: "Estimación de Joyce y colaboradores: 764 radios solares, con incertidumbre de +116/−62. No es un tamaño fijo ni la única estimación publicada.", sources: ["https://arxiv.org/abs/2006.09837", "https://assets.science.nasa.gov/content/dam/science/missions/hubble/releases/2022/08/STScI-01GA6PQQ0RZEDP76CKEDD01A74.pdf"] },
  ].map(star => Object.freeze({ ...star, radius: star.solarRadius * SOLAR_RADIUS_KM, star: true }));
  function layout(bodies) {
    const valid = bodies.filter(b => Number.isFinite(b.radius) && b.radius > 0);
    if (!valid.length) return { entries: [], span: 1, maxRadiusKm: 1 };
    const maxRadiusKm = Math.max(...valid.map(b => b.radius));
    let x = 0;
    const stellar = valid.every(body => body.star || body.id === "sun");
    const entries = valid.map((body, index) => {
      const radius = body.radius / maxRadiusKm;
      x += radius;
      const next = valid[index + 1];
      const gapAfter = next ? (stellar ? .6 : .28) + (stellar ? .75 : .25) * (radius + next.radius / maxRadiusKm) : 0;
      const item = { body, radius, x, gapAfter };
      x += radius + gapAfter;
      return item;
    });
    const span = x;
    entries.forEach(item => { item.x -= span / 2; });
    return { entries, span, maxRadiusKm };
  }
  root.StellarComparisonData = Object.freeze({ stars: Object.freeze(stars), solarRadiusKm: SOLAR_RADIUS_KM, layout });
})(window);
