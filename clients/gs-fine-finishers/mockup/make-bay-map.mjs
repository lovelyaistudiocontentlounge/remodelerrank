import fs from 'fs';
import { geoMercator, geoPath, geoCircle } from 'd3-geo';
import { feature } from 'topojson-client';
const topo = JSON.parse(fs.readFileSync('node_modules/us-atlas/counties-10m.json'));
const all = feature(topo, topo.objects.counties).features.filter(f => f.id.startsWith('06'));
const TIER = {
  '06001': 1, '06013': 1,                 // Alameda, Contra Costa: Tri-Valley and East Bay
  '06085': 2, '06081': 2, '06075': 2,     // Santa Clara, San Mateo, San Francisco
  '06041': 3, '06097': 3, '06055': 3, '06095': 3, '06087': 3, '06077': 3, // by arrangement
};
const NAME = {'06001':'Alameda','06013':'Contra Costa','06085':'Santa Clara','06081':'San Mateo','06075':'San Francisco','06041':'Marin','06097':'Sonoma','06055':'Napa','06095':'Solano','06087':'Santa Cruz','06077':'San Joaquin'};
const W = 1000, H = 820;
const fitTo = { type: 'FeatureCollection', features: all.filter(f => TIER[f.id]) };
const proj = geoMercator().fitExtent([[30, 30], [W - 30, H - 30]], fitTo);
const path = geoPath(proj);
const r = n => Math.round(n * 10) / 10;
const clean = d => d ? d.replace(/(\d+\.\d+)/g, m => r(+m)) : '';
// keep counties whose centroid falls near the frame (context land)
const ctx = all.filter(f => { const [x, y] = path.centroid(f); return x > -400 && x < W + 400 && y > -400 && y < H + 400; });
let s = `<svg class="bay-map" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="bm-t bm-d" xmlns="http://www.w3.org/2000/svg">
<title id="bm-t">GS Fine Finishers delivery map</title><desc id="bm-d">Shop in Pleasanton. Regular delivery across Alameda and Contra Costa counties, the South Bay, San Mateo and San Francisco, with the North Bay, Santa Cruz and San Joaquin by arrangement.</desc>
<defs><radialGradient id="bm-glow"><stop offset="0" stop-color="#D7B39A" stop-opacity=".55"/><stop offset="1" stop-color="#D7B39A" stop-opacity="0"/></radialGradient>
<filter id="bm-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"/></filter></defs>
<g class="bm-zoom">
<g class="bm-ctx">${ctx.filter(f => !TIER[f.id]).map(f => `<path d="${clean(path(f))}"/>`).join('')}</g>
<g class="bm-glow" filter="url(#bm-soft)">${ctx.filter(f => TIER[f.id] === 1).map(f => `<path d="${clean(path(f))}"/>`).join('')}</g>
<g class="bm-counties">${ctx.filter(f => TIER[f.id]).map(f => `<path class="t${TIER[f.id]}" data-tier="${TIER[f.id]}" data-name="${NAME[f.id]} County" d="${clean(path(f))}"/>`).join('')}</g>
`;
const shop = [-121.8747, 37.6624];
const ring = mi => clean(path(geoCircle().center(shop).radius(mi / 69)()));
s += `<g class="bm-rings"><path class="ring r1" d="${ring(25)}"/><path class="ring r2" d="${ring(50)}"/></g>\n`;
const [rx25] = proj([shop[0] + 0, shop[1] + 25 / 69]);
const lab = (mi) => { const [x, y] = proj([shop[0], shop[1] + mi / 69]); return `<text class="bm-ring-l" x="${r(x)}" y="${r(y - 6)}">${mi} MI</text>`; };
s += lab(25) + lab(50) + '\n';
const cities = [
  ['Dublin', -121.9358, 37.7022, 'l'], ['Livermore', -121.768, 37.6819, 'r'], ['San Ramon', -121.978, 37.7799, 'l'],
  ['Danville', -121.9999, 37.8216, 'l'], ['Walnut Creek', -122.0652, 37.9101, 'l'], ['Oakland', -122.2712, 37.8044, 'l'],
  ['Fremont', -121.9886, 37.5485, 'l'], ['San Jose', -121.8863, 37.3382, 'r'], ['Palo Alto', -122.143, 37.4419, 'l'],
  ['Los Gatos', -121.9624, 37.2358, 'l'], ['San Francisco', -122.4194, 37.7749, 'l'], ['Castro Valley', -122.0864, 37.6941, 'l'],
];
s += '<g class="bm-cities">' + cities.map(([n, lo, la, side]) => { const [x, y] = proj([lo, la]); return `<g class="city" transform="translate(${r(x)} ${r(y)})"><circle r="3.5"/><text x="${side === 'r' ? 8 : -8}" y="4" text-anchor="${side === 'r' ? 'start' : 'end'}">${n}</text></g>`; }).join('') + '</g>\n';
const [sx, sy] = proj(shop);
s += `<g class="bm-shop" transform="translate(${r(sx)} ${r(sy)})"><circle class="halo" r="34" fill="url(#bm-glow)"/><circle class="pulse" r="9"/><circle class="dot" r="7"/><text x="14" y="-12">GS shop, Pleasanton</text></g>
<!-- Showroom pins: add once Andy names them. <g class="bm-room" transform="translate(x y)"><rect .../><text>Showroom name</text></g> -->
</g></svg>`;
fs.writeFileSync('bay-map.svg', s);
console.log('bytes', s.length);
