import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const ROOM_WIDTH = 6000;
const ROOM_DEPTH = 4000;
const WALL_HEIGHT = 2500;

let scene, camera, renderer, controls;
let floorMesh, floorTexture;
let currentTile = null;
let currentTileSize = { width: 600, height: 600 };
let textureCache = {};
let gapCanvas = null;
let gapCtx = null;
let gapColor = '#888888';
let gapWidth = 5;

async function init() {
  initScene();
  initLights();
  initRoom();
  initControls();
  initEventListeners();

  const tiles = await fetchTiles();
  if (tiles && tiles.length > 0) {
    renderTileGrid(tiles);
    await applyTile(tiles[0]);
  }

  animate();
}

function initScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a1a2e);

  camera = new THREE.PerspectiveCamera(
    50,
    window.innerWidth / window.innerHeight,
    1,
    50000
  );
  camera.position.set(4000, 3500, 5000);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;

  document.getElementById('canvas-container').appendChild(renderer.domElement);
}

function initLights() {
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
  scene.add(ambientLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
  dirLight.position.set(3000, 5000, 3000);
  dirLight.castShadow = true;
  dirLight.shadow.mapSize.width = 4096;
  dirLight.shadow.mapSize.height = 4096;
  dirLight.shadow.camera.near = 500;
  dirLight.shadow.camera.far = 20000;
  dirLight.shadow.camera.left = -5000;
  dirLight.shadow.camera.right = 5000;
  dirLight.shadow.camera.top = 5000;
  dirLight.shadow.camera.bottom = -5000;
  scene.add(dirLight);

  const fillLight = new THREE.DirectionalLight(0x8899ff, 0.3);
  fillLight.position.set(-2000, 3000, -2000);
  scene.add(fillLight);
}

function initRoom() {
  const floorGeo = new THREE.PlaneGeometry(ROOM_WIDTH, ROOM_DEPTH);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x444444,
    roughness: 0.8,
    metalness: 0.1
  });
  floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xf0ebe3,
    roughness: 0.9,
    metalness: 0.0
  });

  const backWall = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM_WIDTH, WALL_HEIGHT),
    wallMat
  );
  backWall.position.set(0, WALL_HEIGHT / 2, -ROOM_DEPTH / 2);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const leftWall = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM_DEPTH, WALL_HEIGHT),
    wallMat
  );
  leftWall.rotation.y = Math.PI / 2;
  leftWall.position.set(-ROOM_WIDTH / 2, WALL_HEIGHT / 2, 0);
  leftWall.receiveShadow = true;
  scene.add(leftWall);

  const rightWall = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM_DEPTH, WALL_HEIGHT),
    wallMat
  );
  rightWall.rotation.y = -Math.PI / 2;
  rightWall.position.set(ROOM_WIDTH / 2, WALL_HEIGHT / 2, 0);
  rightWall.receiveShadow = true;
  scene.add(rightWall);

  const baseboardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.5
  });
  const baseboardHeight = 100;

  const backBaseboard = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM_WIDTH, baseboardHeight),
    baseboardMat
  );
  backBaseboard.position.set(0, baseboardHeight / 2, -ROOM_DEPTH / 2 + 1);
  scene.add(backBaseboard);

  const leftBaseboard = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM_DEPTH, baseboardHeight),
    baseboardMat
  );
  leftBaseboard.rotation.y = Math.PI / 2;
  leftBaseboard.position.set(-ROOM_WIDTH / 2 + 1, baseboardHeight / 2, 0);
  scene.add(leftBaseboard);

  const rightBaseboard = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM_DEPTH, baseboardHeight),
    baseboardMat
  );
  rightBaseboard.rotation.y = -Math.PI / 2;
  rightBaseboard.position.set(ROOM_WIDTH / 2 - 1, baseboardHeight / 2, 0);
  scene.add(rightBaseboard);

  addFurniture();
}

function addFurniture() {
  const sofaMat = new THREE.MeshStandardMaterial({
    color: 0x5a6e7f,
    roughness: 0.8
  });

  const sofaGroup = new THREE.Group();

  const sofaBase = new THREE.Mesh(
    new THREE.BoxGeometry(2000, 400, 800),
    sofaMat
  );
  sofaBase.position.y = 200;
  sofaBase.castShadow = true;
  sofaBase.receiveShadow = true;
  sofaGroup.add(sofaBase);

  const sofaBack = new THREE.Mesh(
    new THREE.BoxGeometry(2000, 500, 150),
    sofaMat
  );
  sofaBack.position.set(0, 450, -320);
  sofaBack.castShadow = true;
  sofaGroup.add(sofaBack);

  const cushionMat = new THREE.MeshStandardMaterial({
    color: 0x6b8299,
    roughness: 0.7
  });
  for (let i = 0; i < 3; i++) {
    const cushion = new THREE.Mesh(
      new THREE.BoxGeometry(550, 120, 550),
      cushionMat
    );
    cushion.position.set(-600 + i * 600, 460, 50);
    cushion.castShadow = true;
    sofaGroup.add(cushion);
  }

  sofaGroup.position.set(0, 0, -1200);
  scene.add(sofaGroup);

  const tableMat = new THREE.MeshStandardMaterial({
    color: 0x8b6914,
    roughness: 0.4,
    metalness: 0.2
  });

  const tableGroup = new THREE.Group();

  const tableTop = new THREE.Mesh(
    new THREE.BoxGeometry(1200, 50, 600),
    tableMat
  );
  tableTop.position.y = 450;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  tableGroup.add(tableTop);

  const legMat = new THREE.MeshStandardMaterial({
    color: 0x2c2c2c,
    roughness: 0.3,
    metalness: 0.7
  });
  const legPositions = [
    [-550, 225, 250], [550, 225, 250],
    [-550, 225, -250], [550, 225, -250]
  ];
  legPositions.forEach(pos => {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(25, 25, 450, 8),
      legMat
    );
    leg.position.set(pos[0], pos[1], pos[2]);
    leg.castShadow = true;
    tableGroup.add(leg);
  });

  tableGroup.position.set(0, 0, 200);
  scene.add(tableGroup);

  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xffeedd,
    emissive: 0xffeedd,
    emissiveIntensity: 0.3
  });

  const lampGroup = new THREE.Group();
  const lampBase = new THREE.Mesh(
    new THREE.CylinderGeometry(150, 150, 30, 16),
    new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.5 })
  );
  lampBase.position.y = 15;
  lampBase.castShadow = true;
  lampGroup.add(lampBase);

  const lampPole = new THREE.Mesh(
    new THREE.CylinderGeometry(15, 15, 1500, 8),
    new THREE.MeshStandardMaterial({ color: 0x444444, roughness: 0.4, metalness: 0.6 })
  );
  lampPole.position.y = 765;
  lampPole.castShadow = true;
  lampGroup.add(lampPole);

  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(200, 150, 350, 16, 1, true),
    lampMat
  );
  lampShade.position.y = 1600;
  lampGroup.add(lampShade);

  lampGroup.position.set(-2200, 0, -1500);
  scene.add(lampGroup);
}

function initControls() {
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.maxPolarAngle = Math.PI / 2 - 0.05;
  controls.minDistance = 1000;
  controls.maxDistance = 15000;
  controls.target.set(0, 500, 0);
}

function initEventListeners() {
  window.addEventListener('resize', onWindowResize);

  document.getElementById('width-input').addEventListener('input', onSizeChange);
  document.getElementById('height-input').addEventListener('input', onSizeChange);

  document.getElementById('preset-buttons').addEventListener('click', (e) => {
    if (e.target.classList.contains('preset-btn')) {
      const w = parseInt(e.target.dataset.w);
      const h = parseInt(e.target.dataset.h);
      document.getElementById('width-input').value = w;
      document.getElementById('height-input').value = h;
      updatePresetButtons(w, h);
      updateTileSize(w, h);
    }
  });

  document.getElementById('gap-color').addEventListener('input', (e) => {
    gapColor = e.target.value;
    updateFloorTexture();
  });

  document.getElementById('gap-width').addEventListener('input', (e) => {
    gapWidth = parseInt(e.target.value);
    document.getElementById('gap-width-value').textContent = gapWidth;
    updateFloorTexture();
  });
}

function onWindowResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function onSizeChange(e) {
  const w = parseInt(document.getElementById('width-input').value) || 600;
  const h = parseInt(document.getElementById('height-input').value) || 600;
  updatePresetButtons(w, h);
  updateTileSize(w, h);
}

function updatePresetButtons(w, h) {
  const buttons = document.querySelectorAll('.preset-btn');
  buttons.forEach(btn => {
    const bw = parseInt(btn.dataset.w);
    const bh = parseInt(btn.dataset.h);
    btn.classList.toggle('active', bw === w && bh === h);
  });
}

function updateTileSize(w, h) {
  currentTileSize = { width: w, height: h };
  updateFloorTexture();
  updateInfoDisplay();
}

async function fetchTiles() {
  try {
    const response = await fetch('/api/tiles');
    return await response.json();
  } catch (error) {
    console.error('Failed to fetch tiles:', error);
    return [];
  }
}

function renderTileGrid(tiles) {
  const grid = document.getElementById('tile-grid');
  grid.innerHTML = '';

  tiles.forEach(tile => {
    const item = document.createElement('div');
    item.className = 'tile-item';
    item.dataset.tileId = tile.id;
    item.innerHTML = `
      <img src="${tile.textureUrl}" alt="${tile.name}">
      <span class="tile-name">${tile.name}</span>
    `;
    item.addEventListener('click', () => selectTile(tile));
    grid.appendChild(item);
  });
}

async function selectTile(tile) {
  document.querySelectorAll('.tile-item').forEach(item => {
    item.classList.toggle('active', item.dataset.tileId === tile.id);
  });

  currentTile = tile;
  currentTileSize = { ...tile.defaultSize };

  document.getElementById('width-input').value = tile.defaultSize.width;
  document.getElementById('height-input').value = tile.defaultSize.height;
  updatePresetButtons(tile.defaultSize.width, tile.defaultSize.height);

  await applyTile(tile);
  updateInfoDisplay();
}

async function applyTile(tile) {
  if (!textureCache[tile.textureUrl]) {
    textureCache[tile.textureUrl] = await loadTexture(tile.textureUrl);
  }
  floorTexture = textureCache[tile.textureUrl];
  initGapCanvas();
  updateFloorTexture();
}

function loadTexture(url) {
  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.load(
      url,
      (texture) => {
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 16;
        resolve(texture);
      },
      undefined,
      reject
    );
  });
}

function initGapCanvas() {
  if (!gapCanvas) {
    gapCanvas = document.createElement('canvas');
    gapCtx = gapCanvas.getContext('2d');
  }
}

function updateFloorTexture() {
  if (!floorTexture || !currentTile || !gapCanvas) return;

  const texW = currentTile.textureSize.width;
  const texH = currentTile.textureSize.height;
  const texAspect = texW / texH;

  const tileW = currentTileSize.width;
  const tileH = currentTileSize.height;
  const tileAspect = tileW / tileH;

  let repeatX, repeatY;

  if (tileAspect > texAspect) {
    repeatY = ROOM_DEPTH / tileH;
    repeatX = (ROOM_WIDTH / tileW) * (tileAspect / texAspect);
  } else {
    repeatX = ROOM_WIDTH / tileW;
    repeatY = (ROOM_DEPTH / tileH) * (texAspect / tileAspect);
  }

  const image = floorTexture.image;
  const baseW = image.naturalWidth || image.width || 512;
  const baseH = image.naturalHeight || image.height || 512;

  gapCanvas.width = baseW;
  gapCanvas.height = baseH;

  gapCtx.clearRect(0, 0, baseW, baseH);
  gapCtx.drawImage(image, 0, 0, baseW, baseH);

  if (gapWidth > 0) {
    const gapPixelsX = (gapWidth / tileW) * baseW;
    const gapPixelsY = (gapWidth / tileH) * baseH;

    gapCtx.strokeStyle = gapColor;
    gapCtx.lineWidth = Math.max(gapPixelsX, gapPixelsY);

    gapCtx.strokeRect(
      gapPixelsX / 2,
      gapPixelsY / 2,
      baseW - gapPixelsX,
      baseH - gapPixelsY
    );
  }

  const gapTexture = new THREE.CanvasTexture(gapCanvas);
  gapTexture.wrapS = THREE.RepeatWrapping;
  gapTexture.wrapT = THREE.RepeatWrapping;
  gapTexture.colorSpace = THREE.SRGBColorSpace;
  gapTexture.anisotropy = 16;
  gapTexture.repeat.set(repeatX, repeatY);
  gapTexture.needsUpdate = true;

  floorMesh.material.map = gapTexture;
  floorMesh.material.color.set(0xffffff);
  floorMesh.material.needsUpdate = true;
}

function updateInfoDisplay() {
  if (!currentTile) return;

  const tilesX = Math.ceil(ROOM_WIDTH / currentTileSize.width);
  const tilesY = Math.ceil(ROOM_DEPTH / currentTileSize.height);
  const totalTiles = tilesX * tilesY;

  document.getElementById('room-size').textContent = `${ROOM_WIDTH} × ${ROOM_DEPTH} mm`;
  document.getElementById('current-tile').textContent = currentTile.name;
  document.getElementById('current-size').textContent = `${currentTileSize.width} × ${currentTileSize.height} mm`;
  document.getElementById('tile-count').textContent = `约 ${totalTiles} 块`;
}

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

init();
