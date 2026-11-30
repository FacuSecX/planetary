/* Comparación en el visor principal: tamaños proporcionales y cámara libre. */
(function (root) {
  "use strict";
  const T = root.THREE, catalog = root.StellarComparisonData;
  const fmt = value => new Intl.NumberFormat("es-AR", { maximumFractionDigits: value < 1 ? 5 : 2 }).format(value);
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const vertex = `varying vec3 vPoint; varying vec3 vNormal; varying vec3 vEye;
    void main(){vPoint=position; vNormal=normalize(normalMatrix*normal);
      vec4 view=modelViewMatrix*vec4(position,1.0); vEye=normalize(-view.xyz);
      gl_Position=projectionMatrix*view;}`;
  const noise = `float hash(vec3 p){p=fract(p*.3183099+vec3(.17,.31,.53));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float fbm(vec3 p){return .57*noise(p)+.28*noise(p*2.07)+.15*noise(p*4.11);}`;
  const photosphere = `uniform vec3 tint; uniform float time; uniform float seed;
    varying vec3 vPoint; varying vec3 vNormal; varying vec3 vEye;
    ${noise}
    void main(){vec3 p=normalize(vPoint);float t=time*.06+seed;
      vec3 flow=vec3(sin(p.y*8.+t),cos(p.z*7.-t*.8),sin(p.x*9.+t*.6))*.35;
      float cells=fbm(p*24.+flow+vec3(t*.12,0.,-t*.08));
      float large=fbm(p*5.+flow*.4+seed);float spots=smoothstep(.73,.91,fbm(p*6.-vec3(t*.025)));
      float limb=.45+.55*pow(max(0.,dot(normalize(vNormal),normalize(vEye))),.42);
      float intensity=(.40+cells*.85+large*.20)*(1.-spots*.55);
      vec3 color=tint*intensity*limb+tint*pow(cells,5.)*.28;
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const corona = `uniform vec3 tint; uniform float time; uniform float seed;
    varying vec3 vPoint; varying vec3 vNormal; varying vec3 vEye;
    ${noise}
    void main(){float edge=pow(1.-abs(dot(normalize(vNormal),normalize(vEye))),3.5);
      float stream=fbm(normalize(vPoint)*11.+vec3(time*.025+seed));
      float cosine=abs(dot(normalize(vNormal),normalize(vEye)));
      float rim=smoothstep(.0,.14,cosine)*(1.-smoothstep(.32,.62,cosine));
      float filaments=pow(smoothstep(.43,.78,stream),2.);
      float alpha=rim*(.018+filaments*.22);
      gl_FragColor=vec4(tint*1.12,alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;

  class SizeComparison {
    constructor({ bodies, dialog, getFlightInput = () => ({input:[0,0,0],speed:1}), onOpen = () => {}, onClose = () => {} }) {
      this.dialog = dialog; this.onOpen = onOpen; this.onClose = onClose; this.getFlightInput = getFlightInput;
      this.info = dialog.querySelector(".comparison-info"); this.card = document.getElementById("scene-card");
      this.free = true; this.motion = new root.Navigation.SmoothFlight();
      this.host = dialog.querySelector(".comparison-stage"); this.labelHost = dialog.querySelector(".comparison-labels");
      const viewport = document.getElementById("viewport");
      this.card.insertBefore(dialog, viewport); viewport.append(this.host); this.host.hidden = true;
      this.infoHome = document.querySelector(".info-card"); this.infoHome.append(this.info); this.info.hidden = true;
      this.coarse = matchMedia("(pointer:coarse)").matches;
      this.reduced = matchMedia("(prefers-reduced-motion:reduce)");
      this.bodies = bodies.filter(b => Number.isFinite(b.radius) && b.radius > 0).map(b => ({ ...b, star: b.id === "sun" }));
      this.omitted = bodies.length - this.bodies.length;
      const planets = this.bodies.filter(b => !b.parent);
      this.groups = {
        solar: planets,
        planets: planets.filter(b => b.id !== "sun"),
        moons: this.bodies.filter(b => b.id !== "sun" && (!b.parent || b.major || b.id === "m301")),
        catalog: this.bodies,
        stellar: catalog.stars.filter(b => ["sun", "star-sirius", "star-arcturus"].includes(b.id)),
        giants: catalog.stars.filter(b => ["sun", "star-arcturus", "star-antares", "star-betelgeuse"].includes(b.id)),
        stars: catalog.stars,
      };
      this.active = false; this.mode = "solar"; this.selected = "sun"; this.generation = 0;
      this.pointers = new Map(); this.pan = false; this.textures = new Map(); this.pendingTextures = []; this.loading = 0;
      this.modeInput = dialog.querySelector("#comparison-mode"); this.bodyInput = dialog.querySelector("#comparison-body");
      this.modeInput.addEventListener("change", () => this.changeMode(this.modeInput.value));
      this.bodyInput.addEventListener("change", () => { this.select(this.bodyInput.value, true); this.info.open = true; });
      dialog.querySelector("#comparison-close").addEventListener("click", () => this.close());
      dialog.querySelector("#comparison-fit").addEventListener("click", () => this.fit());
      dialog.querySelector("#comparison-focus").addEventListener("click", () => this.focus());
      dialog.querySelector("#comparison-zoom-in").addEventListener("click", () => this.zoom(.8));
      dialog.querySelector("#comparison-zoom-out").addEventListener("click", () => this.zoom(1.25));
      dialog.querySelector("#comparison-pan").addEventListener("click", event => {
        this.pan = !this.pan; event.currentTarget.setAttribute("aria-pressed", String(this.pan));
        event.currentTarget.textContent = this.pan ? "Desplazar: activo" : "Desplazar";
        this.updateHint();
      });
      this.resizeObserver = new ResizeObserver(() => this.resize()); this.resizeObserver.observe(this.host);
      root.addEventListener("blur", () => { this.pointers.clear(); this.motion.reset(); });
      document.addEventListener("visibilitychange", () => { if(document.hidden){this.pointers.clear();this.motion.reset();} });
    }
    open() {
      if (this.active) return;
      this.active = true; this.free = true; this.generation++; this.opener = document.activeElement;
      this.dialog.hidden = false; this.host.hidden = false; this.info.hidden = false; this.info.open = innerWidth > 900 && !this.card.classList.contains("focus-mode");
      this.card.classList.add("comparing"); document.querySelector(".workspace").classList.add("comparing");
      this.savedLabels = [document.getElementById("view-label").textContent,document.getElementById("scale-label").textContent];
      document.getElementById("view-label").textContent = "COMPARATIVA DE TAMAÑOS";
      document.getElementById("scale-label").textContent = "TAMAÑOS REALES";
      document.getElementById("compare-sizes").classList.add("active"); this.onOpen();
      this.originalModeButtons = ["overview","moon-system"].map(id => [id,document.getElementById(id).classList.contains("active")]);
      for(const [id] of this.originalModeButtons)document.getElementById(id).classList.remove("active");
      try { this.initializeRenderer(); this.changeMode(this.mode); this.canvas.focus({ preventScroll: true }); if(!this.card.classList.contains("focus-mode"))this.dialog.scrollIntoView({block:"start",behavior:this.reduced.matches?"instant":"smooth"}); }
      catch (_) { document.querySelector("#comparison-status").textContent = "No se pudo abrir la comparativa. Volvé al sistema solar e intentá otra vez."; }
    }
    initializeRenderer() {
      const forceCanvas = new URLSearchParams(location.search).get("comparison-renderer") === "canvas";
      try {
        if (forceCanvas) throw Error("compatible");
        this.renderer = new T.WebGLRenderer({ antialias: !this.coarse, alpha: false, powerPreference: "low-power" });
        this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.coarse ? 1.25 : 1.6));
        this.renderer.outputColorSpace = T.SRGBColorSpace; this.renderer.toneMapping = T.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = .92; this.renderer.setClearColor(0x070910); this.canvas = this.renderer.domElement;
      } catch (_) {
        this.renderer = null; this.canvas = document.createElement("canvas"); this.context = this.canvas.getContext("2d");
        if (!this.context) throw Error("canvas-unavailable");
      }
      this.canvas.tabIndex = 0; this.canvas.setAttribute("aria-label", "Comparativa de tamaños. Arrastrá para girar; activá Desplazar para mover la vista. Flechas para elegir un cuerpo; más y menos para zoom.");
      this.canvas.className = "comparison-canvas"; this.host.prepend(this.canvas);
      this.scene = new T.Scene(); this.scene.add(new T.AmbientLight(0xffffff, 2));
      const light = new T.DirectionalLight(0xfff5e5, 2.3); light.position.set(-3, 5, 8); this.scene.add(light);
      this.camera = new T.PerspectiveCamera(42,1,.000001,10000); this.eye = new T.Vector3();
      const points = [], random = n => (Math.sin(n * 127.1 + 311.7) * 43758.5453) % 1;
      for (let i=0;i<(this.coarse?260:500);i++) { const z=Math.abs(random(i+1))*2-1,a=Math.abs(random(i+501))*Math.PI*2,r=Math.sqrt(1-z*z)*300; points.push(r*Math.cos(a),z*300,r*Math.sin(a)); }
      this.skyGeometry = new T.BufferGeometry(); this.skyGeometry.setAttribute("position",new T.Float32BufferAttribute(points,3));
      this.skyMaterial = new T.PointsMaterial({color:0x95a3bd,size:1.1,sizeAttenuation:false,transparent:true,opacity:.6,depthWrite:false});
      this.sky = new T.Points(this.skyGeometry,this.skyMaterial); this.scene.add(this.sky);
      const glow=document.createElement("canvas");glow.width=glow.height=128;
      const ctx=glow.getContext("2d"),g=ctx.createRadialGradient(64,64,20,64,64,64);
      g.addColorStop(0,"rgba(255,255,255,.35)");g.addColorStop(.25,"rgba(255,255,255,.17)");g.addColorStop(.6,"rgba(255,255,255,.035)");g.addColorStop(1,"rgba(255,255,255,0)");
      ctx.fillStyle=g;ctx.fillRect(0,0,128,128);this.glowTexture=new T.CanvasTexture(glow);
      this.geometry = new T.SphereGeometry(1, this.coarse ? 40 : 64, this.coarse ? 24 : 40);
      this.target = new T.Vector3(); this.yaw = 0; this.pitch = 0; this.viewHalf = 2; this.free = true;
      this.nodes = []; this.installGestures(); this.resize(); this.lastFrame = -Infinity;
    }
    clearScene() {
      this.generation++;
      for (const node of this.nodes || []) {
        this.scene.remove(node.mesh); node.mesh.material.dispose();
        if (node.corona) { this.scene.remove(node.corona); node.corona.material.dispose(); }
        if (node.halo) { this.scene.remove(node.halo); node.halo.material.dispose(); }
      }
      this.nodes = []; this.labelHost.replaceChildren(); this.pendingTextures = [];
      for (const item of this.textures.values()) item.texture?.dispose();
      this.textures.clear();
    }
    changeMode(mode) {
      if (!this.active || !this.groups[mode]) return;
      this.mode = mode; this.modeInput.value = mode; this.clearScene();
      this.layout = catalog.layout(this.groups[mode]); this.maxRadius = this.layout.maxRadiusKm;
      this.bodyInput.replaceChildren(...this.layout.entries.map(({ body }) => {
        const option = document.createElement("option"); option.value = body.id; option.textContent = body.name; return option;
      }));
      const stellar = ["stellar", "giants", "stars"].includes(mode);
      this.nodes = this.layout.entries.map((entry, index) => {
        const body = entry.body, tint = new T.Color(body.star ? this.stellarColor(body) : (body.color || "#a6a4a0"));
        let material;
        if (body.star && this.renderer) material = new T.ShaderMaterial({ vertexShader: vertex, fragmentShader: photosphere, uniforms: { tint: { value: tint }, time: { value: 0 }, seed: { value: index * 3.17 } } });
        else material = body.star ? new T.MeshBasicMaterial({ color: tint }) : new T.MeshStandardMaterial({ color: tint, roughness: .94, metalness: 0 });
        const mesh = new T.Mesh(this.geometry, material); mesh.scale.setScalar(entry.radius); mesh.position.set(entry.x, 0, 0); mesh.userData.comparisonId = body.id; this.scene.add(mesh);
        let shell = null;
        if (body.star && this.renderer) {
          shell = new T.Mesh(this.geometry, new T.ShaderMaterial({ vertexShader: vertex, fragmentShader: corona, uniforms: { tint: { value: tint }, time: { value: 0 }, seed: { value: index * 3.17 } }, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.BackSide }));
          shell.position.copy(mesh.position); shell.scale.setScalar(entry.radius * 1.11); this.scene.add(shell);
        }
        let halo = null;
        if (body.star && this.renderer) { halo = new T.Sprite(new T.SpriteMaterial({map:this.glowTexture,color:tint,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.65})); halo.position.copy(mesh.position);halo.scale.set(entry.radius*3.8,entry.radius*3.8,1);this.scene.add(halo); }
        const label = document.createElement("span"); label.className = "comparison-label"; label.textContent = body.name; this.labelHost.append(label);
        return { ...entry, mesh, corona: shell, halo, label, stellar, color: tint, screen: null, textureRequested: false };
      });
      const available = this.nodes.some(n => n.body.id === this.selected) ? this.selected : this.nodes[0]?.body.id;
      this.select(available, false); this.fit();
      document.querySelector("#comparison-status").textContent = `${this.nodes.length} cuerpos · diámetros proporcionales${mode === "catalog" && this.omitted ? ` · ${this.omitted} sin radio verificado, excluidos` : ""}${!this.renderer ? " · efectos simplificados" : ""}`;
      this.updateHint();
    }
    select(id, focus) {
      const node = this.nodes.find(n => n.body.id === id); if (!node) return;
      this.selected = id; this.bodyInput.value = id;
      const body = node.body, rows = [["Radio medio", fmt(body.radius) + " km"], ["Diámetro", fmt(body.radius * 2) + " km"], ["Tamaño respecto al Sol", fmt(body.radius / catalog.solarRadiusKm) + " veces su diámetro"]];
      if (body.temperatureK) rows.push(["Temperatura efectiva", "≈ " + fmt(body.temperatureK) + " K"]);
      else if (body.temperature) rows.push(["Temperatura de referencia", body.temperature]);
      if (body.rotation) rows.push(["Rotación sideral", fmt(Math.abs(body.rotation)) + " h"]);
      document.querySelector("#comparison-name").textContent = body.name;
      document.querySelector("#comparison-kind").textContent = body.type || (body.parent ? "Satélite natural" : "Cuerpo del sistema solar");
      document.querySelector("#comparison-facts").replaceChildren(...rows.map(([key, value]) => {
        const row = document.createElement("div"), label = document.createElement("dt"), text = document.createElement("dd"); label.textContent = key; text.textContent = value; row.append(label, text); return row;
      }));
      document.querySelector("#comparison-notes").textContent = body.note || (body.parent ? "Se representa una esfera con su radio medio; la forma de las lunas irregulares está simplificada." : "Se conserva el radio medio usado en las fichas del planetario.");
      const sources = [...new Set([body.source, ...(body.sources || [])].filter(url => typeof url === "string" && /^https:\/\//.test(url)))];
      document.querySelector("#comparison-sources").replaceChildren(...sources.slice(0, 3).map((url, index) => {
        const a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = "Fuente científica" + (sources.length > 1 ? ` ${index + 1}` : ""); return a;
      }));
      this.nodes.forEach(n => n.label.classList.toggle("selected", n.body.id === id));
      if (focus) this.focus();
    }
    fit() {
      if (!this.camera || !this.layout) return;
      this.framing = "all";
      this.target.set(0, 0, 0); this.yaw = this.pitch = 0;
      this.viewHalf = Math.max(1.45, (this.layout.span + .6) / Math.max(.15, this.aspect) / 2) * 1.1;
      this.placeEye(); this.motion.reset(); this.updateCamera();
    }
    focus() {
      const node = this.nodes.find(n => n.body.id === this.selected); if (!node) return;
      this.framing = "selected";
      this.target.set(node.x, 0, 0); this.viewHalf = node.radius * 1.65 / Math.min(1, this.aspect); this.yaw = this.pitch = 0; this.placeEye(); this.motion.reset(); this.updateCamera();
    }
    stellarColor(body) {
      // Aproximación visual de cuerpos negros: rojizo, blanco cálido y blanco azulado.
      const stops=[[2500,"#ff8f52"],[3050,"#ffad78"],[3700,"#ffbc8f"],[4300,"#ffd3a8"],[5772,"#fff5e7"],[8000,"#e8efff"],[10000,"#cfddff"]];
      const temperature=body.temperatureK || 5772;
      for(let i=1;i<stops.length;i++)if(temperature<=stops[i][0])return new T.Color(stops[i-1][1]).lerp(new T.Color(stops[i][1]),clamp((temperature-stops[i-1][0])/(stops[i][0]-stops[i-1][0]),0,1));
      return new T.Color(stops[stops.length-1][1]);
    }
    placeEye() { const d=this.viewHalf/Math.tan(this.camera.fov*Math.PI/360); this.eye.copy(this.target).add(new T.Vector3(0,0,d)); }
    zoom(factor) {
      if (!this.camera) return;
      this.framing = null;
      const old=this.viewHalf; this.viewHalf=clamp(old*factor,1e-9,Math.max(10,(this.layout?.span||1)*6));
      if(this.free) this.eye.add(new T.Vector3(0,0,(this.viewHalf-old)/Math.tan(this.camera.fov*Math.PI/360)).applyQuaternion(this.camera.quaternion));
      this.updateCamera();
    }
    toggleFree() { this.free=!this.free;this.motion.reset();if(!this.free)this.focus();this.updateHint();return this.free; }
    pulse(axis, sign) { if(this.free)this.motion.pulse(axis,sign*this.flightSpeed()*1.8); }
    flightSpeed() {
      const nearest=Math.min(...this.nodes.map(n=>Math.max(n.radius*.1,this.eye.distanceTo(n.mesh.position)-n.radius)));
      return clamp(nearest*.65,1e-8,Math.max(2,this.layout.span))*(this.getFlightInput().speed||1);
    }
    resize() {
      if (!this.active || !this.canvas) return;
      const floating=innerWidth<=900 || this.card.classList.contains("focus-mode");
      const parent=floating?this.host:this.infoHome;
      if(this.info.parentElement!==parent){parent.append(this.info);if(floating)this.info.open=false;}
      this.info.classList.toggle("floating",floating);
      const rect=this.host.getBoundingClientRect();this.width=Math.max(1,rect.width);this.height=Math.max(1,rect.height);this.aspect=this.width/this.height;
      if(this.renderer)this.renderer.setSize(this.width,this.height,false);
      else{this.canvas.width=Math.round(this.width);this.canvas.height=Math.round(this.height);}
      if(this.layout && this.framing==="all")this.fit();
      else if(this.layout && this.framing==="selected")this.focus();
      else this.updateCamera();
    }
    updateCamera() {
      if(!this.camera)return;
      const d=this.viewHalf/Math.tan(this.camera.fov*Math.PI/360);
      const direction=new T.Vector3(Math.sin(this.yaw)*Math.cos(this.pitch),Math.sin(this.pitch),Math.cos(this.yaw)*Math.cos(this.pitch));
      this.camera.up.set(0,1,0);
      if(this.free){this.camera.position.copy(this.eye);this.camera.lookAt(this.eye.clone().sub(direction));}
      else{this.camera.position.copy(this.target).addScaledVector(direction,d);this.camera.lookAt(this.target);this.eye.copy(this.camera.position);}
      const clearance=Math.min(...(this.nodes||[]).map(n=>Math.max(n.radius*.01,this.camera.position.distanceTo(n.mesh.position)-n.radius)));
      this.camera.aspect=this.aspect||1;this.camera.near=Math.max(1e-10,Math.min(d/100,clearance*.01));
      this.camera.far=Math.max(1000,(this.layout?.span||1)*50,this.camera.position.length()*3);this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld(true);
    }
    translate(dx, dy) {
      this.framing = null;
      const v = new T.Vector3(-dx * 2 * this.viewHalf * this.aspect / this.width, dy * 2 * this.viewHalf / this.height, 0).applyQuaternion(this.camera.quaternion);
      this.target.add(v); this.eye.add(v); this.updateCamera();
    }
    updateHint() { document.querySelector("#comparison-hint").textContent = this.pan ? "Arrastrá para desplazar · pinza o rueda para zoom" : this.free ? "Cámara libre · arrastrá para mirar · WASD / R F para volar · pinza o rueda para avanzar" : "Arrastrá para orbitar · pinza o rueda para zoom · tocá un cuerpo"; }
    installGestures() {
      const canvas = this.canvas; canvas.style.touchAction = "none";
      canvas.addEventListener("pointerdown", event => {
        canvas.focus({ preventScroll: true }); this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (this.pointers.size === 1) { this.travel = 0; this.multi = false; }
        else this.multi = true;
        this.pinch = this.measurePinch();
        try { canvas.setPointerCapture(event.pointerId); } catch (_) {}
      });
      canvas.addEventListener("pointermove", event => {
        const old = this.pointers.get(event.pointerId); if (!old) return;
        const dx = event.clientX - old.x, dy = event.clientY - old.y; this.travel += Math.hypot(dx, dy);
        this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (this.pointers.size > 1) {
          const next = this.measurePinch();
          if (this.pinch && next) { this.zoom(this.pinch.distance / next.distance); this.translate(next.x - this.pinch.x, next.y - this.pinch.y); }
          this.pinch = next;
        } else if (this.pan || event.shiftKey || event.buttons === 2) this.translate(dx, dy);
        else { this.framing = null; this.yaw -= dx * .005; this.pitch = clamp(this.pitch + dy * .005, -1.4, 1.4); this.updateCamera(); }
      });
      canvas.addEventListener("pointerup", event => {
        if (!this.pointers.has(event.pointerId)) return;
        if (!this.multi && this.travel < 8) this.pick(event.clientX, event.clientY);
        this.pointers.delete(event.pointerId); this.pinch = this.measurePinch();
      });
      for (const type of ["pointercancel", "lostpointercapture"]) canvas.addEventListener(type, event => { this.pointers.delete(event.pointerId); this.pinch = null; });
      canvas.addEventListener("wheel", event => { event.preventDefault(); this.zoom(Math.exp(clamp(event.deltaY * .001, -.7, .7))); }, { passive: false });
      canvas.addEventListener("contextmenu", event => event.preventDefault());
      canvas.addEventListener("keydown", event => {
        if (event.key === "+" || event.key === "=") { event.preventDefault(); this.zoom(.8); }
        else if (event.key === "-") { event.preventDefault(); this.zoom(1.25); }
        else if (event.key === "Escape") { event.preventDefault(); this.close(); }
        else if (event.key === "Home") { event.preventDefault(); this.fit(); }
        else if (["ArrowLeft", "ArrowRight"].includes(event.key)) { event.preventDefault(); const index = this.nodes.findIndex(n => n.body.id === this.selected), delta = event.key === "ArrowLeft" ? -1 : 1; this.select(this.nodes[(index + delta + this.nodes.length) % this.nodes.length].body.id, true); }
      });
    }
    measurePinch() { const p = [...this.pointers.values()]; return p.length < 2 ? null : { distance: Math.max(1, Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y)), x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 }; }
    pick(clientX, clientY) {
      const box = this.canvas.getBoundingClientRect(), pointer = new T.Vector2((clientX - box.left) / box.width * 2 - 1, -(clientY - box.top) / box.height * 2 + 1), ray = new T.Raycaster();
      ray.setFromCamera(pointer, this.camera); this.scene.updateMatrixWorld(true);
      const hit = ray.intersectObjects(this.nodes.filter(n => n.mesh.visible).map(n => n.mesh), false)[0];
      if (hit) { this.select(hit.object.userData.comparisonId, false); this.info.open = true; }
    }
    requestTexture(node) {
      if (!this.renderer || !node.body.texture || node.body.star || node.textureRequested) return;
      node.textureRequested = true;
      const variants = root.TextureAssets[node.body.texture]?.variants;
      const path = variants?.["512"] || variants?.["1024"] || node.body.texture;
      if (this.textures.has(path)) { const item = this.textures.get(path); item.last = performance.now(); item.nodes.add(node); this.bindTexture(node, item.texture); return; }
      this.pendingTextures.push({ node, path, generation: this.generation }); this.pumpTextures();
    }
    bindTexture(node, texture) { if (!texture) return; node.mesh.material.map = texture; node.mesh.material.color.set(0xffffff); node.mesh.material.needsUpdate = true; }
    pumpTextures() {
      while (this.active && this.loading < 2 && this.pendingTextures.length) {
        const job = this.pendingTextures.shift(); if (job.generation !== this.generation) continue;
        this.loading++;
        new T.TextureLoader().load("assets/" + job.path, texture => {
          this.loading--;
          if (!this.active || job.generation !== this.generation) { texture.dispose(); this.pumpTextures(); return; }
          texture.colorSpace = T.SRGBColorSpace;
          const prior = this.textures.get(job.path);
          if (prior) { texture.dispose(); prior.nodes.add(job.node); this.bindTexture(job.node, prior.texture); }
          else { this.textures.set(job.path, { texture, nodes: new Set([job.node]), last: performance.now() }); this.bindTexture(job.node, texture); }
          const limit = this.coarse ? 6 : 10;
          while (this.textures.size > limit) {
            const [key, item] = [...this.textures].sort((a, b) => a[1].last - b[1].last)[0];
            for (const node of item.nodes) { node.mesh.material.map = null; node.mesh.material.color.set(node.color); node.mesh.material.needsUpdate = true; node.textureRequested = false; }
            item.texture.dispose(); this.textures.delete(key);
          }
          this.pumpTextures();
        }, undefined, () => { this.loading--; this.pumpTextures(); });
      }
    }
    frame(now) {
      if (!this.active || !this.camera || document.hidden || now - this.lastFrame < (this.coarse ? 33 : 22)) return;
      const dt=Number.isFinite(this.lastFrame)?Math.min(.1,(now-this.lastFrame)/1000):0;this.lastFrame=now;
      if(this.free){const {input}=this.getFlightInput(),delta=this.motion.update(dt,input,this.flightSpeed());if(Math.hypot(...delta)>1e-15)this.framing=null;this.eye.add(new T.Vector3(...delta).applyQuaternion(this.camera.quaternion));this.updateCamera();}
      this.sky?.position.copy(this.camera.position);
      const time = this.reduced.matches ? 0 : now / 1000;
      const visible = [];
      for (const node of this.nodes) {
        const view=node.mesh.position.clone().applyMatrix4(this.camera.matrixWorldInverse),depth=-view.z;
        const p=node.mesh.position.clone().project(this.camera),x=(p.x+1)*this.width/2,y=(1-p.y)*this.height/2;
        const radiusPx=node.radius/Math.max(1e-12,depth)*this.height/(2*Math.tan(this.camera.fov*Math.PI/360));
        const shown = depth > 0 && p.z >= -1 && p.z <= 1 && x + radiusPx > 0 && x - radiusPx < this.width && y + radiusPx > 0 && y - radiusPx < this.height && radiusPx >= .35;
        node.mesh.visible = shown; if (node.corona) node.corona.visible = shown; if(node.halo)node.halo.visible=shown;
        node.screen = { x, y, radiusPx }; node.label.hidden = true;
        if (shown) {
          visible.push(node);
          if (node.mesh.material.uniforms) node.mesh.material.uniforms.time.value = time;
          if (node.corona) node.corona.material.uniforms.time.value = time;
        }
      }
      // Priorizar lo que se ve y limitar solicitudes antes de llenar la caché.
      const textured = visible.filter(n => n.screen.radiusPx > 14 && n.body.texture && !n.body.star)
        .sort((a, b) => Number(b.body.id === this.selected) - Number(a.body.id === this.selected) || b.screen.radiusPx - a.screen.radiusPx)
        .slice(0, this.coarse ? 6 : 10);
      for (const node of textured) {
        const item = [...this.textures.values()].find(item => item.nodes.has(node));
        if (item) item.last = now;
        this.requestTexture(node);
      }
      const boxes = [];
      for (const node of visible.sort((a, b) => Number(b.body.id === this.selected) - Number(a.body.id === this.selected) || b.radius - a.radius)) {
        const { x, y, radiusPx } = node.screen;
        if ((radiusPx < 3 && node.body.id !== this.selected) || boxes.length >= 16) continue;
        const left = clamp(x - 65, 4, Math.max(4, this.width - 134)), top = clamp(y + Math.min(radiusPx, this.height * .35) + 8, 6, this.height - 30), box = { x: left, y: top, w: 130, h: 23 };
        if (boxes.some(b => Math.abs(b.x - box.x) < 132 && Math.abs(b.y - box.y) < 25)) continue;
        boxes.push(box); node.label.style.transform = `translate(${left}px,${top}px)`; node.label.hidden = false;
      }
      if (this.renderer) this.renderer.render(this.scene, this.camera); else this.paintCanvas(visible, time);
    }
    paintCanvas(visible, time) {
      const ctx = this.context; ctx.fillStyle = "#070910"; ctx.fillRect(0, 0, this.width, this.height);
      for (let i = 0; i < 70; i++) { ctx.fillStyle = i % 3 ? "#5c6277" : "#9297a7"; ctx.fillRect((i * 173.71) % this.width, (i * 97.29) % this.height, 1, 1); }
      for (const node of visible) {
        const { x, y, radiusPx: r } = node.screen; if (r > 30000) continue;
        if (node.body.star) { const glow = ctx.createRadialGradient(x, y, r * .95, x, y, r * 1.22); glow.addColorStop(0, node.body.color + "55"); glow.addColorStop(1, node.body.color + "00"); ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, r * 1.22, 0, Math.PI * 2); ctx.fill(); }
        ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
        const gradient = ctx.createRadialGradient(x - r * .25, y - r * .3, r * .04, x, y, r);
        gradient.addColorStop(0, node.body.color || "#d4cbbb"); gradient.addColorStop(.55, node.body.color || "#aaa"); gradient.addColorStop(1, node.body.star ? "#754c40" : "#171925");
        ctx.fillStyle = gradient; ctx.fillRect(x - r, y - r, r * 2, r * 2);
        if (node.body.star && r > 8) {
          for (let i = 0; i < 160; i++) { const u = Math.sin(i * 127.1 + .5) * .91, v = Math.cos(i * 83.9 + 1.2) * .91; ctx.fillStyle = `rgba(255,235,200,${.05 + .04 * Math.sin(time * .3 + i)})`; ctx.beginPath(); ctx.arc(x + u * r, y + v * r, r * (.012 + (i % 3) * .004), 0, Math.PI * 2); ctx.fill(); }
        }
        ctx.restore();
      }
    }
    close() {
      if (!this.active) return;
      this.active = false; this.pointers.clear(); this.clearScene();
      this.geometry?.dispose(); this.skyGeometry?.dispose(); this.skyMaterial?.dispose(); this.glowTexture?.dispose(); this.motion.reset(); this.renderer?.dispose(); this.renderer?.forceContextLoss();
      this.canvas?.remove(); this.canvas = null; this.camera = null; this.scene = null; this.context = null; this.renderer = null;
      this.dialog.hidden=true;this.host.hidden=true;this.info.hidden=true;this.card.classList.remove("comparing");document.querySelector(".workspace").classList.remove("comparing");
      document.getElementById("view-label").textContent=this.savedLabels[0];document.getElementById("scale-label").textContent=this.savedLabels[1];document.getElementById("compare-sizes").classList.remove("active");
      for(const [id,active] of this.originalModeButtons || [])document.getElementById(id).classList.toggle("active",active);
      this.onClose(); if (this.opener?.isConnected) this.opener.focus({ preventScroll: true });
    }
    getState() {
      return { active: this.active, mode: this.mode, selected: this.selected, renderer: this.renderer ? "webgl" : "canvas", projection:"perspective", freeCamera:this.free, cameraPosition:this.camera?.position.toArray(), viewHalf: this.viewHalf, target: this.target?.toArray(), textureCount: this.textures.size, loadingTextures: this.loading, omitted: this.omitted, entries: (this.nodes || []).map(n => ({ id: n.body.id, radiusKm: n.body.radius, modelRadius: n.radius, color:n.mesh.material.uniforms?.tint.value.getHexString() || n.color.getHexString(), temperatureK:n.body.temperatureK || (n.body.id==="sun"?5772:null), x: n.x, screen: n.screen, visible: n.mesh.visible })), proportional: true };
    }
  }
  root.PlanetarySizeComparison = SizeComparison;
})(window);
