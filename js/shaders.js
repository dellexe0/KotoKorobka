/* КотоКоробка — простые GLSL-шейдеры: ветер, «живая» карта, вода, свет фонарей,
   искры, подсветка клеток и голограмма-призрак. Всё на чистом WebGL без библиотек. */
(function () {
  'use strict';
  const T = THREE;

  // Общие часы: одно значение времени на все шейдеры.
  const time = { value: 0 };

  const GLSL_HASH = `
    float kHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  `;

  /* 1. Ветер для крон деревьев и кустов (вершинный шейдер поверх MeshStandardMaterial).
        Верхние точки геометрии (position.y > 0) качаются сильнее; фаза зависит от
        мирового положения инстанса, поэтому деревья качаются не в унисон. */
  function patchSway(material, opts) {
    const o = opts || {};
    const amp = o.amp == null ? 0.055 : o.amp;
    const freq = o.freq == null ? 1.35 : o.freq;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = time;
      shader.uniforms.uSwayAmp = { value: amp };
      shader.uniforms.uSwayFreq = { value: freq };
      shader.vertexShader = 'uniform float uTime;\nuniform float uSwayAmp;\nuniform float uSwayFreq;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          {
            #ifdef USE_INSTANCING
              vec3 kSwO = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
            #else
              vec3 kSwO = vec3(0.0);
            #endif
            float kSwPh = kSwO.x * 1.7 + kSwO.z * 1.3;
            float kSwK = clamp(position.y * 0.5 + 0.5, 0.0, 1.0);
            kSwK *= kSwK;
            transformed.x += sin(uTime * uSwayFreq + kSwPh) * uSwayAmp * kSwK;
            transformed.z += cos(uTime * uSwayFreq * 0.83 + kSwPh * 1.4) * uSwayAmp * 0.7 * kSwK;
          }`
        );
    };
    material.needsUpdate = true;
    return material;
  }

  /* 2. «Живая» карта: медленные облачные тени, солнечный (лунный) блик,
        лёгкое мерцание ночных огней. Встраивается в MeshStandardMaterial карты. */
  function patchMap(material, opts) {
    const o = opts || {};
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = time;
      shader.uniforms.uNight = { value: o.night ? 1 : 0 };
      shader.vertexShader = 'varying vec3 vKMapW;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n  vKMapW = (modelMatrix * vec4(position, 1.0)).xyz;'
      );
      shader.fragmentShader = 'uniform float uTime;\nuniform float uNight;\nvarying vec3 vKMapW;\n' + shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        {
          vec2 kGp = vKMapW.xz;
          float kTm = uTime;
          // Облачные тени: две октавы синусов, медленно плывут по городу.
          vec2 kCs = vec2(kTm * 0.045, kTm * 0.028);
          float kC1 = sin((kGp.x + kCs.x) * 0.43 + sin((kGp.y + kCs.y) * 0.31) * 1.4);
          float kC2 = sin((kGp.y + kCs.y) * 0.37 + sin((kGp.x - kCs.x) * 0.27) * 1.2);
          float kCloud = smoothstep(0.15, 0.95, kC1 * kC2);
          diffuseColor.rgb *= 1.0 - kCloud * (0.085 - 0.03 * uNight);
          // Солнечный блик, скользящий по карте (ночью — лунный, слабее).
          float kBeam = pow(max(0.0, sin(kGp.x * 0.42 + kGp.y * 0.36 - kTm * 0.22)), 10.0);
          vec3 kTint = mix(vec3(1.0, 0.93, 0.78), vec3(0.70, 0.80, 1.0), uNight);
          diffuseColor.rgb += kTint * kBeam * (0.055 - 0.025 * uNight);
        }`
      );
    };
    material.needsUpdate = true;
    return material;
  }

  /* 3. Вода пруда: волны, блики, круги от капель. */
  function makeWater(opts) {
    const o = opts || {};
    return new T.ShaderMaterial({
      uniforms: {
        uTime: time,
        uNight: { value: o.night ? 1 : 0 },
        uWater: { value: new T.Color(o.water || '#88c6d0') },
        uWaterDeep: { value: new T.Color(o.waterDeep || '#69aebc') },
        uWaterHi: { value: new T.Color(o.waterHi || '#c4ebec') }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vW;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vW = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `
        uniform float uTime;
        uniform float uNight;
        uniform vec3 uWater;
        uniform vec3 uWaterDeep;
        uniform vec3 uWaterHi;
        varying vec2 vUv;
        varying vec3 vW;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          float mask = 1.0 - smoothstep(0.84, 1.0, r);
          if (mask <= 0.001) discard;
          float w1 = sin(vW.x * 28.0 + uTime * 1.7 + sin(vW.z * 17.0 + uTime * 1.15) * 1.6);
          float w2 = sin(vW.z * 24.0 - uTime * 1.4 + sin(vW.x * 15.0 - uTime * 0.95) * 1.5);
          float wave = w1 * 0.55 + w2 * 0.45;
          vec3 col = mix(uWaterDeep, uWater, smoothstep(-0.9, 0.8, wave));
          // мягкий блик в верхней-левой части (как у рисованного пруда)
          float spec = pow(max(0.0, 1.0 - length(p - vec2(-0.26, -0.3)) * 1.35), 2.2);
          // солнечные «зайчики»
          float flash = smoothstep(0.55, 0.95, wave * 0.5 + 0.5);
          // круги от капель/рыбок
          float drops = 0.0;
          for (int i = 0; i < 2; i++) {
            float fi = float(i);
            float ph = fract(uTime * (0.17 + fi * 0.06) + fi * 0.41);
            vec2 c = vec2(sin(fi * 2.1 + 1.0) * 0.42, cos(fi * 1.7 + 0.4) * 0.38);
            float dd = length(p - c);
            float ring = 1.0 - smoothstep(0.0, 0.07, abs(dd - ph * 0.72));
            ring *= (1.0 - ph) * smoothstep(0.0, 0.1, ph);
            drops += ring;
          }
          col = mix(col, uWaterHi, clamp(spec * 0.62 + flash * 0.34 + drops * 0.65, 0.0, 1.0));
          col += uWaterHi * flash * (0.06 + 0.16 * uNight);
          float alpha = mask * (0.86 + 0.12 * clamp(flash + drops, 0.0, 1.0));
          gl_FragColor = vec4(col, alpha);
        }`,
      transparent: true,
      depthWrite: false
    });
  }

  /* 4. Ореол фонаря: аддитивный билборд с мягким мерцанием. */
  function makeGlow(opts) {
    const o = opts || {};
    return new T.ShaderMaterial({
      uniforms: {
        uTime: time,
        uColor: { value: new T.Color(o.color || '#ffe3a1') },
        uStrength: { value: o.strength == null ? 0.5 : o.strength },
        uSeed: { value: o.seed || 0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uStrength;
        uniform float uTime;
        uniform float uSeed;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float d = length(p);
          float halo = pow(max(0.0, 1.0 - d), 2.4);
          float core = pow(max(0.0, 1.0 - d * 1.9), 3.0);
          float flick = 0.88 + 0.12 * sin(uTime * 2.3 + uSeed * 7.0) * sin(uTime * 0.9 + uSeed * 1.7);
          vec3 col = uColor * (halo * 0.75 + core * 0.85) * flick;
          gl_FragColor = vec4(col * uStrength, 1.0);
        }`,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      blending: T.AdditiveBlending,
      side: T.DoubleSide
    });
  }

  /* 5. Искры: ночные светлячки и дневная цветочная пыльца (THREE.Points). */
  function makeSparkles(opts) {
    const o = opts || {};
    return new T.ShaderMaterial({
      uniforms: {
        uTime: time,
        uColor: { value: new T.Color(o.color || '#fff2c2') },
        uOpacity: { value: o.opacity == null ? 0.75 : o.opacity },
        uScale: { value: 900 }
      },
      vertexShader: `
        attribute float aPhase;
        attribute float aSize;
        uniform float uTime;
        uniform float uScale;
        varying float vTw;
        void main() {
          vec3 p = position;
          p.x += sin(uTime * 0.33 + aPhase * 6.2831) * 0.32;
          p.z += cos(uTime * 0.27 + aPhase * 9.4247) * 0.32;
          p.y += sin(uTime * 0.55 + aPhase * 15.7) * 0.10;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(aSize * uScale / max(2.0, -mv.z), 1.0, 42.0);
          vTw = 0.35 + 0.65 * pow(max(0.0, sin(uTime * 1.9 + aPhase * 47.0)), 2.0);
        }`,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying float vTw;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c) * 2.0;
          float halo = 1.0 - smoothstep(0.0, 1.0, d);
          float core = 1.0 - smoothstep(0.0, 0.5, d);
          float a = (halo * halo * 0.55 + core * 0.75) * uOpacity * vTw;
          gl_FragColor = vec4(uColor * (1.0 + core * 0.9), a);
        }`,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending
    });
  }

  /* 6. Подсветка клеток: мягкая заливка с бегущей волной, яркая рамка и
        расходящееся кольцо для пульсирующих клеток (подсказка, запрет). */
  function makeHighlight() {
    return new T.ShaderMaterial({
      uniforms: {
        uTime: time,
        uColor: { value: new T.Color('#ffffff') },
        uOpacity: { value: 0.5 },
        uPulse: { value: 0 },
        uPhase: { value: 0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        uniform float uPulse;
        uniform float uPhase;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          vec2 p = abs(vUv * 2.0 - 1.0);
          // Скруглённый прямоугольник: отрицательное расстояние — внутри клетки.
          float rr = 0.40;
          vec2 q = p - (1.0 - rr);
          float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rr;
          float inner = 1.0 - smoothstep(-0.08, 0.0, dist);
          float rim = smoothstep(-0.30, -0.17, dist) * (1.0 - smoothstep(-0.05, -0.015, dist));
          float wave = 0.5 + 0.5 * sin((vUv.x + vUv.y) * 7.0 - uTime * 3.4 + uPhase);
          float scan = 0.5 + 0.5 * sin(vUv.y * 26.0 + uTime * 3.0 + uPhase);
          float ph = fract(uTime * 0.8 + uPhase * 0.23);
          float rc = -(0.10 + 0.80 * ph);
          float ring = (1.0 - smoothstep(0.0, 0.085, abs(dist - rc))) * (1.0 - ph) * uPulse;
          float a = inner * (0.56 + 0.18 * wave + 0.06 * scan) + rim * 0.9 + ring * 0.7;
          vec3 col = mix(uColor, vec3(1.0), clamp(rim * 0.35 + (1.0 - inner) * 0.10 + ring * 0.25, 0.0, 1.0));
          gl_FragColor = vec4(col, clamp(a * uOpacity, 0.0, 0.96));
        }`,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      side: T.DoubleSide
    });
  }

  /* 7. Голограмма-призрак: френель по краям, сканлайны и лёгкая сетка.
        Работает и для обычных мешей, и для InstancedMesh (клочья меха). */
  function makeHologram(opts) {
    const o = opts || {};
    return new T.ShaderMaterial({
      uniforms: {
        uTime: time,
        uColor: { value: new T.Color(o.color || '#58d377') },
        uOpacity: { value: o.opacity == null ? 0.62 : o.opacity }
      },
      vertexShader: `
        varying vec3 vW;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          vec4 lp = vec4(position, 1.0);
          vec3 ln = normal;
          #ifdef USE_INSTANCING
            lp = instanceMatrix * lp;
            ln = mat3(instanceMatrix) * ln;
          #endif
          vec4 wp = modelMatrix * lp;
          vW = wp.xyz;
          vN = normalize(mat3(modelMatrix) * ln);
          vV = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uColor;
        varying vec3 vW;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          float fres = pow(1.0 - clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0), 2.0);
          float scan = 0.5 + 0.5 * sin(vW.y * 150.0 - uTime * 6.0);
          float bands = smoothstep(0.4, 0.68, scan);
          float grid = 0.5 + 0.5 * sin((vW.x + vW.z) * 55.0 + uTime * 2.2);
          float pulse = 0.86 + 0.14 * sin(uTime * 4.2);
          float a = 0.12 + fres * 0.64 + bands * 0.13 + grid * 0.045;
          vec3 col = mix(uColor, vec3(1.0), clamp(fres * 0.44 + bands * 0.09 + grid * 0.03, 0.0, 1.0));
          gl_FragColor = vec4(col * (0.95 + 0.25 * fres) * pulse, clamp(a * uOpacity * 1.6, 0.0, 0.92));
        }`,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide
    });
  }

  void GLSL_HASH;

  window.KotoShaders = {
    time,
    patchSway, patchMap, makeWater, makeGlow, makeSparkles, makeHighlight, makeHologram
  };
})();
