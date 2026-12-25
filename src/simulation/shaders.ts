export const BASE_VERTEX_SHADER = `
  precision highp float;
  attribute vec2 aPosition;
  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;
  uniform vec2 texelSize;

  void main () {
    vUv = aPosition * 0.5 + 0.5;
    vL = vUv - vec2(texelSize.x, 0.0);
    vR = vUv + vec2(texelSize.x, 0.0);
    vT = vUv + vec2(0.0, texelSize.y);
    vB = vUv - vec2(0.0, texelSize.y);
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

export const CLEAR_FRAGMENT_SHADER = `
  precision mediump float;
  precision mediump sampler2D;
  varying highp vec2 vUv;
  uniform sampler2D uTexture;
  uniform float value;

  void main () {
    gl_FragColor = value * texture2D(uTexture, vUv);
  }
`;

export const SPLAT_FRAGMENT_SHADER = `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  uniform sampler2D uTarget;
  uniform float aspectRatio;
  uniform vec3 color;
  uniform vec2 point;
  uniform float radius;

  void main () {
    vec2 p = vUv - point.xy;
    p.x *= aspectRatio;
    vec3 splat = exp(-dot(p, p) / radius) * color;
    vec3 base = texture2D(uTarget, vUv).xyz;
    gl_FragColor = vec4(base + splat, 1.0);
  }
`;

export const GRAVITY_FRAGMENT_SHADER = `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  uniform sampler2D uVelocity;
  uniform sampler2D uDye;
  uniform float gravity;
  uniform float dt;

  void main () {
    vec2 vel = texture2D(uVelocity, vUv).xy;
    vec3 dye = texture2D(uDye, vUv).rgb;
    float mass = clamp(dot(dye, vec3(0.3333)), 0.0, 2.0);
    vel.y -= gravity * (0.25 + mass * 1.1) * dt * 28.0;
    gl_FragColor = vec4(vel, 0.0, 1.0);
  }
`;

export const HOLD_PRESSURE_FRAGMENT_SHADER = `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  uniform sampler2D uVelocity;
  uniform vec2 uPoint;
  uniform float uAspectRatio;
  uniform float uRadius;
  uniform float uForce;
  uniform float uSwirl;
  uniform float uDt;

  void main () {
    vec2 vel = texture2D(uVelocity, vUv).xy;
    vec2 diff = vUv - uPoint;
    diff.x *= uAspectRatio;
    float distSq = dot(diff, diff);
    float dist = sqrt(distSq + 0.00001);
    vec2 dir = diff / dist;
    vec2 tangent = vec2(-dir.y, dir.x);

    // Gaussian radial envelope concentrated near the cursor spot
    float falloff = exp(-distSq / max(0.0005, uRadius));
    // Ring emphasis so fluid sharply squeezes out around the pressed core
    float ring = smoothstep(0.0, sqrt(uRadius) * 0.45, dist) * falloff;

    vec2 force = (dir * (uForce * (0.45 * falloff + 0.95 * ring)) + tangent * (uSwirl * ring));
    // Undo aspect scaling on velocity direction
    force.x /= max(0.1, uAspectRatio);

    vel += force * uDt;
    vel = clamp(vel, -1400.0, 1400.0);
    gl_FragColor = vec4(vel, 0.0, 1.0);
  }
`;

export const ADVECTION_FRAGMENT_SHADER = `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  uniform sampler2D uVelocity;
  uniform sampler2D uSource;
  uniform vec2 texelSize;
  uniform float dt;
  uniform float dissipation;
  uniform float diffusion;

  void main () {
    vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
    vec4 result = texture2D(uSource, clamp(coord, 0.001, 0.999));

    if (diffusion > 0.001) {
      vec4 nL = texture2D(uSource, clamp(coord - vec2(texelSize.x, 0.0), 0.001, 0.999));
      vec4 nR = texture2D(uSource, clamp(coord + vec2(texelSize.x, 0.0), 0.001, 0.999));
      vec4 nT = texture2D(uSource, clamp(coord + vec2(0.0, texelSize.y), 0.001, 0.999));
      vec4 nB = texture2D(uSource, clamp(coord - vec2(0.0, texelSize.y), 0.001, 0.999));
      vec4 avg = 0.25 * (nL + nR + nT + nB);
      result = mix(result, avg, clamp(diffusion * 0.45, 0.0, 0.45));
    }

    float decay = 1.0 + dissipation * dt;
    gl_FragColor = result / decay;
  }
`;

export const DIVERGENCE_FRAGMENT_SHADER = `
  precision mediump float;
  precision mediump sampler2D;
  varying highp vec2 vUv;
  varying highp vec2 vL;
  varying highp vec2 vR;
  varying highp vec2 vT;
  varying highp vec2 vB;
  uniform sampler2D uVelocity;

  void main () {
    float L = texture2D(uVelocity, vL).x;
    float R = texture2D(uVelocity, vR).x;
    float T = texture2D(uVelocity, vT).y;
    float B = texture2D(uVelocity, vB).y;

    vec2 C = texture2D(uVelocity, vUv).xy;
    if (vL.x < 0.0) { L = -C.x; }
    if (vR.x > 1.0) { R = -C.x; }
    if (vT.y > 1.0) { T = -C.y; }
    if (vB.y < 0.0) { B = -C.y; }

    float div = 0.5 * (R - L + T - B);
    gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
  }
`;

export const CURL_FRAGMENT_SHADER = `
  precision mediump float;
  precision mediump sampler2D;
  varying highp vec2 vUv;
  varying highp vec2 vL;
  varying highp vec2 vR;
  varying highp vec2 vT;
  varying highp vec2 vB;
  uniform sampler2D uVelocity;

  void main () {
    float L = texture2D(uVelocity, vL).y;
    float R = texture2D(uVelocity, vR).y;
    float T = texture2D(uVelocity, vT).x;
    float B = texture2D(uVelocity, vB).x;
    float vorticity = R - L - T + B;
    gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
  }
`;

export const VORTICITY_FRAGMENT_SHADER = `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  varying vec2 vL;
  varying vec2 vR;
  varying vec2 vT;
  varying vec2 vB;
  uniform sampler2D uVelocity;
  uniform sampler2D uCurl;
  uniform float curl;
  uniform float dt;

  void main () {
    float L = texture2D(uCurl, vL).x;
    float R = texture2D(uCurl, vR).x;
    float T = texture2D(uCurl, vT).x;
    float B = texture2D(uCurl, vB).x;
    float C = texture2D(uCurl, vUv).x;

    vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
    force /= length(force) + 0.0001;
    force *= curl * C;
    force.y *= -1.0;

    vec2 velocity = texture2D(uVelocity, vUv).xy;
    velocity += force * dt;
    velocity = min(max(velocity, -1000.0), 1000.0);
    gl_FragColor = vec4(velocity, 0.0, 1.0);
  }
`;

export const PRESSURE_FRAGMENT_SHADER = `
  precision mediump float;
  precision mediump sampler2D;
  varying highp vec2 vUv;
  varying highp vec2 vL;
  varying highp vec2 vR;
  varying highp vec2 vT;
  varying highp vec2 vB;
  uniform sampler2D uPressure;
  uniform sampler2D uDivergence;

  void main () {
    float L = texture2D(uPressure, vL).x;
    float R = texture2D(uPressure, vR).x;
    float T = texture2D(uPressure, vT).x;
    float B = texture2D(uPressure, vB).x;
    float divergence = texture2D(uDivergence, vUv).x;
    float pressure = (L + R + B + T - divergence) * 0.25;
    gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
  }
`;

export const GRADIENT_SUBTRACT_FRAGMENT_SHADER = `
  precision mediump float;
  precision mediump sampler2D;
  varying highp vec2 vUv;
  varying highp vec2 vL;
  varying highp vec2 vR;
  varying highp vec2 vT;
  varying highp vec2 vB;
  uniform sampler2D uPressure;
  uniform sampler2D uVelocity;

  void main () {
    float L = texture2D(uPressure, vL).x;
    float R = texture2D(uPressure, vR).x;
    float T = texture2D(uPressure, vT).x;
    float B = texture2D(uPressure, vB).x;
    vec2 velocity = texture2D(uVelocity, vUv).xy;
    velocity.xy -= vec2(R - L, T - B);
    gl_FragColor = vec4(velocity, 0.0, 1.0);
  }
`;

export const COPY_FRAGMENT_SHADER = `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  uniform sampler2D uTexture;

  void main () {
    gl_FragColor = texture2D(uTexture, vUv);
  }
`;

export const WARP_UPDATE_FRAGMENT_SHADER = `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  uniform sampler2D uWarp;
  uniform sampler2D uVelocity;
  uniform vec2 texelSize;
  uniform float dt;
  uniform float strength;
  uniform float recovery;

  void main () {
    vec2 vel = texture2D(uVelocity, vUv).xy;
    vec2 advUv = clamp(vUv - dt * vel * texelSize * 0.9, 0.001, 0.999);
    vec2 warp = texture2D(uWarp, advUv).xy;

    // Accumulate fluid velocity directly into crisp UV displacement offset
    warp -= vel * texelSize * dt * (0.28 * strength);

    // Smooth elastic spring-back toward original crisp image
    float decay = exp(-recovery * 4.8 * dt);
    warp *= decay;

    // Clamp max UV offset so image never tears harshly
    float len = length(warp);
    if (len > 0.42) {
      warp = warp * (0.42 / len);
    }

    gl_FragColor = vec4(warp, 0.0, 1.0);
  }
`;

export const TEAR_STAMP_FRAGMENT_SHADER = `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  uniform sampler2D uTearMask;
  uniform vec2 uStart;
  uniform vec2 uEnd;
  uniform float uWidth;
  uniform float uAspectRatio;
  uniform float uSeed;

  float hash21(vec2 p) {
    p = fract(p * vec2(234.34, 435.345));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash21(i + vec2(0.0, 0.0)), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.15;
      a *= 0.5;
    }
    return v;
  }

  void main () {
    vec4 prev = texture2D(uTearMask, vUv);

    vec2 p = vUv;
    vec2 a = uStart;
    vec2 b = uEnd;
    p.x *= uAspectRatio;
    a.x *= uAspectRatio;
    b.x *= uAspectRatio;

    vec2 ab = b - a;
    float lenSq = dot(ab, ab);
    float t = lenSq > 0.000001 ? clamp(dot(p - a, ab) / lenSq, 0.0, 1.0) : 0.0;
    vec2 closest = a + ab * t;
    vec2 diff = p - closest;
    float dist = length(diff);

    // Multi-frequency jagged rip perturbation for torn paper / rift edges
    float n1 = fbm(p * 34.0 + uSeed);
    float n2 = fbm(p * 88.0 - uSeed * 1.7);
    float jag = (n1 - 0.5) * uWidth * 1.25 + (n2 - 0.5) * uWidth * 0.55;
    float effWidth = max(0.004, uWidth + jag);

    // Soft fibrous ramp so torn edge carries realistic crisp teeth & fuzz
    float tear = 1.0 - smoothstep(effWidth * 0.35, effWidth * 1.05, dist);

    // Determine outward normal from tear centerline to peel image halves apart
    vec2 dir = dist > 0.0001 ? diff / dist : vec2(0.0, 1.0);
    float maskOut = max(prev.r, tear);
    vec2 storedNormal = prev.r >= tear
      ? (prev.gb * 2.0 - 1.0)
      : dir;

    gl_FragColor = vec4(maskOut, storedNormal * 0.5 + 0.5, 1.0);
  }
`;

export const PORTAL_FORCE_FRAGMENT_SHADER = `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  uniform sampler2D uVelocity;
  uniform vec2 uPoint;
  uniform float uAspectRatio;
  uniform float uRadius;
  uniform float uPull;
  uniform float uSpin;
  uniform float uDt;

  void main () {
    vec2 vel = texture2D(uVelocity, vUv).xy;
    vec2 diff = vUv - uPoint;
    diff.x *= uAspectRatio;
    float dist = length(diff) + 0.0001;
    vec2 radial = diff / dist;
    vec2 tangent = vec2(-radial.y, radial.x);

    float env = exp(-dist * dist / max(0.001, uRadius * uRadius * 1.8));
    float ring = smoothstep(uRadius * 0.15, uRadius * 0.8, dist) * env;

    // Pull inward toward the singularity while whipping in a relativistic accretion spiral
    vec2 force = (-radial * uPull * env) + (tangent * uSpin * ring);
    force.x /= max(0.1, uAspectRatio);

    vel += force * uDt;
    vel = clamp(vel, -1600.0, 1600.0);
    gl_FragColor = vec4(vel, 0.0, 1.0);
  }
`;

// Visual Modes:
// 0 = rainbow, 1 = neon, 2 = chrome, 3 = ink, 4 = holographic, 5 = galaxy, 6 = fire, 7 = minimal
export const DISPLAY_FRAGMENT_SHADER = `
  precision highp float;
  precision highp sampler2D;
  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform sampler2D uVelocity;
  uniform sampler2D uImage;
  uniform sampler2D uWarp;
  uniform sampler2D uTearMask;
  uniform int uHasImage;
  uniform int uImageFit; // 0 = cover, 1 = contain
  uniform float uCanvasAspect;
  uniform float uImageAspect;
  uniform float uImageDyeMix;
  uniform float uImageChroma;
  uniform int uPortalActive;
  uniform vec2 uPortalPos;
  uniform float uPortalStrength;
  uniform int uShockActive;
  uniform vec2 uShockPos;
  uniform float uShockProgress;
  uniform vec2 texelSize;
  uniform int uMode;
  uniform vec3 uBgColor;
  uniform float uGlow;
  uniform float uBlur;
  uniform float uContrast;
  uniform float uBrightness;
  uniform float uTime;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  vec3 sampleBlur(vec2 uv, float radius) {
    vec2 off = texelSize * radius;
    vec3 c = texture2D(uTexture, uv).rgb * 0.28;
    c += texture2D(uTexture, uv + vec2(off.x, 0.0)).rgb * 0.12;
    c += texture2D(uTexture, uv - vec2(off.x, 0.0)).rgb * 0.12;
    c += texture2D(uTexture, uv + vec2(0.0, off.y)).rgb * 0.12;
    c += texture2D(uTexture, uv - vec2(0.0, off.y)).rgb * 0.12;
    c += texture2D(uTexture, uv + vec2(off.x, off.y) * 0.7).rgb * 0.06;
    c += texture2D(uTexture, uv + vec2(-off.x, off.y) * 0.7).rgb * 0.06;
    c += texture2D(uTexture, uv + vec2(off.x, -off.y) * 0.7).rgb * 0.06;
    c += texture2D(uTexture, uv + vec2(-off.x, -off.y) * 0.7).rgb * 0.06;
    return c;
  }

  vec3 iridescent(float t) {
    return 0.55 + 0.45 * cos(6.28318 * (t + vec3(0.0, 0.33, 0.67)));
  }

  vec2 fitImageUv(vec2 uv) {
    vec2 centered = uv - 0.5;
    if (uImageFit == 0) {
      // Cover
      if (uCanvasAspect > uImageAspect) {
        centered.y *= uImageAspect / max(0.01, uCanvasAspect);
      } else {
        centered.x *= uCanvasAspect / max(0.01, uImageAspect);
      }
    } else {
      // Contain
      if (uCanvasAspect > uImageAspect) {
        centered.x *= uCanvasAspect / max(0.01, uImageAspect);
      } else {
        centered.y *= uImageAspect / max(0.01, uCanvasAspect);
      }
    }
    return centered + 0.5;
  }

  void main () {
    // Apply optical gravitational lensing & supernova chromatic shockwave to sampling UV
    vec2 screenUv = vUv;
    float portalHorizon = 0.0;
    float portalRingGlow = 0.0;
    vec3 portalRingColor = vec3(0.0);

    if (uPortalActive == 1) {
      vec2 pd = vUv - uPortalPos;
      pd.x *= uCanvasAspect;
      float pDist = length(pd);
      float eventR = 0.088 * (0.7 + 0.3 * uPortalStrength);
      float lensR = 0.42 * (0.8 + 0.2 * uPortalStrength);

      if (pDist < lensR) {
        float normD = clamp(pDist / lensR, 0.0, 1.0);
        float bend = pow(1.0 - normD, 2.3) * 0.16 * uPortalStrength;
        float twist = pow(1.0 - normD, 1.8) * 1.45 * uPortalStrength;
        vec2 pDir = pDist > 0.0001 ? pd / pDist : vec2(0.0);
        float cs = cos(twist);
        float sn = sin(twist);
        vec2 rotated = vec2(pDir.x * cs - pDir.y * sn, pDir.x * sn + pDir.y * cs);
        vec2 warped = uPortalPos + vec2((rotated.x * (pDist + bend)) / max(0.01, uCanvasAspect), rotated.y * (pDist + bend));
        screenUv = mix(vUv, warped, smoothstep(lensR, eventR * 0.7, pDist));

        // Relativistic photon ring & spinning iridescent accretion halo
        float angle = atan(pd.y, pd.x);
        float ringShape = exp(-pow((pDist - eventR * 1.18) / (0.028 + 0.015 * uPortalStrength), 2.0));
        float diskStreaks = 0.62 + 0.38 * sin(angle * 4.0 - uTime * 3.8 + pDist * 28.0);
        float doppler = 0.72 + 0.45 * cos(angle - uTime * 0.9);
        portalRingColor = mix(iridescent(angle * 0.159 + uTime * 0.22 + pDist * 3.5), vec3(1.0, 0.88, 0.65), 0.38);
        portalRingGlow = ringShape * diskStreaks * doppler * (1.25 * uPortalStrength);
        // Inner dark event horizon shadow
        portalHorizon = 1.0 - smoothstep(eventR * 0.72, eventR * 1.02, pDist);
      }
    }

    float shockFlash = 0.0;
    float shockChromaAmt = 0.0;
    vec2 shockDir = vec2(0.0);
    if (uShockActive == 1) {
      vec2 sd = screenUv - uShockPos;
      sd.x *= uCanvasAspect;
      float sDist = length(sd);
      float ringR = uShockProgress * 1.15;
      float band = exp(-pow((sDist - ringR) / 0.055, 2.0));
      float fade = (1.0 - uShockProgress);
      shockDir = sDist > 0.0001 ? sd / sDist : vec2(0.0);
      float wave = sin((sDist - ringR) * 58.0) * band * fade * 0.042;
      screenUv += vec2((shockDir.x * wave) / max(0.01, uCanvasAspect), shockDir.y * wave);
      shockFlash = band * fade * 1.15;
      shockChromaAmt = band * fade * 0.024;
    }

    vec2 clampedUv = clamp(screenUv, 0.001, 0.999);

    vec3 raw = texture2D(uTexture, clampedUv).rgb;
    if (shockChromaAmt > 0.0005) {
      vec2 sOff = vec2(shockDir.x / max(0.01, uCanvasAspect), shockDir.y) * shockChromaAmt;
      raw.r = texture2D(uTexture, clamp(clampedUv + sOff, 0.001, 0.999)).r;
      raw.b = texture2D(uTexture, clamp(clampedUv - sOff, 0.001, 0.999)).b;
    }
    vec3 blurred = uBlur > 0.005 ? sampleBlur(clampedUv, 1.5 + uBlur * 8.0) : raw;
    vec3 c = mix(raw, blurred, clamp(uBlur * 0.85, 0.0, 0.92));

    // Soft bloom/glow ring from wider tap kernel
    vec3 bloom = vec3(0.0);
    if (uGlow > 0.01) {
      vec3 b1 = sampleBlur(clampedUv, 4.5 + uGlow * 4.5);
      vec3 b2 = sampleBlur(clampedUv, 10.0 + uGlow * 8.0);
      bloom = (b1 * 0.6 + b2 * 0.4);
    }

    // Surface gradient for chrome, holographic, minimal depth
    vec2 gOff = texelSize * 2.5;
    float lumC = dot(c, vec3(0.299, 0.587, 0.114));
    float lumL = dot(texture2D(uTexture, clampedUv - vec2(gOff.x, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
    float lumR = dot(texture2D(uTexture, clampedUv + vec2(gOff.x, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
    float lumB = dot(texture2D(uTexture, clampedUv - vec2(0.0, gOff.y)).rgb, vec3(0.299, 0.587, 0.114));
    float lumT = dot(texture2D(uTexture, clampedUv + vec2(0.0, gOff.y)).rgb, vec3(0.299, 0.587, 0.114));
    vec3 normal = normalize(vec3((lumL - lumR) * 4.5, (lumB - lumT) * 4.5, 0.35));

    vec2 vel = texture2D(uVelocity, clampedUv).xy;
    float speed = clamp(length(vel) * 0.015, 0.0, 1.0);

    float density = max(c.r, max(c.g, c.b));
    vec3 outColor = c;

    if (uMode == 0) {
      // Rainbow
      outColor = c + bloom * uGlow * 0.55;
      vec3 spec = vec3(pow(max(dot(normal, normalize(vec3(0.4, 0.6, 0.7))), 0.0), 16.0));
      outColor += spec * smoothstep(0.06, 0.5, density) * 0.18;
      outColor = mix(uBgColor, outColor, smoothstep(0.0, 0.14, max(density, length(bloom) * uGlow * 0.45)));
    } else if (uMode == 1) {
      // Neon
      vec3 core = pow(max(c, 0.0), vec3(0.88)) * 1.15;
      float edge = clamp(length(vec2(lumR - lumL, lumT - lumB)) * 3.5, 0.0, 1.0);
      outColor = core + bloom * (0.45 + uGlow * 0.85) + core * edge * 0.65;
      outColor = mix(uBgColor, outColor, smoothstep(0.0, 0.09, max(density, length(bloom) * 0.65)));
    } else if (uMode == 2) {
      // Chrome / liquid mercury
      vec3 lightDir = normalize(vec3(0.5, 0.7, 0.65));
      vec3 lightDir2 = normalize(vec3(-0.6, -0.35, 0.5));
      float diff = max(dot(normal, lightDir), 0.0);
      float spec1 = pow(max(dot(reflect(-lightDir, normal), vec3(0.0, 0.0, 1.0)), 0.0), 28.0);
      float spec2 = pow(max(dot(reflect(-lightDir2, normal), vec3(0.0, 0.0, 1.0)), 0.0), 14.0);
      float fresnel = pow(1.0 - max(normal.z, 0.0), 3.0);
      vec3 chromeTone = vec3(0.18, 0.21, 0.26)
        + diff * vec3(0.55, 0.59, 0.67)
        + spec1 * vec3(1.15, 1.18, 1.25)
        + spec2 * vec3(0.35, 0.52, 0.85)
        + fresnel * vec3(0.65, 0.72, 0.85);
      float envBand = 0.5 + 0.5 * sin((normal.y * 5.0 + normal.x * 3.0) + uTime * 0.35);
      chromeTone *= 0.82 + 0.34 * envBand;
      vec3 tint = mix(chromeTone, chromeTone * (0.7 + 0.6 * normalize(c + 0.05)), 0.28);
      outColor = mix(uBgColor, tint + bloom * uGlow * 0.25, smoothstep(0.02, 0.26, density));
    } else if (uMode == 3) {
      // Ink in water (on light paper background)
      float inkAmount = clamp(density * 1.18, 0.0, 1.0);
      float edgeRing = clamp(length(vec2(lumR - lumL, lumT - lumB)) * 3.2, 0.0, 1.0);
      vec3 inkColor = mix(c * 0.16, vec3(0.02, 0.03, 0.06), 0.58);
      inkColor = mix(inkColor, inkColor * 0.75 + vec3(0.04, 0.08, 0.15), edgeRing * 0.6);
      float feather = smoothstep(0.02, 0.82, inkAmount);
      vec3 paper = uBgColor + (hash21(floor(clampedUv * 520.0)) - 0.5) * 0.018;
      outColor = mix(paper, inkColor, feather);
    } else if (uMode == 4) {
      // Holographic thin-film iridescence
      float filmPhase = (normal.x * 1.8 - normal.y * 1.5) + density * 1.4 + speed * 0.8 + uTime * 0.18;
      vec3 holo = iridescent(filmPhase);
      float spec = pow(max(dot(normal, normalize(vec3(0.45, 0.65, 0.7))), 0.0), 22.0);
      float fresnel = pow(1.0 - max(normal.z, 0.0), 2.4);
      vec3 blended = mix(c, holo * (0.65 + density * 0.55), 0.58) + holo * fresnel * 0.65 + spec * 0.55;
      outColor = mix(uBgColor, blended + bloom * uGlow * 0.45, smoothstep(0.01, 0.18, max(density, length(bloom) * 0.3)));
    } else if (uMode == 5) {
      // Galaxy nebula with velocity-lit stars
      vec2 grid = floor(clampedUv * 180.0);
      vec2 f = fract(clampedUv * 180.0) - 0.5;
      float rnd = hash21(grid);
      float star = step(0.992, rnd) * smoothstep(0.32, 0.02, length(f)) * (0.55 + 0.45 * sin(uTime * 2.2 + rnd * 40.0));
      vec3 nebula = c * (0.9 + 0.5 * iridescent(density * 0.7 + clampedUv.x * 0.4 + 0.58));
      vec3 spaceBg = uBgColor + vec3(0.025, 0.018, 0.06) * (0.5 + 0.5 * sin(clampedUv.y * 3.14 + uTime * 0.1));
      vec3 starCol = mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.82, 0.96), rnd) * star * (0.65 + density * 1.4 + speed * 0.8);
      outColor = spaceBg + nebula + bloom * uGlow * 0.65 + starCol;
    } else if (uMode == 6) {
      // Fire blackbody thermal ramp
      float heat = clamp(dot(c, vec3(0.45, 0.38, 0.2)) * 1.25 + length(bloom) * uGlow * 0.35, 0.0, 1.5);
      vec3 fireCol = mix(vec3(0.0), vec3(0.45, 0.02, 0.01), smoothstep(0.0, 0.22, heat));
      fireCol = mix(fireCol, vec3(0.96, 0.22, 0.03), smoothstep(0.18, 0.52, heat));
      fireCol = mix(fireCol, vec3(1.0, 0.64, 0.08), smoothstep(0.48, 0.85, heat));
      fireCol = mix(fireCol, vec3(1.0, 0.96, 0.78), smoothstep(0.82, 1.35, heat));
      outColor = mix(uBgColor, fireCol + bloom * vec3(1.0, 0.35, 0.08) * uGlow * 0.45, smoothstep(0.01, 0.18, heat));
    } else {
      // Minimal monochrome architectural fluid
      float shade = clamp(lumC * 1.15, 0.0, 1.0);
      float spec = pow(max(dot(normal, normalize(vec3(0.35, 0.55, 0.8))), 0.0), 18.0);
      float isLight = step(0.5, dot(uBgColor, vec3(0.333)));
      vec3 fg = mix(vec3(0.92, 0.93, 0.96), vec3(0.12, 0.13, 0.16), isLight);
      vec3 fluid = mix(uBgColor, fg, smoothstep(0.02, 0.72, shade)) + spec * mix(0.18, -0.06, isLight);
      outColor = fluid + bloom * fg * uGlow * 0.14;
    }

    // Crisp real-time liquid-warped photo rendering with physical jagged tear reveal
    if (uHasImage == 1) {
      vec4 tearSample = texture2D(uTearMask, clampedUv);
      float tearMask = tearSample.r;
      vec2 tearNormal = tearSample.gb * 2.0 - 1.0;

      // Physically peel the torn photo halves outward away from the rift center
      float peelAmt = smoothstep(0.05, 0.65, tearMask) * 0.024;
      vec2 warpOffset = texture2D(uWarp, clampedUv).xy;
      float warpMag = length(warpOffset);
      vec2 baseUv = clampedUv + warpOffset - tearNormal * peelAmt;
      vec2 imgUv = fitImageUv(baseUv);

      // Subtle chromatic RGB dispersion on stretched liquid edges & supernova shockwave
      vec2 chromaShift = warpOffset * (0.24 * uImageChroma) + vel * texelSize * (0.04 * uImageChroma);
      if (shockChromaAmt > 0.0005) {
        chromaShift += vec2(shockDir.x / max(0.01, uCanvasAspect), shockDir.y) * (shockChromaAmt * 0.85);
      }
      vec2 uvR = fitImageUv(baseUv + chromaShift);
      vec2 uvB = fitImageUv(baseUv - chromaShift);

      vec3 imgCol;
      imgCol.r = texture2D(uImage, clamp(uvR, 0.0, 1.0)).r;
      imgCol.g = texture2D(uImage, clamp(imgUv, 0.0, 1.0)).g;
      imgCol.b = texture2D(uImage, clamp(uvB, 0.0, 1.0)).b;

      // Specular liquid glass crest highlight driven by local warp gradient
      vec2 wL = texture2D(uWarp, clampedUv - vec2(texelSize.x * 3.0, 0.0)).xy;
      vec2 wR = texture2D(uWarp, clampedUv + vec2(texelSize.x * 3.0, 0.0)).xy;
      vec2 wB = texture2D(uWarp, clampedUv - vec2(0.0, texelSize.y * 3.0)).xy;
      vec2 wT = texture2D(uWarp, clampedUv + vec2(0.0, texelSize.y * 3.0)).xy;
      float gradX = length(wR) - length(wL);
      float gradY = length(wT) - length(wB);
      vec3 liquidNormal = normalize(vec3(gradX * 14.0, gradY * 14.0, 0.65));
      float liquidSpec = pow(max(dot(liquidNormal, normalize(vec3(0.45, 0.65, 0.72))), 0.0), 22.0);
      imgCol += (vec3(0.95, 0.98, 1.0) + iridescent(warpMag * 8.0 + uTime * 0.25) * uImageChroma) * liquidSpec * clamp(warpMag * 5.0, 0.0, 1.0) * 0.55;

      // In contain mode, blend outer bounds smoothly into background color
      if (uImageFit == 1) {
        float inside = step(0.0, imgUv.x) * step(imgUv.x, 1.0) * step(0.0, imgUv.y) * step(imgUv.y, 1.0);
        imgCol = mix(uBgColor, imgCol, inside);
      }

      // Blend painted liquid dye glow subtly over the intact photo
      vec3 dyeOverlay = outColor;
      float dyeWeight = clamp(uImageDyeMix * smoothstep(0.03, 0.65, max(density, length(bloom) * 0.35)), 0.0, 0.85);
      vec3 intactPhoto = mix(imgCol, imgCol * 0.55 + dyeOverlay * 0.85, dyeWeight);

      // Build torn fibrous edge + glowing cosmic liquid portal revealed inside every rip
      if (tearMask > 0.005) {
        float edgeFiber = smoothstep(0.14, 0.38, tearMask) * (1.0 - smoothstep(0.48, 0.72, tearMask));
        float paperGrain = hash21(floor(clampedUv * 900.0));
        vec3 fiberColor = mix(
          vec3(0.92, 0.94, 0.98),
          iridescent(clampedUv.x * 3.0 + clampedUv.y * 2.5 - uTime * 0.6),
          0.42 + uImageChroma * 0.35
        ) * (0.72 + 0.55 * paperGrain);

        // Deep glowing liquid universe shimmering inside the torn gap
        vec3 riftPlasma = outColor * 1.25 + iridescent(length(vel) * 0.02 + clampedUv.x * 2.2 + uTime * 0.45) * 0.22;
        float gapOpen = smoothstep(0.42, 0.62, tearMask);
        // Subtle bevel drop shadow right underneath the torn paper rim
        float innerShadow = smoothstep(0.4, 0.58, tearMask) * (1.0 - smoothstep(0.62, 0.88, tearMask));
        riftPlasma *= 1.0 - innerShadow * 0.48;

        outColor = mix(intactPhoto, riftPlasma, gapOpen);
        outColor += fiberColor * edgeFiber * 0.95;
      } else {
        outColor = intactPhoto;
      }
    }

    // Apply supernova chromatic shockwave flash ring
    if (shockFlash > 0.001) {
      vec3 shockCol = iridescent(uShockProgress * 2.0 + length(shockDir) * 0.35 + uTime * 0.5);
      outColor += mix(vec3(1.0), shockCol, 0.58) * shockFlash * 0.85;
    }

    // Apply gravitational black hole accretion ring & deep event horizon shadow
    if (uPortalActive == 1) {
      outColor = mix(outColor, vec3(0.01, 0.01, 0.02), portalHorizon);
      outColor += portalRingColor * portalRingGlow;
    }

    // Apply brightness and contrast adjustments
    outColor *= uBrightness;
    outColor = (outColor - 0.5) * uContrast + 0.5;
    gl_FragColor = vec4(clamp(outColor, 0.0, 1.0), 1.0);
  }
`;
