const express = require('express');
const path = require('path');
const app = express();
const PORT = 3000;

app.use(express.static(path.join(__dirname, 'public')));
app.use(express.json());

const tiles = [
  {
    id: 'marble-white',
    name: '白色大理石',
    defaultSize: { width: 600, height: 600 },
    textureUrl: '/textures/marble-white.svg',
    textureSize: { width: 600, height: 600 },
    color: '#F5F5F5'
  },
  {
    id: 'marble-gray',
    name: '灰色大理石',
    defaultSize: { width: 600, height: 600 },
    textureUrl: '/textures/marble-gray.svg',
    textureSize: { width: 600, height: 600 },
    color: '#9E9E9E'
  },
  {
    id: 'wood-light',
    name: '浅色木纹',
    defaultSize: { width: 200, height: 1200 },
    textureUrl: '/textures/wood-light.svg',
    textureSize: { width: 200, height: 1200 },
    color: '#D2B48C'
  },
  {
    id: 'wood-dark',
    name: '深色木纹',
    defaultSize: { width: 200, height: 1200 },
    textureUrl: '/textures/wood-dark.svg',
    textureSize: { width: 200, height: 1200 },
    color: '#8B4513'
  },
  {
    id: 'ceramic-blue',
    name: '蓝色瓷砖',
    defaultSize: { width: 400, height: 400 },
    textureUrl: '/textures/ceramic-blue.svg',
    textureSize: { width: 400, height: 400 },
    color: '#4A90A4'
  },
  {
    id: 'mosaic',
    name: '马赛克砖',
    defaultSize: { width: 300, height: 300 },
    textureUrl: '/textures/mosaic.svg',
    textureSize: { width: 300, height: 300 },
    color: '#C4A35A'
  }
];

app.get('/api/tiles', (req, res) => {
  res.json(tiles);
});

app.get('/api/tiles/:id', (req, res) => {
  const tile = tiles.find(t => t.id === req.params.id);
  if (tile) {
    res.json(tile);
  } else {
    res.status(404).json({ error: 'Tile not found' });
  }
});

app.listen(PORT, () => {
  console.log(`地面铺砖模拟器服务器运行在 http://localhost:${PORT}`);
});
