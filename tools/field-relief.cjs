// Bake a small north-up hypsometric map from the actual game terrain.
// No elevation queries or readbacks are needed per frame. Paths, heading,
// surveys and waypoints stay live and are never baked into this image.
const fs = require('node:fs');
const zlib = require('node:zlib');
const harness = require('../tests/expedition-harness.cjs')();
const world = harness.run('ExoWorld');
const width = 1000, height = Math.round(width * world.height / world.width);
const step = world.width / width, stride = width + 2;
const heights = new Float32Array(stride * (height + 2));
const land = new Float32Array(heights.length);
const clamp = x => Math.max(0, Math.min(1, x));
for (let y = 0; y < height + 2; y++) {
  for (let x = 0; x < stride; x++) {
    const u = (x - .5) * step, v = (y - .5) * step;
    heights[y * stride + x] = world.elevation(u, v);
    const b = world.biome(u, v);
    land[y * stride + x] = clamp(b.grass * .68 + b.woods * .4 + b.patch * .34);
  }
}
const pixels = Buffer.alloc((1 + width * 3) * height);
const palette = [[48,117,125],[72,147,132],[114,171,127],[172,192,133],[184,172,124],[132,150,130],[95,128,137],[69,97,113],[57,81,108],[128,155,166],[200,217,216]];
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const i = (y+1)*stride + x+1, h = heights[i];
    const light = (heights[i+1] - heights[i-1] + heights[i+stride] - heights[i-stride]) / (step * 4);
    const shade = Math.max(-.32, Math.min(.25, light * .48));
    const band = Math.floor(h / 56);
    const level = Math.max(0, Math.min(palette.length - 1, Math.floor(3.8 - land[i] * 2.9 + h / 70)));
    const contour = (Math.floor(heights[i-1]/56) !== band || Math.floor(heights[i-stride]/56) !== band);
    const grain = Math.sin(x*7.2+y*4.7)*2;
    for(let c=0;c<3;c++){
      const k=y*(1+width*3)+1+x*3+c;
      pixels[k] = Math.min(255,Math.round(palette[level][c] * (1 + shade) + (contour ? 14 : 0) + grain));
    }
  }
}
function uint(n) { const b=Buffer.alloc(4); b.writeUInt32BE(n); return b; }
function chunk(tag,data) {
  const body = Buffer.concat([Buffer.from(tag),data]);
  return Buffer.concat([uint(data.length),body,uint(zlib.crc32(body))]);
}
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),
  chunk('IHDR', Buffer.concat([uint(width),uint(height),Buffer.from([8,2,0,0,0])])),
  chunk('IDAT',zlib.deflateSync(pixels,{level:9})),chunk('IEND',Buffer.alloc(0))]);
fs.writeFileSync('dist/assets/ui/field-relief.png',png);
console.log(width,height,png.length);
