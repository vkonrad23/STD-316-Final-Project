import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const stage = document.querySelector("#engine-stage");
const canvas = document.querySelector("#engine-canvas");
const stateLabel = document.querySelector("#viewer-state");
const fallback = document.querySelector("#viewer-fallback");

const scene = new THREE.Scene();
scene.background = null;
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 120);
camera.position.set(4.8, 2.7, 7.8);

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch {
  stateLabel.textContent = "3D unavailable";
  fallback.textContent = "This browser could not start a WebGL 3D view.";
}

if (renderer) {
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const studioEnvironment = new RoomEnvironment(renderer);
  scene.environment = pmremGenerator.fromScene(studioEnvironment, 0.04).texture;
  studioEnvironment.dispose();
  pmremGenerator.dispose();

  scene.add(new THREE.HemisphereLight(0xdce7ef, 0x090b0d, 1.15));
  const keyLight = new THREE.DirectionalLight(0xffe7ce, 4.4);
  keyLight.position.set(4.5, 7, 5.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.left = -5;
  keyLight.shadow.camera.right = 5;
  keyLight.shadow.camera.top = 5;
  keyLight.shadow.camera.bottom = -5;
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 20;
  keyLight.shadow.bias = -0.00015;
  keyLight.shadow.normalBias = 0.025;
  keyLight.shadow.radius = 4;
  scene.add(keyLight);
  const coolLight = new THREE.DirectionalLight(0x70aacc, 2.7);
  coolLight.position.set(-4.5, 2.5, -3.5);
  scene.add(coolLight);
  const rimLight = new THREE.PointLight(0xffa05b, 30, 11);
  rimLight.position.set(1.8, -1.6, 2.7);
  scene.add(rimLight);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, -0.02, 0);
  controls.enableDamping = false;
  controls.minDistance = 4.4;
  controls.maxDistance = 10;
  controls.maxPolarAngle = Math.PI * 0.88;
  controls.addEventListener("change", render);

  const assembly = new THREE.Group();
  scene.add(assembly);
  let importedModelLoaded = false;
  let importedRoot = null;
  let importedParts = null;
  let importedShellMaterials = [];

  function makeBrushedRoughnessMap() {
    const canvasTexture = document.createElement("canvas");
    canvasTexture.width = 512;
    canvasTexture.height = 256;
    const context = canvasTexture.getContext("2d");
    const pixels = context.createImageData(canvasTexture.width, canvasTexture.height);
    for (let y = 0; y < canvasTexture.height; y += 1) {
      for (let x = 0; x < canvasTexture.width; x += 1) {
        const offset = (y * canvasTexture.width + x) * 4;
        const grain = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        const value = 142 + Math.floor((grain - Math.floor(grain)) * 85);
        pixels.data[offset] = value;
        pixels.data[offset + 1] = value;
        pixels.data[offset + 2] = value;
        pixels.data[offset + 3] = 255;
      }
    }
    context.putImageData(pixels, 0, 0);
    context.globalAlpha = 0.28;
    context.strokeStyle = "#20272a";
    context.lineWidth = 1;
    for (let index = 0; index < 130; index += 1) {
      const y = (index * 47) % canvasTexture.height;
      const x = (index * 131) % canvasTexture.width;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(Math.min(canvasTexture.width, x + 8 + (index % 48)), y + (index % 3) * 0.2);
      context.stroke();
    }
    const texture = new THREE.CanvasTexture(canvasTexture);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(3, 2);
    texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
    return texture;
  }

  const brushedFinish = makeBrushedRoughnessMap();
  const steel = new THREE.MeshStandardMaterial({ color: 0x89959b, metalness: 0.9, roughness: 0.3, roughnessMap: brushedFinish });
  const lightSteel = new THREE.MeshStandardMaterial({ color: 0xb4bdc0, metalness: 0.84, roughness: 0.27, roughnessMap: brushedFinish });
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x303a40, metalness: 0.88, roughness: 0.36, roughnessMap: brushedFinish });
  const warmMetal = new THREE.MeshStandardMaterial({ color: 0xa56f42, metalness: 0.9, roughness: 0.31, roughnessMap: brushedFinish });
  const inconel = new THREE.MeshStandardMaterial({ color: 0x655a4d, metalness: 0.94, roughness: 0.35, roughnessMap: brushedFinish });
  const titanium = new THREE.MeshStandardMaterial({ color: 0x78858d, metalness: 0.91, roughness: 0.25, roughnessMap: brushedFinish });
  const ceramicCoat = new THREE.MeshStandardMaterial({ color: 0xb2aaa0, metalness: 0.18, roughness: 0.64 });
  const heatTint = new THREE.MeshStandardMaterial({ color: 0x5d3326, metalness: 0.84, roughness: 0.39, roughnessMap: brushedFinish });
  const insideMaterial = new THREE.MeshStandardMaterial({ color: 0x171e23, metalness: 0.68, roughness: 0.46, roughnessMap: brushedFinish });
  const shellMaterials = [];
  const view = { chamber: 1, nozzle: 1, exploded: false, cutaway: false };
  const chamberLevels = [0.82, 1, 1.18];
  const nozzleLevels = [0.84, 1, 1.16];
  const chamberNames = ["Compact", "Standard", "Extended"];
  const nozzleNames = ["Narrow", "Standard", "Wide"];

  function addCylinder(parent, topRadius, bottomRadius, height, y, material, x = 0, z = 0, segments = 56) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(topRadius, bottomRadius, height, segments), material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function addRing(parent, radius, tube, y, material, x = 0, z = 0) {
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 12, 72), material);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function addPipe(parent, points, material = warmMetal, radius = 0.045) {
    const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 44, radius, 10, false), material);
    parent.add(mesh);
    return mesh;
  }

  function addBoltRing(parent, radius, y, count = 10) {
    const geometry = new THREE.SphereGeometry(0.035, 10, 8);
    for (let index = 0; index < count; index += 1) {
      const angle = (index / count) * Math.PI * 2;
      const bolt = new THREE.Mesh(geometry, lightSteel);
      bolt.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      parent.add(bolt);
    }
  }

  function addRadialPlate(parent, radius, angle, y, width, height, depth, material) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    plate.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
    plate.rotation.y = Math.PI / 2 - angle;
    parent.add(plate);
    return plate;
  }

  function addRadialFastener(parent, radius, angle, y, size = 0.022) {
    const fastener = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.78, size, 0.018, 6), lightSteel);
    const radial = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
    fastener.position.set(radial.x * radius, y, radial.z * radius);
    fastener.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), radial);
    parent.add(fastener);
    return fastener;
  }

  function addRadialFastenerRow(parent, radius, y, count, size = 0.022, offset = 0) {
    for (let index = 0; index < count; index += 1) {
      const angle = (index / count) * Math.PI * 2 + offset;
      addRadialFastener(parent, radius, angle, y, size);
    }
  }

  function setShellOpacity(opacity) {
    for (const material of shellMaterials) {
      material.transparent = opacity < 1;
      material.opacity = opacity;
      material.depthWrite = opacity === 1;
      material.needsUpdate = true;
    }
  }

  function clearAssembly() {
    for (const object of assembly.children) {
      object.traverse(child => child.geometry?.dispose());
    }
    assembly.clear();
    shellMaterials.length = 0;
  }

  function buildAssembly() {
    clearAssembly();
    const chamberHeight = 1.12 * chamberLevels[view.chamber];
    const chamberCenter = 0.24;
    const chamberTop = chamberCenter + chamberHeight / 2;
    const chamberBottom = chamberCenter - chamberHeight / 2;

    const upperModule = new THREE.Group();
    upperModule.position.y = chamberTop + 0.39 + (view.exploded ? 0.28 : 0);
    assembly.add(upperModule);
    const upperShell = steel.clone();
    shellMaterials.push(upperShell);
    addCylinder(upperModule, 0.46, 0.52, 0.68, 0.12, upperShell);
    addCylinder(upperModule, 0.53, 0.53, 0.12, -0.28, darkSteel);
    addCylinder(upperModule, 0.37, 0.39, 0.28, 0.56, lightSteel);
    addRing(upperModule, 0.48, 0.055, -0.21, lightSteel);
    addRing(upperModule, 0.38, 0.04, 0.72, darkSteel);
    addBoltRing(upperModule, 0.49, -0.2, 12);
    addRing(upperModule, 0.505, 0.016, -0.04, darkSteel);
    addRing(upperModule, 0.47, 0.014, 0.37, darkSteel);
    addRadialFastenerRow(upperModule, 0.535, -0.27, 16, 0.018);
    addRadialFastenerRow(upperModule, 0.49, 0.48, 12, 0.017, Math.PI / 12);
    for (let index = 0; index < 12; index += 1) {
      const angle = (index / 12) * Math.PI * 2;
      const panelMaterial = index % 3 === 0 ? lightSteel : darkSteel;
      addRadialPlate(upperModule, 0.493, angle, 0.12, 0.17, 0.36, 0.028, panelMaterial);
      addRadialFastener(upperModule, 0.514, angle, -0.02, 0.018);
      addRadialFastener(upperModule, 0.514, angle, 0.26, 0.018);
    }
    addCylinder(upperModule, 0.34, 0.34, 0.045, 0.72, steel);
    addRing(upperModule, 0.32, 0.022, 0.75, lightSteel);

    for (const side of [-1, 1]) {
      const pod = new THREE.Group();
      pod.position.set(side * 0.78, 0.06, 0.02);
      pod.rotation.z = side * -0.13;
      upperModule.add(pod);
      addCylinder(pod, 0.19, 0.22, 0.66, 0, lightSteel, 0, 0, 40);
      addCylinder(pod, 0.22, 0.22, 0.11, -0.2, darkSteel, 0, 0, 40);
      addCylinder(pod, 0.17, 0.17, 0.08, 0.28, warmMetal, 0, 0, 40);
      addRing(pod, 0.2, 0.025, -0.02, darkSteel);
      addRing(pod, 0.205, 0.022, 0.2, lightSteel);
      addRadialFastenerRow(pod, 0.225, -0.2, 8, 0.014, Math.PI / 8);
      addRadialFastenerRow(pod, 0.2, 0.2, 8, 0.014);
      for (let index = 0; index < 4; index += 1) {
        const angle = (index / 4) * Math.PI * 2 + Math.PI / 4;
        addRadialPlate(pod, 0.205, angle, 0.02, 0.09, 0.22, 0.025, index % 2 ? darkSteel : steel);
      }
      const connector = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.1), darkSteel);
      connector.position.set(side * 0.43, -0.18, 0.43);
      connector.rotation.z = side * 0.12;
      upperModule.add(connector);
      for (const offset of [-0.045, 0.045]) {
        const connectorPin = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), lightSteel);
        connectorPin.position.set(side * 0.43 + offset, -0.18, 0.49);
        upperModule.add(connectorPin);
      }
      addPipe(upperModule, [
        [side * 0.53, -0.23, 0.03],
        [side * 0.62, -0.44, 0.15],
        [side * 0.91, -0.36, 0.24],
        [side * 0.96, 0.11, 0.21],
        [side * 0.76, 0.3, 0.12],
      ], warmMetal, 0.043);
    }

    const chamberModule = new THREE.Group();
    chamberModule.position.y = chamberCenter;
    assembly.add(chamberModule);
    const chamberShell = steel.clone();
    shellMaterials.push(chamberShell);
    addCylinder(chamberModule, 0.49, 0.49, chamberHeight, 0, chamberShell);
    addCylinder(chamberModule, 0.4, 0.4, chamberHeight * 0.83, 0, insideMaterial);
    addRing(chamberModule, 0.51, 0.055, chamberHeight / 2, lightSteel);
    addRing(chamberModule, 0.51, 0.05, -chamberHeight / 2, lightSteel);
    for (let index = 1; index <= 4; index += 1) {
      const y = -chamberHeight * 0.4 + index * chamberHeight * 0.16;
      addRing(chamberModule, 0.495, 0.018, y, darkSteel);
    }
    addRing(chamberModule, 0.504, 0.022, chamberHeight * 0.31, warmMetal);
    addRing(chamberModule, 0.504, 0.022, -chamberHeight * 0.31, warmMetal);
    for (let index = 0; index < 16; index += 1) {
      const angle = (index / 16) * Math.PI * 2;
      const panelMaterial = index % 4 === 0 ? ceramicCoat : index % 2 === 0 ? lightSteel : darkSteel;
      addRadialPlate(chamberModule, 0.496, angle, 0, 0.14, chamberHeight * 0.72, 0.022, panelMaterial);
      addRadialFastener(chamberModule, 0.516, angle, chamberHeight * 0.31, 0.018);
      addRadialFastener(chamberModule, 0.516, angle, -chamberHeight * 0.31, 0.018);
    }
    for (let index = 0; index < 8; index += 1) {
      const angle = (index / 8) * Math.PI * 2 + Math.PI / 8;
      const latch = addRadialPlate(chamberModule, 0.514, angle, 0.1, 0.07, 0.16, 0.028, warmMetal);
      latch.rotation.z = Math.PI / 8;
    }

    const nozzleModule = new THREE.Group();
    nozzleModule.position.y = chamberBottom - 0.055 - (view.exploded ? 0.3 : 0);
    nozzleModule.scale.set(nozzleLevels[view.nozzle], 1, nozzleLevels[view.nozzle]);
    assembly.add(nozzleModule);
    const nozzleShell = inconel.clone();
    shellMaterials.push(nozzleShell);
    const nozzleProfile = [
      new THREE.Vector2(0.28, 0),
      new THREE.Vector2(0.29, -0.12),
      new THREE.Vector2(0.34, -0.28),
      new THREE.Vector2(0.47, -0.58),
      new THREE.Vector2(0.64, -0.93),
      new THREE.Vector2(0.77, -1.28),
      new THREE.Vector2(0.8, -1.48),
      new THREE.Vector2(0.78, -1.56),
    ];
    const bell = new THREE.Mesh(new THREE.LatheGeometry(nozzleProfile, 72), nozzleShell);
    nozzleModule.add(bell);
    addCylinder(nozzleModule, 0.28, 0.3, 0.12, -0.04, darkSteel);
    addRing(nozzleModule, 0.785, 0.05, -1.52, heatTint);
    addRing(nozzleModule, 0.33, 0.035, -0.23, warmMetal);
    for (let index = 0; index < 3; index += 1) {
      addRing(nozzleModule, 0.73 + index * 0.025, 0.012, -1.34 + index * 0.07, warmMetal);
    }
    addRing(nozzleModule, 0.43, 0.018, -0.54, darkSteel);
    addRing(nozzleModule, 0.61, 0.018, -0.92, darkSteel);
    addRing(nozzleModule, 0.75, 0.018, -1.22, darkSteel);
    addRing(nozzleModule, 0.77, 0.012, -1.43, warmMetal);
    addRing(nozzleModule, 0.72, 0.009, -1.38, heatTint);
    addRadialFastenerRow(nozzleModule, 0.806, -1.52, 20, 0.018);
    for (let index = 0; index < 16; index += 1) {
      const angle = (index / 16) * Math.PI * 2;
      addPipe(nozzleModule, [
        [Math.cos(angle) * 0.3, -0.16, Math.sin(angle) * 0.3],
        [Math.cos(angle) * 0.39, -0.42, Math.sin(angle) * 0.39],
        [Math.cos(angle) * 0.55, -0.77, Math.sin(angle) * 0.55],
        [Math.cos(angle) * 0.7, -1.12, Math.sin(angle) * 0.7],
        [Math.cos(angle) * 0.77, -1.39, Math.sin(angle) * 0.77],
      ], index % 4 === 0 ? warmMetal : inconel, 0.012);
    }

    const support = new THREE.Group();
    support.position.y = chamberBottom - 0.045;
    assembly.add(support);
    addRing(support, 0.56, 0.075, 0, darkSteel);
    addRing(support, 0.62, 0.04, -0.13, lightSteel);
    for (let index = 0; index < 4; index += 1) {
      const angle = (index / 4) * Math.PI * 2 + Math.PI / 4;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.3, 0.16), darkSteel);
      foot.position.set(Math.cos(angle) * 0.55, -0.14, Math.sin(angle) * 0.55);
      foot.rotation.y = -angle;
      support.add(foot);
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.36, 0.09), titanium);
      brace.position.set(Math.cos(angle) * 0.62, -0.13, Math.sin(angle) * 0.62);
      brace.rotation.z = Math.cos(angle) * -0.28;
      brace.rotation.x = Math.sin(angle) * 0.28;
      support.add(brace);
      const footPad = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.055, 0.23), darkSteel);
      footPad.position.set(Math.cos(angle) * 0.58, -0.31, Math.sin(angle) * 0.58);
      footPad.rotation.y = -angle;
      support.add(footPad);
      addRadialFastener(support, 0.68, angle, -0.31, 0.022);
      addRadialFastener(support, 0.5, angle + Math.PI / 8, 0.02, 0.019);
    }
    addRing(support, 0.59, 0.026, -0.24, warmMetal);
    for (let index = 0; index < 8; index += 1) {
      const angle = (index / 8) * Math.PI * 2;
      addPipe(support, [
        [Math.cos(angle) * 0.48, 0.05, Math.sin(angle) * 0.48],
        [Math.cos(angle) * 0.59, -0.06, Math.sin(angle) * 0.59],
        [Math.cos(angle) * 0.68, -0.26, Math.sin(angle) * 0.68],
      ], index % 2 ? darkSteel : lightSteel, 0.018);
    }

    const serviceLines = new THREE.Group();
    assembly.add(serviceLines);
    for (const side of [-1, 1]) {
      addPipe(serviceLines, [
        [side * 0.46, chamberTop + 0.08, 0.19],
        [side * 0.62, chamberTop - 0.14, 0.28],
        [side * 0.69, chamberCenter + 0.05, 0.32],
        [side * 0.58, chamberBottom - 0.18, 0.27],
        [side * 0.43, chamberBottom - 0.2, 0.18],
      ], warmMetal, 0.038);
      addPipe(serviceLines, [
        [side * 0.45, chamberTop + 0.14, -0.2],
        [side * 0.58, chamberCenter, -0.3],
        [side * 0.48, chamberBottom - 0.13, -0.25],
      ], darkSteel, 0.055);
      addPipe(serviceLines, [
        [side * 0.42, chamberTop + 0.12, 0.25],
        [side * 0.55, chamberTop - 0.02, 0.38],
        [side * 0.57, chamberCenter + 0.22, 0.39],
        [side * 0.48, chamberCenter - 0.12, 0.37],
        [side * 0.52, chamberBottom - 0.18, 0.34],
      ], lightSteel, 0.018);
      addPipe(serviceLines, [
        [side * 0.5, chamberTop + 0.03, -0.28],
        [side * 0.64, chamberTop - 0.19, -0.35],
        [side * 0.62, chamberCenter + 0.12, -0.37],
        [side * 0.46, chamberCenter - 0.08, -0.34],
        [side * 0.44, chamberBottom - 0.12, -0.29],
      ], warmMetal, 0.022);
      for (const clampY of [chamberTop - 0.12, chamberCenter, chamberBottom + 0.1]) {
        const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.11), lightSteel);
        clamp.position.set(side * 0.55, clampY, 0.35);
        clamp.rotation.z = side * -0.08;
        serviceLines.add(clamp);
        addRadialFastener(serviceLines, 0.62, side > 0 ? 0.57 : Math.PI - 0.57, clampY, 0.015);
      }
      const valveBlock = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.15), darkSteel);
      valveBlock.position.set(side * 0.56, chamberCenter + 0.32, 0.36);
      valveBlock.rotation.z = side * 0.16;
      serviceLines.add(valveBlock);
      for (let pin = -1; pin <= 1; pin += 1) {
        const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.035, 10), warmMetal);
        socket.rotation.x = Math.PI / 2;
        socket.position.set(side * 0.56 + pin * 0.055, chamberCenter + 0.32, 0.445);
        serviceLines.add(socket);
      }
    }

    assembly.traverse(object => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    setShellOpacity(view.cutaway ? 0.34 : 1);
  }

  function reparentKeepingWorldTransform(object, target) {
    object.updateWorldMatrix(true, false);
    const worldMatrix = object.matrixWorld.clone();
    target.add(object);
    target.updateWorldMatrix(true, false);
    const localMatrix = target.matrixWorld.clone().invert().multiply(worldMatrix);
    localMatrix.decompose(object.position, object.quaternion, object.scale);
    object.updateMatrix();
  }

  function configureImportedModel(sourceScene) {
    importedRoot = new THREE.Group();
    importedRoot.name = "RocketBench | Blender engine asset";
    importedRoot.add(sourceScene);
    scene.add(importedRoot);
    importedRoot.updateMatrixWorld(true);

    const makePart = (name, y = 0) => {
      const group = new THREE.Group();
      group.name = `WEB PART | ${name}`;
      group.position.y = y;
      importedRoot.add(group);
      return group;
    };
    importedParts = {
      chamber: makePart("Chamber", 0.52),
      nozzle: makePart("Nozzle"),
      injector: makePart("Injector"),
      fuelPump: makePart("Fuel turbopump"),
      oxidizerPump: makePart("Oxidizer turbopump"),
      fuelPreburner: makePart("Fuel-rich preburner"),
      oxygenPreburner: makePart("Oxygen-rich preburner"),
    };

    const meshes = [];
    sourceScene.traverse(object => {
      if (object.isMesh) meshes.push(object);
    });

    for (const object of meshes) {
      const name = object.name || "";
      let target = null;
      if (name.includes("CHAMBER |")) target = importedParts.chamber;
      else if (name.includes("NOZZLE |")) target = importedParts.nozzle;
      else if (name.includes("INJECTOR |")) target = importedParts.injector;
      else if (name.includes("TURBOPUMP | FUEL")) target = importedParts.fuelPump;
      else if (name.includes("TURBOPUMP | OXIDIZER")) target = importedParts.oxidizerPump;
      else if (name.includes("PREBURNER | FUEL-RICH")) target = importedParts.fuelPreburner;
      else if (name.includes("PREBURNER | OXYGEN-RICH")) target = importedParts.oxygenPreburner;

      if (target) reparentKeepingWorldTransform(object, target);

      object.castShadow = false;
      object.receiveShadow = false;

      if (name.includes("Inconel pressure jacket") ||
          name.includes("Segmented Inconel bell jacket")) {
        const sourceMaterials = Array.isArray(object.material)
          ? object.material
          : [object.material];
        const clones = sourceMaterials.map(material => material.clone());
        object.material = Array.isArray(object.material) ? clones : clones[0];
        importedShellMaterials.push(clones.map(material => ({
          material,
          transparent: material.transparent,
          opacity: material.opacity,
          depthWrite: material.depthWrite,
          side: material.side,
        })));
      }
    }

    applyImportedModelView();
    importedModelLoaded = true;
    assembly.visible = false;
  }

  function applyImportedModelView() {
    if (!importedParts) return;
    importedParts.chamber.scale.set(1, chamberLevels[view.chamber], 1);
    importedParts.chamber.position.y = 0.52;
    importedParts.nozzle.scale.set(nozzleLevels[view.nozzle], 1, nozzleLevels[view.nozzle]);
    importedParts.nozzle.position.y = view.exploded ? -0.28 : 0;
    importedParts.injector.position.y = view.exploded ? 0.20 : 0;
    importedParts.fuelPump.position.x = view.exploded ? -0.16 : 0;
    importedParts.oxidizerPump.position.x = view.exploded ? 0.16 : 0;
    importedParts.fuelPreburner.position.x = view.exploded ? -0.12 : 0;
    importedParts.oxygenPreburner.position.x = view.exploded ? 0.12 : 0;

    for (const materialGroup of importedShellMaterials) {
      for (const entry of materialGroup) {
        const material = entry.material;
        material.transparent = view.cutaway ? true : entry.transparent;
        material.opacity = view.cutaway ? 0.42 : entry.opacity;
        material.depthWrite = view.cutaway ? false : entry.depthWrite;
        material.side = view.cutaway ? THREE.DoubleSide : entry.side;
        material.needsUpdate = true;
      }
    }
  }

  function loadBlenderModel() {
    stateLabel.textContent = "Loading detailed Blender model…";
    const loader = new GLTFLoader();
    loader.load(
      "/static/assets/rocketbench-engine.glb",
      gltf => {
        try {
          configureImportedModel(gltf.scene);
          refreshControls();
          stateLabel.textContent = "Blender model · ready";
          fallback.hidden = true;
          render();
        } catch (error) {
          console.error("Could not prepare the Blender engine model:", error);
          stateLabel.textContent = "Using built-in concept";
          fallback.textContent = "The detailed model could not be prepared; the built-in 3D concept is still available.";
          fallback.hidden = false;
        }
      },
      undefined,
      error => {
        console.error("Could not load the Blender engine model:", error);
        stateLabel.textContent = "Using built-in concept";
        fallback.textContent = "The detailed model could not be loaded; the built-in 3D concept is still available.";
        fallback.hidden = false;
      }
    );
  }

  function render() {
    if (!renderer) return;
    renderer.render(scene, camera);
  }

  function refreshMetrics() {
    // Placeholder UI indices only: these simple relationships are not physical engine predictions.
    const chamber = chamberLevels[view.chamber];
    const nozzle = nozzleLevels[view.nozzle];
    const metrics = [
      { key: "mass", value: 100 * (1 + 0.2 * (chamber - 1) + 0.25 * (nozzle - 1)), baseline: 100, digits: 1 },
      { key: "thrust", value: 100 * (1 + 0.35 * (chamber - 1) + 0.65 * (nozzle - 1)), baseline: 100, digits: 1 },
      { key: "isp", value: 100 * (1 + 0.1 * (chamber - 1) + 0.15 * (nozzle - 1)), baseline: 100, digits: 1 },
      { key: "ratio", value: 3.1 * chamber / nozzle, baseline: 3.1, digits: 2 },
    ];

    for (const metric of metrics) {
      const container = document.querySelector(`[data-metric="${metric.key}"]`);
      const delta = ((metric.value / metric.baseline) - 1) * 100;
      container.querySelector(".metric-value").textContent = metric.value.toFixed(metric.digits);
      const deltaLabel = container.querySelector(".metric-delta");
      if (Math.abs(delta) < 0.05) {
        deltaLabel.textContent = "Standard";
        deltaLabel.dataset.trend = "flat";
      } else {
        deltaLabel.textContent = `${delta > 0 ? "+" : "−"}${Math.abs(delta).toFixed(1)}% vs. standard`;
        deltaLabel.dataset.trend = delta > 0 ? "up" : "down";
      }
    }
  }

  function refreshControls() {
    const chamberValue = document.querySelector("#chamber-value");
    chamberValue.textContent = view.chamber === 1 ? "Standard" : `${chamberLevels[view.chamber].toFixed(2)}×`;
    chamberValue.classList.toggle("is-modified", view.chamber !== 1);
    const nozzleValue = document.querySelector("#nozzle-value");
    nozzleValue.textContent = view.nozzle === 1 ? "Standard" : `${nozzleLevels[view.nozzle].toFixed(2)}×`;
    nozzleValue.classList.toggle("is-modified", view.nozzle !== 1);
    document.querySelector("#chamber-shorter").disabled = view.chamber === 0;
    document.querySelector("#chamber-longer").disabled = view.chamber === chamberLevels.length - 1;
    document.querySelector("#nozzle-narrower").disabled = view.nozzle === 0;
    document.querySelector("#nozzle-wider").disabled = view.nozzle === nozzleLevels.length - 1;
    document.querySelector("#exploded-toggle").setAttribute("aria-pressed", String(view.exploded));
    document.querySelector("#cutaway-toggle").setAttribute("aria-pressed", String(view.cutaway));
    document.querySelector("#exploded-toggle .toggle-indicator").textContent = view.exploded ? "●" : "○";
    document.querySelector("#cutaway-toggle .toggle-indicator").textContent = view.cutaway ? "●" : "○";
    refreshMetrics();
    stateLabel.textContent = importedModelLoaded
      ? "Blender model · ready"
      : "Ready · manual controls";
    fallback.hidden = true;
  }

  function updateModel() {
    if (importedModelLoaded) applyImportedModelView();
    else buildAssembly();
    refreshControls();
    render();
  }

  document.querySelector("#chamber-shorter").addEventListener("click", () => {
    view.chamber = Math.max(0, view.chamber - 1);
    updateModel();
  });
  document.querySelector("#chamber-longer").addEventListener("click", () => {
    view.chamber = Math.min(chamberLevels.length - 1, view.chamber + 1);
    updateModel();
  });
  document.querySelector("#nozzle-narrower").addEventListener("click", () => {
    view.nozzle = Math.max(0, view.nozzle - 1);
    updateModel();
  });
  document.querySelector("#nozzle-wider").addEventListener("click", () => {
    view.nozzle = Math.min(nozzleLevels.length - 1, view.nozzle + 1);
    updateModel();
  });
  document.querySelector("#exploded-toggle").addEventListener("click", event => {
    view.exploded = !view.exploded;
    event.currentTarget.setAttribute("aria-pressed", String(view.exploded));
    updateModel();
  });
  document.querySelector("#cutaway-toggle").addEventListener("click", event => {
    view.cutaway = !view.cutaway;
    event.currentTarget.setAttribute("aria-pressed", String(view.cutaway));
    updateModel();
  });
  document.querySelector("#parts-reset").addEventListener("click", () => {
    view.chamber = 1;
    view.nozzle = 1;
    view.exploded = false;
    view.cutaway = false;
    updateModel();
  });

  const resizeObserver = new ResizeObserver(() => {
    const { width, height } = stage.getBoundingClientRect();
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
  });
  resizeObserver.observe(stage);
  buildAssembly();
  refreshControls();
  render();
  loadBlenderModel();
}

