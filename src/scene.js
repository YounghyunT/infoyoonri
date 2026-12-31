import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const palette = {
  password: { base: 0xab91f0, side: 0x7353c7, light: 0xdacdff, ink: 0x5330b1 },
  photo: { base: 0xffa8ca, side: 0xda6e9b, light: 0xffe0ee, ink: 0xb83069 },
  message: { base: 0x8bc8ff, side: 0x4b86d9, light: 0xd9edff, ink: 0x2756aa },
  permission: { base: 0x7bdcc0, side: 0x38a88b, light: 0xc6f8e8, ink: 0x197c64 },
};

function solid(geometry, color, group, x = 0, y = 0, z = 0) {
  const item = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.64 }));
  item.position.set(x, y, z);
  item.castShadow = true;
  item.receiveShadow = true;
  group.add(item);
  return item;
}

function box(group, color, w, h, d, x, y, z, radius = 0.08) {
  return solid(new RoundedBoxGeometry(w, h, d, 3, radius), color, group, x, y, z);
}

function ball(group, color, size, x, y, z) {
  return solid(new THREE.SphereGeometry(size, 15, 10), color, group, x, y, z);
}

function cylinder(group, color, top, bottom, height, x, y, z, segments = 40) {
  return solid(new THREE.CylinderGeometry(top, bottom, height, segments), color, group, x, y, z);
}

function assembly(group, x, y, z, turn = 0) {
  const result = new THREE.Group();
  result.position.set(x, y, z);
  result.rotation.y = turn;
  group.add(result);
  return result;
}

function stroke(group, points, color, radius = 0.035) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return solid(new THREE.TubeGeometry(curve, 20, radius, 8, false), color, group);
}

function shield(group, x, y, z, scale = 1) {
  const crest = assembly(group, x, y, z);
  crest.scale.setScalar(scale);
  const silhouette = new THREE.Shape();
  silhouette.moveTo(0, 1.58);
  silhouette.bezierCurveTo(0.42, 1.30, 0.94, 1.18, 1.25, 1.13);
  silhouette.lineTo(1.23, 0.19);
  silhouette.bezierCurveTo(1.2, -0.57, 0.60, -1.08, 0, -1.39);
  silhouette.bezierCurveTo(-0.60, -1.08, -1.2, -0.57, -1.23, 0.19);
  silhouette.lineTo(-1.25, 1.13);
  silhouette.bezierCurveTo(-0.94, 1.18, -0.42, 1.30, 0, 1.58);
  const shell = new THREE.ExtrudeGeometry(silhouette, { depth: 0.27, bevelEnabled: true, bevelThickness: 0.11, bevelSize: 0.11, bevelSegments: 4, curveSegments: 32 });
  solid(shell, 0xbcb1ff, crest);
  const inset = new THREE.ExtrudeGeometry(silhouette, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.075, bevelSize: 0.075, bevelSegments: 4, curveSegments: 28 });
  solid(inset, 0x6441d6, crest, 0, 0.03, 0.36).scale.set(0.83, 0.84, 1);
  return crest;
}

function lock(group, x, y, z, scale = 1, face = 0xaaffdf) {
  const body = assembly(group, x, y, z);
  body.scale.setScalar(scale);
  const arch = new THREE.TorusGeometry(0.28, 0.083, 12, 32, Math.PI);
  solid(arch, face, body, 0, 0.2, 0);
  box(body, face, 0.16, 0.27, 0.16, -0.28, 0.1, 0);
  box(body, face, 0.16, 0.27, 0.16, 0.28, 0.1, 0);
  box(body, face, 0.91, 0.69, 0.24, 0, -0.16, 0, 0.13);
  ball(body, 0x287965, 0.075, 0, -0.12, 0.123).scale.z = 0.3;
  box(body, 0x287965, 0.073, 0.16, 0.026, 0, -0.20, 0.131, 0.015);
  return body;
}

function plus(group, color, x, y, z, scale) {
  const mark = assembly(group, x, y, z, 0.22);
  mark.scale.setScalar(scale);
  box(mark, color, 0.50, 0.10, 0.09, 0, 0, 0, 0.044);
  box(mark, color, 0.10, 0.50, 0.09, 0, 0, 0, 0.044);
  return mark;
}

function envelope(group, light, ink, x, y, z, scale = 1, turn = 0) {
  const mail = assembly(group, x, y, z, turn);
  mail.scale.setScalar(scale);
  box(mail, light, 1.83, 1.2, 0.23, 0, 0, 0, 0.13);
  stroke(mail, [[-0.71, 0.34, 0.133], [-0.42, 0.12, 0.133], [0, -0.15, 0.133], [0.42, 0.12, 0.133], [0.71, 0.34, 0.133]], ink, 0.04);
  return mail;
}

function heroWorld(group) {
  const platform = assembly(group, 0, -0.35, 0, 0.09);
  box(platform, 0x5145b3, 6.30, 0.46, 4.35, 0, 0.00, 0, 0.25);
  box(platform, 0x9e87f0, 6.24, 0.13, 4.29, 0, 0.25, 0, 0.065);
  for (let index = -2; index <= 2; index += 1) {
    box(platform, 0xb49ffb, 0.014, 0.013, 4.07, index, 0.322, 0, 0.006);
    box(platform, 0xb49ffb, 6.00, 0.013, 0.014, 0, 0.322, index * 0.75, 0.006);
  }
  cylinder(platform, 0x7772d4, 1.43, 1.55, 0.21, 0.05, 0.4, 0.08);
  cylinder(platform, 0xded4ff, 1.35, 1.40, 0.11, 0.05, 0.54, 0.08);
  const floating = shield(platform, 0, 2.14, 0.03, 1.08);
  floating.rotation.y = 0.13;
  lock(floating, 0, 0.1, 0.6, 1.55);

  const card = assembly(platform, -1.98, 1.01, 0.97, 0.17);
  card.rotation.z = -0.15;
  box(card, 0xe9dfff, 1.31, 0.9, 0.16, 0, 0, 0, 0.12);
  ball(card, 0x7957d8, 0.15, -0.35, 0.06, 0.094).scale.z = 0.3;
  box(card, 0x7957d8, 0.35, 0.15, 0.06, -0.35, -0.18, 0.10, 0.05);
  box(card, 0xb28dea, 0.40, 0.075, 0.055, 0.23, 0.12, 0.10, 0.025);
  box(card, 0xb28dea, 0.32, 0.075, 0.055, 0.19, -0.065, 0.10, 0.025);

  const mail = envelope(platform, 0xf8bdff, 0x9252ca, 1.97, 0.98, 1.0, 0.80, 0.29);
  mail.rotation.z = 0.10;
  const ring = solid(new THREE.TorusGeometry(1.15, 0.024, 8, 75), 0xc9b5ff, platform, 0, 0.63, 0.06);
  ring.rotation.x = Math.PI / 2;
  plus(platform, 0x9ff7e1, 2.1, 2.85, -0.45, 1.0).rotation.z = 0.19;
  plus(platform, 0xffccec, -2.42, 2.15, -0.58, 0.78).rotation.z = -0.2;
  ball(platform, 0xd8c4ff, 0.17, 2.45, 1.66, -0.91);
  ball(platform, 0xb1ffea, 0.11, -1.90, 2.80, -0.90);
  solid(new THREE.OctahedronGeometry(0.22), 0xe6d4ff, platform, 2.57, 2.26, 0.15).rotation.z = 0.35;
  solid(new THREE.OctahedronGeometry(0.145), 0xc1adee, platform, -2.77, 1.52, -0.02).rotation.z = 0.7;
  return floating;
}

function lessonBase(group, colors) {
  box(group, colors.side, 4.75, 0.34, 3.42, 0, 0.02, 0, 0.21);
  box(group, colors.base, 4.70, 0.14, 3.37, 0, 0.22, 0, 0.065);
  box(group, colors.light, 1.38, 0.018, 0.79, 1.30, 0.305, 0.83, 0.009);
  for (const x of [-1.98, 1.98]) {
    cylinder(group, colors.light, 0.045, 0.045, 0.03, x, 0.29, 1.43, 10);
  }
}

function phone(group, colors, x, y, z, turn = 0) {
  const device = assembly(group, x, y, z, turn);
  box(device, colors.ink, 0.83, 1.5, 0.20, 0, 0, 0, 0.13);
  box(device, colors.light, 0.68, 1.25, 0.045, 0, 0.02, 0.112, 0.02);
  box(device, colors.ink, 0.23, 0.04, 0.03, 0, 0.54, 0.148, 0.015);
  return device;
}

function verified(group, colors, x, y, z, size) {
  ball(group, colors.base, size, x, y, z).scale.z = 0.24;
  stroke(group, [[x - size * 0.44, y, z + 0.05], [x - size * 0.11, y - size * 0.32, z + 0.05], [x + size * 0.49, y + size * 0.42, z + 0.05]], colors.ink, size * 0.10);
}

function passwordWorld(group, colors) {
  const laptop = assembly(group, -0.55, 0.38, -0.27, 0.12);
  box(laptop, colors.ink, 2.76, 0.115, 1.57, 0, 0, 0.25, 0.052);
  const screen = assembly(laptop, 0, 0.68, -0.52);
  screen.rotation.x = -0.14;
  box(screen, colors.ink, 2.72, 1.46, 0.14, 0, 0, 0, 0.09);
  box(screen, 0x49399a, 2.46, 1.22, 0.028, 0, 0, 0.081, 0.013);
  lock(screen, 0, 0.21, 0.142, 0.53);
  box(screen, colors.light, 1.37, 0.22, 0.06, 0, -0.29, 0.123, 0.028);
  for (let i = 0; i < 6; i += 1) ball(screen, colors.ink, 0.036, (i - 2.5) * 0.152, -0.289, 0.161);
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 10; col += 1) box(laptop, colors.light, 0.16, 0.029, 0.12, (col - 4.5) * 0.21, 0.069, row * 0.18, 0.014);
  }
  box(laptop, colors.base, 0.83, 0.022, 0.30, 0, 0.069, 0.72, 0.011);
  const device = phone(group, colors, 1.57, 1.00, 0.76, 0.22);
  verified(device, colors, 0, 0.02, 0.15, 0.24);
}

function photoWorld(group, colors) {
  const frame = assembly(group, -0.58, 1.08, -0.25, 0.08);
  frame.rotation.z = -0.07;
  box(frame, 0xfff0f6, 2.67, 1.76, 0.21, 0, 0, 0, 0.10);
  box(frame, 0xe399c6, 2.32, 1.31, 0.08, 0, 0.09, 0.13, 0.039);
  ball(frame, 0xffe0a8, 0.22, 0.77, 0.43, 0.173).scale.z = 0.10;
  for (const [x, color] of [[-0.64, 0x955cca], [0.0, 0x665bc0], [0.64, 0xc6588e]]) {
    box(frame, color, 0.54, 0.50, 0.13, x, -0.30, 0.188, 0.066);
    ball(frame, 0xffdcbd, 0.22, x, 0.15, 0.21).scale.z = 0.28;
    box(frame, 0xfff1f8, 0.16, 0.095, 0.031, x + 0.09, -0.22, 0.267, 0.014);
  }
  const pin = assembly(group, 1.55, 1.10, 0.76, 0.2);
  ball(pin, colors.ink, 0.47, 0, 0.24, 0).scale.z = 0.53;
  cylinder(pin, colors.ink, 0.395, 0.024, 0.62, 0, -0.17, 0, 32).scale.z = 0.57;
  ball(pin, colors.light, 0.17, 0, 0.25, 0.242).scale.z = 0.30;
}

function messageWorld(group, colors) {
  const mail = envelope(group, colors.light, colors.ink, -0.52, 1.16, -0.20, 1.40, 0.13);
  mail.rotation.z = -0.09;
  const alert = assembly(mail, 0.68, 0.53, 0.22);
  ball(alert, 0xff9879, 0.30, 0, 0, 0).scale.z = 0.50;
  box(alert, 0xffffff, 0.08, 0.24, 0.05, 0, 0.063, 0.15, 0.024);
  ball(alert, 0xffffff, 0.042, 0, -0.14, 0.155).scale.z = 0.50;
  const device = phone(group, colors, 1.48, 1.01, 0.85, 0.20);
  verified(device, colors, 0, 0.02, 0.15, 0.24);
}

function toggle(group, colors, x, y, z, active) {
  box(group, active ? colors.base : 0xb3d4cc, 0.63, 0.27, 0.08, x, y, z, 0.039);
  ball(group, active ? colors.ink : 0xf1fff9, 0.109, x + (active ? 0.16 : -0.16), y, z + 0.055).scale.z = 0.38;
}

function permissionWorld(group, colors) {
  const panel = assembly(group, -0.50, 1.20, -0.38, 0.13);
  box(panel, colors.ink, 2.50, 1.86, 0.21, 0, 0, 0, 0.11);
  box(panel, colors.light, 2.29, 1.64, 0.064, 0, 0, 0.11, 0.030);
  for (const [index, y] of [0.45, 0, -0.45].entries()) {
    box(panel, colors.ink, 0.66 - index * 0.085, 0.079, 0.054, -0.53, y, 0.165, 0.022);
    toggle(panel, colors, 0.56, y, 0.184, index === 1);
  }
  const device = phone(group, colors, 1.50, 1.0, 0.83, 0.17);
  toggle(device, colors, 0, 0.02, 0.17, true);
}

const lessonWorlds = { password: passwordWorld, photo: photoWorld, message: messageWorld, permission: permissionWorld };

export function mountScene(host, kind, { onFrame, poster = false } = {}) {
  const hero = kind === 'hero';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  const attributes = { alpha: true, antialias: true, preserveDrawingBuffer: poster };
  const context = canvas.getContext('webgl2', attributes);
  if (!context) throw new Error('WebGL 2 is unavailable');
  const renderer = new THREE.WebGLRenderer({ canvas, context, ...attributes });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.append(renderer.domElement);

  const scene = new THREE.Scene();
  const world = new THREE.Group();
  scene.add(world);
  if (hero) heroWorld(world);
  else {
    const colors = palette[kind];
    lessonBase(world, colors);
    lessonWorlds[kind](world, colors);
  }

  scene.add(new THREE.HemisphereLight(0xf4ecff, 0x53408c, 2.02));
  const key = new THREE.DirectionalLight(0xfff4de, 2.5);
  key.position.set(-3.5, 9, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -5.8, right: 5.8, top: 6, bottom: -6, near: 0.3, far: 25 });
  key.shadow.normalBias = 0.025;
  key.shadow.bias = -0.00018;
  key.shadow.radius = 2.5;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xa4b1ff, 1.54);
  fill.position.set(6, 4, -5);
  scene.add(fill);

  const camera = new THREE.OrthographicCamera(-4, 4, 4, -4, 0.1, 60);
  const eye = hero ? [7.9, 6.0, 10.5] : [6.1, 5.8, 9.7];
  camera.position.set(...eye);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, hero ? 1.16 : 0.79, 0);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.enableDamping = !reducedMotion;
  controls.dampingFactor = 0.12;
  controls.minAzimuthAngle = -0.35;
  controls.maxAzimuthAngle = 1.01;
  controls.minPolarAngle = 0.65;
  controls.maxPolarAngle = 1.39;
  controls.rotateSpeed = 0.58;
  controls.update();
  controls.saveState();

  function draw() {
    renderer.render(scene, camera);
    onFrame?.((point) => {
      const vector = new THREE.Vector3(...point).project(camera);
      return { x: (vector.x + 1) * 50, y: (1 - vector.y) * 50 };
    });
  }

  function fit() {
    const { clientWidth: width, clientHeight: height } = host;
    const aspect = Math.max(width, 1) / Math.max(height, 1);
    const minWidth = hero ? 7.9 : 5.8;
    const minHeight = hero ? 5.15 : 3.73;
    const half = Math.max(minHeight, minWidth / aspect) / 2;
    Object.assign(camera, { left: -half * aspect, right: half * aspect, top: half, bottom: -half });
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    draw();
  }

  fit();
  host.classList.add('rendered');
  const resize = new ResizeObserver(fit);
  resize.observe(host);
  controls.addEventListener('change', draw);
  let frame;
  if (!reducedMotion && !poster) {
    const animate = () => {
      controls.update();
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
  }

  return {
    reset: () => controls.reset(),
    rotate: (direction) => {
      const offset = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      if (hero && offset.theta <= controls.minAzimuthAngle + 0.01) {
        controls.reset();
        return;
      }
      offset.theta = THREE.MathUtils.clamp(offset.theta + direction * 0.23, controls.minAzimuthAngle, controls.maxAzimuthAngle);
      camera.position.copy(new THREE.Vector3().setFromSpherical(offset).add(controls.target));
      controls.update();
    },
    dispose: () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      controls.dispose();
      scene.traverse((object) => {
        object.geometry?.dispose();
        object.material?.dispose();
      });
      key.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      host.classList.remove('rendered');
    },
  };
}
