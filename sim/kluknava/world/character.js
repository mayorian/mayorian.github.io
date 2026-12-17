// Local art direction, interpreted from street-level views. These colours and
// details are approximations, never authoritative building attributes.
// Stucco, roof, shape, fence, optional plinth and joinery, balcony and garage.
const localStyles = {
  1: [0xffe6a1, 0xa84834, 'hipped', 'iron', 0x97928a, 0x762f29],
  12: [0xffefd7, 0x9b624c, 'hipped', 'mesh', 0x887d70, 0x2d5949],
  13: [0xf6e6c6, 0x875745, 'hipped', 'mesh', 0xa4876b, 0x415744],
  15: [0xd6d0c6, 0xab4435, 'hipped', 'iron', 0x887873, 0x843d33],
  16: [0xf5f2eb, 0x767778, 'hipped', 'iron', 0x8a8683, 0x663431],
  17: [0xf9ebce, 0x834c36, 'hipped', 'wood'],
  28: [0xffe0b7, 0xb46046, 'hipped', 'wood'],
  29: [0xffe7b6, 0x654942, 'hipped', 'iron'],
  33: [0xf3eee3, 0x766361, 'flat', 'horizontal'],
  35: [0xf6e0b9, 0xa54839, 'hipped', 'iron', 0xa88674, 0x5c312a],
  43: [0xeee7c5, 0xa7a29a, 'flat', 'mesh', 0x8c8276, 0x295940],
  45: [0xfff0d7, 0xb34a30, 'hipped', 'iron', 0xba9885, 0x953c32],
  51: [0xf2bc9e, 0xb55338, 'hipped', 'solid', 0x987460, 0x82332e, true],
  167: [0xedebd9, 0x899490, 'gabled', 'mesh', 0x989281, 0x2c5e52],
  176: [0xb6aba1, 0x48494a, 'flat', 'none', 0x4f4b48, 0x343538],
  201: [0xf7cbab, 0x945844, 'gabled', 'iron', 0x947257, 0x643733],
  202: [0xf2c3bd, 0x8c6651, 'gabled', 'wood'],
  204: [0xf4f3e5, 0x80584a, 'gabled', 'mesh'],
  269: [0xecd1a0, 0x805044, 'gabled', 'horizontal', 0xc6ac8c, 0x383836],
  489: [0xffedd2, 0x86513e, 'hipped', 'wood', 0x887364, 0x5e3a26, true],
  492: [0xffe7a5, 0x824639, 'hipped', 'iron', 0x9d816d, 0x783c36],
  493: [0xf2dfc0, 0x5e6364, 'hipped', 'none', 0x8c7064, 0x543d34],
  496: [0xf7c7a6, 0x794b3d, 'gabled', 'wood', 0xc28b74, 0x714832, true],
  497: [0xbcd989, 0x746e63, 'hipped', 'solid', 0x869264, 0x753331, false, true],
  498: [0xdce9b2, 0x636260, 'hipped', 'iron', 0x998e70, 0x724236],
  515: [0xf3c474, 0x99432e, 'hipped', 'iron', 0x8f4b3b, 0x8a332b],
  657: [0xc6e3aa, 0xb35537, 'gabled', 'mesh', 0x918673, 0x3e5d47],
  677: [0xe39c75, 0x635752, 'flat', 'solid', 0xa1654e, 0x773530, true, true],
};
const districtColours = {
  west: [0xf8e8d4, 0xeee2d5, 0xf5d9ae, 0xe1dfd7, 0xffe6c3, 0xe0c194, 0xece9e7],
  creek: [0xffdaae, 0xf4e8d8, 0xf0cdaf, 0xe2e4ce, 0xf6e2ac, 0xe5b197, 0xc0cfb2, 0xf2dfd4],
  upper: [0xe8cda7, 0xddd8ce, 0xcacec3, 0xf1eddf, 0xeac09f, 0xebd2c2, 0xf2d88c, 0xf0e3c9],
  gardens: [0xe4c49b, 0xece7df, 0xe2dac3, 0xc1d4b8, 0xf2e5cf, 0xffdbac, 0xd1c4ae],
};
function styleHouse(bl) {
  const n = +bl.num,
    { x, z, area } = bl;
  const zone = x > 740 || z > 270 ? 'gardens' : z < -625 ? 'upper' : x < -120 ? 'west' : 'creek';
  const pick = (a) => a[Math.floor(rnd() * a.length)],
    s = localStyles[n] || [];
  const hillside = zone === 'upper' && x < -45 && z > -1530;
  let shape = s[2] || bl.roof;
  if (!shape) {
    if (bl.height < 4.2 || area > 440 || [294, 734].includes(n)) shape = 'flat';
    else if (hillside && bl.height > 6 && rnd() < 0.68) shape = 'flat';
    else if (zone === 'gardens' || x > 170) shape = rnd() < 0.64 ? 'gabled' : 'hipped';
    else shape = pick(['hipped', 'hipped', 'gabled', 'gabled', bl.height > 6 ? 'flat' : 'hipped']);
  }
  let barrier =
    s[3] ||
    pick(
      zone === 'gardens'
        ? ['mesh', 'mesh', 'wood', 'iron']
        : hillside
          ? ['horizontal', 'iron', 'wood', 'wood', 'solid']
          : ['wood', 'mesh', 'iron', 'solid', 'horizontal', 'iron'],
    );
  let tint =
    s[5] ||
    pick(
      barrier === 'mesh'
        ? [0x325943, 0x36554a, 0x79463b]
        : barrier === 'iron'
          ? [0x792f26, 0x795048, 0x415245, 0xb8b4a9, 0x443c37]
          : [0x79513d, 0x533d32, 0x473d35, 0x634537, 0x723931, 0x36393a],
    );
  return {
    zone,
    shape,
    barrier,
    tint,
    walls: s[0] || pick(districtColours[zone]),
    cap: s[1] || roofColor(bl.color),
    base: s[4] || pick([0x98938a, 0xa48872, 0x958276, 0x776b62, 0x997565, 0xc6ae90]),
    balcony: s[6] ?? rnd() < (hillside ? 0.78 : 0.34),
    garage: s[7] ?? rnd() < (hillside ? 0.64 : 0.23),
    bloom: [51, 269, 677].includes(n) || rnd() < 0.35,
    metal: [1, 35, 167].includes(n) || rnd() < 0.2,
    stone: rnd() < 0.43,
    mid: (!s[0] && rnd() < 0.36) || n === 497 || n === 269,
    frame: n === 167 ? 0x3e6e5e : n === 51 || rnd() < 0.25 ? 0x74452f : 0xf9f6ec,
  };
}
