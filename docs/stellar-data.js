/* Radios aproximados: las fuentes y sus incertidumbres acompañan cada ficha. */
(function (root) {
  "use strict";
  const SOLAR_RADIUS_KM = 695700;
  const stars = [
    { id: "star-proxima", name: "Próxima Centauri", type: "Enana roja", solarRadius: 0.14, temperatureK: 3050, color: "#ffad78", note: "Radio aproximado; estrella de baja masa con actividad magnética.", sources: ["https://arxiv.org/abs/1609.03449"] },
    { id: "sun", name: "Sol", type: "Estrella de secuencia principal", solarRadius: 1, temperatureK: 5772, color: "#fff0d5", note: "Se usa el radio solar nominal de 695.700 km como referencia.", sources: ["https://science.nasa.gov/sun/facts/", "https://arxiv.org/abs/1510.07674"] },
    { id: "star-sirius", name: "Sirio A", type: "Estrella de secuencia principal", solarRadius: 1.713, temperatureK: 9845, color: "#dce9ff", note: "Radio 1,713 ± 0,009 radios solares; temperatura 9.845 ± 64 K (Davis y colaboradores).", sources: ["https://arxiv.org/abs/1010.3790"] },
    { id: "star-arcturus", name: "Arturo", type: "Gigante roja", solarRadius: 25.4, temperatureK: 4286, color: "#ffd09a", note: "Radio 25,4 ± 0,2 radios solares; temperatura 4.286 ± 30 K (Ramírez y Allende Prieto).", sources: ["https://arxiv.org/abs/1109.4425"] },
    { id: "star-antares", name: "Antares", type: "Supergigante roja", solarRadius: 680, temperatureK: 3700, color: "#ffb583", note: "Radio aproximado de 680 radios solares en el estudio interferométrico citado. Su atmósfera es extensa y variable; la temperatura se muestra redondeada.", sources: ["https://doi.org/10.1051/0004-6361/201321063"] },
    { id: "star-betelgeuse", name: "Betelgeuse", type: "Supergigante roja", solarRadius: 764, temperatureK: 3650, color: "#ffad79", note: "Estimación de Joyce y colaboradores: 764 radios solares, con incertidumbre de +116/−62. No es un tamaño fijo ni la única estimación publicada.", sources: ["https://arxiv.org/abs/2006.09837", "https://assets.science.nasa.gov/content/dam/science/missions/hubble/releases/2022/08/STScI-01GA6PQQ0RZEDP76CKEDD01A74.pdf"] },
  ].map(star => Object.freeze({ ...star, radius: star.solarRadius * SOLAR_RADIUS_KM, star: true }));
  function layout(bodies) {
    const valid = bodies.filter(b => Number.isFinite(b.radius) && b.radius > 0);
    if (!valid.length) return { entries: [], span: 1, maxRadiusKm: 1 };
    const maxRadiusKm = Math.max(...valid.map(b => b.radius));
    let x = 0;
    const entries = valid.map(body => {
      const radius = body.radius / maxRadiusKm;
      x += radius;
      const item = { body, radius, x };
      x += radius + 0.16;
      return item;
    });
    const span = x - 0.16;
    entries.forEach(item => { item.x -= span / 2; });
    return { entries, span, maxRadiusKm };
  }
  root.StellarComparisonData = Object.freeze({ stars: Object.freeze(stars), solarRadiusKm: SOLAR_RADIUS_KM, layout });
})(window);
