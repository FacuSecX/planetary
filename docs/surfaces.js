window.SurfaceMaps={
  "m301": {
    "id": "m301",
    "texture": "maps/lunar/color-2048.jpg",
    "normal": "maps/lunar/normal-object-2048.webp",
    "normalSpace": "object",
    "source": "https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/lroc_color_poles_16k.tif",
    "sourcePage": "https://svs.gsfc.nasa.gov/4720/",
    "credit": "NASA Scientific Visualization Studio / Ernie Wright; NASA/GSFC/Arizona State University, LRO LROC WAC and LOLA; NASA/GSFC Lunar Orbiter Laser Altimeter team / David E. Smith",
    "resolution": [
      2048,
      1024
    ],
    "maximumResolution": [
      16384,
      8192
    ],
    "centerLongitude": 0,
    "revision": "NASA SVS CGI Moon Kit 2019 / LOLA LDEM64 V3.1",
    "note": "Mosaico NASA LROC original de hasta16K en PC, con normales LOLA de hasta8K. Perfil móvil1K independiente. Los polos tienen menor detalle fotográfico.",
    "relief": "Normales en espacio objeto calculadas de LOLA LDEM64 (≈474 m/celda de origen), con métrica esférica y sin exageración; no se deducen alturas del brillo. La malla tiene menor resolución que los mapas.",
    "dem": {
      "width": 1440,
      "height": 720,
      "file": "maps/lunar/height-4ppd.i16",
      "encoding": "int16-le",
      "scaleKm": 0.0005,
      "units": "km",
      "referenceRadiusKm": 1737.4,
      "centerLongitude": 0,
      "source": "https://pds-geosciences.wustl.edu/lro/lro-l-lola-3-rdr-v1/lrolol_1xxx/data/lola_gdr/cylindrical/img/ldem_64.img",
      "labelSource": "https://pds-geosciences.wustl.edu/lro/lro-l-lola-3-rdr-v1/lrolol_1xxx/data/lola_gdr/cylindrical/img/ldem_64.lbl",
      "referenceFrame": "DE421 Mean Earth/Polar Axis",
      "minKm": -8.6735,
      "maxKm": 10.478,
      "sampling": "Derivado por promedio del DEM64; alturas signed16 ×0,0005 km. Centro0E, norte arriba. Variantes4/8/16px por grado.",
      "variants": [
        {
          "ppd": 1,
          "file": "maps/lunar/height-1ppd.i16",
          "predictor": null,
          "compression": null
        },
        {
          "ppd": 2,
          "file": "maps/lunar/height-2ppd.i16",
          "predictor": null,
          "compression": null
        },
        {
          "ppd": 4,
          "file": "maps/lunar/height-4ppd.i16",
          "predictor": null,
          "compression": null
        },
        {
          "ppd": 8,
          "file": "maps/lunar/height-8ppd.i16.gz",
          "predictor": "row-delta-int16",
          "compression": "gzip"
        },
        {
          "ppd": 16,
          "file": "maps/lunar/height-16ppd.i16.gz",
          "predictor": "row-delta-int16",
          "compression": "gzip"
        }
      ]
    },
    "lod": [
      {
        "size": 1024,
        "color": "maps/lunar/color-1024.jpg",
        "normal": "maps/lunar/normal-object-1024.webp"
      },
      {
        "size": 2048,
        "color": "maps/lunar/color-2048.jpg",
        "normal": "maps/lunar/normal-object-2048.webp"
      },
      {
        "size": 4096,
        "color": "maps/lunar/color-4096.jpg",
        "normal": "maps/lunar/normal-object-4096.webp"
      },
      {
        "size": 8192,
        "color": "maps/lunar/color-8192.jpg",
        "normal": "maps/lunar/normal-object-8192.webp"
      },
      {
        "size": 16384,
        "color": "maps/lunar/color-16384.jpg",
        "normal": "maps/lunar/normal-object-8192.webp"
      }
    ],
    "derivedFiles": {
      "maps/lunar/color-1024.jpg": "8da9c89aaa5046ae432f5cd24059787e2f5cd7dd620b654df5471d07d221e4fb",
      "maps/lunar/color-16384.jpg": "27b311cdeb2bc1e0eb802d13bf16e5d6c5fd3df962d6d7f0da3173301bbaca66",
      "maps/lunar/color-2048.jpg": "25df753315b169a6c9baaa20ab2872dfa329b3c28f83beff486063f3cf1fb0e1",
      "maps/lunar/color-4096.jpg": "dbcd1c75980af756dce55589c3cce50d84258e037ec370bab70e481c30dfa72f",
      "maps/lunar/color-8192.jpg": "f3e9ea3fc20a7260d5c41897205645806c70bdeedd97fabc257d74a185a0d9a8",
      "maps/lunar/height-16ppd.i16.gz": "30b1e0b57eaa31cf32cec21a8ef7218896d19ea95af08b45ac0b95f307356c19",
      "maps/lunar/height-1ppd.i16": "0d0fb960ffca505e385a3b64e381cade3245ccc3d3e0042e5a2704611ebaf3e1",
      "maps/lunar/height-2ppd.i16": "0e214c214fec7035e58f470ee007dfd945a2ff6b1a21ae84ef393283abd54a48",
      "maps/lunar/height-4ppd.i16": "bad31310032564cd9022ec115d572fddb47c94207f87d9ec16d9361d9f979f84",
      "maps/lunar/height-8ppd.i16.gz": "4f2831afbd59088c7f84ee2b50aed7b090027ce19bdce5ce377ea2e04d4b52ed",
      "maps/lunar/normal-object-1024.webp": "39ae55ec3a10893dcb82239d05f6d9c791227aa0e66356b3c479ab0cf31ef4e8",
      "maps/lunar/normal-object-2048.webp": "5c9aa03e0b786dfc8b7c2f021500eaf5549a169aa30e5123b75fa2991421858a",
      "maps/lunar/normal-object-4096.webp": "d9b4a8eeed7a84b745b4a728b86ce4624b0bd42e327fec45f85fc3485fd5892b",
      "maps/lunar/normal-object-8192.webp": "194b302cc458489a40504d58f2aa04cfe98e24e3fbcc808216d5458808cc7438"
    },
    "processing": "PC: archivos y niveles de la versión anterior, sin recompresión ni reducción. Móvil: derivados1K y altimetría1ppd. Alturas físicas sin exageración; carga por demanda."
  },
  "m401": {
    "id": "m401",
    "texture": "maps/phobos.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/hires/phobos.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "SPDX-FileCopyrightText: 2019 Askaniy Anpilogov\nSPDX-FileCopyrightText: Stooke. P., Stooke Small Bodies Maps V3.0. MULTI-SA-MULTI-6-STOOKEMAPS-V3.0. NASA Planetary Data System, 2015\n\nSPDX-License-Identifier: CC-BY-3.0\n",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/phobos.jpg": "4f4263d86863885052e946ab1ab6951d329c623e01426ab6c44268080d1f9a8a"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m402": {
    "id": "m402",
    "texture": "maps/deimos.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/hires/deimos.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "SPDX-FileCopyrightText: Stooke. P., Stooke Small Bodies Maps V3.0. MULTI-SA-MULTI-6-STOOKEMAPS-V3.0. NASA Planetary Data System, 2015.\n\nSPDX-License-Identifier: CC0-1.0\n",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/deimos.jpg": "949c9c1784e2b831e45350011129cb3360074baaa0ebe648ef86e5c78132ffc3"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m501": {
    "id": "m501",
    "texture": "maps/io.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/hires/io.png",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "SPDX-FileCopyrightText: 2024-2025 ItzImcool\nSPDX-FileCopyrightText: NASA/JPL-Caltech/ASI/USGS\nSPDX-FileCopyrightText: NASA / JPL / SwRI / MSSS / Gerald Eichstädt / Jason Perry / John Rogers\nSPDX-FileCopyrightText: 2026 AstroChara\n\nSPDX-License-Identifier: CC-BY-4.0\n",
    "note": "USGS Voyager/Galileo y reproyecciones Juno; contraste y color procesados.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/io.jpg": "e7ac2d0e344d99bf384086ec105c5b75554256293142c6259b744232d016275f"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m502": {
    "id": "m502",
    "texture": "maps/europa.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/hires/europa.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "Créditos de datos: NASA/JPL/USGS y autores del mosaico, descritos en el README de CelestiaContent. Uso bajo las condiciones del contenido original JPL.",
    "note": "Mosaico Voyager/Galileo procesado por J. van Vliet.",
    "resolution": [
      4096,
      2048
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/europa.jpg": "52a0c8cc4280798f7212abafff83aa524282705c52e20f0c4d30fd655ab9408a"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m503": {
    "id": "m503",
    "texture": "maps/ganymede.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/hires/ganymede.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "SPDX-FileCopyrightText: 2019 Askaniy Anpilogov\nSPDX-FileCopyrightText: NASA/JPL-Caltech/ASI/USGS\nSPDX-FileCopyrightText: NASA/JPL-Caltech/Björn Jónsson\nSPDX-FileCopyrightText: NASA/JPL-Caltech/SwRI/MSSS/Brian Swift\n\nSPDX-License-Identifier: CC-BY-3.0\n",
    "note": "USGS y Juno; uniones de mosaicos y cobertura variable.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/ganymede.jpg": "203d442220c6cf3419763a5b41e89be8fa3f7993dd805c96dbd2368cff928d60"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m504": {
    "id": "m504",
    "texture": "maps/callisto.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/hires/callisto.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "Créditos de datos: NASA/JPL/USGS y autores del mosaico, descritos en el README de CelestiaContent. Uso bajo las condiciones del contenido original JPL.",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/callisto.jpg": "f96f5cb8a4f130695c7a578edb5ba3db92ce7ca2dc559fd25fb627fd39f5211c"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m505": {
    "id": "m505",
    "texture": "maps/amalthea.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/lores/amalthea.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "SPDX-FileCopyrightText: 2024 ItzImcool\n\nSPDX-License-Identifier: CC-BY-4.0\n",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      1024,
      512
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/amalthea.jpg": "e916b150080dc9eaf3c0d02cd2900ad94734d9524c2233e60c91d727cde3e217"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m516": {
    "id": "m516",
    "texture": "maps/metis.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/lores/metis.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "SPDX-FileCopyrightText: 2024 ItzImcool\n\nSPDX-License-Identifier: CC-BY-4.0\n",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      1024,
      512
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/metis.jpg": "b575e9465cec5fae059413844a99755b0e1f5c852c72deb3da9e88818069b983"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m514": {
    "id": "m514",
    "texture": "maps/thebe.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/lores/thebe.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "SPDX-FileCopyrightText: 2024 ItzImcool\n\nSPDX-License-Identifier: CC-BY-4.0\n",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      1024,
      512
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/thebe.jpg": "bea56b3ebecf0bf2e250d6ba9219df56b49fce3cb5dfe389e7712a207edd90a4"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m601": {
    "id": "m601",
    "texture": "maps/mimas.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/hires/mimas.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "Créditos de datos: NASA/JPL/USGS y autores del mosaico, descritos en el README de CelestiaContent. Uso bajo las condiciones del contenido original JPL.",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/mimas.jpg": "f8a618ddff1c0eedcb246407c75bb7b5cf9a6f737e79f5584fc0e3690e8a9a0c"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m602": {
    "id": "m602",
    "texture": "maps/enceladus.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/hires/enceladus.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "Créditos de datos: NASA/JPL/USGS y autores del mosaico, descritos en el README de CelestiaContent. Uso bajo las condiciones del contenido original JPL.",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/enceladus.jpg": "319651cf6dabde43191053744e479ef83d6c8edc34e77a9cb01a49ff94a4ca38"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m603": {
    "id": "m603",
    "texture": "maps/tethys.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/hires/tethys.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "Créditos de datos: NASA/JPL/USGS y autores del mosaico, descritos en el README de CelestiaContent. Uso bajo las condiciones del contenido original JPL.",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "normal": "maps/tethys-normal.png",
    "relief": "Normales derivadas de modelos de forma de Rob Gaskell; sombreado, no desplazamiento geométrico global.",
    "derivedFiles": {
      "maps/tethys.jpg": "7ce0a88b7d26180cef06abac50d63007e4a1f24e28dc78de429ae9abf8be3532",
      "maps/tethys-normal.png": "dd5aa15dd04c9d4d1ee47573e43492dfa10dbb3e137ded1c3679314a5a5fdb51"
    },
    "normalSource": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/medres/tethys-normal.png",
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m604": {
    "id": "m604",
    "texture": "maps/dione.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/hires/dione.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "Créditos de datos: NASA/JPL/USGS y autores del mosaico, descritos en el README de CelestiaContent. Uso bajo las condiciones del contenido original JPL.",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "normal": "maps/dione-normal.png",
    "relief": "Normales derivadas de modelos de forma de Rob Gaskell; sombreado, no desplazamiento geométrico global.",
    "derivedFiles": {
      "maps/dione.jpg": "5406f5cdcd895c3985ffc88008d59221e32ba6c1af2e6f9684dff253ffb16f54",
      "maps/dione-normal.png": "77af8733c5ef9684c9560ec100968e83c923c74c435c1a49333befc529382793"
    },
    "normalSource": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/medres/dione-normal.png",
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m605": {
    "id": "m605",
    "texture": "maps/rhea.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/hires/rhea.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "Créditos de datos: NASA/JPL/USGS y autores del mosaico, descritos en el README de CelestiaContent. Uso bajo las condiciones del contenido original JPL.",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/rhea.jpg": "0318376e03540eac8f96881a123faa70a81efab1cc99ff4b9da893066861ddec"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m606": {
    "id": "m606",
    "texture": "maps/titan-iss-ir.jpg",
    "source": "https://assets.science.nasa.gov/content/dam/science/psd/photojournal/pia/pia22/pia22770/PIA22770.jpg",
    "sourcePage": "https://science.nasa.gov/photojournal/titan-mosaic-the-surface-under-the-haze/",
    "revision": "PIA22770 · 2018-12-06",
    "credit": "NASA/JPL-Caltech/Univ. Arizona · Cassini ISS · PIA22770",
    "note": "Sin atmósfera: mosaico observacional Cassini ISS a 938 nm, en escala de grises infrarroja. Distingue dunas y mares/lagos polares; no representa color visible ni altitud. Con atmósfera: bruma que oculta el terreno.",
    "resolution": [
      4096,
      2048
    ],
    "centerLongitude": 0,
    "cloudTexture": "maps/titan-clouds.jpg",
    "derivedFiles": {
      "maps/titan-iss-ir.jpg": "b34a73fcd7dffe24a69f61eed9b92dc9b7a12e863499437c41120037dc72c66e",
      "maps/titan-clouds.jpg": "658fa6aaddcc1a81cc775ed50b724e961af6e9141157ab36047fe26cff13afc8"
    },
    "processing": "Reescalado de 5760×2880 a 4096×2048. Sin fabricar alturas a partir del brillo. Desplazamiento circular de 180° para centrar 0° E, sin reflejar: registro con la cartografía Cassini anterior (correlación de albedo 0,721 frente a −0,021 sin desplazar).",
    "projectionSource": "https://docs.planetary-coverage.org/stable/maps/index.html"
  },
  "m607": {
    "id": "m607",
    "texture": "maps/hyperion.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/medres/hyperion.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "SPDX-FileCopyrightText: 2024, 2026 ItzImcool\n\nSPDX-License-Identifier: CC-BY-4.0\n",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/hyperion.jpg": "22f0308048484105a9a548c339355390483ddf3725af04aaa4c5e6eb3a2125cb"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m608": {
    "id": "m608",
    "texture": "maps/iapetus.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/hires/iapetus.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "Créditos de datos: NASA/JPL/USGS y autores del mosaico, descritos en el README de CelestiaContent. Uso bajo las condiciones del contenido original JPL.",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/iapetus.jpg": "c81006521f3848bc5da1e4f8a08ede116f2a5d414d28305250a63942d4b6aadb"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m609": {
    "id": "m609",
    "texture": "maps/phoebe.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/hires/phoebe.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "Créditos de datos: NASA/JPL/USGS y autores del mosaico, descritos en el README de CelestiaContent. Uso bajo las condiciones del contenido original JPL.",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/phoebe.jpg": "7d8a101a124eb0a4eeb314dcee26f2bd90fead231f7e9f27a14fbab76695bc62"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m610": {
    "id": "m610",
    "texture": "maps/janus.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/lores/janus.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "Créditos de datos: NASA/JPL/USGS y autores del mosaico, descritos en el README de CelestiaContent. Uso bajo las condiciones del contenido original JPL.",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      512,
      256
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/janus.jpg": "b1e74328edd1d2c3f15db48b0cdf7fe4d214ae6299c79ddea81dc0e5de6c8b7d"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m611": {
    "id": "m611",
    "texture": "maps/epimetheus.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/lores/epimetheus.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "Créditos de datos: NASA/JPL/USGS y autores del mosaico, descritos en el README de CelestiaContent. Uso bajo las condiciones del contenido original JPL.",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      1024,
      512
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/epimetheus.jpg": "4b8ac58ef802a0d05d5adfe059fd81807d92214987fe25350d5cf93eadbe1313"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m616": {
    "id": "m616",
    "texture": "maps/prometheus.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/lores/prometheus.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "Créditos de datos: NASA/JPL/USGS y autores del mosaico, descritos en el README de CelestiaContent. Uso bajo las condiciones del contenido original JPL.",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      512,
      256
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/prometheus.jpg": "d9dd9fefe61f3b8b93a236f18211cf793da8a8fa537fff6a2b3fbdcdf4096283"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m701": {
    "id": "m701",
    "texture": "maps/ariel.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/hires/ariel.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "SPDX-FileCopyrightText: 2024-2026 ItzImcool\nSPDX-FileCopyrightText: 2020 Paul Schenk\nSPDX-FileCopyrightText: NASA / JPL / Ted Stryk\n\nSPDX-License-Identifier: CC-BY-SA-4.0\n",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/ariel.jpg": "734771ed7ad9237c8df049f9a48f2ad23dc2d26b316a12f02c51c68a710679b8"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m702": {
    "id": "m702",
    "texture": "maps/umbriel.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/medres/umbriel.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "SPDX-FileCopyrightText: 2025-2026 ItzImcool\nSPDX-FileCopyrightText: 2020 Paul Schenk\nSPDX-FileCopyrightText: 2006 Phil Stooke\nSPDX-FileCopyrightText: NASA / JPL / Ted Stryk\n\nSPDX-License-Identifier: CC-BY-SA-4.0\n",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/umbriel.jpg": "43568f43027d69cf761dcd7edc70398ed6d4fffed53c821ecefced5b138a0d16"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m703": {
    "id": "m703",
    "texture": "maps/titania.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/medres/titania.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "SPDX-FileCopyrightText: 2025-2026 ItzImcool\nSPDX-FileCopyrightText: 2020 Paul Schenk\nSPDX-FileCopyrightText: NASA / JPL / Ted Stryk\n\nSPDX-License-Identifier: CC-BY-SA-4.0\n",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/titania.jpg": "3a29f7f85fbe51cd0caf880615dfe61cde140bdf98a92724660d9ba47d64b973"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m704": {
    "id": "m704",
    "texture": "maps/oberon.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/medres/oberon.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "SPDX-FileCopyrightText: 2025-2026 ItzImcool\nSPDX-FileCopyrightText: 2020 Paul Schenk\nSPDX-FileCopyrightText: NASA / JPL / Ted Stryk\n\nSPDX-License-Identifier: CC-BY-SA-4.0\n",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/oberon.jpg": "d42ef67882b5fabd5e96d0d2683bba5ba6424481da23094eddfdbd9d676aab32"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m705": {
    "id": "m705",
    "texture": "maps/miranda.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/hires/miranda.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "SPDX-FileCopyrightText: 2025-2026 ItzImcool\nSPDX-FileCopyrightText: 2020 Paul Schenk\nSPDX-FileCopyrightText: NASA / JPL / Ted Stryk\n\nSPDX-License-Identifier: CC-BY-SA-4.0\n",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/miranda.jpg": "2eccfa3cab67b85f189290366c0a8810a0d7cdb8bbe106e6195d00ecb4e0091a"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m715": {
    "id": "m715",
    "texture": "maps/puck.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/medres/puck.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "SPDX-FileCopyrightText: 2018 Askaniy Anpilogov\nSPDX-FileCopyrightText: 2004 Evan Davis\n\nSPDX-License-Identifier: CC-BY-3.0\n",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/puck.jpg": "db186ee911139b7e8fb151498e634aba4ca131296647ea5d6f401bc453a464ee"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m801": {
    "id": "m801",
    "texture": "maps/triton.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/hires/triton.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "SPDX-FileCopyrightText: 2018 Askaniy Anpilogov\nSPDX-FileCopyrightText: NASA/JPL-Caltech/ASI/USGS\n\nSPDX-License-Identifier: CC-BY-3.0\n",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/triton.jpg": "d07497f732e5d0d9d213c0a0e2097e3f38426bf8d6cc6b7c5a60ece77daf8bbf"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m808": {
    "id": "m808",
    "texture": "maps/proteus.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/lores/proteus.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "Créditos de datos: NASA/JPL/USGS y autores del mosaico, descritos en el README de CelestiaContent. Uso bajo las condiciones del contenido original JPL.",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      1024,
      512
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/proteus.jpg": "67a7e9cb6894a4df2e2a5a789092cb1ce09e7cefcdfb5bd78948b8bc93777641"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m807": {
    "id": "m807",
    "texture": "maps/larissa.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/lores/larissa.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "Créditos de datos: NASA/JPL/USGS y autores del mosaico, descritos en el README de CelestiaContent. Uso bajo las condiciones del contenido original JPL.",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      1024,
      512
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/larissa.jpg": "53dcf45b07f7450ac65ac59fdcd582ab41354851a8c257ca0a185a47c62282b4"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "pluto": {
    "id": "pluto",
    "texture": "maps/pluto.jpg",
    "source": "https://assets.science.nasa.gov/content/dam/science/psd/solar/2023/09/p/l/pluto_color_mapmosaic.jpg",
    "sourcePage": "https://science.nasa.gov/resource/pluto-global-color-map/",
    "credit": "Color: NASA/JHUAPL/SwRI, Ralph/MVIC. Normales: Askaniy Anpilogov, CC BY-NC-SA 3.0, derivadas de DEM USGS.",
    "note": "Mosaico de color observado por New Horizons: detalle desigual entre hemisferios. Las zonas al sur no observadas se muestran neutras; no son errores de carga.",
    "resolution": [
      5926,
      2963
    ],
    "centerLongitude": 0,
    "normal": "maps/pluto-normal.png",
    "relief": "Color y relieve fotográfico del mosaico MVIC, con normales USGS suaves; no se inventa terreno donde faltan datos.",
    "derivedFiles": {
      "maps/pluto/pluto-color-512.webp": "ad88467e876c81de18c3059e14d6126b9518d03ba81657bd56ae1ecf03230ecc",
      "maps/pluto/pluto-color-1080.webp": "6d57334a2ab7331dee58c4534fb6d9ea681fb7f8c165f00c893fd27773a8dadb",
      "maps/pluto/pluto-color-2048.webp": "0a6e76bb36aa3f65a7efcced70ac3384581a21d5b2f29d24ba855bcb248abf42",
      "maps/pluto/pluto-color-4096.webp": "1da56f58831833a10ee9d8303272d92b737591524d6a7fb33e625bd084c2a565",
      "maps/pluto/pluto-color-5926.webp": "7842d384300806082c46dd4a8b4f9c39dbdf92b7a701f4f8b994b65fd2fa57ef"
    },
    "normalSource": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/medres/pluto-normal.png",
    "processing": "Cambio de meridiano de 180° para alinear el color con las coordenadas del simulador y sus normales. Variantes de 512 a 5926 px sin ampliar la fuente.",
    "maximumResolution": [
      5926,
      2963
    ]
  },
  "m901": {
    "id": "m901",
    "texture": "maps/charon.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/hires/charon.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "SPDX-FileCopyrightText: 2018 Askaniy Anpilogov\n\nSPDX-License-Identifier: CC-BY-NC-SA-3.0\n",
    "note": "Mosaico New Horizons/USGS; áreas no observadas completadas con cartografía de menor resolución.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "normal": "maps/charon-normal.png",
    "relief": "Normales derivadas de DEM USGS; sombreado, no desplazamiento geométrico global.",
    "derivedFiles": {
      "maps/charon.jpg": "2f8c0c20a30acfb84ca2bcbaff0d40341f2a19fd7b4fa4efd7b42970f9a70524",
      "maps/charon-normal.png": "27fac51aa35f7ab0f67c04e8d665f812df74bc4498e0354adb4bcee11fbcb4bf"
    },
    "normalSource": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/medres/charon-normal.png",
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m902": {
    "id": "m902",
    "texture": "maps/nix.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/medres/nix.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "SPDX-FileCopyrightText: 2022 Askaniy Anpilogov\n\nSPDX-License-Identifier: CC-BY-3.0\n",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      2048,
      1024
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/nix.jpg": "bfedf7619627b8899333ba51e22348abcd7e9722b16ee9da56d6986c960bd2dd"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "m903": {
    "id": "m903",
    "texture": "maps/hydra.jpg",
    "source": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/lores/hydra.jpg",
    "sourcePage": "https://github.com/CelestiaProject/CelestiaContent",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "SPDX-FileCopyrightText: 2022 Askaniy Anpilogov\n\nSPDX-License-Identifier: CC-BY-3.0\n",
    "note": "Mosaico de observaciones de misiones; cobertura y resolución desiguales. No se añaden detalles geométricos sin datos de elevación.",
    "resolution": [
      1024,
      512
    ],
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/hydra.jpg": "341a4be07bfeef4a10977202e4f23718a595756da0d54bc485827a434a1f2256"
    },
    "processing": "Reescalado para uso web y conversión de formato cuando corresponde; sin generar regiones, cráteres o elevaciones aleatorias."
  },
  "earth": {
    "id": "earth",
    "texture": "earth.jpg",
    "normal": "maps/earth-normal.png",
    "source": "https://www.solarsystemscope.com/textures/download/8k_earth_daymap.jpg",
    "sourcePage": "https://www.solarsystemscope.com/textures/",
    "revision": "Downloaded 2026-11-30",
    "credit": "Solar System Scope / INOVE, CC BY 4.0; cartografía basada en NASA Blue Marble y datos de elevación.",
    "note": "Mapa global de color de 8192×4096 píxeles, adaptado a 4K por defecto en PC y 1080 px en móviles. Nubes separadas de Solar System Scope, visibles solo con Atmósferas activadas; 1080 px en móviles y 4K por defecto en PC, hasta 8K si está disponible.",
    "relief": "Normales derivadas del mapa de elevación de Solar System Scope / NASA. Sombreado del relieve, sin desplazamiento geométrico ni exageración del radio.",
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/earth/earth-day-512.jpg": "01c1a68e84a6c4c863cbd5ea092c59cfae50abca2b16f79f925c9c529e6a636c",
      "maps/earth/earth-day-1080.jpg": "9a4280c6df53dab11e086738e7fc42fa68932d044b4dac0003df692d8f7d9b17",
      "maps/earth/earth-day-2048.jpg": "30c3167b69e8d93140091456fd66165951d46ce269461f4ad7d7ef01f2fec4ef",
      "maps/earth/earth-day-4096.webp": "ff42b27127f126ef1a013b36a934972a7a9761680867e773633a50ffa08131a3",
      "maps/earth/earth-day-8192.webp": "6ad31c44839e5b1f4cc73a3bbee2d64e326721fe6a92c401a578b7b334dae457",
      "maps/earth/earth-normal-512.webp": "5e56f18d06cfc04d29222d46cffb9a24c3f90ec4d54c51a91343f0d2595d3e38",
      "maps/earth/earth-normal-1080.webp": "8591675c94e8a6fde8a80da9e900b2f6cbec2303327338b875347a33ead10600",
      "maps/earth/earth-normal-2048.webp": "4b30e1995ab856c0d7b680663b50679a2d05ff2adf0f5ee416f58a482437da5e",
      "maps/earth/earth-normal-4096.webp": "7dbd22e37ff70d6fed2f808c91f7fd941d1df631250546f01f5e2b8d5c1e509b",
      "maps/earth/earth-clouds-512.webp": "d5f7ed91c2b19c25d14aa50f1e3f629f9cc9686a2733d195c4a0da2f5f14aa49",
      "maps/earth/earth-clouds-1080.webp": "008ea11732f60f0d55926ffa13a65084f8cf902ac9e62b00703f55b251732712",
      "maps/earth/earth-clouds-2048.webp": "395a49bca5cb8b81288acad5b3434cbe6f7ad68f95c6e00bd8e4aceedf003c68",
      "maps/earth/earth-clouds-4096.webp": "c447089fbd2f8131bb89dd9ea469acca850d2c8789d267ace1601e5f64a92725",
      "maps/earth/earth-clouds-8192.webp": "895f6ba6b1f69a4a154ade0eb39013edf4579a7483963087b628b16f229c3500"
    },
    "normalSource": "https://www.solarsystemscope.com/textures/download/8k_earth_normal_map.tif",
    "processing": "Reducción y conversión JPEG/WebP. Normales renormalizadas tras reducirlas. No se añadieron detalles artificiales.",
    "cloudTexture": "clouds.jpg",
    "cloudSource": "https://www.solarsystemscope.com/textures/download/8k_earth_clouds.jpg",
    "nightTexture": "maps/earth/night-lights.png",
    "nightLights": {
      "source": "https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/",
      "credit": "NASA Earth Observatory / NASA Goddard; NASA/NOAA Suomi NPP VIIRS, Black Marble 2016.",
      "referenceYear": 2016,
      "centerLongitude": 0,
      "derivedFiles": {
        "maps/earth/earth-night-512.webp": "44a0466de65d596e3818ad7764b1297678f9fa38670029ef76934c2b0b2b06f1",
        "maps/earth/earth-night-1080.webp": "15f8bd8040e70684e7699fa6c1af92fecc6ba848480d2d07a3988885e5ff81c3",
        "maps/earth/earth-night-2048.webp": "2224d65bbae31c840ae61579a3560a660133e500b7c8c0b9c217648650b6fb15",
        "maps/earth/earth-night-4096.webp": "bfb9e07f8da63dcbb8e8a818218a5aba3b2f69585f2d2a5997dd747e766e5e98",
        "maps/earth/earth-night-8192.webp": "05b37b119d0270499aca8948a24eaffe0c6ffaaf1d826f530310859ddf83a26e"
      }
    }
  },
  "mercury": {
    "id": "mercury",
    "texture": "mercury.jpg",
    "normal": "maps/mercury-normal.webp",
    "source": "https://planetarymaps.usgs.gov/mosaic/Mercury_MESSENGER_MDIS_Basemap_BDR_Mosaic_Global_166m.tif",
    "sourcePage": "https://astrogeology.usgs.gov/search/map/mercury_messenger_mdis_global_basemap_bdr_166m",
    "revision": "NASA Trek official WMTS level3 / USGS MESSENGER MDIS BDR v1,2016-05-06",
    "credit": "NASA / Johns Hopkins APL / Carnegie Science / Arizona State University / Applied Coherent Technology Corporation / USGS Astrogeology; NASA JPL Solar System Treks delivery",
    "note": "Mosaico monocromo observado por MESSENGER/MDIS NAC y WAC cerca de750nm, controlado y normalizado fotométricamente. Gris de reflectancia procesada para morfología; no es falso color de altitud. Algunas sombras adquiridas pueden permanecer, por lo que no se exageran las normales.",
    "relief": "Normales de DEM USGS procesadas por FarGetaNik; sombreado sin desplazamiento geométrico global.",
    "centerLongitude": 0,
    "derivedFiles": {
      "mercury.jpg": "1ae5b18345306cabb0d6ac83ddb76835bf59172d7a7b75913df119beebf1a14b",
      "lite/mercury-512.jpg": "4a4094cdd976534d2bc35aebd440da71b7ba8fa36bd820f05ace2e9f0f675efe",
      "lite/mercury-1024.jpg": "3b01a68b8cee28c5d897a10c8a9cf589f84bf5df92a34cba09920b23163cf912",
      "maps/mercury-normal.webp": "cfad942352b9d4e01437af53b4a8979d91430dd46a515e621e2bb0f441f66e9a",
      "maps/mercury-4096.webp": "0144502fbafb1f06865c6a697ee7076837bdf25bd5aeba011ab2aa623391b5d9",
      "lite/mercury-1080.jpg": "e813965842837cca9f672ea21bbd7823b8736ccf77517043a193a2eedfb33c60"
    },
    "normalSource": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/medres/mercury-normal.png",
    "processing": "Color1K/2K JPEG86,4K WebP82; normales2K WebP sin pérdidas, píxeles idénticos a las normales originales. Máximo4K en PC,2K opcional en móvil con normales1K. Sin cráteres o alturas sintéticos.",
    "projection": "Simple Cylindrical / equirectangular, planetocentric latitude, positive east longitude−180 to180, first row90N",
    "dataset": "MESSENGER MDIS BDR v1,2016-05-06",
    "license": "USGS metadata: access constraints none; use constraints please cite authors. Credits retained.",
    "normalCompatibility": "Matches existing center0E,north-up normal map convention; no shift or mirror. Coordinate anchor footprints are retained in coordinate-anchors.json. Normals remain measured legacy DEM maps, not derived from color.",
    "tileSource": "https://trek.nasa.gov/tiles/Mercury/EQ/Mercury_MESSENGER_MDIS_Basemap_BDR_Mosaic_Global_166m/1.0.0/WMTSCapabilities.xml",
    "resolution": [
      2048,
      1024
    ],
    "maximumResolution": [
      4096,
      2048
    ]
  },
  "venus": {
    "id": "venus",
    "texture": "venus.jpg",
    "normal": "maps/venus-normal.png",
    "source": "https://www.solarsystemscope.com/textures/download/4k_venus_atmosphere.jpg",
    "sourcePage": "https://www.solarsystemscope.com/textures/",
    "revision": "Downloaded 2026-11-30",
    "credit": "Solar System Scope / INOVE, CC BY 4.0 (color); NASA/USGS y FarGetaNik/Celestia (normales).",
    "note": "Atmósfera original a 4K y superficie a 8K; versiones de 1080 px para móviles. Desactivá Atmósferas para ver la superficie.",
    "relief": "Normales de DEM USGS procesadas por FarGetaNik; sombreado sin desplazamiento geométrico global.",
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/planets/venus-atmosphere-512.jpg": "e1b50d8bf818bd7092618d69a41fc639aa73083b549e26d014b96ad16dd5cc55",
      "maps/planets/venus-atmosphere-1080.jpg": "e69044480fbe7e955063cae0409374238350917f93cd7cc1ba0d82a48ce427cf",
      "maps/planets/venus-atmosphere-2048.jpg": "7a67d8b8b0994d3dc43ee205bc2b12382944a36a7edd8e67b2dc20e7df086d0a",
      "maps/planets/venus-atmosphere-4096.webp": "ffd96c4babcc7fac9fd2bb89957cc49eb7aa4120185393b5a94faba5627984e8",
      "maps/planets/venus-surface-512.jpg": "40ed78c4accd729255f1a70895a173e416a2af060d178f62bcb93266e2d727a7",
      "maps/planets/venus-surface-1080.jpg": "d0060b826e31c2ecd95fc0ca21988e6f866cdcc143d3fed45e4bf49e2bbefcaf",
      "maps/planets/venus-surface-2048.jpg": "b3e48ad1be41233ee91224b21099386239f0f35e36111d2470183860cc4ad319",
      "maps/planets/venus-surface-4096.webp": "80bec0cbcdf3e4fbc4020f4984ec826fb25e43437248d800b83f989b8a39217e",
      "maps/planets/venus-surface-8192.webp": "38380ecc4ebc19ebe0e24e4a8807702bf0ea10a07c4d32c7f0f6ef83c28987b8"
    },
    "normalSource": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/medres/venus-normal.png",
    "processing": "Versiones JPEG/WebP reducidas; sin reescalado hacia arriba ni detalle generado.",
    "surfaceSource": "https://www.solarsystemscope.com/textures/download/8k_venus_surface.jpg"
  },
  "mars": {
    "id": "mars",
    "texture": "maps/planets/mars-color.jpg",
    "normal": "maps/mars-normal.png",
    "source": "https://www.solarsystemscope.com/textures/download/8k_mars.jpg",
    "sourcePage": "https://www.solarsystemscope.com/textures/",
    "revision": "1bbbf41ed4639a17fd9a884fd843e425caedd9a3",
    "credit": "Color: Solar System Scope / INOVE, CC BY 4.0. Normales existentes: Solar System Scope/INOVE CC BY 4.0 (color); NASA/USGS y FarGetaNik/Celestia (normales).",
    "note": "Mapa de color Solar System Scope, basado en observaciones de NASA; colores realzados por el proveedor. Carga por dispositivo: 1080 px móvil, 4K PC y 8K opcional.",
    "relief": "Normales de DEM USGS procesadas por FarGetaNik; sombreado sin desplazamiento geométrico global.",
    "centerLongitude": 0,
    "derivedFiles": {
      "maps/planets/mars-color-512.webp": "060fb0325d2eff8ea2ebaeb89790dfa0a0fe803c6930c600aef60ae49bf693d5",
      "maps/planets/mars-color-1080.webp": "0f8fb3a64c3d98613ca7aa2556b653e8cad2f1f7be8f2d83a352d772eb6a5887",
      "maps/planets/mars-color-2048.webp": "4590f8e2f37119d2e1b0b07b01d6254c4a341f62de023577feacccc0a1646132",
      "maps/planets/mars-color-4096.webp": "6c94995b977c2955719d3352f5f3056eafe81c654485e0b5564fccd2cd9e450d",
      "maps/planets/mars-color-8192.webp": "b35417f7b19bb0158f476615bdad8c6134596c0974dfc9c1aa6f63c551988379"
    },
    "normalSource": "https://raw.githubusercontent.com/CelestiaProject/CelestiaContent/1bbbf41ed4639a17fd9a884fd843e425caedd9a3/textures/medres/mars-normal.png",
    "processing": "Restaurado el JPEG2K original y el PNG de normales original, sin modificar sus píxeles. Derivados512/1024 solo para navegación y móvil. Sin mapasHD Viking ni ampliación artificial.",
    "resolution": [
      8192,
      4096
    ],
    "maximumResolution": [
      8192,
      4096
    ]
  },
  "saturn": {
    "id": "saturn",
    "texture": "saturn.jpg",
    "source": "https://www.solarsystemscope.com/textures/download/8k_saturn.jpg",
    "sourcePage": "https://www.solarsystemscope.com/textures/",
    "credit": "Solar System Scope / INOVE, CC BY 4.0; basado en observaciones NASA.",
    "revision": "Downloaded 2026-11-30",
    "derivedFiles": {
      "maps/planets/saturn-512.jpg": "cbfd8ed0afd51a6087b21050e040f51295ec28d3195d296bc96cd6b283703b0e",
      "maps/planets/saturn-1080.jpg": "5706388947603f0e478b9afb8441c6124a3c5f55b2066eb23bf71113297367b2",
      "maps/planets/saturn-2048.jpg": "0a5d8dc61162128a605b47cde5db38c7980bdfc3560fd4598118895faa329358",
      "maps/planets/saturn-4096.webp": "ea7d8e51d931548c5881679197922ba782ea0179b8626ca38ea34982b0953e5e",
      "maps/planets/saturn-ring-512.webp": "942a98948a0b3908ed7709a7a586e0b86d048c61f24b9a8f2619a54c5e8d8931",
      "maps/planets/saturn-ring-1080.webp": "76d99d1ca31282884bb705005de4f940fcd4d11b603f6b5b12b41676b63ff6e2",
      "maps/planets/saturn-ring-2048.webp": "5333d6ba2e39a374a9c4faacd9a30beabdcf1b1622f5d5e1c53c8cd20abcd243",
      "maps/planets/saturn-ring-4096.webp": "2ef1e17432b84397c7f55519848f0a38995a143d172870f896e53dbdca2cbf5a",
      "maps/planets/saturn-ring-8192.webp": "aa24a646ff9c750346f5f6f645530f2b5af1e23d8d26567881bb00e2b3449755"
    },
    "processing": "Versiones JPEG/WebP reducidas; sin reescalado hacia arriba ni detalle generado.",
    "note": "Cuerpo original a 4K y anillos a 8K; versiones de 1080 px para móviles.",
    "ringSource": "https://www.solarsystemscope.com/textures/download/8k_saturn_ring_alpha.png"
  },
  "neptune": {
    "id": "neptune",
    "texture": "neptune.jpg",
    "source": "https://www.solarsystemscope.com/textures/download/2k_neptune.jpg",
    "sourcePage": "https://www.solarsystemscope.com/textures/",
    "credit": "Solar System Scope / INOVE, CC BY 4.0; basado en observaciones NASA.",
    "revision": "Downloaded 2026-11-30",
    "derivedFiles": {
      "maps/planets/neptune-512.jpg": "df5aef5028f61ab9ec3753df4ea52afef5f129e6b416e3ce0402a0aa77a5eee1",
      "maps/planets/neptune-1080.jpg": "effedc3bf625d3da39671df6c170b153ea299be3226091c2b6a615ba385e894e",
      "maps/planets/neptune-2048.jpg": "373ff1cfe5452e417bd03d407e4111bf619163ba663371f41152b8c2b8c90f1b"
    },
    "processing": "Versiones JPEG/WebP reducidas; sin reescalado hacia arriba ni detalle generado.",
    "note": "El mapa original del proveedor mide 2048×1024: se conserva su resolución real en PC y se reduce a 1080 px en móviles."
  },
  "jupiter": {
    "id": "jupiter",
    "texture": "jupiter.jpg",
    "source": "https://www.solarsystemscope.com/textures/download/8k_jupiter.jpg",
    "sourcePage": "https://www.solarsystemscope.com/textures/",
    "credit": "Color: Solar System Scope / INOVE, CC BY 4.0.",
    "resolution": [
      4096,
      2048
    ],
    "maximumResolution": [
      4096,
      2048
    ],
    "note": "Mapa de color Solar System Scope basado en observaciones de NASA, con colores realzados por el proveedor. Original máximo 4K; carga de 1080 px en móvil y 4K en PC.",
    "derivedFiles": {
      "maps/planets/jupiter-color-512.webp": "b0e050bb3bb114f45d2eed6990a7ce395db746cade25160a9916cd0a8c23fad3",
      "maps/planets/jupiter-color-1080.webp": "6b62ed03fe57854991a599a8857a2793b9ff646fe7a88a065afd830c61b5a9cb",
      "maps/planets/jupiter-color-2048.webp": "7fb48ea5e04f7b2617cab37b9ceb87a4f35e5256cbbe76b0ea1e2bc11fbe91a0",
      "maps/planets/jupiter-color-4096.webp": "caa1b0ce25e32ca5c4157c8cd79c9a710f6f979c36eda1d49975473da6260336"
    }
  },
  "uranus": {
    "id": "uranus",
    "texture": "uranus.jpg",
    "source": "https://www.solarsystemscope.com/textures/download/2k_uranus.jpg",
    "sourcePage": "https://www.solarsystemscope.com/textures/",
    "credit": "Color: Solar System Scope / INOVE, CC BY 4.0.",
    "resolution": [
      2048,
      1024
    ],
    "maximumResolution": [
      2048,
      1024
    ],
    "note": "Mapa de color Solar System Scope, basado en observaciones de NASA; colores realzados por el proveedor. El mapa original de Urano llega a 2K, sin ampliarlo artificialmente.",
    "derivedFiles": {
      "maps/planets/uranus-color-512.webp": "d44fb01d6217d3510ac121718fe528a92cd084422d1857b65da554ce0ae234e5",
      "maps/planets/uranus-color-1080.webp": "85faf36f570787bfa3315a84aab24624e8ee72b7b2db61f9421f3f5f9b43559d",
      "maps/planets/uranus-color-2048.webp": "682d3b7e756bed830aae2d4be747dea9c71c75899ee1129bddba1d6e1bce014c"
    }
  },
  "sun": {
    "id": "sun",
    "texture": "sun.jpg",
    "source": "https://www.solarsystemscope.com/textures/download/8k_sun.jpg",
    "sourcePage": "https://www.solarsystemscope.com/textures/",
    "revision": "Downloaded 2026-11-30",
    "credit": "Solar System Scope / INOVE, CC BY 4.0.",
    "note": "Textura de la fotosfera de Solar System Scope; representación visual, no una observación solar en tiempo real. Calidad PC 4K y móvil 1080 px.",
    "relief": "Sin altimetría ni relieve geométrico añadido.",
    "illustrative": false,
    "maximumResolution": 4096,
    "resolution": [
      4096,
      2048
    ],
    "derivedFiles": {
      "maps/solar/sun-512.webp": "c0bc29bfa9103d965e2299e8073e1e3ac199add088ae8b6e61dd44ba65c2d85d",
      "maps/solar/sun-1080.webp": "01c01d886180de39b07641ebf7f7930df1a13ed527b49cef301a8739909efd47",
      "maps/solar/sun-2048.webp": "1e622a91066a91bf279341c2f9d7ed854423c3731fb06558c7bf570df0d5a0e8",
      "maps/solar/sun-4096.webp": "0cbfeb69a86b3f434bab271b5376188e49d63b7612363d3e652e78983550afa2"
    }
  },
  "ceres": {
    "id": "ceres",
    "texture": "maps/dwarfs/ceres.jpg",
    "source": "https://www.solarsystemscope.com/textures/download/4k_ceres_fictional.jpg",
    "sourcePage": "https://www.solarsystemscope.com/textures/",
    "revision": "Downloaded 2026-11-30",
    "credit": "Solar System Scope / INOVE, CC BY 4.0.",
    "note": "Recreación artística de Solar System Scope, publicada en su sección Fictional. No representa cartografía observada de la superficie. Calidad PC 4K y móvil 1080 px.",
    "relief": "Sin altimetría ni relieve geométrico añadido.",
    "illustrative": true,
    "maximumResolution": 4096,
    "resolution": [
      4096,
      2048
    ],
    "derivedFiles": {
      "maps/dwarfs/ceres-512.webp": "c36ee0018d39b09aca5278db94e0c0a3a90400c69b8fb83995019d4582cb6876",
      "maps/dwarfs/ceres-1080.webp": "9cd0326e695c5725cb6ef02f85e0db376c66713454cb8f350c808930f5d20db5",
      "maps/dwarfs/ceres-2048.webp": "03fd136a270ab2b34ddc0034eb0015e44551628f2ee01798b893989816114b36",
      "maps/dwarfs/ceres-4096.webp": "ebd4aec441b5c922584ebd802f793f0e21c8c071c69ae8819d61ceb7df50c3b1"
    }
  },
  "haumea": {
    "id": "haumea",
    "texture": "maps/dwarfs/haumea.jpg",
    "source": "https://www.solarsystemscope.com/textures/download/4k_haumea_fictional.jpg",
    "sourcePage": "https://www.solarsystemscope.com/textures/",
    "revision": "Downloaded 2026-11-30",
    "credit": "Solar System Scope / INOVE, CC BY 4.0.",
    "note": "Recreación artística de Solar System Scope, publicada en su sección Fictional. No representa cartografía observada de la superficie. Calidad PC 4K y móvil 1080 px.",
    "relief": "Sin altimetría ni relieve geométrico añadido.",
    "illustrative": true,
    "maximumResolution": 4096,
    "resolution": [
      4096,
      2048
    ],
    "derivedFiles": {
      "maps/dwarfs/haumea-512.webp": "87d0ae77eb5e64b75f17de512af5567470e03fbe23a6e0afd86513c8cd3aa291",
      "maps/dwarfs/haumea-1080.webp": "afbfb01854f7713025fe638c92e4018226ef121f87f0d9d4e0d8adf2a7d48167",
      "maps/dwarfs/haumea-2048.webp": "138ff047023f177a7e006b19b62cf803db6615eeba55659dbe59ca27c5aa6900",
      "maps/dwarfs/haumea-4096.webp": "00b91a6b028c3690376d95397f932d4231720bb4a0c4d93504eeb2a6c01b8f44"
    }
  },
  "makemake": {
    "id": "makemake",
    "texture": "maps/dwarfs/makemake.jpg",
    "source": "https://www.solarsystemscope.com/textures/download/4k_makemake_fictional.jpg",
    "sourcePage": "https://www.solarsystemscope.com/textures/",
    "revision": "Downloaded 2026-11-30",
    "credit": "Solar System Scope / INOVE, CC BY 4.0.",
    "note": "Recreación artística de Solar System Scope, publicada en su sección Fictional. No representa cartografía observada de la superficie. Calidad PC 4K y móvil 1080 px.",
    "relief": "Sin altimetría ni relieve geométrico añadido.",
    "illustrative": true,
    "maximumResolution": 4096,
    "resolution": [
      4096,
      2048
    ],
    "derivedFiles": {
      "maps/dwarfs/makemake-512.webp": "7d35324ec6fac59b8f79b3e6d39bb4b32b0503f6a188725bc438745ae125feb7",
      "maps/dwarfs/makemake-1080.webp": "8c5e25b2bb96461d83b1af9f9ab43f3f9ebc17450675eb2ab1a910630baacdab",
      "maps/dwarfs/makemake-2048.webp": "8b010917fdfb0bc70082376b19695f85649b9b6aa2e18c4417f2b0cf138a83a6",
      "maps/dwarfs/makemake-4096.webp": "d4e2f9490e91d6b347a17edd50f3d26048eceaa7d4267a69c9150ef54202db0a"
    }
  },
  "eris": {
    "id": "eris",
    "texture": "maps/dwarfs/eris.jpg",
    "source": "https://www.solarsystemscope.com/textures/download/4k_eris_fictional.jpg",
    "sourcePage": "https://www.solarsystemscope.com/textures/",
    "revision": "Downloaded 2026-11-30",
    "credit": "Solar System Scope / INOVE, CC BY 4.0.",
    "note": "Recreación artística de Solar System Scope, publicada en su sección Fictional. No representa cartografía observada de la superficie. Calidad PC 4K y móvil 1080 px.",
    "relief": "Sin altimetría ni relieve geométrico añadido.",
    "illustrative": true,
    "maximumResolution": 4096,
    "resolution": [
      4096,
      2048
    ],
    "derivedFiles": {
      "maps/dwarfs/eris-512.webp": "68c90208eb256308fdd7e05be4bf21641e428d398ee1e93f39d5419113822d22",
      "maps/dwarfs/eris-1080.webp": "7dd4766a2c5ed79db167556a9fc4151aee6efad62285c97db867f0a9ee5b3c22",
      "maps/dwarfs/eris-2048.webp": "4324bd0da0c60497d72d2d494ac38abfcc48bd962f8ecc77aca8900c4d6ae5cc",
      "maps/dwarfs/eris-4096.webp": "40655b5162271b26049134b437aff06178b95250388abe3984ceb2a12026916d"
    }
  }
};
