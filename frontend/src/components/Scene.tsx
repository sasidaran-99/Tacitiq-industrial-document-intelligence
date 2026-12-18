import { useEffect, useRef, useState } from 'react';
import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildPump, parts, type Part } from './pumpModel';
type Props = {
  selected: Part | null;
  select: (p: Part) => void;
  explode?: boolean;
  transparent?: boolean;
  isolate?: boolean;
  running?: boolean;
  rpm?: number;
  vibration?: number;
  temp?: number;
  thermal?: boolean;
  view?: string;
  reset?: number;
  low?: boolean;
  hero?: boolean;
  onInspect?: () => void;
  onFailure?: () => void;
  still?: boolean;
};
const offsets: Record<Part, number[]> = {
  Motor: [-2, 0, 0],
  Coupling: [-1.4, 0.4, 0],
  Bearings: [-0.65, 1, 0],
  Shaft: [0, 0, 0],
  Impeller: [0.75, 0.35, 0],
  Volute: [2.3, 0, 0],
  Pipework: [3.7, 0.8, 0],
  Base: [0, -0.55, 0],
};
export default function Scene(props: Props) {
  const host = useRef<HTMLDivElement>(null),
    latest = useRef(props),
    [failed, fail] = useState(false);
  latest.current = props;
  useEffect(() => {
    const el = host.current!;
    if (!el) return;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      latest.current.onFailure?.();
      fail(true);
      return;
    }
    const canvas = renderer.domElement;
    el.append(canvas);
    canvas.setAttribute(
      'aria-label',
      'Interactive centrifugal pump. Drag to orbit, wheel to zoom, right drag to pan.',
    );
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(33, 1, 0.05, 160),
      controls = new OrbitControls(camera, canvas);
    const exhibit = !!latest.current.hero;
    if (exhibit) {
      canvas.setAttribute(
        'aria-label',
        'Illustrative pump. Drag to orbit or select a component. Equivalent controls follow the model.',
      );
      controls.enablePan = false;
    }
    controls.enableDamping = true;
    controls.enableZoom = !latest.current.hero;
    controls.minDistance = 3;
    controls.maxDistance = 55;
    const env = new RoomEnvironment(),
      pm = new T.PMREMGenerator(renderer),
      map = pm.fromScene(env, 0.04);
    scene.environment = map.texture;
    scene.environmentIntensity = 0.75;
    env.dispose();
    pm.dispose();
    const key = new T.DirectionalLight(0xfff4de, 2.3);
    key.position.set(4, 7, 4);
    const rim = new T.DirectionalLight(0x80caff, 3.6);
    rim.position.set(-3, 4, -5);
    const pump = buildPump(),
      grid = new T.GridHelper(34, 34, 0x32506a, 0x21354b);
    grid.position.y = -1.82;
    if (exhibit) {
      grid.visible = false;
      rim.color.setHex(0x9bdcff);
      rim.intensity = 4.2;
      scene.environmentIntensity = 0.78;
      scene.add(new T.HemisphereLight(0xb9dfff, 0x182232, 0.65));
    }
    scene.add(pump.root, key, rim, grid);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, {
      left: -10,
      right: 10,
      top: 7,
      bottom: -7,
    });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.normalBias = 0.018;
    pump.root.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    const floor = new T.Mesh(
      new T.PlaneGeometry(28, 24),
      new T.ShadowMaterial({ opacity: 0.48 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    const ray = new T.Raycaster(),
      pointer = new T.Vector2(),
      start = new T.Vector2(),
      reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let hover: Part | null = null,
      frame = 0,
      prev = 0,
      spread = 0,
      angle = 0,
      pose = '',
      style = '',
      visible = true,
      dirty = true;
    controls.addEventListener('change', () => {
      dirty = true;
    });
    const resize = new ResizeObserver(() => {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      pose = '';
    });
    resize.observe(el);
    const observer = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    observer.observe(el);
    function hit(e: PointerEvent) {
      const b = canvas.getBoundingClientRect();
      pointer.set(
        ((e.clientX - b.left) / b.width) * 2 - 1,
        1 - ((e.clientY - b.top) / b.height) * 2,
      );
      ray.setFromCamera(pointer, camera);
      return ray
        .intersectObjects(
          pump.root.children.filter((g) => g.visible),
          true,
        )
        .find(
          (h) =>
            !(
              latest.current.transparent && h.object.userData.part === 'Volute'
            ),
        )?.object.userData.part as Part | undefined;
    }
    canvas.onpointerdown = (e) => {
      latest.current.onInspect?.();
      start.set(e.clientX, e.clientY);
    };
    canvas.onpointermove = (e) => {
      dirty = true;
      hover = hit(e) ?? null;
      canvas.style.cursor = hover ? 'pointer' : 'grab';
      canvas.title = hover ?? 'Drag to orbit';
    };
    canvas.onpointerleave = () => {
      hover = null;
      dirty = true;
    };
    canvas.onpointerup = (e) => {
      const p = hit(e);
      if (p && start.distanceTo(new T.Vector2(e.clientX, e.clientY)) < 5)
        latest.current.select(p);
    };
    const lost = () => {
      latest.current.onFailure?.();
      fail(true);
    };
    canvas.addEventListener('webglcontextlost', lost);
    const v = new T.Vector3(),
      dir = new T.Vector3();
    const destination = new T.Vector3(),
      aim = new T.Vector3(),
      bounds = new T.Box3();
    let traveling = false;
    controls.addEventListener('start', () => {
      traveling = false;
    });
    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      if (!visible || document.hidden) return;
      const p = latest.current,
        dt = Math.min(0.05, (now - prev) / 1000);
      if (dt < (p.low ? 1 / 24 : 1 / 60) - 0.001) return;
      prev = now;
      const next = [
        p.view,
        p.reset,
        p.explode,
        p.isolate,
        p.isolate ? p.selected : '',
      ].join('/');
      if (next !== pose) {
        dirty = true;
        pose = next;
        const views: Record<string, number[]> = {
          Front: [0, 0, 1],
          Side: [1, 0, 0],
          Top: [0, 1, 0.001],
          Iso: [0.82, 0.48, 1.25],
        };
        const first = camera.position.length() === 0;
        const distance =
          (p.isolate
            ? 9
            : p.explode
              ? exhibit
                ? 17.6
                : 19
              : exhibit
                ? 10.8
                : 12.5) * Math.max(1, (exhibit ? 1.55 : 1.38) / camera.aspect);
        aim.set(p.explode ? 0.7 : 0, exhibit ? -0.14 : 0, 0);
        if (p.isolate && p.selected)
          bounds.setFromObject(pump.groups[p.selected]).getCenter(aim);
        const viewsForTour: Record<string, number[]> = {
          Drive: [-0.52, 0.35, 1.32],
          Bearing: [0.12, 0.26, 1.5],
          Inside: [0.57, 0.62, 1.24],
          Iso: [0.72, 0.38, 1.32],
        };
        destination
          .fromArray(
            (exhibit ? viewsForTour[p.view ?? 'Iso'] : undefined) ??
              views[p.view ?? 'Iso'],
          )
          .normalize()
          .multiplyScalar(distance)
          .add(aim);
        traveling = exhibit && !first && !reduce.matches && !p.still;
        if (!traveling) {
          controls.target.copy(aim);
          camera.position.copy(destination);
        }
        controls.update();
      }
      const nextStyle = [
        hover,
        p.selected,
        p.transparent,
        p.isolate,
        p.low,
        p.thermal,
        p.temp,
      ].join('/');
      if (style !== nextStyle) {
        dirty = true;
        style = nextStyle;
        const ratio = Math.min(devicePixelRatio, p.low ? 1 : 1.7);
        if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
        for (const name of parts) {
          const group = pump.groups[name];
          group.visible = !p.isolate || name === p.selected;
          group.traverse((o) => {
            if (o instanceof T.Mesh) {
              const m = o.material as T.MeshStandardMaterial;
              const ghost =
                !!p.transparent && ['Volute', 'Pipework'].includes(name);
              m.transparent = ghost;
              m.opacity = ghost ? 0.14 : 1;
              m.depthWrite = !ghost;
              m.emissive.setHex(
                p.thermal && name === 'Bearings'
                  ? p.temp! > 80
                    ? 0xcf3011
                    : 0x854111
                  : name === p.selected
                    ? 0x064c77
                    : name === hover
                      ? 0x123552
                      : 0,
              );
              m.needsUpdate = true;
            }
          });
        }
      }
      if (traveling) {
        const t = reduce.matches || p.still ? 1 : 1 - Math.exp(-7 * dt);
        controls.target.lerp(aim, t);
        camera.position.lerp(destination, t);
        dirty = true;
        traveling = camera.position.distanceTo(destination) > 0.002;
      }
      const refreshShadow = dirty;
      controls.update();
      if (
        !dirty &&
        Math.abs(spread - Number(!!p.explode)) < 0.001 &&
        (!p.running || reduce.matches)
      )
        return;
      dirty = false;
      spread = T.MathUtils.damp(
        spread,
        p.explode ? 1 : 0,
        reduce.matches || p.still ? 10000 : 6,
        dt,
      );
      for (const name of parts)
        pump.groups[name].position
          .fromArray(offsets[name])
          .multiplyScalar(spread);
      grid.position.y = -1.82 - spread * 0.55;
      if (p.running && !reduce.matches) {
        angle += dt * (p.rpm ?? 0) * 0.002;
        for (const n of ['Impeller', 'Coupling', 'Shaft'] as const)
          pump.groups[n].rotation.x = angle;
        pump.root.position.y = Math.sin(angle * 9) * (p.vibration ?? 0) * 0.004;
      }
      floor.position.y = grid.position.y - 0.01;
      if (
        !p.low &&
        (Math.abs(spread - Number(!!p.explode)) > 0.001 || refreshShadow)
      )
        renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, camera);
      if (exhibit)
        for (const marker of Array.from(
          el.querySelectorAll<HTMLButtonElement>('[data-part]'),
        )) {
          const part = marker.dataset.part as Part;
          bounds.setFromObject(pump.groups[part]).getCenter(v).project(camera);
          marker.style.left = (v.x + 1) * 50 + '%';
          marker.style.top = (1 - v.y) * 50 + '%';
          marker.hidden = Math.abs(v.x) > 0.96 || Math.abs(v.y) > 0.95;
        }
      const label = el.querySelector<HTMLElement>('.pin'),
        axis = el.querySelector<HTMLElement>('.axis');
      if (label && p.selected) {
        new T.Box3()
          .setFromObject(pump.groups[p.selected])
          .getCenter(v)
          .project(camera);
        label.style.left = Math.max(17, Math.min(83, (v.x + 1) * 50)) + '%';
        label.style.top = Math.max(16, Math.min(86, (1 - v.y) * 50)) + '%';
      }
      if (axis) {
        camera.getWorldDirection(dir);
        axis.textContent =
          'XYZ   ' + [dir.x, dir.y, dir.z].map((x) => x.toFixed(1)).join(' / ');
      }
    }
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      controls.dispose();
      pump.dispose();
      grid.dispose();
      floor.geometry.dispose();
      floor.material.dispose();
      key.shadow.dispose();
      map.dispose();
      renderer.dispose();
      canvas.removeEventListener('webglcontextlost', lost);
      renderer.forceContextLoss();
      canvas.remove();
    };
  }, []);
  return (
    <div className="scene" ref={host}>
      {failed ? (
        <p role="alert">
          WebGL unavailable. Interactive geometry requires graphics
          acceleration.
          <img src="/pump-preview.jpg" alt="Illustrative pump assembly" />
        </p>
      ) : (
        <>
          {props.hero &&
            (
              [
                'Motor',
                'Bearings',
                props.explode ? 'Impeller' : 'Volute',
              ] as Part[]
            ).map((name) => (
              <button
                type="button"
                className="hotspot"
                key={name}
                data-part={name}
                title={'Inspect ' + name}
                aria-label={'Inspect ' + name}
                aria-pressed={props.selected === name}
                onClick={() => props.select(name)}
              >
                <span>{name}</span>
              </button>
            ))}
          {!props.hero && props.selected && (
            <span className="pin">{props.selected}</span>
          )}
          <small className="axis" />
        </>
      )}
    </div>
  );
}
