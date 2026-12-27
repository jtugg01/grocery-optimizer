const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc ^= buffer[i];
    for (let j = 0; j < 8; j += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])));
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function createPng(width, height, paint) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0;
    for (let x = 0; x < width; x += 1) {
      const [r, g, b, a] = paint(x, y, width, height);
      const offset = rowStart + 1 + x * 4;
      raw[offset] = r;
      raw[offset + 1] = g;
      raw[offset + 2] = b;
      raw[offset + 3] = a;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

function inRoundedRect(x, y, left, top, size, radius) {
  const right = left + size;
  const bottom = top + size;
  if (x < left || x >= right || y < top || y >= bottom) return false;
  const cx = x < left + radius ? left + radius : x >= right - radius ? right - radius - 1 : x;
  const cy = y < top + radius ? top + radius : y >= bottom - radius ? bottom - radius - 1 : y;
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= radius * radius || (x >= left + radius && x < right - radius) || (y >= top + radius && y < bottom - radius);
}

function paintIcon(x, y, width, height) {
  const bg = [10, 14, 39, 255];
  const cyan = [0, 212, 255, 255];
  const green = [0, 255, 136, 255];
  const inset = Math.round(width * 0.18);
  const size = width - inset * 2;
  if (!inRoundedRect(x, y, inset, inset, size, Math.round(width * 0.12))) {
    return bg;
  }

  const nx = (x - inset) / size;
  const ny = (y - inset) / size;
  const basket = ny > 0.38 && ny < 0.82 && nx > 0.18 && nx < 0.82;
  const handle = ny > 0.18 && ny < 0.42 && nx > 0.32 && nx < 0.68 && (nx < 0.4 || nx > 0.6 || ny < 0.26);
  if (handle) return cyan;
  if (basket) return ny > 0.7 ? green : cyan;
  return [16, 28, 48, 255];
}

const assetsDir = path.join(__dirname, '..', 'assets');
fs.mkdirSync(assetsDir, { recursive: true });

const files = {
  'icon.png': 1024,
  'adaptive-icon.png': 1024,
  'splash.png': 1284,
  'favicon.png': 48
};

Object.entries(files).forEach(([name, size]) => {
  fs.writeFileSync(path.join(assetsDir, name), createPng(size, size, paintIcon));
});
