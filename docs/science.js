/* Datos y funciones de presentación. Las etiquetas de habitabilidad describen
   ambientes y evidencia; no asignan probabilidades numéricas a la vida. */
(function (root) {
  "use strict";
  const ocean = "https://oceanworldslab.jpl.nasa.gov/research/";
  const life = {
    earth: {
      status: "Favorables · vida confirmada",
      tone: "good",
      text: "Agua líquida estable, fuentes de energía y química adecuada. Es el único mundo con vida confirmada.",
      source: "https://science.nasa.gov/earth/facts/",
    },
    sun: {
      status: "Incompatible con la vida conocida",
      tone: "hostile",
      text: "El plasma y las temperaturas extremas impiden la química y las estructuras de la vida conocida.",
      source: "https://science.nasa.gov/sun/facts/",
    },
    mercury: {
      status: "Superficie muy desfavorable",
      tone: "hostile",
      text: "Vacío, radiación y extremos térmicos. El hielo en cráteres polares sombreados no demuestra la existencia de un ambiente habitable.",
      source: "https://science.nasa.gov/mercury/facts/",
    },
    venus: {
      status: "Superficie incompatible con la vida conocida",
      tone: "hostile",
      text: "El calor extremo y la presión superficial impiden ambientes de agua líquida. Las hipótesis sobre microorganismos en sus nubes no tienen confirmación.",
      source: "https://science.nasa.gov/venus/facts/",
    },
    mars: {
      status: "Superficie actual muy desfavorable",
      tone: "uncertain",
      text: "Frío, baja presión y radiación. Hubo ambientes acuosos antiguos; se investiga su habitabilidad pasada y posibles refugios bajo el suelo. No hay vida confirmada.",
      source: "https://science.nasa.gov/mars/facts/",
    },
    m502: {
      status: "Océano potencialmente habitable",
      tone: "potential",
      text: "La evidencia apunta a un océano salado bajo el hielo. Agua, energía y química hacen de Europa un objetivo destacado; no se ha detectado vida.",
      source:
        "https://science.nasa.gov/missions/europa-clipper/europa-a-world-of-ice-with-potential-for-life/",
    },
    m602: {
      status: "Ingredientes favorables en el océano",
      tone: "potential",
      text: "Cassini detectó agua, sales y compuestos orgánicos en los penachos. Se estudian fuentes de energía y reacciones en el fondo del océano; no hay vida confirmada.",
      source:
        "https://science.nasa.gov/solar-system/10-things-unsolved-mysteries-of-saturns-moons/",
    },
    m606: {
      status: "Interés astrobiológico · sin vida confirmada",
      tone: "potential",
      text: "La superficie es extremadamente fría y tiene líquidos de metano y etano. Se investiga su química orgánica y la posibilidad de ambientes acuosos interiores; sus condiciones y habitabilidad siguen en estudio.",
      source:
        "https://astrobiology.nasa.gov/news/the-habitability-of-titan-and-its-ocean/",
    },
    m503: {
      status: "Posible océano interior · condiciones inciertas",
      tone: "uncertain",
      text: "Las observaciones sugieren agua líquida bajo capas de hielo. La disponibilidad de energía y el contacto agua-roca condicionan su habitabilidad. No hay vida confirmada.",
      source: ocean,
    },
    m504: {
      status: "Posible océano interior · condiciones inciertas",
      tone: "uncertain",
      text: "Hay indicios de un océano bajo la corteza helada; sus condiciones químicas y fuentes de energía no están bien determinadas. No hay vida confirmada.",
      source: ocean,
    },
    m801: {
      status: "Posible océano · evidencia limitada",
      tone: "uncertain",
      text: "Su actividad geológica motiva el estudio de un posible océano interior. La superficie es demasiado fría para agua líquida estable. No hay vida confirmada.",
      source: ocean,
    },
    pluto: {
      status: "Superficie muy desfavorable · interior incierto",
      tone: "uncertain",
      text: "La superficie es extremadamente fría. Se estudia la posibilidad de agua líquida en el interior; no se conocen condiciones suficientes para afirmar habitabilidad.",
      source: "https://science.nasa.gov/dwarf-planets/pluto/facts/",
    },
  };
  const albedo = {
    ceres: 0.09, haumea: 0.72, makemake: 0.81, eris: 0.96,
    sun: 1,
    mercury: 0.14,
    venus: 0.69,
    earth: 0.37,
    mars: 0.15,
    jupiter: 0.52,
    saturn: 0.47,
    uranus: 0.51,
    neptune: 0.41,
    pluto: 0.52,
    m301: 0.12,
    m502: 0.67,
    m602: 0.81,
    m606: 0.22,
  };
  function habitability(b) {
    if (b.habitability) return b.habitability;
    if (life[b.id]) return life[b.id];
    if (["jupiter", "saturn", "uranus", "neptune"].includes(b.id))
      return {
        status: "Sin ambiente habitable confirmado",
        tone: "hostile",
        text: "La envoltura gaseosa conduce a presiones y temperaturas extremas en profundidad. No se ha identificado un entorno estable que sostenga vida conocida ni se ha confirmado vida.",
        source: b.source,
      };
    return {
      status: "Sin evidencia suficiente de habitabilidad",
      tone: "uncertain",
      text: "No hay vida confirmada. La presencia de hielo o compuestos orgánicos por sí sola no permite afirmar que existan agua líquida, energía y química adecuadas para sostenerla.",
      source: b.source,
    };
  }
  function atmosphere(b) {
    const colors = {
      sun: "#ffd89c",
      venus: "#e9d9b4",
      earth: "#7eaeec",
      mars: "#dcb397",
      jupiter: "#d5bfac",
      saturn: "#dfcfa9",
      uranus: "#a5cfd2",
      neptune: "#84a5c2",
      m606: "#cfa56d",
      pluto: "#8daacc",
    };
    return {
      color: colors[b.id] || "#9fa5b4",
      text:
        b.id === "sun"
          ? "Fotosfera, cromosfera y corona: capas de plasma de una estrella que emite su propia luz."
          : b.atmosphereKind === "unknown" ||
              (!b.atmosphereKind && !b.atmosphere)
            ? "No hay una caracterización atmosférica específica en las fuentes consultadas."
            : colors[b.id]
              ? "Luz visible · 380–750 nm. Tono aproximado de la atmósfera; las fotografías indican si usan filtros o color realzado."
              : b.atmosphereKind === "plume"
                ? "Vapor y material de penachos; no forman una atmósfera global densa."
                : b.atmosphereKind === "tenuous"
                  ? "Atmósfera muy tenue documentada; su aspecto no corresponde a una envoltura opaca."
                  : b.atmosphereKind === "none"
                    ? "No se ha detectado una atmósfera global apreciable en estas referencias."
                    : "Exosfera extremadamente tenue, sin una capa ópticamente densa.",
    };
  }
  function category(r) {
    if (r.category) return r.category;
    const s = r.name.toLowerCase();
    if (/\b(mons|montes|tholus|tholi|dorsum|dorsa)\b/.test(s))
      return "mountain";
    if (
      /\b(vallis|valles|chasma|chasmata|rima|rimae|fossa|fossae|sulcus|sulci|catena|catenae)\b/.test(
        s,
      )
    )
      return "valley";
    if (
      /\b(planitia|planum|plana|mare|maria|oceanus|lacus|sinus|palus)\b/.test(s)
    )
      return "plain";
    return "crater";
  }
  function photometry({
    radiusKm,
    sunDistanceAu,
    observerDistanceAu,
    phaseCos,
    albedo = 0.15,
    isSun = false,
    height = 600,
    fov = 42,
    real = true,
  }) {
    const alpha = Math.acos(Math.max(-1, Math.min(1, phaseCos))),
      phase = isSun
        ? 1
        : Math.max(
            0,
            (Math.sin(alpha) + (Math.PI - alpha) * Math.cos(alpha)) / Math.PI,
          );
    const distance = Math.max(1e-12, observerDistanceAu),
      solar = Math.max(0.01, sunDistanceAu);
    const relativeFlux =
      ((isSun ? 1 : (albedo * phase) / (solar * solar)) *
        Math.pow(radiusKm / 6371, 2)) /
      (distance * distance);
    const angularRadiusPx =
      (Math.atan2(radiusKm / 149597870.7, distance) * height) /
      (2 * Math.tan((fov * Math.PI) / 360));
    // Display exposure compresses dynamic range monotonically; never a measured magnitude.
    const pointOpacity = Math.max(
      0,
      Math.min(0.95, Math.pow(relativeFlux, 0.28) * 0.65),
    );
    const surfaceExposure =
      isSun || !real
        ? 1
        : Math.max(0.08, Math.min(1, Math.pow(1 / (solar * solar), 0.2)));
    return {
      phase,
      relativeFlux,
      angularRadiusPx,
      pointOpacity,
      surfaceExposure,
    };
  }
  const icons = {
    orbital:
      '<svg viewBox="0 0 36 24" aria-hidden="true"><path d="M2 9h8v8H2zm24 0h8v8h-8zM14 8h8v11h-8zM10 13h4m8 0h4M18 8V4l5-3"/><path d="M14 4c2 2 5 2 7 0"/><rect x="16" y="11" width="4" height="4"/></svg><b aria-hidden="true">▣</b>',
    surface:
      '<svg viewBox="0 0 36 24" aria-hidden="true"><path d="M3 17h30M8 16v-7h15l5 7M16 9V3l7-2M10 21h1m12 0h1"/><circle cx="10" cy="19" r="3"/><circle cx="25" cy="19" r="3"/><path d="M10 5h7"/></svg><b aria-hidden="true">▣</b>',
  };
  root.Science = Object.freeze({
    habitability,
    atmosphere,
    category,
    photometry,
    albedo,
    icons,
    regionFiles: {
      m301: "moon",
      mars: "mars",
      mercury: "mercury",
      venus: "venus",
      pluto: "pluto",
      m901: "charon",
      m501: "io",
      m502: "europa",
      m503: "ganymede",
      m504: "callisto",
      m602: "enceladus",
      m606: "titan",
      m801: "triton",
    },
  });
})(globalThis);
