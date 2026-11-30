/* Renderer de compatibilidad: proyección de la misma escena 3D mediante Canvas.
   Se usa únicamente cuando el navegador no puede crear un contexto WebGL.
   Conserva las efemérides, los mapas y la orientación; simplifica los efectos. */
(function (root) {
  "use strict";
  class CompatibleRenderer {
    constructor() {
      this.domElement = document.createElement("canvas");
      this.context = this.domElement.getContext("2d", { alpha: false });
      if (!this.context)
        throw Error("Este navegador no ofrece WebGL ni Canvas 2D.");
      this.capabilities = { getMaxAnisotropy: () => 1 };
      this.mode = "compatible";
      this.width = 1;
      this.height = 1;
      this.last = -Infinity;
      this.images = new WeakMap();
      this.disks = new WeakMap();
    }
    setPixelRatio() {}
    setClearColor() {}
    setSize(width, height) {
      this.width = Math.max(1, Math.round(width));
      this.height = Math.max(1, Math.round(height));
      if (
        this.domElement.width !== this.width ||
        this.domElement.height !== this.height
      ) {
        this.domElement.width = this.width;
        this.domElement.height = this.height;
      }
    }
    texture(image) {
      if (!image || !image.width || !image.height) return null;
      if (this.images.has(image)) return this.images.get(image);
      try {
        const c = document.createElement("canvas"),
          scale = Math.min(1, 1024 / image.width);
        c.width = Math.round(image.width * scale);
        c.height = Math.round(image.height * scale);
        const x = c.getContext("2d", { willReadFrequently: true });
        x.drawImage(image, 0, 0, c.width, c.height);
        const result = x.getImageData(0, 0, c.width, c.height);
        this.images.set(image, result);
        return result;
      } catch (_) {
        this.images.set(image, null);
        return null;
      }
    }
    project(v, camera) {
      const p = v.clone().project(camera);
      return {
        x: (p.x * 0.5 + 0.5) * this.width,
        y: (-0.5 * p.y + 0.5) * this.height,
        z: p.z,
        visible:
          p.z > -1 && p.z < 1 && Math.abs(p.x) < 1.2 && Math.abs(p.y) < 1.2,
      };
    }
    path(line, camera) {
      const p = line.geometry.attributes.position;
      if (!p || p.count < 2) return;
      const x = this.context,
        material = line.material;
      x.strokeStyle = "#" + material.color.getHexString();
      x.globalAlpha = material.opacity ?? 1;
      x.lineWidth = 1;
      x.setLineDash(
        line.isLineDashedMaterial || material.isLineDashedMaterial
          ? [4, 5]
          : [],
      );
      x.beginPath();
      let previous = null;
      for (let n = 0; n < p.count; n++) {
        const v = this.project(
          new THREE.Vector3(p.getX(n), p.getY(n), p.getZ(n)).applyMatrix4(
            line.matrixWorld,
          ),
          camera,
        );
        if (line.isLineSegments) {
          if (n % 2 === 0) previous = v;
          else if (
            previous &&
            previous.z > -1 &&
            previous.z < 1 &&
            v.z > -1 &&
            v.z < 1
          ) {
            x.moveTo(previous.x, previous.y);
            x.lineTo(v.x, v.y);
          }
        } else {
          if (v.z <= -1 || v.z >= 1) {
            previous = null;
            continue;
          }
          if (previous) x.lineTo(v.x, v.y);
          else x.moveTo(v.x, v.y);
          previous = v;
        }
      }
      x.stroke();
      x.globalAlpha = 1;
      x.setLineDash([]);
    }
    points(object, camera) {
      const p = object.geometry.attributes.position;
      if (!p) return;
      const x = this.context;
      x.fillStyle = "#" + object.material.color.getHexString();
      x.globalAlpha = object.material.opacity ?? 1;
      const size = object.material.sizeAttenuation === false ? 2.5 : 1;
      for (let n = 0; n < p.count; n++) {
        const v = this.project(
          new THREE.Vector3(p.getX(n), p.getY(n), p.getZ(n)).applyMatrix4(
            object.matrixWorld,
          ),
          camera,
        );
        if (v.visible) x.fillRect(v.x, v.y, size, size);
      }
      x.globalAlpha = 1;
    }
    ring(ring, center, camera, front) {
      const p = ring.geometry.parameters,
        texture = this.texture(ring.material.map?.image),
        x = this.context,
        depth = center.clone().applyMatrix4(camera.matrixWorldInverse).z,
        bands = 12,
        segments = 72;
      for (let band = 0; band < bands; band++) {
        const r0 =
            p.innerRadius + ((p.outerRadius - p.innerRadius) * band) / bands,
          r1 =
            p.innerRadius +
            ((p.outerRadius - p.innerRadius) * (band + 1)) / bands;
        let alpha = 0.6,
          red = 183,
          green = 165,
          blue = 132;
        if (texture) {
          const at =
            (Math.floor(texture.height / 2) * texture.width +
              Math.min(
                texture.width - 1,
                Math.floor(((band + 0.5) / bands) * texture.width),
              )) *
            4;
          red = texture.data[at];
          green = texture.data[at + 1];
          blue = texture.data[at + 2];
          alpha = (texture.data[at + 3] / 255) * (ring.material.opacity ?? 1);
        } else alpha = ring.material.opacity ?? 0.4;
        if (alpha < 0.02) continue;
        x.fillStyle =
          "rgba(" + red + "," + green + "," + blue + "," + alpha + ")";
        for (let k = 0; k < segments; k++) {
          const a = (k * Math.PI * 2) / segments,
            b = ((k + 1) * Math.PI * 2) / segments;
          const verts = [
            [r0, a],
            [r1, a],
            [r1, b],
            [r0, b],
          ].map(([r, t]) =>
            new THREE.Vector3(r * Math.cos(t), r * Math.sin(t), 0).applyMatrix4(
              ring.matrixWorld,
            ),
          );
          const z =
            verts.reduce(
              (sum, v) =>
                sum + v.clone().applyMatrix4(camera.matrixWorldInverse).z,
              0,
            ) / 4;
          if (z > depth !== front) continue;
          const projected = verts.map((v) => this.project(v, camera));
          if (projected.some((v) => v.z <= -1 || v.z >= 1)) continue;
          x.beginPath();
          x.moveTo(projected[0].x, projected[0].y);
          for (let n = 1; n < 4; n++) x.lineTo(projected[n].x, projected[n].y);
          x.closePath();
          x.fill();
        }
      }
    }
    disk(mesh, camera, sun) {
      const T = THREE,
        center = mesh.getWorldPosition(new T.Vector3()),
        front = camera.position.clone().sub(center).normalize(),
        cameraUp = new T.Vector3().setFromMatrixColumn(camera.matrixWorld, 1),
        right = cameraUp.clone().cross(front).normalize(),
        up = front.clone().cross(right).normalize(),
        r = mesh.getWorldScale(new T.Vector3()).x;
      const projected = this.project(center, camera);
      if (projected.z <= -1 || projected.z >= 1) return;
      const edge = this.project(
          center.clone().addScaledVector(right, r),
          camera,
        ),
        pixels =
          Math.abs(edge.x - projected.x) ||
          Math.hypot(edge.x - projected.x, edge.y - projected.y);
      if (!Number.isFinite(pixels) || pixels > this.width * 20) return;
      const exposure = mesh.userData.photometry;
      if (exposure && pixels < 1.2) {
        const x = this.context;
        x.globalAlpha = mesh.userData.id === "sun" ? 1 : exposure.pointOpacity;
        x.fillStyle =
          mesh.userData.id === "sun"
            ? "#fff1bc"
            : "#" + mesh.material.color.getHexString();
        x.beginPath();
        x.arc(
          projected.x,
          projected.y,
          mesh.userData.id === "sun" ? 2.8 : 0.9,
          0,
          Math.PI * 2,
        );
        x.fill();
        x.globalAlpha = 1;
        return;
      }
      if (pixels < 0.2) return;
      if (
        projected.x + pixels < 0 ||
        projected.x - pixels > this.width ||
        projected.y + pixels < 0 ||
        projected.y - pixels > this.height
      )
        return;
      const context = this.context,
        rings = mesh.parent.children.filter(
          (c) => c.isMesh && c.geometry.type === "RingGeometry",
        );
      for (const ring of rings) this.ring(ring, center, camera, false);
      const size = Math.min(256, Math.max(8, Math.ceil(pixels * 2)));
      let disk = this.disks.get(mesh);
      if (!disk || disk.size !== size) {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext("2d"),
          image = ctx.createImageData(size, size);
        disk = { canvas, ctx, image, size };
        this.disks.set(mesh, disk);
      }
      const visibleShell = mesh.parent.children.find(
        (c) => c.visible && c.userData.atmosphereShell,
      );
      const visibleMaterial = visibleShell
        ? visibleShell.material
        : mesh.material;
      const atmosphere = mesh.parent.children.find(
        (c) => c.visible && c.material?.uniforms?.tint,
      );
      const profile = atmosphere?.userData.profile;
      const tint = atmosphere?.material.uniforms.tint.value;
      const normalTexture = visibleShell
        ? null
        : this.texture(mesh.material.normalMap?.image);
      const texture = this.texture(visibleMaterial.map?.image),
        rotation = new T.Matrix4().makeRotationFromQuaternion(
          mesh.getWorldQuaternion(new T.Quaternion()).invert(),
        ).elements;
      const light = sun.clone().sub(center).normalize(),
        isSun = mesh.userData.id === "sun",
        color = visibleMaterial.color,
        rr = right.toArray(),
        uu = up.toArray(),
        ff = front.toArray(),
        data = disk.image.data,
        pi2 = Math.PI * 2;
      for (let row = 0; row < size; row++) {
        const y = 1 - (2 * (row + 0.5)) / size;
        for (let col = 0; col < size; col++) {
          const x = (2 * (col + 0.5)) / size - 1,
            d = 1 - x * x - y * y,
            at = (row * size + col) * 4;
          if (d < 0) continue;
          const z = Math.sqrt(d),
            nx = rr[0] * x + uu[0] * y + ff[0] * z,
            ny = rr[1] * x + uu[1] * y + ff[1] * z,
            nz = rr[2] * x + uu[2] * y + ff[2] * z;
          let lightDot = nx * light.x + ny * light.y + nz * light.z;
          let red = color.r * 255,
            green = color.g * 255,
            blue = color.b * 255;
          if (texture) {
            const lx = rotation[0] * nx + rotation[4] * ny + rotation[8] * nz,
              ly = rotation[1] * nx + rotation[5] * ny + rotation[9] * nz,
              lz = rotation[2] * nx + rotation[6] * ny + rotation[10] * nz;
            const u = (((Math.atan2(-lz, lx) / pi2 + 0.5) % 1) + 1) % 1,
              v = Math.acos(Math.max(-1, Math.min(1, ly))) / Math.PI;
            const source =
              (Math.min(texture.height - 1, Math.floor(v * texture.height)) *
                texture.width +
                Math.min(texture.width - 1, Math.floor(u * texture.width))) *
              4;
            red = texture.data[source];
            green = texture.data[source + 1];
            blue = texture.data[source + 2];
            if (normalTexture) {
              const ni =
                (Math.min(
                  normalTexture.height - 1,
                  Math.floor(v * normalTexture.height),
                ) *
                  normalTexture.width +
                  Math.min(
                    normalTexture.width - 1,
                    Math.floor(u * normalTexture.width),
                  )) *
                4;
              const nt = [
                (normalTexture.data[ni] / 127.5 - 1) *
                  (mesh.material.normalScale?.x || 1),
                (normalTexture.data[ni + 1] / 127.5 - 1) *
                  (mesh.material.normalScale?.y || 1),
                normalTexture.data[ni + 2] / 127.5 - 1,
              ];
              const lon = Math.atan2(-lz, lx),
                cosLat = Math.sqrt(Math.max(0, 1 - ly * ly)),
                tu = [-Math.sin(lon), 0, -Math.cos(lon)],
                tv = [-ly * Math.cos(lon), cosLat, ly * Math.sin(lon)];
              const local =
                  mesh.material.normalMapType === T.ObjectSpaceNormalMap
                    ? nt
                    : [
                        tu[0] * nt[0] + tv[0] * nt[1] + lx * nt[2],
                        tu[1] * nt[0] + tv[1] * nt[1] + ly * nt[2],
                        tu[2] * nt[0] + tv[2] * nt[1] + lz * nt[2],
                      ],
                norm = Math.hypot(...local) || 1;
              const wx =
                  (rotation[0] * local[0] +
                    rotation[1] * local[1] +
                    rotation[2] * local[2]) /
                  norm,
                wy =
                  (rotation[4] * local[0] +
                    rotation[5] * local[1] +
                    rotation[6] * local[2]) /
                  norm,
                wz =
                  (rotation[8] * local[0] +
                    rotation[9] * local[1] +
                    rotation[10] * local[2]) /
                  norm;
              lightDot = wx * light.x + wy * light.y + wz * light.z;
            }
          }
          const shade = isSun
            ? 1
            : (0.035 + 0.965 * Math.max(0, lightDot)) *
              (mesh.userData.photometry?.surfaceExposure ?? 1);
          let air = 0;
          if (profile) {
            const scale = profile.scale,
              mu = Math.sqrt(
                Math.max(0, 1 - (x * x + y * y) / (scale * scale)),
              );
            const sx = (rr[0] * x) / scale + (uu[0] * y) / scale + ff[0] * mu,
              sy = (rr[1] * x) / scale + (uu[1] * y) / scale + ff[1] * mu,
              sz = (rr[2] * x) / scale + (uu[2] * y) / scale + ff[2] * mu;
            air = Visuals.atmosphereAlpha(
              mu,
              sx * light.x + sy * light.y + sz * light.z,
              profile,
            );
          }
          const gain = mesh.userData.atmosphereGain || 1;
          data[at] = red * shade * gain + (tint?.r || 0) * air * 255;
          data[at + 1] = green * shade * gain + (tint?.g || 0) * air * 255;
          data[at + 2] = blue * shade * gain + (tint?.b || 0) * air * 255;
          data[at + 3] = Math.min(1, d * size) * 255;
        }
      }
      disk.ctx.putImageData(disk.image, 0, 0);
      if (isSun && (mesh.userData.solarFlare ?? 0) > 0) {
        const g = context.createRadialGradient(
          projected.x,
          projected.y,
          pixels * 0.8,
          projected.x,
          projected.y,
          pixels * 2.5,
        );
        g.addColorStop(
          0,
          "rgba(255,184,92," +
            (0.32 * (mesh.userData.solarFlare || 0)) / 0.7 +
            ")",
        );
        g.addColorStop(1, "rgba(255,140,50,0)");
        context.fillStyle = g;
        context.fillRect(
          projected.x - pixels * 2.5,
          projected.y - pixels * 2.5,
          pixels * 5,
          pixels * 5,
        );
      }
      context.drawImage(
        disk.canvas,
        projected.x - pixels,
        projected.y - pixels,
        pixels * 2,
        pixels * 2,
      );
      if (atmosphere) {
        const size = 192,
          scale = profile.scale,
          layer = document.createElement("canvas");
        layer.width = layer.height = size;
        const lc = layer.getContext("2d"),
          img = lc.createImageData(size, size),
          data = img.data;
        for (let row = 0; row < size; row++)
          for (let col = 0; col < size; col++) {
            const x = ((2 * (col + 0.5)) / size - 1) * scale,
              y = (1 - (2 * (row + 0.5)) / size) * scale,
              r2 = x * x + y * y;
            if (r2 < 1 || r2 > scale * scale) continue;
            const mu = Math.sqrt(Math.max(0, 1 - r2 / (scale * scale))),
              sx = (rr[0] * x) / scale + (uu[0] * y) / scale + ff[0] * mu,
              sy = (rr[1] * x) / scale + (uu[1] * y) / scale + ff[1] * mu,
              sz = (rr[2] * x) / scale + (uu[2] * y) / scale + ff[2] * mu;
            const alpha = Visuals.atmosphereAlpha(
                mu,
                sx * light.x + sy * light.y + sz * light.z,
                profile,
              ),
              i = (row * size + col) * 4;
            data[i] = tint.r * 255;
            data[i + 1] = tint.g * 255;
            data[i + 2] = tint.b * 255;
            data[i + 3] = alpha * 255;
          }
        lc.putImageData(img, 0, 0);
        context.save();
        context.globalCompositeOperation = "lighter";
        context.drawImage(
          layer,
          projected.x - pixels * scale,
          projected.y - pixels * scale,
          pixels * scale * 2,
          pixels * scale * 2,
        );
        context.restore();
      }
      for (const ring of rings) this.ring(ring, center, camera, true);
    }
    render(scene, camera) {
      const now = performance.now();
      if (now - this.last < 66) return;
      this.last = now;
      camera.updateMatrixWorld(true);
      scene.updateMatrixWorld(true);
      const x = this.context;
      x.globalAlpha = 1;
      x.fillStyle = "#070910";
      x.fillRect(0, 0, this.width, this.height);
      const lines = [],
        points = [],
        bodies = [];
      scene.traverseVisible((o) => {
        if (o.isLine) lines.push(o);
        else if (o.isPoints) points.push(o);
        else if (o.isMesh && o.userData.id) bodies.push(o);
      });
      for (const p of points) this.points(p, camera);
      for (const l of lines) this.path(l, camera);
      const sun =
        bodies
          .find((b) => b.userData.id === "sun")
          ?.getWorldPosition(new THREE.Vector3()) || new THREE.Vector3();
      bodies.sort(
        (a, b) =>
          b
            .getWorldPosition(new THREE.Vector3())
            .distanceToSquared(camera.position) -
          a
            .getWorldPosition(new THREE.Vector3())
            .distanceToSquared(camera.position),
      );
      for (const b of bodies) this.disk(b, camera, sun);
    }
  }
  root.CompatibleRenderer = CompatibleRenderer;
})(globalThis);
