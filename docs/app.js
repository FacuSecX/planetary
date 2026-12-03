(function () {
  "use strict";
  const $ = (id) => document.getElementById(id),
    P = window.Physics,
    D = window.Data;
  const qa = new URLSearchParams(location.search).has("qa"),
    touch = matchMedia("(pointer:coarse)").matches,
    reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const Q = {
    ready: false,
    errors: [],
    textures: {},
    frames: 0,
    touch: { rotates: 0, pinches: 0 },
  };
  if (qa || new URLSearchParams(location.search).has("inspect"))
    window.SolarQA = Q;
  window.addEventListener("error", (e) => {
    if (Q.errors.length < 100) Q.errors.push(e.message);
  });
  const announce = (s) => {
    $("announcement").textContent = s;
  };
  try {
    if (
      !window.THREE ||
      !window.Astronomy ||
      !window.Catalog ||
      !window.TextureAssets
    )
      throw Error(
        "Faltan archivos de la aplicación. Extraé y copiá el proyecto completo, conservando la carpeta docs.",
      );
    const T = THREE,
      planets = D.bodies,
      moons = P.enrich(Catalog.moons, D.moonFacts, planets),
      all = [...planets, ...moons],
      byId = new Map(all.map((b) => [b.id, b])),
      pb = new Map(planets.map((b) => [b.id, b]));
    for (const b of all) {
      const supplement = window.BodyFacts?.bodies[b.id];
      if (supplement) Object.assign(b, supplement);
      const surface = SurfaceMaps[b.id];
      if (surface) {
        b.surface = surface;
        b.texture = surface.texture;
        b.normal = surface.normal;
        b.cloudTexture = surface.cloudTexture;
        b.nightTexture = surface.nightTexture;
        b.dem = surface.dem;
      }
    }
    for(const b of all){
      const id=PlanetaryOrientation.code(b),rate=IAURotationData["BODY"+id+"_PM"]?.[1];
      if(rate&&!b.rotation)b.rotation=360*24/rate;
      if(b.parent&&b.locked&&rate)b.siderealPeriodDays=360/Math.abs(rate);
      if(["m607","m902","m903","m904","m905"].includes(b.id)){
        b.rotationNote="Rotación compleja o caótica: no hay una orientación cartográfica predictiva publicada para esta simulación.";
        b.dataNotes=[...(b.dataNotes||[]),b.rotationNote];
      }
      if(b.id==="eris"){
        b.rotation=null;b.rotationNote="El período y la orientación no se fijan como conocidos: hay resultados fotométricos discrepantes, incluyendo ~15,8 días y 18,85 horas. No se conserva el antiguo valor de 25,9 h como un giro verificado.";
        b.dataNotes=[...(b.dataNotes||[]),b.rotationNote];b.sources=[...(b.sources||[]),"https://doi.org/10.3847/PSJ/acdd5f","https://academic.oup.com/mnrasl/article/538/1/L37/7954735"];
      }
    }
    const start = Date.now(),
      localTime = new PlanetaryLocalTime(),
      clock = new P.Clock(start, performance.now(), qa ? 0 : 1),
      orbitalMotion = new ContinuousMotion(),
      orbitalCamera = new PlanetaryOrbitalCamera(),
      cameraFraming = new PlanetaryCameraFraming(),
      solarLighting = new PlanetarySolarLighting(all,orbitalMotion),
      host = $("viewport"),
      earthRegionLabels = new EarthFlightLabels(host);
    earthRegionLabels.layer.classList.add("earth-map-labels");
    let selected = "sun",
      system = true,
      real = true,
      paused = qa,
      speed = 1,
      direction = 1,
      flight = null,
      yaw = 0.5,
      pitch = -0.68,
      distance = 200,
      width = 1,
      height = 1,
      active = [],
      snap = null,
      lastMath = 0,
      lastUi = 0,
      force = true,
      lastOrbit = start,
      lastOrbitWall = 0,
      activePhoto = null,
      pinSeq = 0,
      pinLayoutVersion = 0,
      lastComputedTime = start,
      lastPathWall = 0,
      lastPathTime = NaN,
      lastPathRevision = -1,
      lastPathTransitioning = false,
      lastClockUi = 0,
      lastMotionModel = null,
      pinEntries = [];
    const target = new T.Vector3(),
      positions = new Map(),
      models = new Map(),
      labels = new Map(),
      textureCache = new Map(),
      regionCache = new Map();
    let freeCamera = false;
    const freeTarget = new T.Vector3();
    const motion = new Navigation.SmoothFlight(),
      held = new Set();
    let goalYaw = yaw,
      goalPitch = pitch,
      goalDistance = distance,
      cameraTime = null,
      shiftFlight = false;
    const stickInput = [0, 0, 0];
    let renderer;
    try {
      renderer = new T.WebGLRenderer({
        antialias: !touch || window.MobilePlanetQuality?.level === "high",
        alpha: true,
        powerPreference: touch && window.MobilePlanetQuality?.level !== "high" ? "low-power" : "high-performance",
      });
      Q.renderer = "webgl";
    } catch (_) {
      renderer = new CompatibleRenderer({
        maxTextureSize: touch ? 2048 : 4096,
        mobile: touch,
      });
      Q.renderer = "compatible";
    }
    renderer.setPixelRatio(touch && window.MobilePlanetQuality ? MobilePlanetQuality.pixelRatio : Math.min(devicePixelRatio, touch ? 1.5 : 2));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.4;
    renderer.setClearColor(0x070910, 0);
    host.prepend(renderer.domElement);
    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute(
      "aria-label",
      "Explorador 3D. Arrastrá para orbitar; pellizcá con dos dedos para acercarte.",
    );
    canvas.dataset.renderer = Q.renderer;
    const auroraEffects = new PlanetaryAuroras({renderer, mobile:touch});
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(42, 1, 0.001, 7000);
    scene.add(new T.AmbientLight(0x7985ab, 0.07));
    scene.add(new T.PointLight(0xfff4e6, 3.5, 0, 0));
    const sphere = new T.SphereGeometry(1, touch ? 48 : 80, touch ? 24 : 40),
      solarLines = new T.Group(),
      moonLines = new T.Group(),
      photoLines = new T.Group();
    scene.add(solarLines, moonLines, photoLines);
    const lineMaterial = new T.LineBasicMaterial({
        color: 0x957abc,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
      }),
      loader = new T.TextureLoader();
    const starData = [];
    let random = 1977;
    const rand = () => {
      random = (1664525 * random + 1013904223) >>> 0;
      return random / 4294967296;
    };
    for (let k = 0; k < 1600; k++) {
      const z = 2 * rand() - 1,
        a = rand() * Math.PI * 2,
        r = 2500;
      starData.push(
        r * Math.sqrt(1 - z * z) * Math.cos(a),
        r * z,
        r * Math.sqrt(1 - z * z) * Math.sin(a),
      );
    }
    const starsGeo = new T.BufferGeometry();
    starsGeo.setAttribute(
      "position",
      new T.Float32BufferAttribute(starData, 3),
    );
    const starPoints = new T.Points(
      starsGeo,
      new T.PointsMaterial({
        color: 0xc3c8e3,
        size: 1.25,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      }),
    );
    scene.add(starPoints);
    const minorGeo = new T.BufferGeometry(),
      minorPoints = new T.Points(
        minorGeo,
        new T.PointsMaterial({
          color: 0xc0accf,
          size: 2.7,
          sizeAttenuation: false,
          transparent: true,
          opacity: 0.8,
        }),
      );
    scene.add(minorPoints);
    const vec = (v) => new T.Vector3(...P.render(v)),
      radius = (b) => P.radius(b, real, pb.get(b.parent)),
      primary = () => pb.get(byId.get(selected)?.parent) || byId.get(selected);
    // Two decodes at a time; distant point markers never request surface maps.
    const pendingTextures = new Map(),
      textureUsers = new Map(),
      textureQueue = [];
    let textureLoads = 0;
    function disposeTexture(tex) {
      tex.dispose();
      tex.image?.close?.();
      tex.image = null;
    }
    function trimTextures() {
      for (const [file, tex] of textureCache)
        if (!textureUsers.get(file)) {
          textureCache.delete(file);
          disposeTexture(tex);
        }
    }
    function pumpTextures() {
      while (textureLoads < 2 && textureQueue.length) {
        const job = textureQueue.shift();
        if (!textureUsers.get(job.file)) {
          job.reject(new DOMException("Carga cancelada", "AbortError"));
          continue;
        }
        textureLoads++;
        const finish = () => {
          textureLoads--;
          pumpTextures();
        };
        loader.load(
          "assets/" + job.file,
          (tex) => {
            tex.colorSpace = T.SRGBColorSpace;
            tex.anisotropy = Math.min(
              touch && window.MobilePlanetQuality ? 8 : touch ? 2 : 4,
              renderer.capabilities.getMaxAnisotropy(),
            );
            tex.userData.assetFile = job.file;
            if (textureUsers.get(job.file)) textureCache.set(job.file, tex);
            else disposeTexture(tex);
            Q.textures[job.file] = "loaded";
            job.resolve(tex);
            finish();
          },
          undefined,
          () => {
            Q.textures[job.file] = "failed";
            job.reject(Error("No se pudo cargar " + job.file));
            finish();
          },
        );
      }
    }
    function loadTexture(file) {
      if (textureCache.has(file))
        return Promise.resolve(textureCache.get(file));
      if (pendingTextures.has(file)) return pendingTextures.get(file);
      const job = new Promise((resolve, reject) =>
        textureQueue.push({ file, resolve, reject }),
      );
      pendingTextures.set(file, job);
      job
        .finally(() => {
          pendingTextures.delete(file);
          pumpTextures();
        })
        .catch(() => {});
      pumpTextures();
      return job;
    }
    const qualityLabel = value => value === 1080 ? "1080 px" : value === 5926 ? "5,9K" : `${value / 1024}K`;
    const planetProfiles = { sun:["sun.jpg"], ceres:["maps/dwarfs/ceres.jpg"], haumea:["maps/dwarfs/haumea.jpg"], makemake:["maps/dwarfs/makemake.jpg"], eris:["maps/dwarfs/eris.jpg"], earth:["earth.jpg"], saturn:["saturn.jpg","saturn-ring.png"], venus:["venus.jpg","venus-surface.jpg"], neptune:["neptune.jpg"], pluto:["maps/pluto.jpg"], mars:["maps/planets/mars-color.jpg"], jupiter:["jupiter.jpg"], uranus:["uranus.jpg"] };
    const controlledTexture = body => body === "mercury" || !!planetProfiles[body];
    const nativeLimit = body => Math.max(...(planetProfiles[body]||[]).flatMap(file=>Object.keys(window.TextureAssets[file]?.variants||{}).map(Number)),512);
    const textureQuality = { m301: "auto", mars: "auto", mercury: "auto", ...Object.fromEntries(Object.keys(planetProfiles).map(id=>[id,touch?"eco":"standard"])) };
    function detailPlan(
      request = "auto",
      body = selected,
      angularRadiusPx = 0,
    ) {
      if (touch && window.MobilePlanetQuality) return MobilePlanetQuality.plan(request, {body,maxTextureSize:renderer.capabilities.maxTextureSize,nativeMax:planetProfiles[body]?nativeLimit(body):null});
      if (planetProfiles[body]) {
        const cap = renderer.capabilities.maxTextureSize || 4096;
        const wanted = request === "medium" ? 2048 : touch || request === "eco" ? 1080 : request === "high" ? 8192 : 4096;
        const size = [512,1080,2048,4096,5926,8192].filter(n => n <= Math.min(wanted,cap,nativeLimit(body))).pop() || 512;
        return { size, normalSize: Math.min(size, touch ? 1080 : size >= 8192 ? 4096 : 2048) };
      }
      if (touch && body === "mercury") {
        const wanted = request === "medium" || request === "high" ? 2048 : 1080;
        const cap = renderer.capabilities.maxTextureSize || 2048;
        const size = [512,1080,2048].filter(n=>n<=Math.min(wanted,cap)).pop() || 512;
        return {size,normalSize:Math.min(size,1024)};
      }
      return LunarDetail.choose(request, {
        touch,
        body,
        angularRadiusPx,
        compatible: Q.renderer === "compatible",
        maxTextureSize: renderer.capabilities.maxTextureSize || 4096,
        deviceMemory: navigator.deviceMemory || 0,
        saveData: !!navigator.connection?.saveData,
      });
    }
    function assetVariant(file, size) {
      const variants = window.TextureAssets?.[file]?.variants;
      if (!variants) return file;
      const n = Object.keys(variants)
        .map(Number)
        .filter((n) => n <= size)
        .sort((a, b) => a - b)
        .pop();
      return (
        variants[n] || variants[Math.min(...Object.keys(variants).map(Number))]
      );
    }
    function clearSurface(m) {
      m.surfaceToken = (m.surfaceToken || 0) + 1;
      m.surfaceKey = null;
      m.surfaceLoading = false;
      for (const file of m.surfaceFiles || []) {
        const users = (textureUsers.get(file) || 0) - 1;
        if (users > 0) textureUsers.set(file, users);
        else textureUsers.delete(file);
      }
      m.surfaceFiles = new Set();
      m.axis.traverse((node) => {
        if (!node.material) return;
        let changed = false;
        for (const key of ["map", "normalMap", "bumpMap", "alphaMap", "emissiveMap"])
          if (node.material[key]?.userData.assetFile) {
            node.material[key] = null;
            if (key === "alphaMap") {
              node.userData.ready = false;
              node.visible = false;
            }
            changed = true;
          }
        if (changed) node.material.needsUpdate = true;
      });
      m.nightLights?.clear();
      m.surfaceMap = m.cloudMap = null;
      m.surfaceSourceWidth = 0;
      m.surfaceSourceFile = "";
      trimTextures();
    }
    function replaceSurface(m, files) {
      const next = new Set(files);
      // Retain shared maps before releasing the previous level (e.g.8K normals).
      for (const file of next)
        textureUsers.set(file, (textureUsers.get(file) || 0) + 1);
      clearSurface(m);
      m.surfaceFiles = next;
    }
    function updateSurface(m) {
      if (m.lunar) return;
      const cinematic = !!credits?.active && creditsPrefetch.has(m.body.id);
      const detailed = cinematic || (selected === m.body.id && !system && m.angularRadiusPx >= 35);
      const request = cinematic ? "medium" : detailed && controlledTexture(m.body.id) ? $("lunar-quality").value : "auto";
      const nativeDesktop =
        !touch && !controlledTexture(m.body.id) && !m.lowMemoryFallback;
      let size = nativeDesktop
        ? renderer.capabilities.maxTextureSize || 4096
        : detailed
          ? detailPlan(m.lowMemoryFallback ? "eco" : request, m.body.id).size
          : 512;
      if (planetProfiles[m.body.id] && m.surfaceFallbackSize) size = Math.min(size,m.surfaceFallbackSize);
      const jobs = m.surfaceJobs.filter(
        (j) => (nativeDesktop || detailed || j.kind !== "normal") && (m.body.id !== "venus" || ($("atmospheres").checked ? j.file !== "venus-surface.jpg" && j.kind !== "normal" : j.file !== "venus.jpg")),
      );
      const files = jobs.map((j) =>
        assetVariant(
          j.file,
          nativeDesktop
            ? size
            : j.kind === "normal"
              ? touch && window.MobilePlanetQuality ? detailPlan(request,m.body.id).normalSize : m.body.id === "earth"
                ? Math.min(size,touch ? 1080 : size >= 8192 ? 4096 : 2048)
                : Math.min(touch ? 1024 : 2048, size)
              : size,
        ),
      );
      const key = size + ":" + detailed + (m.body.id === "venus" ? ":"+$("atmospheres").checked : "");
      if (m.surfaceKey === key) return m.surfacePromise;
      replaceSurface(m, files);
      m.surfaceKey = key;
      const token = m.surfaceToken;
      m.surfaceLoading = true;
      if (detailed && controlledTexture(m.body.id)) {
        $("lunar-status").textContent = `Cargando ${qualityLabel(size)}…`;
        $("lunar-status").dataset.loadedWidth = "0";
        $("lunar-status").dataset.loadedFile = "";
      }
      m.surfacePromise = Promise.all(
        jobs.map(async (job, i) => {
          const tex = await loadTexture(files[i]);
          if (m.surfaceToken !== token) return;
          job.fn(tex);
          if (cinematic) renderer.initTexture?.(tex);
          if (job.file === (m.body.id === "venus" && !$("atmospheres").checked ? "venus-surface.jpg" : m.body.texture)) {
            m.surfaceSourceWidth = tex.image?.width || 0;
            m.surfaceSourceFile = files[i];
          }
          Q.textures[job.file] = "loaded";
        }),
      )
        .then(() => {
          if (
            m.surfaceToken === token &&
            detailed &&
            controlledTexture(m.body.id)
          ) {
            const actual = m.surfaceSourceWidth || 0;
            $("lunar-status").textContent =
              m.body.id === "saturn" ? `${qualityLabel(actual)} cuerpo · ${qualityLabel(m.ring?.material.map?.image?.width||0)} anillos` : m.body.id === "venus" ? `${qualityLabel(actual)} ${$("atmospheres").checked?"atmósfera":"superficie"} · cargado` : `${qualityLabel(actual)} global · cargado`;
            $("lunar-status").dataset.loadedWidth = String(actual);
            $("lunar-status").dataset.loadedFile = m.surfaceSourceFile || "";
            $("lunar-status").title =
              `Mapa global cargado: ${actual} × ${actual / 2} píxeles; ≈${((2 * Math.PI * m.body.radius) / actual).toFixed(2)} km/píxel en el ecuador. El detalle de un mapa global tiene un límite al acercarse.`;
          }
        })
        .catch((e) => {
          if (m.surfaceToken === token && e.name !== "AbortError") {
            if (planetProfiles[m.body.id] && size > 512) m.surfaceFallbackSize = size > 1080 ? 1080 : 512;
            else if (size > 1024) m.lowMemoryFallback = true;
            else Q.errors.push(e.message);
          }
        })
        .finally(() => {
          if (m.surfaceToken === token) m.surfaceLoading = false;
          trimTextures();
        });
      return m.surfacePromise;
    }
    async function lunarHeight(m, ppd, signal) {
      if (m.lunar.heightCache.has(ppd)) return m.lunar.heightCache.get(ppd);
      if (ppd > 4 && !window.DecompressionStream) ppd = 4;
      const file = `maps/lunar/height-${ppd}ppd.i16` + (ppd > 4 ? ".gz" : "");
      const response = await fetch("assets/" + file, { signal });
      if (!response.ok) throw Error("Altimetría no disponible");
      let buffer = await response.arrayBuffer();
      if (
        ppd > 4 &&
        new Uint8Array(buffer)[0] === 31 &&
        new Uint8Array(buffer)[1] === 139
      )
        buffer = await new Response(
          new Blob([buffer])
            .stream()
            .pipeThrough(new DecompressionStream("gzip")),
        ).arrayBuffer();
      if (signal.aborted)
        throw new DOMException("Carga cancelada", "AbortError");
      const data = LunarDetail.decode(buffer, ppd > 4 ? 360 * ppd : 0);
      if (data.length !== 360 * ppd * 180 * ppd)
        throw Error("Altimetría lunar inválida");
      const field = { data, width: 360 * ppd, height: 180 * ppd, ppd };
      m.lunar.heightCache.clear();
      m.lunar.heightCache.set(ppd, field);
      Q.textures[file] = "loaded";
      return field;
    }
    async function lunarGeometry(m, plan, request, signal) {
      const field = await lunarHeight(m, plan.ppd, signal);
      if (m.lunar.request !== request) return;
      const geometry = new T.SphereGeometry(
          1,
          plan.segments,
          plan.segments / 2,
        ),
        ps = geometry.attributes.position,
        uv = geometry.attributes.uv;
      if (window.Worker && Q.renderer === "webgl") {
        await new Promise((resolve, reject) => {
          const worker = new Worker("lunar-worker.js");
          const cancel = () => {
            worker.terminate();
            reject(new DOMException("Carga cancelada", "AbortError"));
          };
          signal.addEventListener("abort", cancel, { once: true });
          worker.onmessage = (e) => {
            signal.removeEventListener("abort", cancel);
            ps.array = new Float32Array(e.data.positions);
            worker.terminate();
            resolve();
          };
          worker.onerror = (e) => {
            signal.removeEventListener("abort", cancel);
            worker.terminate();
            reject(Error(e.message || "No se pudo preparar el relieve"));
          };
          worker.postMessage(
            {
              positions: ps.array.buffer,
              uvs: uv.array.buffer.slice(0),
              heights: field.data.buffer,
              width: field.width,
              height: field.height,
              radius: m.body.radius,
            },
            [ps.array.buffer],
          );
        }).catch((e) => {
          geometry.dispose();
          throw e;
        });
      } else {
        for (let start = 0; start < ps.count; start += 8192) {
          if (m.lunar.request !== request) {
            geometry.dispose();
            return;
          }
          for (let i = start; i < Math.min(ps.count, start + 8192); i++) {
            const h = LunarDetail.sample(
                field.data,
                field.width,
                field.height,
                uv.getX(i),
                uv.getY(i),
              ),
              n = Math.hypot(ps.getX(i), ps.getY(i), ps.getZ(i)),
              s = (1 + h / m.body.radius) / n;
            ps.setXYZ(i, ps.getX(i) * s, ps.getY(i) * s, ps.getZ(i) * s);
          }
          if (start + 8192 < ps.count)
            await new Promise((resolve) => setTimeout(resolve, 0));
        }
      }
      if (m.lunar.request !== request) {
        geometry.dispose();
        return;
      }
      ps.needsUpdate = true;
      geometry.computeBoundingSphere();
      const previous = m.mesh.geometry;
      m.mesh.geometry = geometry;
      previous.dispose();
      m.lunar.geometryPpd = field.ppd;
      m.lunar.segments = plan.segments;
      m.demLoaded = true;
      if (selected === "m301") renderScience(m.body);
    }
    async function updateLunar(m) {
      if (!m?.lunar || m.angularRadiusPx < 35) return;
      const requestQuality =
        selected === "m301" && !system ? $("lunar-quality").value : "preview";
      const plan = detailPlan(
        m.lowMemoryFallback ? "eco" : requestQuality,
        "m301",
        m.angularRadiusPx,
      );
      const colorFile = `maps/lunar/color-${plan.size}.jpg`,
        normalFile = `maps/lunar/normal-object-${plan.normalSize}.webp`;
      const key = plan.size + ":" + plan.normalSize + ":" + plan.ppd;
      if (m.lunar.key === key) return;
      m.lunar.controller?.abort();
      replaceSurface(m, [colorFile, normalFile]);
      m.lunar.key = key;
      const request = ++m.lunar.request;
      const controller = (m.lunar.controller = new AbortController());
      m.lunar.loading = true;
      $("lunar-status").textContent = `Cargando ${plan.size / 1024}K…`;
      try {
        const color = await loadTexture(colorFile);
        if (m.lunar.request !== request) return;
        m.mesh.material.map = color;
        m.mesh.material.needsUpdate = true;
        m.lunar.colorSize = plan.size;
        Q.textures[m.body.texture] = "loaded";
        const normal = await loadTexture(normalFile);
        if (m.lunar.request !== request) return;
        normal.colorSpace = T.NoColorSpace;
        m.mesh.material.normalMap = normal;
        m.mesh.material.normalMapType = T.ObjectSpaceNormalMap;
        m.mesh.material.normalScale.set(1, 1);
        m.mesh.material.needsUpdate = true;
        m.lunar.normalSize = plan.normalSize;
        await lunarGeometry(m, plan, request, controller.signal);
        if (m.lunar.request !== request) return;
        $("lunar-status").textContent =
          `${plan.size / 1024}K · relieve LOLA · sin exageración`;
      } catch (e) {
        if (m.lunar.request === request && e.name !== "AbortError") {
          $("lunar-status").textContent = `Detalle disponible. ${e.message}`;
          if (plan.size > 1024) m.lowMemoryFallback = true;
          else Q.errors.push(e.message);
        }
      } finally {
        if (m.lunar.request === request) m.lunar.loading = false;
        trimTextures();
      }
    }
    function syncTextureControls(b) {
      if (touch && window.MobilePlanetQuality) {
        $("lunar-controls").hidden=false;
        $("lunar-controls").querySelector('label').textContent="Calidad en móviles";
        const control=$("lunar-quality");
        if (!control.dataset.mobileQuality) {control.innerHTML=MobilePlanetQuality.options;control.dataset.mobileQuality="true";}
        control.value=MobilePlanetQuality.level;
        control.title="Se aplica al planetario y a los vuelos. Hasta 8K, según el mapa original y el dispositivo.";
        return;
      }
      $("lunar-controls").hidden = b.id !== "m301" && !controlledTexture(b.id);
      if ($("lunar-controls").hidden) return;
      const moon = b.id === "m301", modern = !!planetProfiles[b.id], maximum = modern ? nativeLimit(b.id) : 8192,
        cap = renderer.capabilities.maxTextureSize || 4096;
      const standard = $("lunar-quality").querySelector('[value="standard"]');
      standard.hidden = !modern || touch; standard.disabled = !modern || touch || cap < Math.min(4096,maximum);standard.textContent=maximum<4096?"Original · 2K":"4K";
      const medium = $("lunar-quality").querySelector('[value="medium"]');
      medium.hidden = moon || (!touch && modern && maximum <= 2048);
      medium.disabled = cap < 2048 || (modern && maximum < 2048);
      $("lunar-quality").querySelector('[value="eco"]').textContent = modern || (touch && !moon) ? "Ligera · 1080 px" : "Ahorro · 1K";
      $("lunar-quality").querySelector('[value="auto"]').textContent = modern ? `Automático · ${touch ? "1080 px" : maximum<4096?"2K":"4K"}` : touch && !moon ? "Automático · 1080 px" : "Automático";
      const high = $("lunar-quality").querySelector('[value="high"]');
      const full = $("lunar-quality").querySelector('[value="full"]');
      high.textContent = modern ? maximum<=4096?`Máximo disponible · ${qualityLabel(maximum)}`:b.id === "saturn"?"8K anillos · cuerpo 4K":b.id==="venus"?"8K superficie · atmósfera 4K":b.id==="pluto"?"Original · 5,9K":"Máximo · 8K" : moon
        ? "Alto · 8K"
        : touch
          ? "Detalle · 2K"
          : "Detalle · 4K";
      high.hidden = touch && !moon;
      high.disabled = modern || moon ? touch || cap < Math.min(8192,maximum) || maximum <= 4096 : cap < (touch ? 2048 : 4096);
      full.hidden = !moon;
      full.disabled = !moon || touch || cap < 16384;
      $("lunar-quality").value = textureQuality[b.id] || "auto";
    }
    $("lunar-quality").onchange = () => {
      if (touch && window.MobilePlanetQuality) {MobilePlanetQuality.set($("lunar-quality").value);return;}
      const m = models.get(selected);
      if (!m) return;
      textureQuality[selected] = $("lunar-quality").value;
      m.lowMemoryFallback = false; m.surfaceFallbackSize = 0;
      if (m.lunar) updateLunar(m);
      else updateSurface(m);
    };
    if (touch && window.MobilePlanetQuality) window.addEventListener("mobileplanetqualitychange",()=>{
      for(const id of Object.keys(textureQuality))textureQuality[id]=MobilePlanetQuality.level;
      $("lunar-quality").value=MobilePlanetQuality.level;
      renderer.setPixelRatio(MobilePlanetQuality.pixelRatio);
      const m=models.get(selected);if(!m)return;
      m.lowMemoryFallback=false;m.surfaceFallbackSize=0;
      if(!document.body.classList.contains("flyover-active")){if(m.lunar)updateLunar(m);else updateSurface(m);}
    });
    function releaseMoonDetail() {
      const m = models.get("m301");
      if (!m?.lunar) return;
      m.lunar.controller?.abort();
      ++m.lunar.request;
      m.lunar.key = null;
      m.lunar.loading = false;
      clearSurface(m);
      m.lunar.heightCache.clear();
      m.lunar.geometryPpd = m.lunar.colorSize = m.lunar.normalSize = 0;
      m.lunar.segments = 96;
      m.demLoaded = false;
      const old = m.mesh.geometry;
      m.mesh.geometry = new T.SphereGeometry(1, 96, 48);
      old.dispose();
    }
    function model(b) {
      if (models.has(b.id)) return models.get(b.id);
      const group = new T.Group(),
        axis = new T.Group();
      group.add(axis);
      scene.add(group);
      const mat =
        b.id === "sun"
          ? new T.MeshBasicMaterial({ color: 0xffffff })
          : new T.MeshStandardMaterial({
              color: b.color,
              roughness: 0.97,
              metalness: 0,
            });
      const bodyGeometry =
        b.id === "m301"
          ? new T.SphereGeometry(1, 128, 64)
          : b.dem
            ? new T.SphereGeometry(1, touch ? 144 : 288, touch ? 72 : 144)
            : sphere;
      const mesh = new T.Mesh(bodyGeometry, mat);
      mesh.userData.id = b.id;
      axis.add(mesh);
      const m = {
        body: b,
        group,
        axis,
        mesh,
        radius: 1,
        atmospheres: [],
        surfaceJobs: [],
        surfaceFiles: new Set(),
      };
      // Register texture bindings now. Fetch them only after the body resolves on screen.
      const texture = (file, fn) => {
        if (
          file &&
          !(b.id === "m301" && (file === b.texture || file === b.normal))
        )
          m.surfaceJobs.push({
            file,
            fn,
            kind: file === b.normal || file === b.bump ? "normal" : "color",
          });
      };
      if (b.id === "m301")
        m.lunar = {
          request: 0,
          colorSize: 0,
          normalSize: 0,
          geometryPpd: 0,
          heightCache: new Map(),
        };
      models.set(b.id, m);
      texture(b.texture, (tex) => {
        if (b.id === "m301" && m.lunar.colorSize > 2048) return;
        mat.map =
          b.id === "venus" && !$("atmospheres").checked && m.surfaceMap
            ? m.surfaceMap
            : tex;
        mat.color.set(0xffffff);
        mat.needsUpdate = true;
      });
      if (b.normal)
        texture(b.normal, (tex) => {
          if (b.id === "m301" && m.lunar.normalSize > 2048) return;
          tex.colorSpace = T.NoColorSpace;
          mat.normalMap = tex;
          if (b.id === "m301") {
            mat.normalMapType = T.ObjectSpaceNormalMap;
            mat.normalScale.set(1, 1);
          } else { const normalGain=b.id === "earth" ? .32 : b.id === "pluto" ? .14 : .65;mat.normalScale.set(normalGain,normalGain); }
          mat.needsUpdate = true;
          Q.textures[b.normal] = "loaded";
        });
      if (b.dem && b.id !== "m301")
        fetch("assets/" + b.dem.file)
          .then((r) => {
            if (!r.ok) throw Error("DEM no disponible");
            return r.arrayBuffer();
          })
          .then((buffer) => {
            const heights = new Float32Array(buffer);
            if (heights.length !== b.dem.width * b.dem.height)
              throw Error("Dimensiones DEM inválidas");
            const ps = mesh.geometry.attributes.position,
              uv = mesh.geometry.attributes.uv;
            for (let i = 0; i < ps.count; i++) {
              const h = Visuals.sampleHeight(
                heights,
                b.dem.width,
                b.dem.height,
                uv.getX(i),
                uv.getY(i),
              );
              const v = new T.Vector3(ps.getX(i), ps.getY(i), ps.getZ(i))
                .normalize()
                .multiplyScalar(1 + h / b.radius);
              ps.setXYZ(i, v.x, v.y, v.z);
            }
            ps.needsUpdate = true;
            mesh.geometry.computeVertexNormals();
            mesh.geometry.computeBoundingSphere();
            m.demLoaded = true;
            Q.textures[b.dem.file] = "loaded";
            if (selected === b.id) renderScience(b);
          })
          .catch(() => {
            Q.textures[b.dem.file] = "failed";
          });
      texture(b.bump, (tex) => {
        tex.colorSpace = T.NoColorSpace;
        mat.bumpMap = tex;
        mat.bumpScale = 0.002;
        mat.needsUpdate = true;
      });
      if (b.id === "earth") {
        m.nightLights = new EarthNightLights(m);
        texture(b.nightTexture, tex => m.nightLights.setMap(tex));
        const clouds = new T.Mesh(
          sphere,
          new T.MeshStandardMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.65,
            depthWrite: false,
            roughness: 1,
          }),
        );
        clouds.scale.setScalar(1.009);
        clouds.visible = false;
        clouds.userData.ready = false;
        axis.add(clouds);
        texture(b.cloudTexture || "clouds.jpg", (tex) => {
          tex.colorSpace = T.NoColorSpace;
          clouds.material.alphaMap = tex;
          clouds.material.needsUpdate = true;
          clouds.userData.ready = true;
          clouds.visible = $("atmospheres").checked;
        });
        clouds.userData.ready = false;
        m.atmospheres.push(clouds);
      }
      const atmosphericProfile = Visuals.atmospheres[b.id];
      if (atmosphericProfile) {
        const atmosphere = new T.Mesh(
          sphere,
          new T.ShaderMaterial({
            transparent: true,
            side: T.FrontSide,
            depthWrite: false,
            depthTest: true,
            blending: T.AdditiveBlending,
            uniforms: {
              tint: {
                value: new T.Color(
                  atmosphericProfile.color,
                ).convertLinearToSRGB(),
              },
              density: { value: atmosphericProfile.density },
              surfaceGlow: { value: atmosphericProfile.surfaceGlow },
              sunDirectionView: { value: new T.Vector3(1, 0, 0) },
            },
            toneMapped: false,
            vertexShader: Visuals.atmosphereVertex,
            fragmentShader: Visuals.atmosphereFragment,
          }),
        );
        atmosphere.scale.setScalar(atmosphericProfile.scale);
        atmosphere.renderOrder = 3;
        atmosphere.userData.profile = atmosphericProfile;
        axis.add(atmosphere);
        m.atmospheres.push(atmosphere);
      }
      if (b.id === "venus" || b.id === "m606") {
        const haze = new T.Mesh(
          sphere,
          new T.MeshStandardMaterial({
            color: b.id === "venus" ? 0xe6d5aa : 0xcfa56c,
            roughness: 1,
            transparent: true,
            opacity: 0.98,
          }),
        );
        haze.userData.atmosphereShell = true;
        haze.scale.setScalar(1.007);
        axis.add(haze);
        m.atmospheres.push(haze);
        if (b.cloudTexture)
          texture(b.cloudTexture, (tex) => {
            haze.material.map = tex;
            haze.material.color.set(0xffffff);
            haze.material.needsUpdate = true;
          });
        if (b.id === "venus") {
          texture("venus-surface.jpg", (tex) => {
            m.surfaceMap = tex;
            if (!$("atmospheres").checked) {
              mat.map = tex;
              mat.needsUpdate = true;
            }
          });
          texture("venus.jpg", (tex) => {
            m.cloudMap = tex;
            haze.material.map = tex;
            haze.material.color.set(0xffffff);
            haze.material.needsUpdate = true;
          });
        }
      }
      if (b.ring) {
        const geometry = new T.RingGeometry(
            b.ring[0],
            b.ring[1],
            touch ? 128 : 256,
          ),
          p = geometry.attributes.position;
        for (let k = 0; k < p.count; k++)
          geometry.attributes.uv.setXY(
            k,
            (Math.hypot(p.getX(k), p.getY(k)) - b.ring[0]) /
              (b.ring[1] - b.ring[0]),
            0.5,
          );
        const ring = new T.Mesh(
          geometry,
          new T.MeshStandardMaterial({
            color: b.id === "saturn" ? 0xc2ae8a : 0x7e9399,
            side: T.DoubleSide,
            transparent: true,
            opacity: b.id === "saturn" ? 0.9 : 0.22,
            roughness: 1,
            depthWrite: false,
          }),
        );
        ring.rotation.x = Math.PI / 2;
        m.ring = ring;
        axis.add(ring);
        if (b.id === "saturn")
          texture("saturn-ring.png", (tex) => {
            ring.material.map = tex;
            ring.material.color.set(0xffffff);
            ring.material.needsUpdate = true;
          });
      }
      if (b.id === "sun") {
        const c = document.createElement("canvas");
        c.width = c.height = 128;
        const x = c.getContext("2d"),
          g = x.createRadialGradient(64, 64, 1, 64, 64, 64);
        g.addColorStop(0, "rgba(255,229,160,.7)");
        g.addColorStop(0.25, "rgba(255,173,91,.17)");
        g.addColorStop(1, "rgba(255,140,70,0)");
        x.fillStyle = g;
        x.fillRect(0, 0, 128, 128);
        const halo = new T.Sprite(
          new T.SpriteMaterial({
            map: new T.CanvasTexture(c),
            transparent: true,
            blending: T.AdditiveBlending,
            depthWrite: false,
          }),
        );
        m.halo = halo;
        halo.scale.set(7, 7, 1);
        axis.add(halo);
      }
      [mesh,...m.atmospheres,m.ring].filter(Boolean).forEach(part=>solarLighting.bind(part,b));
      if(b.id==="earth")m.twilight=new EarthTwilight(m);
      const label = document.createElement("span");
      label.className = "body-label";
      label.textContent = b.name;
      $("labels").append(label);
      labels.set(b.id, label);
      return m;
    }
    planets.forEach(model);
    function clear(group) {
      while (group.children.length) {
        const c = group.children[0];
        group.remove(c);
        c.geometry?.dispose();
        if (c.material !== lineMaterial) c.material?.dispose();
      }
    }
    function math(ms,wall=performance.now()) {
      snap = P.snapshot(planets, ms);
      lastComputedTime = ms;
      for(const b of planets){
        const point=orbitalMotion.sample(b,ms,wall,null,snap);
        positions.set(b.id,vec(point).multiplyScalar(P.pscale(b,real)));
      }
      for(const b of active){
        const parent=pb.get(b.parent),relative=orbitalMotion.sample(b,ms,wall,parent,snap);
        if(relative)positions.set(b.id,positions.get(parent.id).clone().add(vec(relative).multiplyScalar(P.mscale(b,parent,real))));
        else positions.delete(b.id);
      }
      const activeIds = new Set(active.map((b) => b.id));
      for (const [id, m] of models) {
        m.group.visible = !m.body.parent || activeIds.has(id);
        if (!m.group.visible) continue;
        const b = m.body,
          p = positions.get(id);
        if (!p) {
          m.group.visible = false;
          continue;
        }
        m.group.position.copy(p);
        m.radius = radius(b);
        m.axis.scale.setScalar(m.radius);
        let r = null,
          next = null;
        if (b.parent && b.locked) {
          r = P.relative(b, ms, pb.get(b.parent), snap);
          next = P.relative(b, ms + 60000, pb.get(b.parent), null);
        }
        const basis = P.basis(b, ms, r, next);
        m.axis.quaternion.setFromRotationMatrix(
          new T.Matrix4().makeBasis(...basis.map((v) => new T.Vector3(...v))),
        );
      }
      const minor = [];
      for (const b of active)
        if (!b.major && b.id !== selected) {
          const p = positions.get(b.id);
          if (p) minor.push(p.x, p.y, p.z);
        }
      minorPoints.visible = !real;
      minorGeo.setAttribute("position", new T.Float32BufferAttribute(minor, 3));
      minorGeo.computeBoundingSphere();
      solarLighting.update(ms,snap,wall);
    }
    function planetOrbits(ms) {
      clear(solarLines);
      for (const b of planets.filter((b) => b.id !== "sun")) {
        const points = [];
        const orbit = P.orbitPath(b, ms, null, 160);
        if (orbit) points.push(...orbit.map(q=>vec(orbitalMotion.transform(b,q,performance.now())).multiplyScalar(P.pscale(b,real))));
        else for (let n = 0; n <= 120; n++)
          points.push(
            vec(
              orbitalMotion.transform(b,P.fallbackHeliocentric(b, ms + (b.period * P.DAY * n) / 120),performance.now()),
            ).multiplyScalar(P.pscale(b, real)),
          );
        solarLines.add(
          new T.Line(
            new T.BufferGeometry().setFromPoints(points),
            lineMaterial.clone(),
          ),
        );
      }
    }
    function refreshMoons(ms) {
      const p = primary(),
        show = $("moon-orbits").checked,
        minor = $("all-moons").checked;
      active = moons.filter(
        (b) =>
          b.parent === p?.id &&
          ((show && (b.major || minor)) || b.id === selected),
      );
      if ($("photos").checked)
        for (const photo of Photos) {
          const b = byId.get(photo.body);
          if (b?.parent && !active.some((m) => m.id === b.id)) active.push(b);
        }
      active.filter((b) => b.major || b.id === selected).forEach(model);
      drawMoonOrbits(ms);
      force = true;
      lastOrbit = ms;
      lastOrbitWall = performance.now();
    }
    function drawMoonOrbits(ms) {
      const p=primary();clear(moonLines);
      if(!p||!$("moon-orbits").checked)return;
      const vertices=[];
      for(const m of active.filter(b=>b.parent===p.id&&b.period)){
        const exact=P.orbitPath(m,ms,p,160);let old=null;
        const points=exact||Array.from({length:97},(_,k)=>P.fallbackRelative(m,ms+m.period*P.DAY*k/96,p,null));
        for(const r of points){if(!r)break;const point=vec(orbitalMotion.transform(m,r,performance.now())).multiplyScalar(P.mscale(m,p,real));if(old)vertices.push(old.x,old.y,old.z,point.x,point.y,point.z);old=point;}
      }
      const geometry=new T.BufferGeometry();geometry.setAttribute("position",new T.Float32BufferAttribute(vertices,3));moonLines.add(new T.LineSegments(geometry,lineMaterial));
    }
    function orbitPathsFrame(ms,now) {
      if(!$("orbits").checked)return;
      const transitioning=orbitalMotion.transitioning(now);
      if(!Number.isFinite(lastPathTime)||((Math.abs(ms-lastPathTime)>1000||lastPathRevision!==JPLEphemeris.revision||transitioning||transitioning!==lastPathTransitioning)&&now-lastPathWall>250)){
        planetOrbits(ms);drawMoonOrbits(ms);lastPathTime=ms;lastPathWall=now;
        lastPathRevision=JPLEphemeris.revision;lastPathTransitioning=transitioning;
      }
    }
    const number = (n) =>
      new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 }).format(n);
    function extendedFacts(b) {
      const container = $("extended-facts"),
        rows = [],
        fmt = (x, n = 4) =>
          new Intl.NumberFormat("es-AR", { maximumFractionDigits: n }).format(
            x,
          ),
        unc = b.physicalUncertainty || {};
      const add = (label, value) => rows.push([label, value]);
      if (b.radius)
        add(
          "Radio medio",
          `${fmt(b.radius)}${unc.radiusKm ? ` ± ${fmt(unc.radiusKm)}` : ""} km`,
        );
      if (b.massKg)
        add(
          "Masa",
          new Intl.NumberFormat("es-AR", {
            notation: "scientific",
            maximumFractionDigits: 5,
          }).format(b.massKg) + " kg",
        );
      if (b.densityGcm3 > 0)
        add(
          "Densidad media",
          `${fmt(b.densityGcm3)}${unc.densityGcm3 ? ` ± ${fmt(unc.densityGcm3)}` : ""} g/cm³`,
        );
      if (b.gmKm3s2 > 0)
        add(
          "GM",
          `${fmt(b.gmKm3s2, 8)}${unc.gmKm3s2 ? ` ± ${fmt(unc.gmKm3s2, 8)}` : ""} km³/s²`,
        );
      if (b.gravityMs2)
        add(
          "Gravedad de referencia",
          `${fmt(b.gravityMs2)} m/s² · ${b.gravityNote}`,
        );
      else if (
        b.gmKm3s2 > 0 &&
        b.radius > 0 &&
        (!unc.gmKm3s2 || unc.gmKm3s2 / b.gmKm3s2 < 0.2) &&
        (!unc.radiusKm || unc.radiusKm / b.radius < 0.1)
      )
        add(
          "Gravedad esférica aproximada",
          `${fmt((1000 * b.gmKm3s2) / (b.radius * b.radius))} m/s² · calculada como GM/r²; ignora forma y rotación`,
        );
      if (Number.isFinite(b.tilt)) add("Oblicuidad del eje", `${fmt(b.tilt)}°`);
      if (b.a)
        add("Semieje mayor", b.parent ? `${fmt(b.a)} km` : `${fmt(b.a, 8)} UA`);
      if (Number.isFinite(b.e)) add("Excentricidad", fmt(b.e, 6));
      if (Number.isFinite(b.i))
        add(
          "Inclinación orbital",
          `${fmt(b.i)}° · plano ${b.frame || "de referencia de la fuente"}`,
        );
      if (Number.isFinite(b.epochJd))
        add("Época de los elementos", `JD ${fmt(b.epochJd, 6)}`);
      container.replaceChildren(
        ...rows.map(([label, value]) => {
          const div = document.createElement("div"),
            dt = document.createElement("dt"),
            dd = document.createElement("dd");
          dt.textContent = label;
          dd.textContent = value;
          div.append(dt, dd);
          return div;
        }),
      );
      $("data-notes").textContent = [
        ...(b.dataNotes || []),
        b.parent
          ? "Los elementos son valores medios a la época indicada. Las temperaturas y composición no se deducen de la distancia orbital."
          : "",
      ]
        .filter(Boolean)
        .join(" ");
      const sources = [...new Set([b.source, ...(b.sources || [])])];
      $("fact-sources").replaceChildren(
        ...sources.map((url, i) => {
          const a = document.createElement("a");
          a.href = url;
          a.target = "_blank";
          a.rel = "noopener";
          a.textContent =
            (url.includes("ssd.jpl")
              ? "JPL"
              : url.includes("nasa")
                ? "NASA"
                : url.includes("esa")
                  ? "ESA"
                  : "Fuente científica") +
            " · " +
            (i + 1);
          return a;
        }),
      );
    }
    function info(b) {
      renderScience(b);
      renderGallery(b);
      syncTextureControls(b);
      auroraEffects.select(b);
      $("body-name").textContent = b.name;
      $("body-type").textContent = b.type;
      $("body-swatch").style.background = b.color;
      $("body-description").textContent =
        b.description ||
        (b.parent
          ? `Satélite natural de ${pb.get(b.parent).name}, registrado por JPL como ${b.name}. ${b.a && b.period ? `Su órbita media tiene un semieje de ${number(b.a)} km y un período de ${number(b.period)} días.` : "La información observacional disponible es limitada."}`
          : "");
      $("fact-radius").textContent = b.radius
        ? (b.radiusEstimated ? "≈ " : "") + number(b.radius) + " km"
        : "Sin radio medido en estas referencias";
      $("fact-rotation").textContent = b.rotation
        ? number(Math.abs(b.rotation)) +
          " h" +
          (b.rotation < 0 ? " · retrógrada" : "")
        : b.code === "607"
          ? "Caótica"
          : "Sin período de rotación verificado";
      const orbitalDays=b.siderealPeriodDays||b.period;
      $("fact-period").textContent = orbitalDays
        ? Math.abs(orbitalDays) >= 365.25
          ? number(Math.abs(orbitalDays) / 365.25) +
            (Math.abs(Math.abs(orbitalDays) / 365.25 - 1) < 0.005
              ? " año"
              : " años")
          : number(Math.abs(orbitalDays)) + " días"
        : b.id === "sun"
          ? "No corresponde en este modelo"
          : "Sin órbita tabulada";
      $("fact-solar-day").textContent = b.solarDayHours
        ? number(b.solarDayHours) + " h"
        : b.locked
          ? "Depende de su órbita y la del planeta"
          : b.id === "sun"
            ? "No corresponde (estrella emisora)"
            : "Sin valor publicado en estas referencias";
      $("fact-temperature").textContent =
        b.temperature || BodyFacts.missingLabels.temperature;
      $("fact-pressure").textContent =
        b.pressure || BodyFacts.missingLabels.pressure;
      $("fact-composition").textContent =
        b.composition || BodyFacts.missingLabels.composition;
      $("fact-atmosphere").textContent =
        b.atmosphere || BodyFacts.missingLabels.atmosphere;
      $("body-source").href = b.source;
      extendedFacts(b);
      const flags = [];
      if (b.parent && !["301", "501", "502", "503", "504"].includes(b.code))
        flags.push("Órbita aproximada");
      if (b.surface?.illustrative || !b.texture || Q.textures[b.texture] === "failed")
        flags.push("Superficie ilustrativa");
      if (b.orbit) flags.push("Órbita aproximada");
      if (!b.radius) flags.push("Tamaño ilustrativo");
      else if (b.radiusEstimated) flags.push("Tamaño estimado");
      if (b.locked) flags.push("Rotación acoplada");
      $("body-badges").replaceChildren(
        ...flags.map((s) => {
          const e = document.createElement("span");
          e.textContent = s;
          return e;
        }),
      );
      $("model-note").textContent = (JPLEphemeris.covered(clock.at(performance.now()),active)&&JPLEphemeris.ready(clock.at(performance.now()),active)
        ? "Posiciones geométricas calculadas con efemérides JPL (hasta 2099 para planetas y lunas principales; hasta 2049 para los demás satélites), para el mismo instante del reloj simulado. "
        : "Sin efeméride disponible para este instante: continuación aproximada con Astronomy Engine y órbitas de Kepler; la precisión de las lunas no está verificada. ") + PlanetaryOrientation.note(b);
      if(b.code==="635")$("model-note").textContent+=" Dafne usa el modelo analítico JPL SAT393; Horizons no publica una efeméride numérica vigente para este cuerpo después de 2018.";
      if (["jupiter", "saturn", "uranus"].includes(b.id))
        $("model-note").textContent +=
          " La rotación es una referencia: las nubes no giran todas a la misma velocidad.";
      if (b.id === "neptune")
        $("model-note").textContent +=
          " Se usa el meridiano IAU para orientar el mapa; el período atmosférico de referencia de 16,11 h describe un movimiento diferente.";
      const children = moons.filter((m) => m.parent === (b.parent || b.id));
      $("moon-list").replaceChildren(
        ...children.map((m) => {
          const e = document.createElement("button");
          e.textContent = m.name;
          e.onclick = () => go(m.id);
          return e;
        }),
      );
      if (!children.length)
        $("moon-list").textContent =
          "Este cuerpo no tiene lunas en el catálogo.";
    }
    function fit() {
      const far = Math.max(
        ...planets.map(
          (b) =>
            (positions.get(b.id)?.length() || 0) +
            radius(b) * (b.ring?.[1] || 1) * 1.1,
        ),
      );
      return (
        (far /
          Math.sin(
            Math.atan(
              Math.tan((camera.fov * Math.PI) / 360) *
                Math.min(1, camera.aspect),
            ),
          )) *
        1.08
      );
    }
    let flyover = null, savedFlyoverRate = null, flyoverOpenedAt = 0;
    let comparison = null, sky = null, skySavedRate = null, skyOpenedAt = 0, skySavedFov = null, skyShortcuts = null, credits = null, savedCredits = null, creditsTour = null, creditsPrefetch = new Set();
    function go(id, overview = false, moonView = false, preserve = false) {
      closeBodyInfo();
      if (comparison?.active) comparison.close();
      if (sky?.active) sky.close();
      const b = byId.get(id);
      if (!b) return;
      const now = performance.now(),
        ms = clock.at(now);
      if (b.parent && !P.relative(b, ms, pb.get(b.parent), null)) {
        info(b);
        $("model-note").textContent =
          "Ficha disponible. Faltan elementos suficientes para ubicar este satélite: no se inventa una órbita.";
        announce("Ficha disponible; posición no calculable.");
        closeSearch();
        return;
      }
      freeCamera = false;
      stopFree();
      $("touch-flight").hidden = true;
      $("focus-flight").textContent = "Volar";
      $("focus-flight").setAttribute("aria-pressed", "false");
      $("free-camera").textContent = "Volar libre";
      $("free-camera").setAttribute("aria-pressed", "false");
      $("flight-controls").hidden = true;
      if (selected === "m301" && id !== "m301") releaseMoonDetail();
      orbitalCamera.suspend();
      cameraFraming.reset();
      selected = id;
      system = overview;
      refreshMoons(ms);
      math(ms);
      info(b);
      refreshPins();
      const dest = overview ? new T.Vector3() : positions.get(id);
      if (!dest) return;
      const limiting = Math.atan(
        Math.tan((camera.fov * Math.PI) / 360) * Math.min(1, camera.aspect),
      );
      let to = overview
        ? fit()
        : Math.max(
            radius(b) * 5,
            (radius(b) * (b.ring?.[1] || 1.03) * 1.2) / Math.sin(limiting),
          );

      if (moonView) {
        const children = moons.filter(
          (m) => m.parent === primary()?.id && m.major && m.a,
        );
        if (children.length)
          to =
            Math.max(
              ...children.map((m) => P.mscale(m, primary(), real) * m.a),
            ) * 2.8;
      }
      flight = {
        start: now,
        duration: reduced ? 1 : 2600,
        from: target.clone(),
        orientation: orbitalCamera.orientation.clone(),
        toOrientation: preserve ? orbitalCamera.orientation.clone() : new T.Quaternion(),
        distance,
        to,
        yaw,
        toYaw: preserve ? yaw : yaw + 0.45,
        pitch,
        toPitch: preserve ? pitch : overview ? -0.68 : -0.2,
        cruise: Math.max(distance, to, target.distanceTo(dest) * 0.85),
      };
      gesture.points.clear();
      gesture.multi = false;
      gesture.travel = 0;
      $("view-label").textContent = overview
        ? "VISTA GENERAL"
        : b.name.toUpperCase();
      $("overview").classList.toggle("active", overview);
      $("moon-system").disabled = !moons.some(
        (m) => m.parent === primary()?.id,
      );
      $("search").value = "";
      closeSearch();
      closeFocusSearch();
      announce("Destino: " + b.name);
    }
    const smooth = (x) => {
      x = Math.max(0, Math.min(1, x));
      return x * x * (3 - 2 * x);
    };
    function freeSpeed() {
      let clearance = Infinity;
      for (const m of models.values())
        if (m.group.visible)
          clearance = Math.min(
            clearance,
            Math.max(
              m.radius * 0.2,
              freeTarget.distanceTo(m.group.position) - m.radius,
            ),
          );
      return (
        Math.max(1e-10, Math.min(distance, clearance) * 0.65) *
        Number($("flight-speed").value) *
        (shiftFlight ? 3 : 1)
      );
    }
    let cameraRoll=0,goalCameraRoll=0;
    const rollHeld=new Set();
    function applyCameraRoll(){
      camera.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),cameraRoll));
      camera.up.set(0,1,0).applyQuaternion(camera.quaternion);
      camera.updateMatrixWorld(true);
    }
    function cameraFrame(now) {
      const elapsed = cameraTime === null ? 0 : Math.max(0, (now - cameraTime) / 1000),
        dt = Math.min(0.1, elapsed);
      cameraTime = now;
      const rollDirection=(rollHeld.has("KeyQ")?1:0)-(rollHeld.has("KeyE")?1:0);
      if(rollDirection)goalCameraRoll=P.mod(goalCameraRoll+rollDirection*dt*Math.PI/4+Math.PI,Math.PI*2)-Math.PI;
      const rollDelta=P.mod(goalCameraRoll-cameraRoll+Math.PI,Math.PI*2)-Math.PI;
      cameraRoll=P.mod(cameraRoll+rollDelta*(1-Math.exp(-dt*12))+Math.PI,Math.PI*2)-Math.PI;
      if(flight||freeCamera||system||sky?.active||cameraFraming.detached)orbitalCamera.suspend();
      else orbitalCamera.update(selected,orbitalMotion.orbitState(selected),{
        dt:elapsed,rate:clock.rate,distance,radius:radius(byId.get(selected)),
        rotation:clock.rate&&distance<16*radius(byId.get(selected))?PlanetaryOrbitalCamera.rotationState(byId.get(selected),lastComputedTime):null,
        view:new T.Vector3(0,0,-1).applyQuaternion(camera.quaternion).toArray()
      });
      if (!flight) {
        const u = 1 - Math.exp(-dt * 18);
        yaw += (goalYaw - yaw) * u;
        pitch += (goalPitch - pitch) * u;
        distance *= Math.exp(
          Math.log(Math.max(1e-12, goalDistance) / Math.max(1e-12, distance)) *
            u,
        );
      }
      if (freeCamera) {
        const input = [...stickInput];
        for (const d of held) {
          const [axis, sign] = flightAxes[d];
          input[axis] += sign;
        }
        const speedNow = freeSpeed();
        const delta = motion.update(dt, input, speedNow);
        freeTarget.add(
          new T.Vector3(...delta).applyQuaternion(camera.quaternion),
        );
        const q = orbitalCamera.compose(new T.Quaternion().setFromEuler(
          new T.Euler(pitch, yaw, 0, "YXZ"),
        ));
        camera.position.copy(freeTarget);
        camera.quaternion.copy(q);
        applyCameraRoll();
        camera.up.set(0, 1, 0).applyQuaternion(camera.quaternion);
        target
          .copy(freeTarget)
          .add(new T.Vector3(0, 0, -distance).applyQuaternion(q));
        camera.near = Math.max(
          1e-9,
          Math.min(distance / 1000, radius(byId.get(selected)) / 100),
        );
        camera.far = Math.max(7000, distance * 10);
        camera.updateProjectionMatrix();
        return;
      }
      const dest = freeCamera
        ? freeTarget.clone()
        : system
          ? new T.Vector3()
          : positions.get(selected)?.clone() || new T.Vector3();
      if (flight) {
        const f = flight,
          t = Math.min(1, (now - f.start) / f.duration),
          u = smooth(t),
          z = t < 0.45 ? smooth(t / 0.45) : smooth((t - 0.45) / 0.55);
        target.copy(f.from).lerp(dest, u);
        distance =
          t < 0.45
            ? T.MathUtils.lerp(f.distance, f.cruise, z)
            : T.MathUtils.lerp(f.cruise, f.to, z);
        yaw = T.MathUtils.lerp(f.yaw, f.toYaw, u);
        pitch = T.MathUtils.lerp(f.pitch, f.toPitch, u);
        goalYaw = yaw;
        goalPitch = pitch;
        goalDistance = distance;
        orbitalCamera.orientation.slerpQuaternions(f.orientation,f.toOrientation,u);
        if (t === 1) flight = null;
      } else if(system)target.copy(dest);
      else target.copy(cameraFraming.update(byId.get(selected),{positions,parent:pb.get(byId.get(selected).parent),real,distance,fov:camera.fov,aspect:camera.aspect,dt}));
      const q = orbitalCamera.compose(new T.Quaternion().setFromEuler(
        new T.Euler(pitch, yaw, 0, "YXZ"),
      ));
      camera.position
        .copy(target)
        .add(new T.Vector3(0, 0, distance).applyQuaternion(q));
      camera.up.set(0, 1, 0).applyQuaternion(q);
      camera.lookAt(target);
      applyCameraRoll();
      camera.near = Math.max(
        1e-9,
        Math.min(
          distance / 1000,
          (system ? 1 : radius(byId.get(selected))) / 100,
        ),
      );
      camera.far = Math.max(7000, distance * 10);
      camera.updateProjectionMatrix();
    }
    function zoom(factor) {
      if (sky?.active) { sky.zoom(factor); return; }
      if (comparison?.active) { comparison.zoom(factor); return; }
      if (flight) return;
      if (freeCamera) {
        moveFree("forward", (1 - factor) * 4);
        return;
      }
      const r = system ? 0.1 : radius(byId.get(selected));
      goalDistance = Math.max(
        r * (selected === "m301" && !system ? 1.15 : 1.3),
        Math.min(real ? 10000 : 2000, goalDistance * factor),
      );
      if(factor>1&&!system)cameraFraming.releaseOnZoom(byId.get(selected),goalDistance,radius(byId.get(selected)),target);
    }
    function closeBodyInfo() { $("focus-body-info").hidden = true; }
    function compactFact(value, limit = 90) {
      const text = String(value || "Sin datos verificados").replace(/\s+/g, " ").trim();
      if (text.length <= limit) return text;
      const cut = text.slice(0, limit - 1).replace(/\s+\S*$/, "");
      return cut + "…";
    }
    function showBodyInfo(id) {
      const b = byId.get(id);
      if (!b || !focusActive || sky?.active || comparison?.active || credits?.active) return;
      const card = $("focus-body-info"), life = Science.habitability(b);
      $("focus-body-name").textContent = b.name;
      $("focus-body-kind").textContent = b.parent ? "Luna de " + pb.get(b.parent).name : b.type;
      const rows = [
        ["Radio", b.radius ? (b.radiusEstimated ? "≈ " : "") + number(b.radius) + " km" : null],
        ["Temperatura", b.temperature],
        ["Presión", b.pressure],
        ["Atmósfera", b.atmosphere],
        ["Habitabilidad", life.status, life.tone],
      ];
      $("focus-body-facts").replaceChildren(...rows.map(([name, value, tone]) => {
        const row = document.createElement("div"), label = document.createElement("dt"), data = document.createElement("dd");
        label.textContent = name; label.dataset.short = {Radio:"Radio",Temperatura:"Temp.",Presión:"Presión",Atmósfera:"Atmósf.",Habitabilidad:"Entorno"}[name];
        row.dataset.fact = name;
        const full = document.createElement("span"), brief = document.createElement("span");
        full.className = "fact-full"; brief.className = "fact-brief";
        full.textContent = compactFact(value); data.title = value || "Sin datos verificados";
        let short = String(value || "Sin datos verificados");
        if (name === "Atmósfera") {
          short = short.replace(/dióxido de carbono/gi,"CO₂").replace(/helio/gi,"He").replace(/argón/gi,"Ar").replace(/metano/gi,"CH₄").replace(/monóxido de carbono/gi,"CO");
          // Do not label the Sun's plasma or an atomic exosphere as molecular gas.
          if (["venus","earth","mars","jupiter","saturn","uranus","neptune","pluto","m606","m801"].includes(b.id))
            short = short.replace(/nitrógeno/gi,"N₂").replace(/oxígeno/gi,"O₂").replace(/hidrógeno/gi,"H₂");
        }
        if (tone) {
          data.dataset.tone = tone;
          short = tone === "good" ? "Favorable · vida confirmada" : tone === "potential" ? "Potencial en estudio" : tone === "hostile" ? "Desfavorable" : /[Ss]uperficie.*desfavorable/.test(short) ? "Superficie desfavorable" : "No establecido";
        }
        brief.textContent = compactFact(short, name === "Atmósfera" ? 54 : 46);
        data.append(full, brief); row.append(label, data); return row;
      }));
      if (b.id !== "earth") {
        const note = document.createElement("div"), label = document.createElement("dt"), data = document.createElement("dd");
        label.textContent = "Vida"; label.dataset.short="Vida"; data.textContent = "Sin vida confirmada"; note.append(label, data); $("focus-body-facts").append(note);
      }
      card.dataset.body = b.id; card.hidden = false;
    }
    const dismissedInfoPointers = new Set(), pointerButtons = new Map();
    let tapButton = 0;
    // Dismiss before the scene handles the same pointer, so the closing click cannot reopen it or start a trip.
    document.addEventListener("pointerdown", (event) => {
      if (!$("focus-body-info").hidden) {
        closeBodyInfo();
        if (event.target === canvas) dismissedInfoPointers.add(event.pointerId);
      }
    }, true);
    document.addEventListener("pointerup", (event) => { dismissedInfoPointers.delete(event.pointerId); pointerButtons.delete(event.pointerId); });
    document.addEventListener("pointercancel", (event) => { dismissedInfoPointers.delete(event.pointerId); pointerButtons.delete(event.pointerId); });
    document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeBodyInfo(); });
    $("focus-body-close").onclick = closeBodyInfo;
    $("focus-body-info").addEventListener("contextmenu", event => event.preventDefault());
    function tap(x, y) {
      // Los puntos lejanos y sus nombres tienen una zona de selección en píxeles;
      // sus dimensiones físicas y la escala del sistema solar permanecen reales.
      camera.updateMatrixWorld(true); scene.updateMatrixWorld(true);
      const r = canvas.getBoundingClientRect(),
        mouse = new T.Vector2(
          ((x - r.left) / r.width) * 2 - 1,
          (-(y - r.top) / r.height) * 2 + 1,
        ),
        ray = new T.Raycaster();
      const visible = [...models.values()].filter(m => m.group.visible && m.mesh.visible);
      const projected = visible.map(m => {
        const p = m.group.position.clone(), view = p.clone().applyMatrix4(camera.matrixWorldInverse), q = p.project(camera);
        const depth = -view.z;
        return { m, x:r.left+(q.x+1)*r.width/2, y:r.top+(1-q.y)*r.height/2, depth,
          radius:m.radius/Math.max(1e-12,depth)*r.height/(2*Math.tan(camera.fov*Math.PI/360)), inFront:depth>0&&q.z>=-1&&q.z<=1 };
      }).filter(p => p.inFront);
      const occluded = p => projected.some(other => other !== p && other.depth < p.depth && other.radius > 1 && Math.hypot(other.x-p.x,other.y-p.y)<other.radius*.98);
      const named = projected.filter(p => {
        const label = labels.get(p.m.body.id); if (!label || label.hidden || occluded(p)) return false;
        const b = label.getBoundingClientRect(), pad = touch ? 7 : 3;
        p.labelDistance = Math.hypot(Math.max(b.left-x,0,x-b.right),Math.max(b.top-y,0,y-b.bottom));
        return x>=b.left-pad&&x<=b.right+pad&&y>=b.top-pad&&y<=b.bottom+pad;
      }).sort((a,b) => a.labelDistance-b.labelDistance || a.depth-b.depth);
      if (named.length) { go(named[0].m.body.id); return; }
      ray.setFromCamera(mouse, camera);
      const hit = ray.intersectObjects(
        visible.map((m) => m.mesh),
        false,
      )[0];
      if (hit) {
        if (focusActive && tapButton === 0) showBodyInfo(hit.object.userData.id);
        else go(hit.object.userData.id);
        return;
      }
      const tolerance = touch ? 22 : 12;
      const nearby = projected.filter(p => {
        if(p.x<r.left||p.x>r.right||p.y<r.top||p.y>r.bottom||occluded(p))return false;
        p.gap = Math.max(0,Math.hypot(p.x-x,p.y-y)-p.radius);
        return p.gap<=tolerance;
      }).sort((a,b) => a.gap-b.gap || a.depth-b.depth);
      if (nearby.length) {
        if (focusActive && tapButton === 0) showBodyInfo(nearby[0].m.body.id);
        else go(nearby[0].m.body.id);
      }
    }
    const gesture = new P.TouchOrbit(
      (dx, dy) => {
        goalYaw -= dx * 0.004;
        goalPitch = Math.max(-1.48, Math.min(1.48, goalPitch - dy * 0.004));
        Q.touch.rotates++;
      },
      (f) => {
        zoom(f);
        Q.touch.pinches++;
      },
      tap,
    );
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    canvas.addEventListener("pointerdown", (e) => {
      pointerButtons.set(e.pointerId, e.button);
      if (!flight && gesture.down(e.pointerId, e.clientX, e.clientY))
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch (_) {}
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!flight) gesture.move(e.pointerId, e.clientX, e.clientY);
    });
    canvas.addEventListener("pointerup", (e) => {
      tapButton = pointerButtons.get(e.pointerId) || 0; pointerButtons.delete(e.pointerId);
      if (dismissedInfoPointers.has(e.pointerId)) { gesture.cancel(e.pointerId); return; }
      gesture.up(e.pointerId);
    });
    canvas.addEventListener("pointercancel", (e) =>
      (pointerButtons.delete(e.pointerId), gesture.cancel(e.pointerId)),
    );
    canvas.addEventListener("lostpointercapture", (e) =>
      (pointerButtons.delete(e.pointerId), gesture.cancel(e.pointerId)),
    );
    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        zoom(Math.exp(Math.max(-1, Math.min(1, e.deltaY * 0.001))));
      },
      { passive: false },
    );
    canvas.addEventListener("keydown", (e) => {
      if (
        ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "+", "-"].includes(
          e.key,
        )
      ) {
        e.preventDefault();
        if (flight) return;
        if (e.key === "ArrowLeft") goalYaw += 0.1;
        if (e.key === "ArrowRight") goalYaw -= 0.1;
        if (e.key === "ArrowUp") goalPitch = Math.min(1.48, goalPitch + 0.1);
        if (e.key === "ArrowDown") goalPitch = Math.max(-1.48, goalPitch - 0.1);
        if (e.key === "+") zoom(0.8);
        if (e.key === "-") zoom(1.25);
      }
    });
    let suggestions = [],
      index = -1;
    function closeFocusSearch() {
      if (focusActive && $("focus-dock").classList.contains("compact-search")) {
        $("focus-search").hidden = true;
        $("focus-search-toggle").setAttribute("aria-expanded", "false");
        $("search").blur();
      }
    }
    function searchLayout() {
      const compact = touch || width <= 1200;
      $("focus-dock").classList.toggle("compact-search", compact);
      $("focus-search-toggle").hidden = !focusActive || !compact;
      if (focusActive) {
        const expanded =
          $("focus-search-toggle").getAttribute("aria-expanded") === "true";
        $("focus-search").hidden = compact && !expanded;
      }
    }
    function closeSearch() {
      $("suggestions").hidden = true;
      $("search").setAttribute("aria-expanded", "false");
      $("search").removeAttribute("aria-activedescendant");
    }
    function search() {
      const q = P.normalize($("search").value);
      index = -1;
      suggestions = q
        ? all
            .filter((b) =>
              [b.name, b.en, ...(b.aliases || [])].some((v) =>
                P.normalize(v).includes(q),
              ),
            )
            .slice(0, 9)
        : [];
      $("suggestions").replaceChildren(
        ...suggestions.map((b, i) => {
          const e = document.createElement("button");
          e.type = "button";
          e.id = "suggestion-" + i;
          e.setAttribute("role", "option");
          e.setAttribute("aria-selected", "false");
          const name = document.createElement("span"),
            kind = document.createElement("small");
          name.textContent = b.name;
          kind.textContent = b.parent ? pb.get(b.parent).name : b.type;
          e.append(name, kind);
          e.onclick = () => go(b.id);
          return e;
        }),
      );
      $("suggestions").hidden = !suggestions.length;
      $("search").setAttribute("aria-expanded", String(!!suggestions.length));
    }
    $("search").oninput = search;
    $("search").onkeydown = (e) => {
      if (e.key === "Escape") {
        closeSearch();
        closeFocusSearch();
        e.stopPropagation();
        e.preventDefault();
      }
      if (["ArrowDown", "ArrowUp"].includes(e.key) && suggestions.length) {
        e.preventDefault();
        index =
          (index + (e.key === "ArrowDown" ? 1 : -1) + suggestions.length) %
          suggestions.length;
        [...$("suggestions").children].forEach((b, i) =>
          b.setAttribute("aria-selected", String(i === index)),
        );
        $("search").setAttribute(
          "aria-activedescendant",
          "suggestion-" + index,
        );
      }
    };
    $("search-form").onsubmit = (e) => {
      e.preventDefault();
      if (suggestions.length) go(suggestions[Math.max(0, index)].id);
      else announce("No se encontró ese cuerpo.");
    };
    document.addEventListener("pointerdown", (e) => {
      if (!$("search-form").contains(e.target)) {
        closeSearch();
        if (!$("focus-search-toggle").contains(e.target)) closeFocusSearch();
      }
    });
    $("overview").onclick = () => go("sun", true);
    $("moon-system").onclick = () => go(primary().id, false, true);
    $("zoom-in").onclick = () => zoom(0.8);
    $("zoom-out").onclick = () => zoom(1.25);
    $("reset-camera").onclick = () => sky?.active ? sky.focusTarget(sky.targetId) : comparison?.active ? comparison.fit() : go(selected, system);
    for (const id of ["moon-orbits", "all-moons"])
      $(id).onchange = () => refreshMoons(clock.at(performance.now()));
    $("orbits").onchange = () => {solarLines.visible=moonLines.visible=$("orbits").checked;lastPathTime=NaN;force=true;};
    $("scale").onchange = () => {
      real = $("scale").value === "real";
      $("scale-label").textContent = real
        ? "DISTANCIAS REALES"
        : "PARA NAVEGAR";
      planetOrbits(clock.at(performance.now()));
      go(selected, system);
    };
    function rate() {
      clock.setRate(paused ? 0 : speed * direction, performance.now());
      $("pause").textContent = paused ? "Continuar" : "Pausar";
      $("pause").setAttribute("aria-label",paused?"Continuar tiempo":"Pausar tiempo");
      $("pause").setAttribute("aria-pressed",String(paused));
      $("reverse").classList.toggle("active", direction < 0);
    }
    $("pause").onclick = () => {
      paused = !paused;
      rate();
    };
    $("reverse").onclick = () => {
      direction *= -1;
      rate();
    };
    $("speed").onchange = () => {
      speed = Number($("speed").value);
      rate();
    };
    let dateInputReference = start;
    function setDate(ms) {
      if(!Number.isFinite(ms)){announce("Elegí una fecha y hora local válidas. Ese horario puede no existir por un cambio de horario de verano.");return;}
      dateInputReference = ms;
      $("date-input").value = localTime.input(ms);
      clock.setTime(ms, performance.now());
      orbitalCamera.suspend();
      lastPathTime=NaN;
      refreshMoons(ms);
      info(byId.get(selected));
      force = true;
    }
    $("set-date").onclick = () =>
      setDate(localTime.parse($("date-input").value,dateInputReference));
    $("now").onclick = () => setDate(Date.now());
    $("date-input").value = localTime.input(start);
    $("help").onclick = () => $("help-dialog").showModal();
    document
      .querySelectorAll("[data-close]")
      .forEach((e) => (e.onclick = () => e.closest("dialog").close()));
    for (const id of ["earth", "m301", "mars", "jupiter", "saturn", "m606"]) {
      const b = byId.get(id);
      if (!b) continue;
      const e = document.createElement("button"),
        dot = document.createElement("i");
      dot.style.setProperty("--dot", b.color);
      e.append(dot, document.createTextNode(b.name));
      e.onclick = () => go(id);
      $("destinations").append(e);
    }
    function project(point) {
      const v = point.clone().project(camera);
      return {
        x: (v.x * 0.5 + 0.5) * width,
        y: (-0.5 * v.y + 0.5) * height,
        inFront: v.z > -1 && v.z < 1,
        visible:
          v.z > -1 && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1,
      };
    }
    function labelFrame() {
      const occupied = [];
      for (const [id, label] of labels) {
        const m = models.get(id),
          p = positions.get(id);
        if (
          !$("names").checked ||
          !m.group.visible ||
          !p ||
          (id === selected && !system && $("regions").checked)
        ) {
          label.hidden = true;
          continue;
        }
        const q = project(p),
          w = Math.min(100, m.body.name.length * 7 + 10),
          box = { x: q.x + 8, y: q.y + 6, w, h: 18 };
        const overlap = occupied.some(
          (b) =>
            box.x < b.x + b.w &&
            box.x + w > b.x &&
            box.y < b.y + b.h &&
            box.y + 18 > b.y,
        );
        const show = q.visible && (id === selected || !overlap);
        label.hidden = !show;
        if (show) {
          occupied.push(box);
          label.style.transform =
            "translate(" +
            Math.round(box.x) +
            "px," +
            Math.round(box.y) +
            "px)";
          label.style.opacity =
            real && m.appearance
              ? String(
                  Math.max(0.3, Math.min(1, m.appearance.pointOpacity + 0.3)),
                )
              : "1";
          label.classList.toggle("selected", selected === id);
        }
      }
    }
    function openPhoto(p) {
      activePhoto = p;
      $("photo-title").textContent = p.title;
      $("photo-kind").textContent =
        (p.placement === "surface"
          ? "SUPERFICIE DE " +
            byId.get(p.cameraBody || p.body).name.toUpperCase()
          : "ÓRBITA / SOBREVUELO") +
        " · " +
        p.mission;
      $("photo-image").hidden = false;
      $("photo-image").src = p.image;
      $("photo-image").alt = p.title;
      $("photo-caption").textContent = p.credit;
      $("photo-accuracy").textContent =
        p.dateLabel +
        " · " +
        p.accuracy +
        (p.placement === "surface"
          ? " · " + p.lat + "° lat, " + p.lon + "° longitud este."
          : "");
      $("photo-source").href = p.source;
      $("photo-video").hidden = !p.videoUrl;
      if (p.videoUrl) $("photo-video").href = p.videoUrl;
      else $("photo-video").removeAttribute("href");
      $("photo-time").disabled = !p.date;
      $("photo-dialog").showModal();
    }
    $("photo-image").onerror = () => {
      $("photo-image").hidden = true;
      $("photo-accuracy").textContent +=
        " La imagen no pudo cargarse; abrí la fuente original.";
    };
    $("photo-time").onclick = () => {
      if (activePhoto?.date) {
        paused = true;
        rate();
        setDate(Date.parse(activePhoto.date));
        $("photo-dialog").close();
        go(activePhoto.cameraBody || activePhoto.body);
      }
    };
    function photoRadius(p, b) {
      const km = p.distanceKm || b.radius + (p.altitudeKm || b.radius * 2),
        r = radius(b);
      return real
        ? (km / P.AU) * 20
        : Math.max(r * 1.7, Math.min(r * 7, (km / b.radius) * r));
    }
    function pin(p, kind) {
      const e=document.createElement(kind==="region"?"div":"button"),entry={data:p,kind,element:e};
      e.className=kind==="photo"?"photo-pin":"region-pin";
      e.title=(p.title||p.name)+(kind==="photo"?" · "+p.mission:"");
      if(kind==="photo"){
        e.setAttribute("aria-label",e.title);
        const icon=document.createElement("span"),name=document.createElement("small");
        icon.innerHTML=Science.icons[p.placement==="surface"?"surface":"orbital"];name.textContent=p.mission;e.append(icon,name);e.onclick=()=>openPhoto(p);
      }else{
        const dot=document.createElement("i"),leader=document.createElementNS("http://www.w3.org/2000/svg","svg"),line=document.createElementNS("http://www.w3.org/2000/svg","line"),label=document.createElement("button");
        dot.className="region-dot";leader.classList.add("region-leader");leader.setAttribute("aria-hidden","true");line.setAttribute("x1","0");line.setAttribute("y1","0");leader.append(line);
        label.type="button";label.className="region-label";label.textContent=p.name;label.title=p.name;label.setAttribute("aria-label",p.name);label.onclick=()=>window.open(p.source,"_blank","noopener");
        e.dataset.regionName=p.name;e.dataset.body=p.body;e.dataset.lat=String(p.lat);e.dataset.lon=String(p.lon);e.append(dot,leader,label);e.hidden=true;entry.label=label;entry.line=line;
      }
      $("pins").append(e);entry.width=e.offsetWidth;entry.height=e.offsetHeight;return entry;
    }
    async function refreshPins() {
      const seq = ++pinSeq;
      pinEntries = [];
      $("pins").replaceChildren();
      clear(photoLines);
      earthRegionLabels.hide();
      $("region-filters").hidden = !$("regions").checked || selected === "earth";
      if ($("photos").checked && !system)
        for (const p of Photos.filter(
          (p) => (p.cameraBody || p.body) === selected,
        ))
          pinEntries.push(
            pin(
              { ...p, targetBody: p.body, body: p.cameraBody || p.body },
              "photo",
            ),
          );
      if ($("regions").checked && !system) {
        if (selected === "earth") {
          $("region-status").textContent = "Referencias geográficas de la Tierra";
          return;
        }
        const file = Science.regionFiles[selected];
        if (!file) {
          $("region-status").textContent =
            "Sin nomenclatura instalada para este cuerpo.";
          return;
        }
        $("region-status").textContent = "Cargando…";
        try {
          if (!regionCache.has(file)) {
            const r = await fetch("regions/" + file + ".json");
            if (!r.ok) throw Error("No se pudo cargar la nomenclatura");
            regionCache.set(file, await r.json());
          }
          if (seq !== pinSeq) return;
          const categories = new Set(
            [...document.querySelectorAll("[data-region]:checked")].map(
              (e) => e.dataset.region,
            ),
          );
          const important = new Set([
            "tycho",
            "copernicus",
            "olympusmons",
            "vallesmarineris",
            "jezero",
            "tombaughregio",
            "sputnikplanitia",
          ]);
          const records = regionCache
            .get(file)
            .filter((r) => categories.has(Science.category(r)))
            .sort(
              (a, b) =>
                (important.has(P.normalize(b.name)) ? 1e6 : 0) +
                (b.diameter || 0) -
                ((important.has(P.normalize(a.name)) ? 1e6 : 0) +
                  (a.diameter || 0)),
            );
          $("region-status").textContent =
            records.length +
            " regiones · se muestran las visibles sin superposición";
          for (const r of records.slice(0, 600))
            pinEntries.push(pin({ ...r, body: selected }, "region"));
        } catch (e) {
          $("region-status").textContent = e.message;
        }
      }
    }
    $("photos").onchange = refreshPins;
    $("regions").onchange = refreshPins;
    document
      .querySelectorAll("[data-region]")
      .forEach((e) => (e.onchange = refreshPins));
    document.fonts?.ready.then(()=>{pinLayoutVersion++;});
    function regionBox(pin,q,occupied) {
      const e=pin.element;e.hidden=false;
      if(pin.layoutVersion!==pinLayoutVersion){const w=pin.label.offsetWidth,h=pin.label.offsetHeight;if(w&&h){pin.width=w;pin.height=h;pin.layoutVersion=pinLayoutVersion;}}
      const w=pin.width||Math.min(178,pin.data.name.length*7.3+14),h=pin.height||(touch?44:28);
      const offsets=[[14,-h/2],[-w-14,-h/2],[-w/2,-h-14],[-w/2,14]],order=[pin.placement??0,...[0,1,2,3].filter(i=>i!==(pin.placement??0))];
      for(const i of order){
        const x=Math.max(3,Math.min(width-w-3,q.x+offsets[i][0])),y=Math.max(3,Math.min(height-h-3,q.y+offsets[i][1]));
        if(q.x>x-7&&q.x<x+w+7&&q.y>y-7&&q.y<y+h+7)continue;
        if(occupied.some(b=>x<b.x+b.w+8&&x+w+8>b.x&&y<b.y+b.h+6&&y+h+6>b.y))continue;
        pin.placement=i;e.style.transform=`translate(${q.x}px,${q.y}px)`;pin.label.style.transform=`translate(${x-q.x}px,${y-q.y}px)`;
        pin.line.setAttribute("x2",String(Math.max(x,Math.min(x+w,q.x))-q.x));pin.line.setAttribute("y2",String(Math.max(y,Math.min(y+h,q.y))-q.y));
        return {x,y,w,h};
      }
      return null;
    }
    function pinsFrame() {
      const occupied=[],frames=new Map();let regionCount=0,regionInkArea=0,photoCount=0;
      for(const pin of pinEntries){
        const b=byId.get(pin.data.body),m=models.get(b?.id);
        if(!m?.group.visible){pin.element.hidden=true;continue;}
        const surface=pin.kind==="region"||pin.data.placement==="surface";let point;
        if(surface){
          let frame=frames.get(m);
          if(!frame){frame={eye:camera.position.clone().applyMatrix4(m.mesh.matrixWorld.clone().invert())};frames.set(m,frame);}
          const anchor=SurfaceAnchors.sample(m.mesh.geometry,pin.data.lat,pin.data.lon,b.surface?.centerLongitude||0);
          if(!anchor||!SurfaceAnchors.facing(anchor,frame.eye,!!m.demLoaded)){pin.element.hidden=true;continue;}
          point=anchor.point.clone().applyMatrix4(m.mesh.matrixWorld);
        }else{
          const angle=.6+photoCount*1.1,offset=new T.Vector3(Math.cos(angle),Math.sin(angle)*.5,Math.sin(angle)).normalize().multiplyScalar(pin.data.distanceKm||pin.data.altitudeKm?photoRadius(pin.data,b):radius(b)*1.8);
          offset.applyQuaternion(camera.quaternion);point=m.group.position.clone().add(offset);photoCount++;
        }
        const q=project(point);
        if(pin.kind==="region"){
          if(!q.inFront||q.x<3||q.x>width-3||q.y<3||q.y>height-3||m.angularRadiusPx<24||regionCount>=(touch?5:10)){pin.element.hidden=true;continue;}
          const box=regionBox(pin,q,occupied);
          const show=!!box&&(regionCount===0||regionInkArea+box.w*box.h<Math.PI*Math.pow(m.angularRadiusPx,2)*.18);
          pin.element.hidden=!show;
          if(show){occupied.push(box);regionCount++;regionInkArea+=box.w*box.h;}
          continue;
        }
        const w=pin.width||112,h=pin.height||(touch?44:38),x=Math.round(Math.max(3,Math.min(width-w-3,q.x))),y=Math.round(Math.max(3,Math.min(height-h-3,q.y-10)));
        const overlaps=occupied.some(b=>x<b.x+b.w+8&&x+w+8>b.x&&y<b.y+b.h+6&&y+h+6>b.y),show=(q.visible||q.inFront)&&!overlaps;
        pin.element.hidden=!show;
        if(show){pin.element.classList.toggle("offscreen",!q.visible);occupied.push({x,y,w,h});pin.element.style.transform=`translate(${x}px,${y}px)`;}
      }
    }
    function earthRegionsFrame() {
      const m=models.get("earth");
      if(!$("regions").checked||selected!=="earth"||system||sky.active||credits.active||!m?.group.visible||m.angularRadiusPx<Math.max(120,Math.min(width,height)*.5)){
        earthRegionLabels.hide();return;
      }
      const sun=solarLighting.state(m.body)?.direction;
      if(!sun){earthRegionLabels.hide();return;}
      earthRegionLabels.update({model:m,camera,sun,width,height,view:true});
    }
    function resize() {
      const r = host.getBoundingClientRect();
      width = Math.max(1, r.width);
      height = Math.max(1, r.height);
      pinLayoutVersion++;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      if (system && !flight && !freeCamera) goalDistance = distance = fit();
      if (focusActive) searchLayout();
    }

    function renderScience(b) {
      $("surface-note").textContent = b.surface
        ? b.surface.note +
          (b.dem && models.get(b.id)?.demLoaded
            ? " Relieve geométrico: altimetría LOLA a escala física; las normales de alta resolución conservan detalles más finos que la malla."
            : b.surface.relief
              ? " " + b.surface.relief
              : " Sin modelo de elevación instalado.")
        : "No hay cartografía observacional instalada para este cuerpo. La superficie neutra no representa un mapa real.";
      $("surface-source").hidden = !b.surface;
      $("surface-source").href = b.surface?.sourcePage || b.source;
      const life = Science.habitability(b);
      $("life-status").textContent = life.status;
      $("life-status").dataset.tone = life.tone;
      $("life-description").textContent = life.text;
      $("life-source").href = life.source;
      const at = Science.atmosphere(b);
      $("atmosphere-spectrum").textContent =
        at.text +
        (b.id === "venus" && !$("atmospheres").checked
          ? " Superficie: mapa de radar coloreado."
          : ["jupiter", "saturn", "uranus", "neptune"].includes(b.id) &&
              !$("atmospheres").checked
            ? " Se oculta la bruma; la envoltura gaseosa sigue visible."
            : "");
      $("atmosphere-visible").style.setProperty("--atmosphere", at.color);
    }
    function renderGallery(b) {
      const photos = Photos.filter(
        (p) => p.body === b.id || p.cameraBody === b.id,
      );
      $("photo-count").textContent = "(" + photos.length + ")";
      $("photo-gallery").replaceChildren(
        ...photos.map((p) => {
          const e = document.createElement("button");
          e.className = "gallery-photo";
          const img = document.createElement("img");
          img.src = p.image;
          img.alt = "";
          img.loading = "lazy";
          img.onerror = () => {
            img.hidden = true;
          };
          const title = document.createElement("span");
          title.textContent = p.title;
          const mission = document.createElement("small");
          mission.textContent =
            p.mission +
            " · " +
            (p.placement === "surface" ? "Superficie" : "Órbita / sobrevuelo");
          e.append(img, title, mission);
          e.onclick = () => openPhoto(p);
          return e;
        }),
      );
      $("photo-empty").textContent = photos.length
        ? "Capturas históricas. Cada imagen conserva su fecha, crédito y precisión de ubicación."
        : "No hay fotografías instaladas de este cuerpo. Podés consultar el archivo oficial; muchas lunas pequeñas todavía no fueron fotografiadas de cerca.";
      $("photo-archive-source").href =
        "https://images.nasa.gov/search?q=" +
        encodeURIComponent(b.en || b.aliases?.[0] || b.name);
    }
    function atmosphereFrame() {
      for (const m of models.values()) {
        for (const at of m.atmospheres)
          at.visible =
            $("atmospheres").checked &&
            at.userData.ready !== false &&
            (!at.material.uniforms || (m.angularRadiusPx || 0) > 2);
        if (m.body.id === "venus" && m.surfaceMap) {
          m.mesh.material.map = $("atmospheres").checked
            ? m.cloudMap
            : m.surfaceMap;
          m.mesh.material.needsUpdate = true;
        }
      }
      if (byId.has(selected)) renderScience(byId.get(selected));
    }
    $("atmospheres").onchange = atmosphereFrame;
    const glowCanvas = document.createElement("canvas");
    glowCanvas.width = glowCanvas.height = 64;
    const gx = glowCanvas.getContext("2d"),
      gg = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gg.addColorStop(0, "rgba(255,255,255,1)");
    gg.addColorStop(0.2, "rgba(255,255,255,.6)");
    gg.addColorStop(1, "rgba(255,255,255,0)");
    gx.fillStyle = gg;
    gx.fillRect(0, 0, 64, 64);
    const glowTexture = new T.CanvasTexture(glowCanvas);
    function appearanceFrame() {
      camera.updateMatrixWorld(true);
      starPoints.position.copy(camera.position);
      const orbitOpacity = system
        ? 0.24
        : Math.min(
            0.24,
            (0.24 * distance) /
              Math.max(
                0.0001,
                (positions.get(primary()?.id)?.length() || 1) * 0.02,
              ),
          );
      for (const line of solarLines.children)
        line.material.opacity = orbitOpacity;
      for (const m of models.values()) {
        if (!m.group.visible) {
          auroraEffects.update(m,camera,performance.now()/1000,false);
          if (m.surfaceKey || m.surfaceFiles.size)
            m.lunar ? releaseMoonDetail() : clearSurface(m);
          continue;
        }
        const b = m.body,
          p = m.group.position,
          observer = camera.position.clone().sub(p),
          sunlight = solarLighting.state(b),
          sunDirection = sunlight?.direction || p.clone().negate().normalize(),
          rAu = Math.max(0.01, sunlight ? sunlight.sun.length()/P.AU : p.length()/20),
          dAu = Math.max(1e-12, observer.length() / 20),
          cos =
            b.id === "sun"
              ? 1
              : sunDirection.dot(observer.clone().normalize());
        m.appearance = Science.photometry({
          radiusKm: b.radius || 1,
          sunDistanceAu: rAu,
          observerDistanceAu: dAu,
          phaseCos: cos,
          albedo: Science.albedo[b.id] || 0.15,
          isSun: b.id === "sun",
          height,
          fov: camera.fov,
          real,
        });
        const v = m.appearance;
        m.angularRadiusPx =
          (Math.atan2(m.radius, observer.length()) * height) /
          (2 * Math.tan((camera.fov * Math.PI) / 360));
        const projected = project(p);
        const onScreen =
          projected.inFront &&
          projected.x > -m.angularRadiusPx &&
          projected.x < width + m.angularRadiusPx &&
          projected.y > -m.angularRadiusPx &&
          projected.y < height + m.angularRadiusPx;
        auroraEffects.update(m,camera,performance.now()/1000,onScreen);
        const needsSurface =
          onScreen &&
          m.angularRadiusPx >= (m.surfaceKey || m.lunar?.key ? 1.5 : 3);
        if (needsSurface || (credits?.active && creditsPrefetch.has(b.id))) {
          if (b.id === "m301") updateLunar(m);
          else updateSurface(m);
        } else if (m.surfaceKey || m.surfaceFiles.size) {
          m.lunar ? releaseMoonDetail() : clearSurface(m);
        }
        [m.mesh,...m.atmospheres,m.ring].filter(Boolean).forEach(part=>solarLighting.updateMesh(part,b,camera));
        m.mesh.userData.photometry = v;
        m.mesh.material.color
          .set(m.mesh.material.map ? 0xffffff : b.color)
          .multiplyScalar(
            v.surfaceExposure *
              ($("atmospheres").checked
                ? Visuals.atmospheres[b.id]?.bodyGain || 1
                : 1),
          );
        m.mesh.userData.atmosphereGain = $("atmospheres").checked
          ? Visuals.atmospheres[b.id]?.bodyGain || 1
          : 1;
        if (!m.point) {
          m.point = new T.Sprite(
            new T.SpriteMaterial({
              map: glowTexture,
              color: b.color,
              transparent: true,
              depthWrite: false,
              depthTest: true,
              sizeAttenuation: false,
              blending: T.AdditiveBlending,
            }),
          );
          m.group.add(m.point);
        }
        m.point.visible = real && v.angularRadiusPx < 1.2;
        m.point.material.opacity = b.id === "sun" ? 1 : v.pointOpacity*(sunlight?.visibility??1);
        m.point.material.toneMapped = b.id !== "sun";
        m.point.material.depthTest = b.id !== "sun";
        m.point.position
          .copy(observer)
          .normalize()
          .multiplyScalar(m.radius * 1.02);
        m.point.userData.solarMarker = b.id === "sun";
        m.point.scale.setScalar(
          ((b.id === "sun" ? 14 : 5) / height) *
            Math.tan((camera.fov * Math.PI) / 360),
        );
        for (const at of m.atmospheres) {
          at.visible =
            $("atmospheres").checked &&
            at.userData.ready !== false &&
            (!at.material.uniforms || m.angularRadiusPx > 2);
          if (at.material.uniforms?.sunDirectionView)
            at.material.uniforms.sunDirectionView.value
              .copy(sunDirection)
              .normalize()
              .transformDirection(camera.matrixWorldInverse);
        }
        m.twilight?.update($("atmospheres").checked);
        m.nightLights?.update(positions.get("sun") || new T.Vector3(), $("city-lights").checked, performance.now());
      }
    }
    function solarDistanceAu() {
      if (real) return camera.position.length() / 20;
      if (system) return Infinity;
      const b = byId.get(selected),
        parent = b.parent ? pb.get(b.parent) : b;
      const phys = vec(snap.positions.get(parent.id));
      if (b.parent) {
        const rel = P.relative(b, clock.at(performance.now()), parent, snap);
        if (rel) phys.add(vec(rel).multiplyScalar(1 / P.AU));
      }
      return phys
        .add(
          camera.position
            .clone()
            .sub(positions.get(selected))
            .multiplyScalar((b.radius || 1) / radius(b) / P.AU),
        )
        .length();
    }
    function flareFrame() {
      const flare = $("solar-flare"),
        sun = positions.get("sun"),
        dir = sun.clone().sub(camera.position),
        len = dir.length(),
        facing = new T.Vector3(0, 0, -1)
          .applyQuaternion(camera.quaternion)
          .dot(dir.clone().normalize());
      let strength = $("flare").checked
        ? Visuals.flareStrength(solarDistanceAu(), facing) *
          Number($("flare-gain").value)
        : 0;
      let occluded = false;
      if (len > 0)
        for (const m of models.values()) {
          if (m.body.id === "sun" || !m.group.visible) continue;
          const v = m.group.position.clone().sub(camera.position),
            t = v.dot(dir) / len;
          if (
            t > 0 &&
            t < len &&
            v
              .clone()
              .addScaledVector(dir, -t / len)
              .length() < m.radius
          ) {
            occluded = true;
            strength = 0;
            break;
          }
        }
      const q = project(sun);
      if (!q.visible) strength = 0;
      Q.flare = {
        distanceAu: solarDistanceAu(),
        alignmentCos: facing,
        strength,
        occluded,
        inViewport: q.visible,
        x: q.x,
        y: q.y,
        angleDegrees:
          (Math.acos(Math.max(-1, Math.min(1, facing))) * 180) / Math.PI,
      };
      flare.hidden = strength <= 0.0001;
      const solar = models.get("sun");
      if (solar?.point)
        solar.point.visible =
          real && solar.appearance.angularRadiusPx < 1.2 && !occluded;
      if (solar?.halo) {
        solar.halo.visible = false;
        solar.mesh.userData.solarFlare = 0;
      }
      const ctx = flare.getContext("2d"),
        dpr = Math.min(devicePixelRatio || 1, 2);
      const pw = Math.round(width * dpr),
        ph = Math.round(height * dpr);
      if (flare.width !== pw || flare.height !== ph) {
        flare.width = pw;
        flare.height = ph;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const radius = Math.max(
        42,
        Math.min(
          260,
          Math.min(width, height) * 0.22 * (0.85 + 0.25 * Math.sqrt(strength)),
        ),
      );
      Q.flare.radius = radius;
      Q.flare.alphaAtQuarterRadius = Visuals.flareAlpha(0.25, strength);
      if (!flare.hidden) Visuals.paintFlare(ctx, q.x, q.y, radius, strength);
    }

    const flightAxes = {
      forward: [2, -1],
      back: [2, 1],
      left: [0, -1],
      right: [0, 1],
      up: [1, 1],
      down: [1, -1],
    };
    function stopFree() {
      rollHeld.clear();goalCameraRoll=cameraRoll;
      held.clear();
      motion.reset();
      stickInput.fill(0);
      shiftFlight = false;
    }
    function moveFree(direction, amount = 1) {
      if (comparison?.active) { const [axis,sign]=flightAxes[direction]; comparison.pulse(axis,sign*amount); return; }
      if (!freeCamera || flight) return;
      const [axis, sign] = flightAxes[direction];
      motion.pulse(axis, sign * freeSpeed() * 1.8 * amount);
    }
    $("free-camera").onclick = () => {
      if (comparison?.active) { comparison.toggleFree(); syncComparisonFlight(); return; }
      if (flight) return;
      freeCamera = !freeCamera;
      stopFree();
      freeTarget.copy(camera.position);
      goalYaw = yaw;
      goalPitch = pitch;
      goalDistance = distance;
      $("free-camera").textContent = freeCamera ? "Centrar" : "Volar libre";
      $("free-camera").setAttribute("aria-pressed", String(freeCamera));
      $("focus-flight").textContent = freeCamera ? "Orbitar" : "Volar";
      $("focus-flight").setAttribute("aria-pressed", String(freeCamera));
      $("flight-controls").hidden = !freeCamera;
      $("touch-flight").hidden = !freeCamera || !touch;
      if (!freeCamera) go(selected, system, true, true);
    };
    $("focus-flight").onclick = () => $("free-camera").click();
    document.querySelectorAll("[data-fly]").forEach((e) => {
      e.addEventListener("pointerdown", (ev) => {
        if (!(comparison?.active ? comparison.free : freeCamera)) return;
        ev.preventDefault();
        held.add(e.dataset.fly);
        try {
          e.setPointerCapture(ev.pointerId);
        } catch (_) {}
      });
      for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
        e.addEventListener(name, () => held.delete(e.dataset.fly));
      e.onclick = (ev) => {
        if (ev.detail === 0) moveFree(e.dataset.fly);
      };
    });
    const keyDirection = (e) =>
      ({ w: "forward", s: "back", a: "left", d: "right", r: "up", f: "down" })[
        e.key.toLowerCase()
      ];
    document.addEventListener("keydown",e=>{
      if(!["KeyQ","KeyE"].includes(e.code)||e.ctrlKey||e.metaKey||e.altKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.target.isContentEditable||document.querySelector("dialog[open]")||sky?.active||comparison?.active||credits?.active||flight)return;
      e.preventDefault();
      if(!rollHeld.has(e.code))goalCameraRoll=P.mod(goalCameraRoll+(e.code==="KeyQ"?1:-1)*Math.PI/90+Math.PI,Math.PI*2)-Math.PI;
      rollHeld.add(e.code);
    });
    document.addEventListener("keyup",e=>rollHeld.delete(e.code));
    document.addEventListener("keydown", (e) => {
      if (sky?.active) return;
      if (
        /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) ||
        document.querySelector("dialog[open]")
      )
        return;
      if ((comparison?.active ? comparison.free : freeCamera) && keyDirection(e)) {
        e.preventDefault();
        held.add(keyDirection(e));
      }
      shiftFlight = e.shiftKey;
    });
    document.addEventListener("keyup", (e) => {
      held.delete(keyDirection(e));
      shiftFlight = e.shiftKey;
    });
    window.addEventListener("blur", stopFree);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stopFree();
    });
    let stickPointer = null;
    const stick = $("flight-stick");
    stick.addEventListener("pointerdown", (e) => {
      if (stickPointer !== null) return;
      stickPointer = e.pointerId;
      try {
        stick.setPointerCapture(e.pointerId);
      } catch (_) {}
      e.preventDefault();
    });
    stick.addEventListener("pointermove", (e) => {
      if (e.pointerId !== stickPointer) return;
      const r = stick.getBoundingClientRect(),
        x = (e.clientX - r.left - r.width / 2) / (r.width * 0.4),
        y = (e.clientY - r.top - r.height / 2) / (r.height * 0.4),
        len = Math.max(1, Math.hypot(x, y));
      stickInput[0] = x / len;
      stickInput[2] = y / len;
      stick.firstElementChild.style.transform = `translate(${(x / len) * 23}px,${(y / len) * 23}px)`;
      stick.setAttribute("aria-valuenow", String(-stickInput[2]));
    });
    const releaseStick = () => {
      stickPointer = null;
      stickInput.fill(0);
      stick.firstElementChild.style.transform = "";
      stick.setAttribute("aria-valuenow", "0");
    };
    for (const name of ["pointerup", "pointercancel", "lostpointercapture"])
      stick.addEventListener(name, releaseStick);
    window.addEventListener("blur", releaseStick);
    stick.addEventListener("keydown", (e) => {
      const d = {
        ArrowUp: "forward",
        ArrowDown: "back",
        ArrowLeft: "left",
        ArrowRight: "right",
      }[e.key];
      if (d) {
        e.preventDefault();
        moveFree(d);
      }
    });
    $("flare-gain").oninput = () => {
      $("flare-gain-value").value =
        Math.round(Number($("flare-gain").value) * 100) + " %";
    };
    $("fullscreen").onclick = async () => {
      const card = $("scene-card");
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else if (card.requestFullscreen) await card.requestFullscreen();
        else {
          card.classList.toggle("maximized");
          document.body.classList.toggle(
            "scene-maximized",
            card.classList.contains("maximized"),
          );
        }
      } catch (_) {
        card.classList.toggle("maximized");
        document.body.classList.toggle(
          "scene-maximized",
          card.classList.contains("maximized"),
        );
      }
      syncFullscreen();
    };
    let focusActive = false;
    const focusHomes = new Map();
    function moveToFocus(element, parent) {
      if (!focusHomes.has(element)) {
        const mark = document.createComment("control-home");
        element.before(mark);
        focusHomes.set(element, mark);
      }
      parent.append(element);
    }
    function syncFocusViewport() {
      if (focusActive && window.visualViewport?.height > 0)
        $("scene-card").style.setProperty(
          "--focus-height",
          window.visualViewport.height + "px",
        );
    }
    window.visualViewport?.addEventListener("resize", syncFocusViewport);
    function syncFullscreen() {
      const card = $("scene-card"),
        full =
          !!document.fullscreenElement || card.classList.contains("maximized");
      if (full && !focusActive) {
        moveToFocus($("search-form"), $("focus-search"));
        $("focus-search-toggle").setAttribute("aria-expanded", "false");
        moveToFocus(document.querySelector(".time-controls"), $("focus-clock"));
        for (const element of [
          document.querySelector(".layers"),
          document.querySelector(".flight-bar"),
          document.querySelector(".flare-settings"),
          $("lunar-controls"),
          $("region-filters"),
          $("advanced-time"),
          $("experience-settings"),
          $("sky-controls"),
          $("milky-way-settings"),
          $("aurora-settings"),
        ])
          moveToFocus(element, $("focus-settings"));
        $("advanced-time").open = false;
        card.classList.add("focus-mode");
        $("focus-dock").hidden = false;
        $("focus-settings").hidden = true;
        $("focus-options").setAttribute("aria-expanded", "false");
      } else if (!full && focusActive) {
        closeBodyInfo(); closeFocusTime();
        for (const [element, home] of focusHomes) home.after(element);
        card.classList.remove("focus-mode");
        $("focus-dock").hidden = true;
        $("focus-settings").hidden = true;
        $("focus-search").hidden = true;
        $("search").blur();
        closeSearch();
      }
      focusActive = full;
      $("focus-time-display").hidden=!full||!!credits?.active;
      searchLayout();
      syncFocusViewport();
      $("fullscreen").textContent = full ? "✕" : "⛶";
      $("fullscreen").setAttribute(
        "aria-label",
        full ? "Salir de pantalla completa" : "Pantalla completa",
      );
    }
    $("focus-search-toggle").onclick = () => {
      const open = $("focus-search").hidden;
      $("focus-search").hidden = !open;
      $("focus-search-toggle").setAttribute("aria-expanded", String(open));
      if (open) {
        $("focus-settings").hidden = true;
        $("focus-options").setAttribute("aria-expanded", "false");
        $("search").focus({ preventScroll: true });
      } else {
        closeSearch();
        $("search").blur();
      }
    };
    $("focus-options").onclick = () => {
      closeFocusSearch();
      const open = $("focus-settings").hidden;
      $("focus-settings").hidden = !open;
      $("focus-options").setAttribute("aria-expanded", String(open));
    };
    function closeFocusTime() {
      $("focus-time-display").classList.remove("focus-time-open");
      $("focus-time-info-toggle").setAttribute("aria-expanded", "false");
    }
    $("focus-time-info-toggle").onclick = () => {
      const open = !$("focus-time-display").classList.contains("focus-time-open");
      $("focus-time-display").classList.toggle("focus-time-open", open);
      $("focus-time-info-toggle").setAttribute("aria-expanded", String(open));
    };
    document.addEventListener("pointerdown", event => {
      if (!$("focus-time-display").contains(event.target)) closeFocusTime();
    });
    document.addEventListener("keydown", event => { if (event.key === "Escape") closeFocusTime(); });
    $("focus-zoom-out").onclick = () => zoom(1.25);
    $("focus-zoom-in").onclick = () => zoom(0.8);
    document.addEventListener("fullscreenchange", syncFullscreen);
    document.addEventListener("keydown", (e) => {
      if (
        e.key === "Escape" &&
        $("scene-card").classList.contains("maximized")
      ) {
        $("scene-card").classList.remove("maximized");
        document.body.classList.remove("scene-maximized");
        syncFullscreen();
      }
    });
    $("scene-time-slot").append(document.querySelector(".time-card"));
    $("advanced-time").open = false;
    new ResizeObserver(()=>requestAnimationFrame(resize)).observe(host);
    resize();
    planetOrbits(start);
    refreshMoons(start);
    math(start);
    goalDistance = distance = fit();
    info(byId.get(selected));
    $("moon-system").disabled = true;
    $("catalog-count").textContent =
      "8 planetas · 5 planetas enanos · " + moons.length + " lunas en el catálogo";
    $("gesture-hint").textContent =
      (touch
        ? "Un dedo: orbitar · dos dedos: zoom"
        : "Arrastrá para orbitar · rueda para acercarte · Q/E para inclinar la cámara") +
      (Q.renderer === "compatible" ? " · modo compatible" : "");
    $("boot").hidden = true;
    Q.select = (id) => go(id);
    Q.setTime = ms => setDate(ms);
    Q.motion = (id,ms=lastComputedTime) => {const b=byId.get(id);if(!b)return null;const parent=pb.get(b.parent);return {id,time:ms,relative:b.parent?P.relative(b,ms,parent):null,heliocentric:b.parent?null:P.heliocentric(b,ms),basis:P.basis(b,ms,b.parent?P.relative(b,ms,parent):null,b.parent?P.relative(b,ms+1000,parent):null),orientation:PlanetaryOrientation.angles(b,ms),orbit:P.orbitPath(b,ms,parent,160)};};
    Q.activePositions = () => [...planets,...active].filter(b=>positions.has(b.id)).map(b=>({id:b.id,position:positions.get(b.id).toArray()}));
    Q.solarLighting = id => {const b=byId.get(id),d=b&&solarLighting.state(b);return d?{id,sun:d.sun.toArray(),sunRadius:d.sunRadius,visibility:d.visibility,direction:d.direction.toArray(),occluders:d.occluders.map(o=>({id:o.id,position:o.position.toArray(),radius:o.radius}))}:null;};
    Q.sceneMotion = () => [...models.values()].filter(m=>m.group.visible).map(m=>({id:m.body.id,position:m.group.position.toArray(),quaternion:m.axis.quaternion.toArray(),radius:m.radius}));
    Q.orbitLayers = () => ({planets:solarLines.visible,moons:moonLines.visible,solar:solarLines.children.map((line,i)=>({body:planets.filter(b=>b.id!=="sun")[i]?.id,first:Array.from(line.geometry.attributes.position.array.slice(0,3))})),moonLines:moonLines.children[0]?.geometry.attributes.position.count||0});
    Q.getState = () => ({
      selected,
      timeZone:localTime.zone,
      localClock:{label:localTime.label(clock.at(performance.now())),input:$("date-input").value},
      flyover:flyover?.getState()||{active:false},
      earthRegions:{enabled:$("regions").checked,visible:earthRegionLabels.visible},
      computedTime:lastComputedTime,
      ephemeris:{loading:JPLEphemeris.workers>0,error:JPLEphemeris.failure,coverage:JPLEphemeris.covered(lastComputedTime,active)?"JPL · intervalo cubierto":"Aproximación fuera del intervalo disponible",loadedPackages:JPLEphemeris.cache.size,workers:JPLEphemeris.workers,transitions:orbitalMotion.state(performance.now())},
      visibleBodies:[...models.values()].filter(m=>m.group.visible).map(m=>m.body.id),
      system,
      real,
      freeCamera,
      cameraPosition: camera.position.toArray(),
      cameraQuaternion: camera.quaternion.toArray(),
      cameraRollDegrees:cameraRoll*180/Math.PI,cameraRollTargetDegrees:goalCameraRoll*180/Math.PI,
      cameraUp: camera.up.toArray(),
      cameraTarget: target.toArray(),
      orbitalFollow: orbitalCamera.getState(),
      cameraFraming: cameraFraming.getState(),
      atmospheres: $("atmospheres").checked,
      photoCount: Photos.length,
      appearance: models.get(selected)?.appearance,
      atmosphereGain: models.get(selected)?.mesh.userData.atmosphereGain,
      texture: byId.get(selected)?.texture,
      normalMap: byId.get(selected)?.normal,
      demLoaded: !!models.get(selected)?.demLoaded,
      comparison: comparison.getState(),
      sky: sky.getState(),
      audio: ambientMusic.getState(),
      milkyWay: milkyWay.getState(),
      auroras: auroraEffects.getState(),
      credits: credits?.getState() || {active:false},
      resources: {
        cachedTextures: textureCache.size,
        queued: textureQueue.length,
        decoding: textureLoads,
        activeFiles: [...textureCache.keys()],
        estimatedTextureBytes: [...textureCache.values()].reduce(
          (n, t) =>
            n +
            Math.ceil(
              ((t.image?.width || 0) * (t.image?.height || 0) * 4 * 4) / 3,
            ),
          0,
        ),
        selectedFiles: [...(models.get(selected)?.surfaceFiles || [])],
      },
      surfaceDetail: {
        file: models.get(selected)?.surfaceSourceFile,
        sourceWidth: models.get(selected)?.mesh.material.map?.image?.width || 0,
        sampledWidth:
          models.get(selected)?.mesh.userData.sampledSurfaceWidth || null,
        rasterWidth:
          models.get(selected)?.mesh.userData.surfaceRasterWidth || null,
        rasterHeight:
          models.get(selected)?.mesh.userData.surfaceRasterHeight || null,
      },
      lunarNormalMapType: models.get("m301")?.mesh.material.normalMapType,
      lunarDetail: models.get("m301")?.lunar
        ? {
            colorSize: models.get("m301").lunar.colorSize,
            normalSize: models.get("m301").lunar.normalSize,
            geometryPpd: models.get("m301").lunar.geometryPpd,
            segments: models.get("m301").lunar.segments,
          }
        : null,
      nightLights: models.get("earth")?.nightLights?.getState() || null,
      clouds: models.get("earth")?.atmospheres.filter(at=>at.material.alphaMap).map(at=>({visible:at.visible,width:at.material.alphaMap.image?.width||0,ready:at.userData.ready})),
      atmosphereProfile: Visuals.atmospheres[selected],
      flare: Q.flare,
      sunMarker: models.get("sun")?.point?.visible,
      sunVisible:
        !!models.get("sun")?.group.visible &&
        !!Q.flare?.inViewport &&
        !Q.flare?.occluded,
      motionVelocity: [...motion.velocity],
      goalDistance,
      focusMode: focusActive,
      atmosphereShaders: [...models.values()]
        .filter((m) => m.group.visible)
        .flatMap((m) =>
          m.atmospheres
            .filter((at) => at.material.uniforms)
            .map((at) => ({
              id: m.body.id,
              vertex: at.material.vertexShader,
              scale: at.scale.x,
              visible: at.visible,
              side: at.material.side,
              surfaceGlow: at.material.uniforms.surfaceGlow.value,
            })),
        ),
      rate: clock.rate,
      time: clock.at(performance.now()),
      distance,
      yaw,
      pitch,
      width,
      height,
    });
    Q.whenIdle = () =>
      !JPLEphemeris.workers &&
      !orbitalMotion.transitioning(performance.now()) &&
      !flight &&
      !milkyWay.loading &&
      !models.get(selected)?.surfaceLoading &&
      (selected !== "m301" || !models.get("m301")?.lunar?.loading);
    if (qa) {
      Q.viewSurface = (id,latitude,longitude,multiples=4.5) => {
        go(id); flight=null; freeCamera=false;orbitalCamera.reset();
        const m=models.get(id),a=SurfaceAnchors.sample(m.mesh.geometry,latitude,longitude,m.body.surface?.centerLongitude||0);
        m.axis.updateWorldMatrix(true,false);
        const outward=a.point.clone().normalize().applyQuaternion(m.axis.getWorldQuaternion(new T.Quaternion()));
        target.copy(m.group.position);distance=goalDistance=m.radius*multiples;
        yaw=goalYaw=Math.atan2(outward.x,outward.z);pitch=goalPitch=-Math.asin(outward.y);
      };
      Q.nightAt = (latitude,longitude) => {
        const m=models.get("earth");if(!m?.nightLights)return null;
        const a=SurfaceAnchors.sample(m.mesh.geometry,latitude,longitude,0),cos=a.point.clone().normalize().dot(m.nightLights.data.direction);
        const world=m.axis.localToWorld(a.point.clone()),screen=project(world);
        return {latitude,longitude,uv:a.uv,solarCos:cos,solarAltitude:Math.asin(Math.max(-1,Math.min(1,cos)))*180/Math.PI,visibility:EarthNightLights.visibility(cos),screen};
      };
    }
    if (qa)
      Q.observeSun = (id, offsetDegrees = 0, eclipse = false) => {
        go(id);
        flight = null;
        orbitalCamera.reset();
        freeCamera = true;
        stopFree();
        const b = byId.get(id),
          center = positions.get(id),
          r = radius(b);
        // Offset sideways from the planet, avoiding a physical eclipse.
        freeTarget
          .copy(center)
          .add(
            center
              .clone()
              .cross(new T.Vector3(0, 1, 0))
              .normalize()
              .multiplyScalar(r * 8),
          )
          .add(new T.Vector3(0, r * 3, 0));
        if (eclipse)
          freeTarget.copy(center).add(
            center
              .clone()
              .normalize()
              .multiplyScalar(r * 8),
          );
        const eye = freeTarget;
        yaw = goalYaw =
          Math.atan2(eye.x, eye.z) + (offsetDegrees * Math.PI) / 180;
        pitch = goalPitch = -Math.atan2(eye.y, Math.hypot(eye.x, eye.z));
        goalDistance = distance = r * 10;
      };
    const ambientMusic = new PlanetaryAmbientMusic({ root: $("music-player"), onOpenControls: () => {
      closeFocusSearch(); $("focus-settings").hidden=true; $("focus-options").setAttribute("aria-expanded","false"); comparison?.showOptions(false);
    } });
    const milkyWay = new PlanetaryMilkyWay({scene,camera,renderer,stars:starPoints,mobile:touch});
    sky = new PlanetarySkyView({
      solar:{scene,camera,compatible:Q.renderer==="compatible",background:()=>milkyWay.getState(),
        rotate:(dx,dy)=>{goalYaw-=dx*.004;goalPitch=Math.max(-1.565,Math.min(1.565,goalPitch-dy*.004));},
        zoom:factor=>{camera.fov=Math.max(10,Math.min(100,camera.fov*factor));camera.updateProjectionMatrix();},
        focus:vector=>{flight=null;freeTarget.copy(camera.position);freeCamera=true;stopFree();orbitalCamera.suspend();const local=orbitalCamera.localDirection(new T.Vector3(vector.x,vector.y,vector.z));goalYaw=Math.atan2(-local.x,-local.z);goalPitch=Math.asin(Math.max(-1,Math.min(1,local.y)));},
        occluders:()=>[...models.values()].filter(m=>m.group.visible&&m.angularRadiusPx>1).map(m=>{const p=m.group.getWorldPosition(new T.Vector3()).project(camera);return {x:(p.x+1)*width/2,y:(1-p.y)*height/2,r:m.angularRadiusPx,visible:p.z>=-1&&p.z<=1};}).filter(p=>p.visible)
      },
      onMode:mode=>{milkyWay.update({suspended:mode==="galaxies"});milkyWay.sync();auroraEffects.sync();skyShortcuts?.sync();force=true;},
      onOpen: () => {
        closeBodyInfo(); closeFocusTime();
        if(comparison?.active)comparison.close();
        orbitalCamera.suspend();
        skyOpenedAt=performance.now();skySavedRate=clock.rate;skySavedFov=camera.fov;clock.setRate(0,skyOpenedAt);
        stopFree();gesture.points.clear();gesture.multi=false;closeSearch();closeFocusSearch();
      },
      onClose: () => {
        const now=performance.now();if(flight)flight.start+=now-skyOpenedAt;
        clock.setRate(skySavedRate??clock.rate,now);skySavedRate=null;if(skySavedFov!==null){camera.fov=skySavedFov;camera.updateProjectionMatrix();skySavedFov=null;}cameraTime=null;force=true;syncComparisonFlight();
      },
    });
    comparison = new PlanetarySizeComparison({
      bodies: all, dialog: $("size-comparison"),
      getFlightInput: () => { const input=[...stickInput]; for(const direction of held){const [axis,sign]=flightAxes[direction];input[axis]+=sign;} return {input,speed:Number($("flight-speed").value)*(shiftFlight?3:1)}; },
      onOpen: () => { orbitalCamera.suspend();closeBodyInfo(); closeFocusTime(); if(sky?.active)sky.close(); stopFree(); gesture.points.clear(); gesture.multi = false; syncComparisonFlight(); $("focus-settings").hidden=true; $("focus-options").setAttribute("aria-expanded","false"); },
      onClose: () => { stopFree(); cameraTime = null; force = true; syncComparisonFlight(); },
    });
    function syncComparisonFlight() {
      const enabled=comparison?.active?comparison.free:freeCamera;
      $("free-camera").textContent=enabled?"Orbitar":"Volar libre";$("free-camera").setAttribute("aria-pressed",String(enabled));
      $("focus-flight").textContent=enabled?"Orbitar":"Volar";$("focus-flight").setAttribute("aria-pressed",String(enabled));
      $("flight-controls").hidden=!enabled;$("touch-flight").hidden=!enabled||!touch;
    }
    $("compare-sizes").onclick = () => comparison.open();
    $("comparison-settings-open").onclick = () => comparison.open();
    skyShortcuts=new PlanetarySkyShortcuts({sky,beforeOpen:()=>{closeFocusSearch();ambientMusic.showControls(false);$("focus-settings").hidden=true;$("focus-options").setAttribute("aria-expanded","false");}});
    function prepareCreditsBodies(ids) {
      creditsPrefetch=new Set(ids);
      return Promise.all(ids.map(async id=>{const m=model(byId.get(id));if(AuroraProfiles[id]){let effect=auroraEffects.effects.get(id);if(effect&&effect.tier!==auroraEffects.tier()){auroraEffects.remove(effect);effect=null;}if(!effect)auroraEffects.create(m,auroraEffects.tier());}await updateSurface(m);if(!m.surfaceSourceWidth)await updateSurface(m);})).then(()=>renderer.compileAsync?.(scene,camera));
    }
    function creditsStart() {
      closeBodyInfo(); closeFocusTime();
      const previousSky=sky.active?{mode:sky.mode,target:sky.targetId}:null,previousComparison=comparison.active;
      if(sky.active)sky.close();if(comparison.active)comparison.close();
      const now=performance.now();
      savedCredits={selected,system,real,freeCamera,orbitalOrientation:orbitalCamera.orientation.toArray(),yaw,pitch,distance,goalYaw,goalPitch,goalDistance,target:target.clone(),freeTarget:freeTarget.clone(),flight,sim:clock.at(now),rate:clock.rate,fov:camera.fov,started:now,scroll:scrollY,previousSky,previousComparison,qualities:{...textureQuality},controls:[...document.querySelectorAll('.layers input,.milky-way-settings select')].map(element=>({element,checked:element.type==="checkbox"?element.checked:null,value:element.value}))};
      orbitalCamera.suspend();
      clock.setRate(0,now);stopFree();gesture.points.clear();gesture.multi=false;closeSearch();closeFocusSearch();$("focus-settings").hidden=true;$("focus-options").setAttribute("aria-expanded","false");
      for(const id of ["orbits","moon-orbits","all-moons","names","photos","regions","flare","auroras"])$(id).checked=false;
      $("atmospheres").checked=true;$("auroras").checked=true;$("milky-way").checked=true;$("milky-way-style").value="natural";$("milky-way-quality").value=touch?"4096":"8192";
      const background=milkyWay.getState(),skyReady=background.style!=="natural"||background.sourceWidth!==milkyWay.desiredSize()?milkyWay.load():Promise.resolve();milkyWay.sync();
      for(const id of PlanetaryCreditsCameraTour.itinerary)textureQuality[id]="medium";
      real=true;camera.fov=42;camera.updateProjectionMatrix();flight=null;freeCamera=false;selected="neptune";system=false;active=[];for(const id of PlanetaryCreditsCameraTour.itinerary)model(byId.get(id));math(savedCredits.sim);auroraEffects.select(byId.get(selected));resize();
      creditsTour=new PlanetaryCreditsCameraTour({bodies:PlanetaryCreditsCameraTour.itinerary.map(id=>({id,center:positions.get(id).clone(),radius:radius(byId.get(id)),extent:byId.get(id).ring?.[1]||1.05})),aspect:camera.aspect,fov:42,mobile:touch});
      return {duration:creditsTour.duration*1000,ready:Promise.all([skyReady,prepareCreditsBodies(PlanetaryCreditsCameraTour.itinerary.slice(0,2))])};
    }
    function creditsPose({progress,closing}) {
      creditsTour.resize(camera.aspect);
      const sample=creditsTour.sample(progress);
      if(sample.prefetch.join()!==[...creditsPrefetch].join())prepareCreditsBodies(sample.prefetch);
      if(selected!==sample.current){selected=sample.current;auroraEffects.select(byId.get(selected));}
      const galactic=new T.Vector3(1,0,0).applyMatrix3(milkyWay.basis.clone().invert()).normalize();
      const pose=closing>0?creditsTour.closing(closing/1000,galactic):sample;
      freeCamera=false;flight=null;target.copy(pose.look);distance=goalDistance=pose.eye.distanceTo(pose.look);camera.position.copy(pose.eye);camera.quaternion.copy(pose.quaternion);camera.fov=pose.fov||42;camera.near=Math.max(1e-9,Math.min(pose.radius/100,distance/1000));camera.far=7000;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
      return {current:sample.current,next:sample.next,stage:closing>0?"closing":sample.stage,phase:sample.phase,prefetch:sample.prefetch};
    }
    function creditsClose() {
      const state=savedCredits;if(!state)return;const now=performance.now();creditsPrefetch.clear();creditsTour=null;
      orbitalCamera.orientation.fromArray(state.orbitalOrientation);orbitalCamera.suspend();
      selected=state.selected;system=state.system;real=state.real;freeCamera=state.freeCamera;yaw=state.yaw;pitch=state.pitch;distance=state.distance;goalYaw=state.goalYaw;goalPitch=state.goalPitch;goalDistance=state.goalDistance;target.copy(state.target);freeTarget.copy(state.freeTarget);flight=state.flight;if(flight)flight.start+=now-state.started;
      for(const item of state.controls){if(item.checked!==null)item.element.checked=item.checked;else item.element.value=item.value;}Object.assign(textureQuality,state.qualities);
      clock.setTime(state.sim,now);clock.setRate(state.rate,now);camera.fov=state.fov;camera.updateProjectionMatrix();planetOrbits(state.sim);refreshMoons(state.sim);math(state.sim);info(byId.get(selected));refreshPins();atmosphereFrame();
      const background=milkyWay.getState();if($("milky-way").checked&&(background.style!==$("milky-way-style").value||background.sourceWidth!==milkyWay.desiredSize()))milkyWay.load();else milkyWay.sync();auroraEffects.sync();skyShortcuts.sync();syncComparisonFlight();cameraTime=null;force=true;savedCredits=null;syncFullscreen();resize();
      if(state.previousSky){sky.open(state.previousSky.mode);if(state.previousSky.target)sky.focusTarget(state.previousSky.target);}
      else if(state.previousComparison)comparison.open();
      requestAnimationFrame(()=>scrollTo({top:state.scroll,behavior:"instant"}));
    }
    credits=new PlanetaryCredits({music:ambientMusic,mobile:touch,onStart:creditsStart,onPose:creditsPose,onClose:creditsClose});
    Q.ready = true;
    function refreshLocalTime(force=false){
      const now=performance.now();
      if(localTime.refresh(now,force)){
        if(document.activeElement!==$("date-input")){
          dateInputReference=clock.at(now);$("date-input").value=localTime.input(dateInputReference);
        }
        lastClockUi=-Infinity;
      }
    }
    window.addEventListener("focus",()=>refreshLocalTime(true));
    document.addEventListener("visibilitychange",()=>{if(!document.hidden)refreshLocalTime(true);});
    function timeFrame(now,ms){
      $("focus-time-display").hidden=!focusActive||credits.active;
      refreshLocalTime();
      if(now-lastClockUi<200)return;
      const date=new Date(ms),valid=Number.isFinite(date.getTime()),label=valid?localTime.format(ms):"Año aproximado "+number(1970+ms/(365.2425*P.DAY));$("sim-date").textContent=label;$("focus-sim-date").textContent=label;
      $("focus-sim-date").dateTime=$("sim-date").dateTime=valid?date.toISOString():"";
      const zoneText=valid?localTime.label(ms):"HORA LOCAL";
      for(const element of document.querySelectorAll('[data-local-clock-label]')){
        element.textContent="TIEMPO SIMULADO · "+zoneText;
        element.title="Zona horaria del dispositivo: "+(localTime.zone||"local");
      }
      $("date-input").title="Fecha y hora de tu dispositivo · "+(localTime.zone||"zona local");
      $("focus-time-status").textContent=(clock.rate===0?"En pausa":clock.rate<0?"Tiempo en retroceso":"Tiempo en avance")+(!JPLEphemeris.covered(ms,active)||!JPLEphemeris.ready(ms,active)?" · aproximado":"");
      const timeHint="Tiempo simulado · "+zoneText+": "+label+" · "+$("focus-time-status").textContent;
      $("focus-time-info-toggle").title=timeHint; $("focus-time-info-toggle").setAttribute("aria-label",timeHint);
      $("focus-time-toggle").title=timeHint; $("focus-time-toggle").setAttribute("aria-label",timeHint+". Ajustar velocidad");
      $("elapsed").textContent=number((ms-start)/P.DAY)+" días desde el inicio";lastClockUi=now;
    }
    function frame(now) {
      requestAnimationFrame(frame);
      Q.frames++;
      if(flyover?.active||comparison.active||sky.active||credits.active)earthRegionLabels.hide();
      if(flyover?.active){orbitalCamera.suspend();flyover.frame(now,clock.at(now));return;}
      milkyWay.update({suspended:comparison.active||(sky.active&&!sky.integrated)});
      timeFrame(now,clock.at(now));
      if (comparison.active) { orbitalCamera.suspend();comparison.frame(now); return; }
      if (sky.active&&!sky.integrated) { orbitalCamera.suspend();sky.frame(now); return; }
      if (document.hidden) {orbitalCamera.suspend();return;}
      if(credits.active)credits.frame(now);
      const ms = clock.at(now);
      const preciseModel=JPLEphemeris.covered(ms,active)&&JPLEphemeris.ready(ms,active);
      if(preciseModel!==lastMotionModel){lastMotionModel=preciseModel;info(byId.get(selected));lastPathTime=NaN;}
      JPLEphemeris.update(ms,active,clock.rate);
      if (!credits.active && (force || now - lastMath > (touch ? 33 : 16))) {
        math(ms,now);
        force = false;
        lastMath = now;
      }
      orbitPathsFrame(ms,now);
      if (Math.abs(ms - lastOrbit) > 20 * P.DAY && now - lastOrbitWall > 3000)
        refreshMoons(ms);
      if (positions.has(primary()?.id))
        moonLines.position.copy(positions.get(primary().id));
      solarLines.visible = $("orbits").checked&&!sky.active;
      moonLines.visible = $("orbits").checked&&$("moon-orbits").checked&&!sky.active;
      if(!credits.active)cameraFrame(now);
      milkyWay.update();
      scene.updateMatrixWorld(true);
      appearanceFrame();
      labelFrame();
      pinsFrame();
      earthRegionsFrame();
      flareFrame();
      if(sky.active&&sky.integrated)sky.frame(now);
      renderer.render(scene, camera);
      auroraEffects.paint(camera,width,height);
      if (now - lastUi > 200) {
        const b = byId.get(selected),
          km =
            camera.position.distanceTo(
              positions.get(selected) || new T.Vector3(),
            ) * (real ? P.AU / 20 : (b.radius || 1) / radius(b));
        $("camera-distance").textContent =
          (real ? "Distancia al centro: " : "Distancia visual: ") +
          (km > P.AU ? number(km / P.AU) + " UA" : number(km) + " km");
        lastUi = now;
      }
    }
    flyover = new OrbitalFlyover({bodies:all,music:ambientMusic,sunSettings:()=>({enabled:$("flare").checked,gain:Number($("flare-gain").value)}),available:Q.renderer==="webgl",
      onOpen:()=>{
        if(credits.active)credits.close();if(sky.active)sky.close();if(comparison.active)comparison.close();
        closeBodyInfo();closeFocusTime();closeSearch();closeFocusSearch();stopFree();gesture.points.clear();
        ambientMusic.showControls(false);
        if(touch){
          // The main scene is suspended during flight; release its duplicate maps.
          releaseMoonDetail();
          for(const m of models.values())if(!m.lunar)clearSurface(m);
        }
        savedFlyoverRate=clock.rate;const now=performance.now();flyoverOpenedAt=now;clock.setRate(1,now);flyover.currentTime=clock.at(now);orbitalCamera.suspend();
      },
      onClose:()=>{const now=performance.now();if(flight)flight.start+=now-flyoverOpenedAt;clock.setRate(savedFlyoverRate??0,now);savedFlyoverRate=null;cameraTime=null;force=true;}
    });
    for(const id of ["flyover-entry","focus-flyover"])$(id).onclick=()=>flyover.open(selected==="sun"?"earth":selected);
    $("iss-entry").onclick=()=>flyover.openISS();
    Q.flyover={openISS:()=>flyover.openISS(),open:id=>flyover.open(id),close:()=>flyover.close(),getState:()=>flyover.getState()};
    if(qa)Q.flyover.sample=seconds=>{flyover.elapsed=seconds;flyover.lastHud=0;flyover.renderAt(seconds,clock.at(performance.now()));return flyover.getState();};
    rate();
    requestAnimationFrame(frame);
    if (qa) {
      clock.setTime(Date.UTC(2026, 11, 1, 0), performance.now());
    }
  } catch (e) {
    $("boot").hidden = true;
    $("scene-error").hidden = false;
    $("scene-error").textContent = e.message;
    Q.errors.push(e.message);
  }
})();
