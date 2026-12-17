// The same colour atlas serves the facade and its added joinery at both LODs.
const clay = lam(tex.terracotta, { normalMap: tex.terracottaN, normalScale: new T.Vector2(0.75, 0.75) }),
  sheet = lam(tex.concrete),
  granite = lam(tex.granite),
  dressed = lam(tex.block),
  brick = lam(tex.brick),
  pickets = lam(tex.oakWood),
  boardsWood = lam(tex.boardsWood),
  shingle = lam(tex.boardsWood),
  gravel = lam(tex.chippings),
  rockBed = lam(tex.bankRock);
plaster.normalMap = tex.plasterN;
plaster.normalScale.set(0.66, 0.66);
const pathIndex = new Index(13);
for (const r of roads)
  if (r.kind === 4 || r.kind === 5)
    for (let i = 1; i < r.path.length; i++) {
      const a = r.path[i - 1],
        b = r.path[i],
        h = r.w * 0.5 + 0.32;
      pathIndex.add({ a, b, h }, a, b, h);
    }
const plotIndex = new Index(20);
const plots = mappedPlots.map(([type, surface, arr]) => {
  const polygon = arr.map(([x, z]) => pt(x, z)),
    xs = polygon.map((p) => p.x),
    zs = polygon.map((p) => p.z);
  let from = pt(Math.min(...xs), Math.min(...zs)),
    to = pt(Math.max(...xs), Math.max(...zs));
  let data = { type, surface, polygon, from, to, owner: groupAt(mixpt(from, to, 0.5)) };
  plotIndex.add(data, from, to);
  return data;
});
function atPlot(p, t) {
  return plotIndex.at(p).some((o) => o.type === t && inside(p, o.polygon));
}
function inBrook(p, margin = 0.1) {
  return brookIndex.at(p).some((e) => dist(p, foot(p, e.a, e.b)) < e.w + margin);
}
function clearRoad(p, pad = 0.35) {
  return !roadIndex.at(p).some((e) => d2(p, foot(p, e.a, e.b)) < (e.rd.w * 0.5 + pad) ** 2);
}
const accessLines = new Index(11);
function isAccess(p, pad = 0.18) {
  return accessLines.at(p).some((e) => d2(p, foot(p, e.a, e.b)) < (e.w + pad) ** 2);
}
function prepareLots() {
  let saved = seed;
  for (let b of buildings) {
    seed = (Math.imul(Math.round(b.x * 100), 374761393) ^ Math.imul(Math.round(b.z * 100), 668265263)) >>> 0;
    b.style = styleHouse(b);
    if (!b.num || b.area < 42 || b.use === 'church' || b.num === '672') continue;
    const n = nearest(b, false),
      { q, d, e } = n,
      r = e.rd;
    if (d < r.w * 0.5 + 2 || d > 37 || r.bridge || r.kind === 0 || Math.abs(Y(b) - Y(q)) > d * 0.24) continue;
    let tx = (e.b.x - e.a.x) / e.d,
      tz = (e.b.z - e.a.z) / e.d;
    const sign = (b.z - q.z) * tx - (b.x - q.x) * tz > 0 ? 1 : -1;
    let d0 = r.w * 0.5 + (r.ref === 3420 ? 1.84 : 1.04) + rnd() * 0.47;
    let axis = (u, v = 0) => pt(q.x + tx * u - tz * (d0 + v) * sign, q.z + tz * u + tx * (d0 + v) * sign);
    const c = axis(0);
    if ([0.2, 0.55, 0.88].some((k) => inBrook(mixpt(q, b, k), 0.52))) continue;
    if (!inside(b, b.p) && b.area > 800) continue;
    if (
      [0.19, 0.47, 0.77].some((t) => {
        let u = onBuilding(mixpt(q, b, t), 0.11);
        return u && u !== b;
      })
    )
      continue;
    let access = { a: q, b, w: stores[b.num] != null ? 2.54 : 1.6 };
    accessLines.add(access, q, b, 3);
    b.lot = { axis, d0, q, tx, tz, sign, access, span: clamp(Math.sqrt(b.area) * 0.62, 4.7, 8.35) };
  }
  seed = saved;
}
prepareLots();
// A village-space control map, one texel per metre. Red stores contact shade,
// green is the driveway or hardstanding mask, blue identifies mown ground.
// Data is made locally once, independent of the order in which cells stream in.
function siteTexture() {
  const canvas = document.createElement('canvas'),
    W = 2304,
    H = 3328;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.translate(768, 2048);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  function outline(points) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].z);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].z);
  }
  function stroke(w, c) {
    ctx.lineWidth = w;
    ctx.strokeStyle = c;
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const { type, surface, polygon } of plots) {
    if (type === 'fence') continue;
    outline(polygon);
    ctx.fillStyle = type === 'parking' || surface === 'asphalt' ? '#00ff00' : '#0000ba';
    ctx.fill();
  }
  for (let b of buildings) {
    outline(b.p);
    ctx.closePath();
    stroke(8, '#0e0016');
    stroke(4.4, '#200016');
    stroke(2.15, '#39000a');
    stroke(0.96, '#500000');
    ctx.fillStyle = '#800000';
    ctx.fill();
    if (b.lot) {
      let l = b.lot;
      outline([l.q, b]);
      stroke(l.access.w * 2, '#00fa00');
      stroke(l.access.w * 2 + 0.72, '#001c00');
    }
  }
  for (let i = 0; i < trees.length; i += 2) {
    let x = trees[i],
      z = trees[i + 1];
    if (x < -765 || x > 1534 || z < -2046 || z > 1279) continue;
    ctx.beginPath();
    ctx.arc(x, z, 3.8, 0, TAU);
    ctx.fillStyle = '#100000';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, z, 2.4, 0, TAU);
    ctx.fillStyle = '#200000';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, z, 1.15, 0, TAU);
    ctx.fillStyle = '#390000';
    ctx.fill();
  }
  for (let r of roads)
    if (r.kind <= 3) {
      outline(r.path);
      stroke(r.w + 2.6, '#001127');
      stroke(r.w + 1.25, '#00280d');
    }
  let t = new T.CanvasTexture(canvas);
  t.colorSpace = T.NoColorSpace;
  return t;
}
const contactMap = siteTexture();
function finishSurface(mat, key, uniforms, code, extra = '') {
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (s) => {
    const declaration = ['varying vec3 sitePos;', 'uniform float darkness;', 'uniform float seconds;'];
    for (const [k, v] of Object.entries(uniforms)) {
      s.uniforms[k] = { value: v };
      declaration.push('uniform sampler2D ' + k + ';');
    }
    s.uniforms.darkness = nightU;
    s.uniforms.seconds = timeU;
    s.vertexShader =
      'varying vec3 sitePos;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n sitePos=position;');
    s.fragmentShader =
      declaration.join('\n') +
      '\n' +
      s.fragmentShader
        .replace('#include <map_fragment>', code)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + extra);
  };
}
finishSurface(
  land,
  'meadow-2.2',
  { field: tex.grass, roughGrass: tex.wild, paths: contactMap, pebble: tex.chippings, paver: tex.curb },
  `
 vec2 p=sitePos.xz;
 vec2 tc=vec2((p.x+4096.0)/10240.0,1.0-(p.y+4096.0)/10240.0);
 vec2 tile=(p+vec2(768.,2048.))/vec2(2304.,3328.);
 vec3 control=texture2D(paths,vec2(tile.x,1.-tile.y)).rgb;
 control*=1.-smoothstep(.497,.5,max(abs(tile.x-.5),abs(tile.y-.5)));
 vec3 air=texture2D(map,tc).rgb;
 float eye=length(cameraPosition-sitePos);
 vec3 micro=texture2D(field,p*.238).rgb;
 vec3 herb=texture2D(roughGrass,mat2(.077,.037,-.037,.077)*p).rgb;
 vec3 soil=texture2D(pebble,p*.66).rgb;
 float tuft=texture2D(field,p.yx*.038).r;
 float grit=clamp(herb.g*3.1+micro.g-.15,0.,1.);
 vec3 lawn=mix(vec3(.051,.092,.024),vec3(.195,.244,.065),grit);
 lawn*=vec3(.65+micro.r,.61+micro.g*1.82,.74+micro.b*2.7)*(.61+tuft*1.14)*(.8+min(.45,air.g*1.08));
 lawn=mix(lawn,lawn*vec3(.84,1.095,1.06),control.b);
 lawn*=.85+.36*herb.r;
 vec3 grassCol=mix(lawn,soil*vec3(.59,.71,.83),smoothstep(.275,.52,air.r+herb.r*.32)*.37);
 float edge=control.g+.14*(micro.g+herb.g-.34);
 grassCol=mix(grassCol,soil*vec3(.7,.82,1.),smoothstep(.06,.32,edge)*.87);
 vec3 drive=mix(texture2D(paver,p*.48).rgb*vec3(.89,1.,1.16),soil*.72,.21);
 grassCol=mix(grassCol,drive,smoothstep(.31,.67,edge));
 float k=smoothstep(60.,246.,eye);
 vec3 hills=air*vec3(.92,1.03,.82)+vec3(.015,.028,.007);
 hills*=.78+min(.52,texture2D(field,p*.013).r*.74);
 diffuseColor.rgb=mix(grassCol,hills,k)*(1.-min(.71,control.r*.88));
`,
);
finishSurface(
  plaster,
  'limewash-2.2',
  { stain: tex.concrete },
  `
 vec3 pTex=texture2D(map,vMapUv*1.35).rgb;
 float grain=texture2D(stain,vec2((sitePos.x+sitePos.z)*.35,sitePos.y*.086)).r;
 float weathering=clamp(1.0+1.65*(grain-.136),.73,1.17);
 float heightMask=(1.-smoothstep(.48,.97,vMapUv.y))*.27;
 diffuseColor.rgb*=mix(vec3(.92),pTex*vec3(3.28,3.54,4.14),.66)*weathering*(1.-heightMask);
`,
);
finishSurface(
  granite,
  'stacked-stone',
  { lichen: tex.moss },
  `
 vec3 s=texture2D(map,vMapUv).rgb;
 vec3 moss=texture2D(lichen,vec2(sitePos.x+sitePos.z,sitePos.y)*.19).rgb;
 diffuseColor.rgb*=mix(s*vec3(.83,.99,1.26),moss*vec3(.61,.8,.69),.38*(1.-smoothstep(.02,.7,fract(vMapUv.y))));
`,
);
finishSurface(
  dressed,
  'stone-footings',
  {},
  `
 vec3 s=texture2D(map,vMapUv).rgb;
 diffuseColor.rgb*=s*vec3(6.3,8.65,11.9)+vec3(.16);
`,
);
finishSurface(
  pickets,
  'timber-joinery',
  {},
  `
 vec3 s=texture2D(map,vMapUv).rgb;
 diffuseColor.rgb*=clamp(s*vec3(4.5,5.25,6.35)+.14,.2,1.35);
`,
);
finishSurface(
  sheet,
  'standing-seams',
  {},
  `
 float x=vMapUv.x*6.75;
 float fw=clamp(fwidth(x),.008,.48);
 float seam=1.-smoothstep(.008,.045+fw,abs(fract(x)-.5));
 float shine=1.-smoothstep(.006,.019+fw,abs(fract(x)-.555));
 float ridges=mix(1.,1.-.49*seam+.31*shine,1.-smoothstep(.19,.42,fw));
 diffuseColor.rgb*=(.73+texture2D(map,vMapUv).r*1.7)*ridges;
`,
  `
 vec3 dirV=normalize(vViewPosition);
 float spec=pow(max(0.,dot(normal,normalize(dirV+normalize(mat3(viewMatrix)*vec3(.48,.8,-.52))))),26.);
 totalEmissiveRadiance+=vec3(.19,.208,.22)*spec*(1.-darkness);
`,
);
finishSurface(
  shingle,
  'shingle',
  {},
  `
 float row=floor(vMapUv.y*10.);
 vec2 uv=vec2(vMapUv.x*16.+mod(row,2.)*.5,vMapUv.y*10.);
 float seam=smoothstep(0.,.115,fract(uv.x))*smoothstep(0.,.19,fract(uv.y));
 diffuseColor.rgb*=texture2D(map,vMapUv.yx).rgb*vec3(1.3,1.8,1.95)*(.48+.62*seam);
`,
);
finishSurface(
  asphalt,
  'bitumen-2.2',
  { fracture: tex.patch, sand: tex.chippings, macroNormals: tex.asphaltN },
  `
 vec2 p=sitePos.xz;
 vec3 macro=texture2D(map,mat2(.043,.027,-.027,.043)*p).rgb;
 vec3 fine=texture2D(map,p.yx*1.04).rgb;
 vec3 base=texture2D(map,p*.226).rgb;
 vec3 mixCol=(base*.52+macro*.31+fine*.17)*(.64+1.71*fine.r);
 vec2 warp=texture2D(map,p*.012).rg-.22;
 float c=texture2D(fracture,mat2(.071,.037,-.037,.071)*p+warp*.18).g;
 float rough=smoothstep(.183,.29,macro.r+.049*base.g);
 float repair=smoothstep(.243,.248,texture2D(map,p.yx*.021).r+.006*base.r);
 float edge=abs(vMapUv.x);
 float wear=abs(abs(edge-.51)-.23);
 float low=.932+.094*smoothstep(.044,.144,wear);
 mixCol*=low*mix(.86,1.02,repair)*mix(1.,clamp(.17+5.25*c,.42,1.14),.57*rough);
 float dust=smoothstep(.81,1.065,edge+(fine.r-.25)*.46+macro.r*.12);
 vec3 gravel=texture2D(sand,p*.88).rgb*vec3(.58,.73,.96);
 diffuseColor.rgb*=mix(mixCol,gravel,dust*.82)*vec3(1.045,1.05,1.085);
`,
  `
 vec3 cr=texture2D(macroNormals,p*.485).xyz*2.-1.;
 vec3 slope=normalize(normal+mat3(viewMatrix)*vec3(cr.x,.0,cr.y)*.32);
 vec3 V=normalize(vViewPosition);
 vec3 L=normalize(mat3(viewMatrix)*vec3(.48,.8,-.52));
 float gloss=pow(max(0.,dot(slope,normalize(L+V))),28.);
 float rim=pow(1.-clamp(dot(slope,V),0.,1.),4.);
 totalEmissiveRadiance+=vec3(.72,.86,1.)*(gloss*.028+rim*.021)*(1.-darkness)*(.68+.32*rough);
`,
);
finishSurface(
  win,
  'glazing-2.2',
  { reflection: tex.sky },
  `
 vec2 tile=vMapUv*vec2(4.,2.);
 vec2 paneUV=fract(tile);
 vec2 dims=abs(paneUV-.5);
 vec3 colour=texture2D(map,vMapUv).rgb;
 float mask=(1.-smoothstep(.409,.435,max(dims.x,dims.y)))*(1.-smoothstep(.115,.30,colour.g));
 float room=clamp((vColor.r-.83)/.17,0.,1.);
 float lit=step(.48,room)*(.21+.74*room);
 mask*=1.-step(2.,tile.x)*(1.-step(1.,tile.y));
 diffuseColor.rgb*=colour*(1.-mask*.42);
`,
  `
 vec3 W=normalize(cameraPosition-sitePos);
 vec3 N=normalize(inverseTransformDirection(normal,viewMatrix));
 vec3 R=reflect(-W,N);
 vec2 skyUv=vec2(atan(R.z,R.x)*.15915494+.5,asin(clamp(R.y,-1.,1.))*.31830989+.5);
 vec3 refl=texture2D(reflection,skyUv).rgb;
 float fresnel=.073+.41*pow(1.-clamp(dot(W,N),0.,1.),3.);
 float trees=texture2D(reflection,vec2(skyUv.x*4.,.56)).g;
 refl=mix(vec3(.061,.084,.055)*(.65+trees),refl,smoothstep(-.02,.148,R.y-.157*trees));
 vec3 warm=mix(vec3(1.,.51,.19),vec3(1.,.744,.403),smoothstep(.66,.88,room));
 totalEmissiveRadiance+=mask*(refl*fresnel*(1.-darkness*.95)+darkness*lit*warm*(.28+colour.g*2.));
`,
);
water.map = tex.rough;
water.color.setHex(0xffffff);
finishSurface(
  water,
  'flow-2.2',
  { bedTex: tex.bankRock, reflection: tex.sky, bankTex: tex.air },
  `
 vec2 run=vMapUv;
 float t=seconds;
 vec2 tile=vec2(run.x,run.y*.52-t*.41);
 tile+=texture2D(map,sitePos.xz*.052+vec2(.01*t,0.)).rg*vec2(1.81,2.16);
 vec2 d=texture2D(map,tile*.39).rg+texture2D(map,tile.yx*.78-vec2(t*.28,t*.034)).gb;
 vec2 ripple=vec2(sin(tile.y*1.33+d.x*12.+tile.x*3.28),cos(tile.y*1.07+d.y*7.+tile.x*8.3));
 float wave=sin(dot(tile,vec2(9.,6.))+ripple.x*1.32+ripple.y*1.754);
 vec3 N=normalize(vec3(.052*wave+.44*(d.x-.217),1.,.066*ripple.y+.38*(d.y-.196)));
 vec3 V=normalize(cameraPosition-sitePos);
 vec3 R=reflect(-V,N);
 float fres=pow(1.-clamp(dot(V,N),0.,1.),3.);
 vec3 base=texture2D(bedTex,sitePos.xz*.61+N.xz*.24).rgb;
 vec3 bank=texture2D(bankTex,vec2((sitePos.x+4096.)/10240.,1.-(sitePos.z+4096.)/10240.)+R.xz*.0028).rgb;
 vec2 skyUV=vec2(atan(R.z,R.x)*.15915494+.5,asin(clamp(R.y,-1.,1.))*.31830989+.5);
 vec3 reflected=mix(bank*vec3(.41,.6,.54),texture2D(reflection,skyUV).rgb,smoothstep(.09,.49,R.y));
 float edge=smoothstep(.59,1.08,abs(run.x))*(1.-step(1.15,abs(run.x)));
 vec3 bottom=mix(vec3(.018,.056,.046),base*vec3(.56,.74,.62),.26+edge*.43);
 float foam=smoothstep(.32,.54,d.x+.04*ripple.x);
 diffuseColor.rgb=bottom*(1.07-.25*edge)+foam*vec3(.46,.51,.47)*(.34+edge);
`,
  `
 float spec=pow(max(0.,dot(R,normalize(vec3(.41,.67,-.48)))),161.);
 totalEmissiveRadiance+=(reflected*(.089+.54*fres)+vec3(1.86)*spec)*(1.-.93*darkness);
`,
);
// Soft backlight through tree crowns and a small shared wind displacement.
for (const m of treeM) {
  m.customProgramCacheKey = () => 'foliage';
  m.onBeforeCompile = (s) => {
    s.uniforms.seconds = timeU;
    s.vertexShader =
      'uniform float seconds;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
  #include <begin_vertex>
  float breeze=sin(position.x*.13+position.z*.28+seconds*1.16)+.34*sin(position.z*.58+seconds*2.1);
  transformed.x+=.094*breeze*uv.y*uv.y;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
  #include <map_fragment>
  diffuseColor.rgb*=vec3(.94,1.15,1.005)*mix(.62,1.23,smoothstep(.06,.87,vMapUv.y));`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `
  normal=normalize(normal*.44+mat3(viewMatrix)*vec3(0.,.75,0.));`,
      );
  };
}
