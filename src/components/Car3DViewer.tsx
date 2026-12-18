import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { Box, ChevronDown, ChevronUp, Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import { SafeImage } from './SafeImage';
import type { CarImage } from '../types';

interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

const EXTERIOR_PRESETS: CameraPreset[] = [
  { id: 'showcase', label: '3/4 View', position: [4.2, 1.85, 4.4], target: [0, 0.55, 0] },
  { id: 'front', label: 'Front', position: [0, 1.15, 5.4], target: [0, 0.55, 0] },
  { id: 'rear', label: 'Rear', position: [0, 1.2, -5.4], target: [0, 0.55, 0] },
  { id: 'left', label: 'Left Side', position: [-5.4, 1.25, 0.1], target: [0, 0.55, 0] },
  { id: 'right', label: 'Right Side', position: [5.4, 1.25, 0.1], target: [0, 0.55, 0] },
  { id: 'top', label: 'Top', position: [0.01, 6.2, 0.6], target: [0, 0.4, 0] },
];

const INTERIOR_PRESETS: CameraPreset[] = [
  { id: 'dashboard', label: 'Dashboard', position: [0, 1.18, -0.35], target: [0, 0.78, 0.85] },
  { id: 'steering', label: 'Steering Wheel', position: [-0.38, 1.02, -0.25], target: [-0.38, 0.78, 0.55] },
  { id: 'front_seats', label: 'Front Seats', position: [0.95, 1.32, 0.65], target: [0, 0.52, -0.08] },
  { id: 'rear_seats', label: 'Rear Seats', position: [0.75, 1.35, 0.35], target: [0, 0.54, -0.82] },
  { id: 'console', label: 'Center Console', position: [0.42, 1.16, -0.45], target: [0, 0.52, 0.25] },
];

interface Car3DViewerProps {
  carName: string;
  exteriorModelUrl?: string | null;
  interiorModelUrl?: string | null;
  fallbackImages?: CarImage[];
  heightClass?: string;
}

export function Car3DViewer({
  carName,
  exteriorModelUrl,
  interiorModelUrl,
  fallbackImages = [],
  heightClass = 'h-[520px] sm:h-[600px]',
}: Car3DViewerProps) {
  const hasExterior = Boolean(exteriorModelUrl);
  const hasInterior = Boolean(interiorModelUrl);
  const hasAny3D = hasExterior || hasInterior;

  const [mode, setMode] = useState<'exterior' | 'interior'>(hasExterior ? 'exterior' : 'interior');
  const [activePreset, setActivePreset] = useState<string>(hasExterior ? 'showcase' : 'dashboard');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loadingState, setLoadingState] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [contextLost, setContextLost] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const transitionFnRef = useRef<((preset: CameraPreset) => void) | null>(null);
  const loadModelFnRef = useRef<((url: string, viewMode: 'exterior' | 'interior') => void) | null>(null);

  useEffect(() => {
    setMode(hasExterior ? 'exterior' : 'interior');
    setActivePreset(hasExterior ? 'showcase' : 'dashboard');
  }, [hasExterior, exteriorModelUrl, interiorModelUrl]);

  useEffect(() => {
    if (!hasAny3D) return;
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = mountEl.clientWidth || 800;
    const height = mountEl.clientHeight || 520;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0b0e);
    scene.fog = new THREE.FogExp2(0x0b0b0e, 0.032);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.08, 100);
    camera.position.set(4.2, 1.85, 4.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    mountEl.innerHTML = '';
    mountEl.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Procedural Studio Environment Reflection
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    // 3-Point Showroom Lighting + Softbox
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x18181b, 0.75);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.2);
    keyLight.position.set(5, 7, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xe4e4e7, 1.35);
    rimLight.position.set(-5, 4, -5);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const overheadSoftbox = new THREE.RectAreaLight(0xffffff, 3.2, 5.5, 2.2);
      overheadSoftbox.position.set(0, 3.8, 0);
      overheadSoftbox.lookAt(0, 0, 0);
      scene.add(overheadSoftbox);
    }

    // Architectural Showroom Floor & Turntable Ring
    const floorGeo = new THREE.CircleGeometry(18, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x121216,
      roughness: 0.38,
      metalness: 0.25,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    const ringGeo = new THREE.RingGeometry(2.75, 2.81, 72);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x3f3f46,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.y = 0.015;
    scene.add(ringMesh);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 0.5;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.target.set(0, 0.55, 0);
    controls.update();

    // Render-on-demand scheduler + transition damping
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const targetCamPos = new THREE.Vector3().copy(camera.position);
    const targetLookAt = new THREE.Vector3().copy(controls.target);
    let isTransitioning = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } catch {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;

        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        if (isTransitioning) {
          const lambda = 7;
          camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamPos.x, lambda, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamPos.y, lambda, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamPos.z, lambda, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, targetLookAt.x, lambda, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, targetLookAt.y, lambda, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, targetLookAt.z, lambda, dt);

          const done =
            camera.position.distanceTo(targetCamPos) < 0.015 &&
            controls.target.distanceTo(targetLookAt) < 0.015;
          if (done) {
            camera.position.copy(targetCamPos);
            controls.target.copy(targetLookAt);
            isTransitioning = false;
          } else {
            renderDirty = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const finish = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };

        if (isSoftwareGl) afterDraw(finish);
        else finish();
      });
    }

    controls.addEventListener('start', () => {
      isTransitioning = false;
    });
    controls.addEventListener('change', requestRender);

    transitionFnRef.current = (preset: CameraPreset) => {
      targetCamPos.set(...preset.position);
      targetLookAt.set(...preset.target);
      isTransitioning = true;
      lastTime = performance.now();
      requestRender();
    };

    // GLTF / GLB Loader
    const gltfLoader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
    gltfLoader.setDRACOLoader(dracoLoader);

    let currentModelGroup: THREE.Object3D | null = null;

    const disposeObject = (obj: THREE.Object3D) => {
      obj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
    };

    loadModelFnRef.current = (url: string, viewMode: 'exterior' | 'interior') => {
      setLoadingState('loading');
      setErrorMessage('');

      gltfLoader.load(
        url,
        (gltf) => {
          if (disposed) return;
          if (currentModelGroup) {
            scene.remove(currentModelGroup);
            disposeObject(currentModelGroup);
            currentModelGroup = null;
          }

          const model = gltf.scene;
          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          const center = box.getCenter(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z) || 1;
          const targetLength = viewMode === 'exterior' ? 4.4 : 2.6;
          const scaleFactor = targetLength / maxDim;

          model.scale.setScalar(scaleFactor);
          model.position.set(
            -center.x * scaleFactor,
            -box.min.y * scaleFactor + 0.02,
            -center.z * scaleFactor,
          );

          model.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const m = child as THREE.Mesh;
              m.castShadow = !isSoftwareGl;
              m.receiveShadow = !isSoftwareGl;
            }
          });

          scene.add(model);
          currentModelGroup = model;

          if (!isSoftwareGl) {
            renderer.compile(scene, camera);
          }

          const initialPreset = viewMode === 'exterior' ? EXTERIOR_PRESETS[0] : INTERIOR_PRESETS[0];
          camera.position.set(...initialPreset.position);
          controls.target.set(...initialPreset.target);
          controls.minDistance = viewMode === 'interior' ? 0.3 : 1.8;
          controls.maxDistance = viewMode === 'interior' ? 3.4 : 11;
          controls.update();

          setLoadingState('ready');
          requestRender();
        },
        undefined,
        (err) => {
          if (disposed) return;
          console.error('Failed to load GLB/GLTF model:', err);
          setLoadingState('error');
          setErrorMessage('Unable to parse the 3D model file.');
        },
      );
    };

    const initialUrl = (mode === 'interior' && interiorModelUrl) ? interiorModelUrl : exteriorModelUrl || interiorModelUrl;
    if (initialUrl) {
      loadModelFnRef.current(initialUrl, mode);
    }

    const handleResize = () => {
      if (!mountEl || disposed) return;
      const w = mountEl.clientWidth;
      const h = mountEl.clientHeight;
      if (w === 0 || h === 0) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(mountEl);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      if (currentModelGroup) disposeObject(currentModelGroup);
      floorGeo.dispose();
      floorMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      envTexture.dispose();
      controls.dispose();
      dracoLoader.dispose();
      renderer.dispose();
    };
  }, [hasAny3D]);

  // Reload model when switching Exterior <-> Interior or when URLs update
  useEffect(() => {
    const url = mode === 'interior' ? interiorModelUrl : exteriorModelUrl;
    if (url && loadModelFnRef.current) {
      loadModelFnRef.current(url, mode);
      const firstPreset = mode === 'exterior' ? EXTERIOR_PRESETS[0] : INTERIOR_PRESETS[0];
      setActivePreset(firstPreset.id);
    }
  }, [mode, exteriorModelUrl, interiorModelUrl]);

  const presets = mode === 'exterior' ? EXTERIOR_PRESETS : INTERIOR_PRESETS;

  const handleSelectPreset = (preset: CameraPreset) => {
    setActivePreset(preset.id);
    transitionFnRef.current?.(preset);
  };

  const handleResetCamera = () => {
    const def = presets[0];
    setActivePreset(def.id);
    transitionFnRef.current?.(def);
  };

  const toggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  if (!hasAny3D) {
    return (
      <div className="bg-[#111114] border border-zinc-800 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-5">
          <div>
            <h3 className="font-display text-lg font-semibold text-white">
              3D Model Not Uploaded for This Vehicle
            </h3>
            <p className="text-sm text-zinc-400 mt-1">
              Interactive 3D mode activates automatically when an administrator uploads a valid GLB or GLTF model. Explore the high-resolution studio gallery below.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 text-xs text-zinc-400 shrink-0">
            <Box className="w-4 h-4 text-zinc-500" />
            <span>Photo Gallery Mode</span>
          </div>
        </div>

        {fallbackImages.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {fallbackImages.map((img) => (
              <div key={img.id} className="bg-zinc-950 border border-zinc-800/80 rounded-lg overflow-hidden">
                <SafeImage src={img.url} alt={img.caption || carName} className="w-full aspect-[4/3] object-cover" />
                <div className="px-4 py-2.5 text-xs text-zinc-400 flex items-center justify-between">
                  <span>{img.caption || carName}</span>
                  <span>{img.type}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-12 text-center text-sm text-zinc-500">
            No gallery photography available for this vehicle.
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${isFullscreen ? 'h-screen rounded-none' : `${heightClass} rounded-xl`} bg-[#0B0B0E] border border-zinc-800 overflow-hidden select-none`}
    >
      {/* Dedicated WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Minimal Top-Left Title Overlay (no backdrop-blur over WebGL) */}
      <div className="absolute top-4 left-4 z-10 pointer-events-none">
        <div className="bg-[#09090B]/90 border border-zinc-800 px-3.5 py-2 rounded-lg">
          <p className="text-xs font-medium text-zinc-400">
            Interactive 3D Showroom · {mode === 'exterior' ? 'Exterior Model' : 'Interior Cabin'}
          </p>
          <p className="text-sm font-semibold text-white">{carName}</p>
        </div>
      </div>

      {/* Loading / Context Lost Overlay */}
      {(loadingState === 'loading' || loadingState === 'error' || contextLost) && (
        <div className="absolute inset-0 z-20 bg-[#09090B]/90 flex flex-col items-center justify-center p-6 text-center">
          {contextLost ? (
            <p className="text-sm text-zinc-300">WebGL rendering context paused. Restoring viewport...</p>
          ) : loadingState === 'error' ? (
            <div className="space-y-3 max-w-sm">
              <p className="text-sm font-medium text-red-400">{errorMessage}</p>
              <button
                type="button"
                onClick={() => {
                  const u = mode === 'interior' ? interiorModelUrl : exteriorModelUrl;
                  if (u) loadModelFnRef.current?.(u, mode);
                }}
                className="px-4 py-2 text-xs font-semibold bg-zinc-900 border border-zinc-700 text-white rounded-md"
              >
                Retry Loading Model
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="w-8 h-8 border-2 border-zinc-700 border-t-red-600 rounded-full animate-spin mx-auto" />
              <p className="text-xs text-zinc-400">Loading 3D GLB geometry...</p>
            </div>
          )}
        </div>
      )}

      {/* Collapsible Unified Bottom Control Dock */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 w-[min(940px,94%)] flex flex-col items-center pointer-events-none">
        <button
          type="button"
          onClick={() => setDockCollapsed((prev) => !prev)}
          className="pointer-events-auto mb-1.5 px-3 py-1 bg-[#111114]/95 border border-zinc-800 rounded-md text-xs text-zinc-300 hover:text-white flex items-center gap-1.5 transition-colors"
        >
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{dockCollapsed ? 'Show Controls' : 'Hide Controls'}</span>
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto w-full bg-[#111114]/95 border border-zinc-800 rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
            {/* Mode Switcher (Exterior vs Interior when available) */}
            <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-lg border border-zinc-800/80">
              {hasExterior && (
                <button
                  type="button"
                  onClick={() => setMode('exterior')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'exterior' ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Exterior
                </button>
              )}
              {hasInterior && (
                <button
                  type="button"
                  onClick={() => setMode('interior')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    mode === 'interior' ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Interior Cabin
                </button>
              )}
            </div>

            {/* Camera Angle / Interior Hotspot Presets */}
            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full py-0.5">
              {presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    activePreset === preset.id
                      ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                      : 'bg-zinc-900 text-zinc-300 border-zinc-800 hover:border-zinc-600'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Reset & Fullscreen */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleResetCamera}
                title="Reset Camera"
                className="px-2.5 py-1.5 text-xs font-medium bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 rounded-md flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                title="Toggle Fullscreen"
                className="p-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 rounded-md"
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
