import { Camera, ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Translations } from '../i18n/translations';
import { detectSoftwareWebGL } from '../simulation/FluidEngine';
import { ThreeMaterialType, ThreeObjectType, ThreeStudioState } from '../types/liquid';

interface ThreeStudioProps {
  t: Translations;
  onSaveArtwork?: (dataUrl: string, title: string, palette: string[]) => void;
  reducedMotion?: boolean;
}

const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 0.95, 5.2);
const _tempVec = new THREE.Vector3();

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.06, size / 2, size / 2, size * 0.48);
  grad.addColorStop(0, 'rgba(0,0,0,0.58)');
  grad.addColorStop(0.5, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildMaterial(
  type: ThreeMaterialType,
  primaryHex: string,
  accentHex: string,
  isSoftwareGl: boolean
): THREE.MeshPhysicalMaterial {
  const primary = new THREE.Color(primaryHex);
  const accent = new THREE.Color(accentHex);

  if (type === 'chrome') {
    return new THREE.MeshPhysicalMaterial({
      color: primary.clone().lerp(new THREE.Color('#E2E8F0'), 0.45),
      metalness: 0.96,
      roughness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      reflectivity: 1.0,
      envMapIntensity: 1.35,
    });
  }
  if (type === 'iridescent') {
    return new THREE.MeshPhysicalMaterial({
      color: primary,
      metalness: 0.2,
      roughness: 0.1,
      iridescence: 1.0,
      iridescenceIOR: 1.45,
      iridescenceThicknessRange: [120, 620],
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transmission: isSoftwareGl ? 0 : 0.42,
      transparent: isSoftwareGl,
      opacity: isSoftwareGl ? 0.85 : 1.0,
      ior: 1.55,
      thickness: 1.2,
      envMapIntensity: 1.3,
    });
  }
  if (type === 'obsidian') {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#141722').lerp(primary, 0.25),
      metalness: 0.45,
      roughness: 0.16,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      sheen: 0.55,
      sheenColor: accent,
      envMapIntensity: 1.25,
    });
  }
  if (type === 'ceramic') {
    return new THREE.MeshPhysicalMaterial({
      color: primary,
      metalness: 0.05,
      roughness: 0.42,
      clearcoat: 0.55,
      clearcoatRoughness: 0.25,
      sheen: 0.3,
      sheenColor: accent,
      envMapIntensity: 0.95,
    });
  }
  // emissive neon
  return new THREE.MeshPhysicalMaterial({
    color: primary,
    emissive: accent,
    emissiveIntensity: 0.65,
    metalness: 0.35,
    roughness: 0.18,
    clearcoat: 0.9,
    envMapIntensity: 1.1,
  });
}

function displaceVertices(
  geometry: THREE.BufferGeometry,
  basePositions: Float32Array,
  time: number,
  amp: number,
  freq: number
) {
  const pos = geometry.attributes.position as THREE.BufferAttribute;
  const arr = pos.array as Float32Array;
  for (let i = 0; i < basePositions.length; i += 3) {
    const bx = basePositions[i];
    const by = basePositions[i + 1];
    const bz = basePositions[i + 2];
    const len = Math.sqrt(bx * bx + by * by + bz * bz) || 1;
    const nx = bx / len;
    const ny = by / len;
    const nz = bz / len;

    const wave =
      Math.sin(bx * freq + time * 1.4) * Math.cos(by * freq * 0.9 - time * 1.1) +
      Math.sin((by + bz) * freq * 1.2 + time * 1.6) * 0.55;
    const offset = wave * amp;

    arr[i] = bx + nx * offset;
    arr[i + 1] = by + ny * offset;
    arr[i + 2] = bz + nz * offset;
  }
  pos.needsUpdate = true;
  geometry.computeVertexNormals();
}

export function ThreeStudio({ t, onSaveArtwork, reducedMotion = false }: ThreeStudioProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [state, setState] = useState<ThreeStudioState>({
    objectType: 'sphere',
    materialType: 'iridescent',
    primaryColor: '#8B5CF6',
    accentColor: '#06B6D4',
    speed: 1.0,
  });
  const [dockOpen, setDockOpen] = useState(true);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const stateRef = useRef(state);
  stateRef.current = state;
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;

  const sceneApiRef = useRef<{
    rebuildObject: (type: ThreeObjectType) => void;
    updateMaterial: (type: ThreeMaterialType, primary: string, accent: string) => void;
    resetCamera: () => void;
    captureSnapshot: () => string;
  } | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(1, mount.clientWidth);
    const height = Math.max(1, mount.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090B12');
    scene.fog = new THREE.FogExp2('#090B12', 0.055);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.copy(DEFAULT_CAMERA_POS);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.6;
    controls.maxDistance = 9.5;
    controls.target.set(0, 0.05, 0);

    // 3-point lighting with warm/cool contrast
    const hemi = new THREE.HemisphereLight('#C7D2FE', '#0F172A', 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFEAD5', 2.4);
    keyLight.position.set(4.5, 6.2, 4.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38BDF8', 1.65);
    rimLight.position.set(-4.8, 2.2, -3.5);
    scene.add(rimLight);

    const accentPoint = new THREE.PointLight('#EC4899', 14, 14);
    accentPoint.position.set(3.2, -1.8, 2.5);
    scene.add(accentPoint);

    // Soft contact shadow disc
    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 5.6),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -1.75;
    scene.add(shadowPlane);

    // Subtle instanced ambient particles (80 nodes)
    const particleCount = 80;
    const pGeo = new THREE.OctahedronGeometry(0.032, 0);
    const pMat = new THREE.MeshBasicMaterial({ color: '#A5B4FC', transparent: true, opacity: 0.52 });
    const particles = new THREE.InstancedMesh(pGeo, pMat, particleCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < particleCount; i++) {
      const r = 2.6 + Math.random() * 4.2;
      const theta = Math.random() * Math.PI * 2;
      const phi = (Math.random() - 0.5) * Math.PI * 0.85;
      dummy.position.set(
        Math.cos(theta) * Math.cos(phi) * r,
        Math.sin(phi) * r * 0.65,
        Math.sin(theta) * Math.cos(phi) * r
      );
      const s = 0.55 + Math.random() * 1.15;
      dummy.scale.set(s, s, s);
      dummy.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      dummy.updateMatrix();
      particles.setMatrixAt(i, dummy.matrix);
    }
    particles.instanceMatrix.needsUpdate = true;
    particles.computeBoundingSphere();
    scene.add(particles);

    // Active sculptural group
    let heroGroup = new THREE.Group();
    scene.add(heroGroup);
    let mainMat = buildMaterial(
      stateRef.current.materialType,
      stateRef.current.primaryColor,
      stateRef.current.accentColor,
      isSoftwareGl
    );
    let secondaryMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(stateRef.current.accentColor),
      metalness: 0.9,
      roughness: 0.14,
      clearcoat: 1.0,
    });
    let morphTargets: Array<{ geometry: THREE.BufferGeometry; base: Float32Array; amp: number; freq: number }> = [];
    let orbitingParts: Array<{ obj: THREE.Object3D; radius: number; speed: number; phase: number; tilt: number }> = [];

    const clearHero = () => {
      morphTargets = [];
      orbitingParts = [];
      heroGroup.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          (child as THREE.Mesh).geometry.dispose();
        }
      });
      scene.remove(heroGroup);
      heroGroup = new THREE.Group();
      scene.add(heroGroup);
    };

    const rebuildObject = (type: ThreeObjectType) => {
      clearHero();
      const segs = isSoftwareGl ? 32 : 56;

      if (type === 'sphere') {
        const coreGeo = new THREE.SphereGeometry(1.12, segs, segs);
        morphTargets.push({
          geometry: coreGeo,
          base: Float32Array.from(coreGeo.attributes.position.array),
          amp: 0.095,
          freq: 2.3,
        });
        const coreMesh = new THREE.Mesh(coreGeo, mainMat);
        heroGroup.add(coreMesh);

        // Two counter-tilted slim chrome orbital rings
        const ringGeo1 = new THREE.TorusGeometry(1.62, 0.032, 16, 96);
        const ring1 = new THREE.Mesh(ringGeo1, secondaryMat);
        ring1.rotation.x = Math.PI * 0.38;
        heroGroup.add(ring1);

        const ringGeo2 = new THREE.TorusGeometry(1.9, 0.018, 16, 96);
        const ring2 = new THREE.Mesh(ringGeo2, secondaryMat);
        ring2.rotation.set(Math.PI * 0.62, 0.45, 0.2);
        heroGroup.add(ring2);

        // Floating satellite droplets
        for (let i = 0; i < 6; i++) {
          const dGeo = new THREE.SphereGeometry(0.11 + (i % 2) * 0.04, 20, 20);
          const drop = new THREE.Mesh(dGeo, i % 2 === 0 ? secondaryMat : mainMat);
          heroGroup.add(drop);
          orbitingParts.push({
            obj: drop,
            radius: 1.72 + (i % 3) * 0.14,
            speed: 0.55 + i * 0.08,
            phase: (i / 6) * Math.PI * 2,
            tilt: i % 2 === 0 ? 0.5 : -0.45,
          });
        }
      } else if (type === 'blob') {
        const blobGeo = new THREE.IcosahedronGeometry(1.18, isSoftwareGl ? 3 : 5);
        morphTargets.push({
          geometry: blobGeo,
          base: Float32Array.from(blobGeo.attributes.position.array),
          amp: 0.22,
          freq: 2.1,
        });
        const blob = new THREE.Mesh(blobGeo, mainMat);
        heroGroup.add(blob);

        // Secondary nested lobe satellites creating rich silhouette
        for (let i = 0; i < 4; i++) {
          const lobeGeo = new THREE.IcosahedronGeometry(0.36 + (i % 2) * 0.1, isSoftwareGl ? 2 : 3);
          morphTargets.push({
            geometry: lobeGeo,
            base: Float32Array.from(lobeGeo.attributes.position.array),
            amp: 0.06,
            freq: 3.1,
          });
          const lobe = new THREE.Mesh(lobeGeo, i % 2 === 0 ? secondaryMat : mainMat);
          heroGroup.add(lobe);
          orbitingParts.push({
            obj: lobe,
            radius: 1.48,
            speed: 0.65,
            phase: (i / 4) * Math.PI * 2,
            tilt: 0.85,
          });
        }

        const haloGeo = new THREE.TorusGeometry(2.02, 0.016, 12, 84);
        const halo = new THREE.Mesh(haloGeo, secondaryMat);
        halo.rotation.x = Math.PI * 0.52;
        heroGroup.add(halo);
      } else if (type === 'cube') {
        // Composite beveled frame + liquid inner core + corner nodes
        const frameMat = secondaryMat;
        const barLen = 1.85;
        const barRad = 0.075;
        const half = barLen / 2;
        const barCoords: Array<[number, number, number, string]> = [
          [half, half, 0, 'z'], [-half, half, 0, 'z'], [half, -half, 0, 'z'], [-half, -half, 0, 'z'],
          [half, 0, half, 'y'], [-half, 0, half, 'y'], [half, 0, -half, 'y'], [-half, 0, -half, 'y'],
          [0, half, half, 'x'], [0, -half, half, 'x'], [0, half, -half, 'x'], [0, -half, -half, 'x'],
        ];
        barCoords.forEach(([x, y, z, axis]) => {
          const g = new THREE.CylinderGeometry(barRad, barRad, barLen, 16);
          if (axis === 'x') g.rotateZ(Math.PI / 2);
          if (axis === 'z') g.rotateX(Math.PI / 2);
          const m = new THREE.Mesh(g, frameMat);
          m.position.set(x, y, z);
          heroGroup.add(m);
        });

        for (const sx of [-1, 1]) {
          for (const sy of [-1, 1]) {
            for (const sz of [-1, 1]) {
              const nGeo = new THREE.SphereGeometry(0.115, 16, 16);
              const node = new THREE.Mesh(nGeo, mainMat);
              node.position.set(sx * half, sy * half, sz * half);
              heroGroup.add(node);
            }
          }
        }

        // Morphing liquid core suspended inside the metallic frame
        const innerGeo = new THREE.IcosahedronGeometry(0.76, isSoftwareGl ? 3 : 4);
        morphTargets.push({
          geometry: innerGeo,
          base: Float32Array.from(innerGeo.attributes.position.array),
          amp: 0.14,
          freq: 2.8,
        });
        const inner = new THREE.Mesh(innerGeo, mainMat);
        heroGroup.add(inner);
      } else if (type === 'ring') {
        const knotGeo = new THREE.TorusKnotGeometry(0.95, 0.28, isSoftwareGl ? 72 : 128, isSoftwareGl ? 16 : 28, 2, 3);
        const knot = new THREE.Mesh(knotGeo, mainMat);
        heroGroup.add(knot);

        const outerGeo = new THREE.TorusGeometry(1.78, 0.036, 16, 96);
        const outer = new THREE.Mesh(outerGeo, secondaryMat);
        outer.rotation.x = Math.PI * 0.42;
        heroGroup.add(outer);

        for (let i = 0; i < 8; i++) {
          const pG = new THREE.SphereGeometry(0.085, 16, 16);
          const pearl = new THREE.Mesh(pG, secondaryMat);
          heroGroup.add(pearl);
          orbitingParts.push({
            obj: pearl,
            radius: 1.78,
            speed: 0.5,
            phase: (i / 8) * Math.PI * 2,
            tilt: 0.25,
          });
        }
      } else {
        // Floating Abstract sculpture: sculpted Lathe spindle + sweeping Tube arc + floating prisms
        const pts = [
          new THREE.Vector2(0.04, -1.2),
          new THREE.Vector2(0.32, -0.8),
          new THREE.Vector2(0.68, -0.2),
          new THREE.Vector2(0.38, 0.45),
          new THREE.Vector2(0.55, 0.85),
          new THREE.Vector2(0.12, 1.25),
        ];
        const spindleGeo = new THREE.LatheGeometry(pts, 48);
        const spindle = new THREE.Mesh(spindleGeo, mainMat);
        heroGroup.add(spindle);

        const curve = new THREE.CatmullRomCurve3(
          [
            new THREE.Vector3(-1.45, -0.6, 0.35),
            new THREE.Vector3(-0.6, 0.9, 1.1),
            new THREE.Vector3(0.95, 0.65, -0.5),
            new THREE.Vector3(1.5, -0.55, 0.2),
            new THREE.Vector3(0.1, -1.15, -0.95),
          ],
          true
        );
        const tubeGeo = new THREE.TubeGeometry(curve, isSoftwareGl ? 56 : 96, 0.085, 18, true);
        const tube = new THREE.Mesh(tubeGeo, secondaryMat);
        heroGroup.add(tube);

        for (let i = 0; i < 5; i++) {
          const octGeo = new THREE.OctahedronGeometry(0.22 + (i % 2) * 0.07, 1);
          const oct = new THREE.Mesh(octGeo, i % 2 === 0 ? mainMat : secondaryMat);
          heroGroup.add(oct);
          orbitingParts.push({
            obj: oct,
            radius: 1.55 + (i % 2) * 0.25,
            speed: 0.42 + i * 0.07,
            phase: (i / 5) * Math.PI * 2,
            tilt: i % 2 === 0 ? 0.6 : -0.55,
          });
        }
      }
    };

    const updateMaterial = (type: ThreeMaterialType, primary: string, accent: string) => {
      const nextMain = buildMaterial(type, primary, accent, isSoftwareGl);
      const nextSecondary = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(accent),
        metalness: 0.92,
        roughness: 0.14,
        clearcoat: 1.0,
        emissive: type === 'emissive' ? new THREE.Color(accent) : new THREE.Color('#000000'),
        emissiveIntensity: type === 'emissive' ? 0.55 : 0,
      });

      heroGroup.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          if (mesh.material === mainMat) mesh.material = nextMain;
          else if (mesh.material === secondaryMat) mesh.material = nextSecondary;
        }
      });

      mainMat.dispose();
      secondaryMat.dispose();
      mainMat = nextMain;
      secondaryMat = nextSecondary;
      accentPoint.color.set(accent);
    };

    let resettingCamera = false;
    controls.addEventListener('start', () => {
      resettingCamera = false;
    });

    const resetCamera = () => {
      resettingCamera = true;
    };

    const captureSnapshot = () => {
      renderer.render(scene, camera);
      return renderer.domElement.toDataURL('image/jpeg', 0.9);
    };

    rebuildObject(stateRef.current.objectType);
    sceneApiRef.current = { rebuildObject, updateMaterial, resetCamera, captureSnapshot };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let disposed = false;
    let elapsed = 0;
    let lastNow = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl.fenceSync) {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (status === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 8);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;

      const speedMul = reducedRef.current ? 0.15 : stateRef.current.speed;
      elapsed += dt * speedMul;

      if (resettingCamera) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, DEFAULT_CAMERA_POS.x, 6, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, DEFAULT_CAMERA_POS.y, 6, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, DEFAULT_CAMERA_POS.z, 6, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, 0, 6, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, 0.05, 6, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, 0, 6, dt);
        if (camera.position.distanceTo(DEFAULT_CAMERA_POS) < 0.02) {
          resettingCamera = false;
        }
      }

      heroGroup.rotation.y += dt * 0.28 * speedMul;
      heroGroup.position.y = Math.sin(elapsed * 1.1) * 0.08;

      morphTargets.forEach((m) => {
        displaceVertices(m.geometry, m.base, elapsed, m.amp, m.freq);
      });

      orbitingParts.forEach((p) => {
        const a = elapsed * p.speed + p.phase;
        _tempVec.set(Math.cos(a) * p.radius, Math.sin(a * 1.3) * p.tilt, Math.sin(a) * p.radius);
        p.obj.position.copy(_tempVec);
        p.obj.rotation.y = a;
        p.obj.rotation.x = a * 0.6;
      });

      particles.rotation.y -= dt * 0.05 * speedMul;

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };
    tick();

    const ro = new ResizeObserver(() => {
      const w = Math.max(1, mount.clientWidth);
      const h = Math.max(1, mount.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(mount);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.dispose();
      clearHero();
      mainMat.dispose();
      secondaryMat.dispose();
      pGeo.dispose();
      pMat.dispose();
      shadowTex.dispose();
      shadowPlane.geometry.dispose();
      (shadowPlane.material as THREE.Material).dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    sceneApiRef.current?.rebuildObject(state.objectType);
  }, [state.objectType]);

  useEffect(() => {
    sceneApiRef.current?.updateMaterial(state.materialType, state.primaryColor, state.accentColor);
  }, [state.materialType, state.primaryColor, state.accentColor]);

  const handleSave = () => {
    if (!sceneApiRef.current || !onSaveArtwork) return;
    const url = sceneApiRef.current.captureSnapshot();
    const title = `${t.three.objects[state.objectType]} · ${t.three.materials[state.materialType]}`;
    onSaveArtwork(url, title, [state.primaryColor, state.accentColor]);
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 2200);
  };

  const objectOptions: ThreeObjectType[] = ['sphere', 'blob', 'cube', 'ring', 'abstract'];
  const materialOptions: ThreeMaterialType[] = ['chrome', 'iridescent', 'obsidian', 'ceramic', 'emissive'];

  return (
    <div className="relative h-[560px] sm:h-[640px] w-full overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[#090B12]">
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Minimal top corner hint (no clutter, no pulsing dot) */}
      <div className="pointer-events-none absolute top-4 left-4 text-xs text-white/60 tracking-wide">
        {t.three.dragHint}
      </div>

      {savedFeedback && (
        <div className="pointer-events-none absolute top-4 right-4 rounded-lg border border-white/15 bg-[#0F111A]/92 px-3.5 py-2 text-xs font-medium text-white">
          {t.three.savedToast}
        </div>
      )}

      {/* Collapsible bottom center control dock (solid/rgba surface — no backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-4 flex flex-col items-center gap-2 px-3">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#0F111A]/92 px-3.5 py-1.5 text-xs font-medium text-white/85 hover:text-white cursor-pointer transition-colors"
        >
          {dockOpen ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          {dockOpen ? t.three.hideControls : t.three.showControls}
        </button>

        {dockOpen && (
          <div className="pointer-events-auto w-full max-w-[920px] rounded-2xl border border-white/12 bg-[#0E1018]/92 p-3.5 text-white shadow-2xl">
            <div className="flex flex-col gap-3">
              {/* Row 1: Object & Material segmented tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  {objectOptions.map((obj) => (
                    <button
                      key={obj}
                      type="button"
                      onClick={() => setState((s) => ({ ...s, objectType: obj }))}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                        state.objectType === obj
                          ? 'bg-gradient-to-r from-[#8B5CF6] to-[#06B6D4] text-white'
                          : 'text-white/70 hover:bg-white/8 hover:text-white'
                      }`}
                    >
                      {t.three.objects[obj]}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {materialOptions.map((mat) => (
                    <button
                      key={mat}
                      type="button"
                      onClick={() => setState((s) => ({ ...s, materialType: mat }))}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                        state.materialType === mat
                          ? 'bg-white/16 text-white'
                          : 'text-white/60 hover:bg-white/8 hover:text-white'
                      }`}
                    >
                      {t.three.materials[mat]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Row 2: Color pickers, speed slider, actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-2.5">
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-xs text-white/75 cursor-pointer">
                    <span>{t.three.primaryColor}</span>
                    <input
                      type="color"
                      value={state.primaryColor}
                      onChange={(e) => setState((s) => ({ ...s, primaryColor: e.target.value }))}
                      className="h-6 w-8 rounded border border-white/20 bg-transparent cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs text-white/75 cursor-pointer">
                    <span>{t.three.accentColor}</span>
                    <input
                      type="color"
                      value={state.accentColor}
                      onChange={(e) => setState((s) => ({ ...s, accentColor: e.target.value }))}
                      className="h-6 w-8 rounded border border-white/20 bg-transparent cursor-pointer"
                    />
                  </label>
                </div>

                <label className="flex items-center gap-2.5 text-xs text-white/75 min-w-[160px] flex-1 max-w-[240px]">
                  <span className="whitespace-nowrap">{t.three.speed}</span>
                  <input
                    type="range"
                    min={0}
                    max={2.4}
                    step={0.05}
                    value={state.speed}
                    onChange={(e) => setState((s) => ({ ...s, speed: Number(e.target.value) }))}
                    className="liquid-slider"
                  />
                  <span className="font-mono tabular-nums text-[11px] w-8 text-right">
                    {state.speed.toFixed(1)}x
                  </span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => sceneApiRef.current?.resetCamera()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/85 hover:bg-white/12 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <RotateCcw size={13} />
                    {t.three.resetCamera}
                  </button>
                  {onSaveArtwork && (
                    <button
                      type="button"
                      onClick={handleSave}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#08090D] hover:bg-white/90 cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <Camera size={13} />
                      {t.three.saveCapture}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
