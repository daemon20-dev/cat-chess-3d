import * as THREE from 'three';

export const PIECE_TITLES = {
  k: 'King · Lion-Cat Monarch',
  q: 'Queen · Empress Cat',
  r: 'Rook · Turret Guardian',
  b: 'Bishop · Mitre Scholar',
  n: 'Knight · Leaping Cavalier',
  p: 'Pawn · Bell Kitten'
};

/**
 * Shared material palettes for Siamese Ivory (White) and Tuxedo Obsidian (Black) cats.
 */
function createMaterialPalettes() {
  const white = {
    furPrimary: new THREE.MeshStandardMaterial({
      color: 0xf6eee0,
      roughness: 0.72,
      metalness: 0.02
    }),
    furAccent: new THREE.MeshStandardMaterial({
      color: 0xcba984, // Warm Siamese toasted-fawn points
      roughness: 0.76,
      metalness: 0.02
    }),
    furBelly: new THREE.MeshStandardMaterial({
      color: 0xfffaf2,
      roughness: 0.78,
      metalness: 0.0
    }),
    innerEar: new THREE.MeshStandardMaterial({
      color: 0xeeb5b0,
      roughness: 0.7
    }),
    nose: new THREE.MeshStandardMaterial({
      color: 0xd98984,
      roughness: 0.35
    }),
    eyeIris: new THREE.MeshStandardMaterial({
      color: 0x3b7ec2, // Bright sapphire Siamese eyes
      roughness: 0.14,
      metalness: 0.1
    }),
    pedestal: new THREE.MeshStandardMaterial({
      color: 0xede0c9,
      roughness: 0.34,
      metalness: 0.06
    }),
    metal: new THREE.MeshStandardMaterial({
      color: 0xdeb157, // Champagne gold
      roughness: 0.24,
      metalness: 0.82
    }),
    fabric: new THREE.MeshStandardMaterial({
      color: 0xb04835, // Royal terracotta velvet
      roughness: 0.8
    }),
    gem: new THREE.MeshStandardMaterial({
      color: 0x3c89c9,
      emissive: 0x163959,
      emissiveIntensity: 0.35,
      roughness: 0.12,
      metalness: 0.25
    }),
    turretStone: new THREE.MeshStandardMaterial({
      color: 0xe6dac4,
      roughness: 0.62,
      metalness: 0.05
    })
  };

  const black = {
    furPrimary: new THREE.MeshStandardMaterial({
      color: 0x26242a, // Rich velvet obsidian fur
      roughness: 0.66,
      metalness: 0.05
    }),
    furAccent: new THREE.MeshStandardMaterial({
      color: 0x3b3740,
      roughness: 0.7,
      metalness: 0.04
    }),
    furBelly: new THREE.MeshStandardMaterial({
      color: 0xf4eee4, // Crisp Tuxedo white chest bib & mittens
      roughness: 0.74,
      metalness: 0.0
    }),
    innerEar: new THREE.MeshStandardMaterial({
      color: 0xb07c82,
      roughness: 0.72
    }),
    nose: new THREE.MeshStandardMaterial({
      color: 0xc27b7e,
      roughness: 0.38
    }),
    eyeIris: new THREE.MeshStandardMaterial({
      color: 0xe3a82c, // Luminous golden-amber feline eyes
      roughness: 0.14,
      metalness: 0.12
    }),
    pedestal: new THREE.MeshStandardMaterial({
      color: 0x1f1c22,
      roughness: 0.3,
      metalness: 0.1
    }),
    metal: new THREE.MeshStandardMaterial({
      color: 0xcfa04c, // Antique brass-gold
      roughness: 0.26,
      metalness: 0.84
    }),
    fabric: new THREE.MeshStandardMaterial({
      color: 0x2e6149, // Deep parlor emerald velvet
      roughness: 0.78
    }),
    gem: new THREE.MeshStandardMaterial({
      color: 0xd9483b,
      emissive: 0x5c1812,
      emissiveIntensity: 0.35,
      roughness: 0.12,
      metalness: 0.25
    }),
    turretStone: new THREE.MeshStandardMaterial({
      color: 0x35313a,
      roughness: 0.58,
      metalness: 0.08
    })
  };

  const shared = {
    pupil: new THREE.MeshStandardMaterial({
      color: 0x0b0a0d,
      roughness: 0.08,
      metalness: 0.1
    }),
    catchlight: new THREE.MeshBasicMaterial({
      color: 0xffffff
    }),
    whisker: new THREE.MeshStandardMaterial({
      color: 0xd8cfc2,
      roughness: 0.5
    }),
    pearl: new THREE.MeshStandardMaterial({
      color: 0xfffaf0,
      roughness: 0.18,
      metalness: 0.15
    }),
    felt: new THREE.MeshStandardMaterial({
      color: 0x3b5845,
      roughness: 0.98
    })
  };

  return { w: white, b: black, shared };
}

let cachedPalettes = null;
function getPalettes() {
  if (!cachedPalettes) {
    cachedPalettes = createMaterialPalettes();
  }
  return cachedPalettes;
}

/**
 * Helper to turn shadow casting/receiving on for a mesh.
 */
function enableShadows(mesh, cast = true, receive = true) {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

/**
 * Builds a turned classic chess pedestal base with felt bottom and brass ring.
 */
function buildPedestal(palette, shared, radius = 0.4, height = 0.18) {
  const group = new THREE.Group();
  const points = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius, 0),
    new THREE.Vector2(radius * 1.02, height * 0.22),
    new THREE.Vector2(radius * 0.9, height * 0.45),
    new THREE.Vector2(radius * 0.84, height * 0.72),
    new THREE.Vector2(radius * 0.88, height * 0.92),
    new THREE.Vector2(radius * 0.78, height),
    new THREE.Vector2(0, height)
  ];

  const baseMesh = enableShadows(
    new THREE.Mesh(new THREE.LatheGeometry(points, 28), palette.pedestal)
  );
  group.add(baseMesh);

  // Subtle brass collar ring around pedestal waist
  const ring = enableShadows(
    new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.86, 0.022, 10, 28),
      palette.metal
    ),
    false,
    true
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = height * 0.68;
  group.add(ring);

  // Felt underside pad
  const felt = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.96, radius * 0.96, 0.015, 24),
    shared.felt
  );
  felt.position.y = 0.008;
  group.add(felt);

  return group;
}

/**
 * Builds an articulated, expressive feline head with blinking eyelids,
 * vertical slit pupils, catchlights, whiskers, and pivoting ears.
 */
function buildCatHead(palette, shared, options = {}) {
  const {
    headRadius = 0.23,
    earScale = 1.0,
    color = 'w',
    fluffyCheeks = 1.0
  } = options;

  const headGroup = new THREE.Group();
  headGroup.name = 'HeadGroup';

  // Main cranium (slightly wider than tall for feline charm)
  const skull = enableShadows(
    new THREE.Mesh(new THREE.SphereGeometry(headRadius, 24, 20), palette.furPrimary)
  );
  skull.scale.set(1.06, 0.94, 0.98);
  headGroup.add(skull);

  // Siamese dark mask or subtle muzzle shading
  const muzzleMat = color === 'w' ? palette.furAccent : palette.furBelly;
  const muzzle = enableShadows(
    new THREE.Mesh(new THREE.SphereGeometry(headRadius * 0.44, 16, 14), muzzleMat)
  );
  muzzle.scale.set(1.18, 0.78, 0.92);
  muzzle.position.set(0, -headRadius * 0.18, headRadius * 0.72);
  headGroup.add(muzzle);

  // Puffy whisker cheeks (two side pads)
  const cheekGeo = new THREE.SphereGeometry(headRadius * 0.28 * fluffyCheeks, 14, 12);
  const leftCheek = enableShadows(new THREE.Mesh(cheekGeo, muzzleMat));
  leftCheek.position.set(-headRadius * 0.24, -headRadius * 0.22, headRadius * 0.78);
  headGroup.add(leftCheek);

  const rightCheek = enableShadows(new THREE.Mesh(cheekGeo, muzzleMat));
  rightCheek.position.set(headRadius * 0.24, -headRadius * 0.22, headRadius * 0.78);
  headGroup.add(rightCheek);

  // Cute nose triangle
  const nose = new THREE.Mesh(new THREE.ConeGeometry(headRadius * 0.16, headRadius * 0.14, 3), palette.nose);
  nose.rotation.x = Math.PI * 0.52;
  nose.rotation.z = Math.PI;
  nose.position.set(0, -headRadius * 0.08, headRadius * 1.03);
  headGroup.add(nose);

  // Expressive Eyes with slit pupils, catchlights & animated eyelids
  const eyelids = [];
  const eyeOffsetX = headRadius * 0.42;
  const eyeOffsetY = headRadius * 0.11;
  const eyeOffsetZ = headRadius * 0.79;
  const eyeR = headRadius * 0.22;

  [-1, 1].forEach((side) => {
    const eyeSocket = new THREE.Group();
    eyeSocket.position.set(side * eyeOffsetX, eyeOffsetY, eyeOffsetZ);
    eyeSocket.rotation.y = side * 0.26;

    // Glossy iris orb
    const iris = new THREE.Mesh(new THREE.SphereGeometry(eyeR, 16, 14), palette.eyeIris);
    iris.scale.set(1.0, 1.05, 0.72);
    eyeSocket.add(iris);

    // Vertical feline slit pupil
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 0.62, 12, 10), shared.pupil);
    pupil.scale.set(0.46, 1.12, 0.55);
    pupil.position.set(0, 0, eyeR * 0.48);
    eyeSocket.add(pupil);

    // Specular catchlight dot
    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(eyeR * 0.2, 8, 8), shared.catchlight);
    catchlight.position.set(eyeR * 0.28, eyeR * 0.3, eyeR * 0.72);
    eyeSocket.add(catchlight);

    // Upper blinking eyelid shell (scales vertically during blink)
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(eyeR * 1.08, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      palette.furPrimary
    );
    lid.scale.set(1.04, 1.08, 0.78);
    lid.rotation.x = -Math.PI * 0.48; // Open by default
    eyeSocket.add(lid);
    eyelids.push(lid);

    headGroup.add(eyeSocket);
  });

  // Delicate feline whiskers (3 per cheek)
  const whiskerGeo = new THREE.CylinderGeometry(0.0045, 0.002, headRadius * 1.05, 5);
  [-1, 1].forEach((side) => {
    for (let i = -1; i <= 1; i++) {
      const w = new THREE.Mesh(whiskerGeo, shared.whisker);
      w.position.set(
        side * headRadius * 0.76,
        -headRadius * 0.2 + i * headRadius * 0.09,
        headRadius * 0.72
      );
      w.rotation.z = side * (Math.PI / 2 - i * 0.14);
      w.rotation.y = -side * 0.28;
      headGroup.add(w);
    }
  });

  // Articulated Left & Right Cat Ears
  const buildEar = (side) => {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * headRadius * 0.62, headRadius * 0.68, headRadius * 0.04);
    earPivot.rotation.z = -side * 0.34;
    earPivot.rotation.x = 0.12;

    const earH = headRadius * 0.96 * earScale;
    const earR = headRadius * 0.42 * earScale;

    const outerMat = color === 'w' ? palette.furAccent : palette.furPrimary;
    const outerEar = enableShadows(
      new THREE.Mesh(new THREE.ConeGeometry(earR, earH, 4), outerMat)
    );
    outerEar.scale.set(1.0, 1.0, 0.64);
    outerEar.rotation.y = Math.PI / 4;
    outerEar.position.y = earH * 0.44;
    earPivot.add(outerEar);

    const innerEar = new THREE.Mesh(
      new THREE.ConeGeometry(earR * 0.62, earH * 0.72, 4),
      palette.innerEar
    );
    innerEar.scale.set(1.0, 1.0, 0.42);
    innerEar.rotation.y = Math.PI / 4;
    innerEar.position.set(0, earH * 0.38, earR * 0.24);
    earPivot.add(innerEar);

    return earPivot;
  };

  const leftEar = buildEar(-1);
  const rightEar = buildEar(1);
  headGroup.add(leftEar, rightEar);

  return { headGroup, leftEar, rightEar, eyelids };
}

/**
 * Builds an articulated 4-segment waving cat tail.
 */
function buildArticulatedTail(palette, color, options = {}) {
  const {
    segmentLength = 0.16,
    baseRadius = 0.058,
    fluffy = false,
    curlUp = 0.38
  } = options;

  const tailRoot = new THREE.Group();
  tailRoot.name = 'TailRoot';
  const tailSegments = [];
  let parent = tailRoot;

  for (let i = 0; i < 4; i++) {
    const segGroup = new THREE.Group();
    if (i > 0) {
      segGroup.position.y = segmentLength * 0.88;
    }
    segGroup.rotation.x = i === 0 ? -0.85 : curlUp;

    const rBottom = baseRadius * (1 - i * 0.12) * (fluffy ? 1.25 : 1);
    const rTop = baseRadius * (1 - (i + 1) * 0.1) * (fluffy ? 1.28 : 1);
    const mat = color === 'w' && i >= 2 ? palette.furAccent : palette.furPrimary;

    const segMesh = enableShadows(
      new THREE.Mesh(
        new THREE.CylinderGeometry(rTop, rBottom, segmentLength, 10),
        mat
      )
    );
    segMesh.position.y = segmentLength * 0.5;
    segGroup.add(segMesh);

    // Rounded tail tip orb on final segment
    if (i === 3) {
      const tipMat = color === 'b' && fluffy ? palette.furBelly : mat;
      const tip = enableShadows(
        new THREE.Mesh(new THREE.SphereGeometry(rTop * 1.15, 10, 10), tipMat)
      );
      tip.position.y = segmentLength;
      segGroup.add(tip);
    }

    parent.add(segGroup);
    tailSegments.push(segGroup);
    parent = segGroup;
  }

  return { tailRoot, tailSegments };
}

/**
 * Builds a single front cat leg & paw with mitten/point color detail.
 */
function buildFrontPaw(palette, color, length = 0.3, radius = 0.068) {
  const pawGroup = new THREE.Group();

  const leg = enableShadows(
    new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.92, radius * 0.8, length, 12), palette.furPrimary)
  );
  leg.position.y = -length * 0.5;
  pawGroup.add(leg);

  const pawMat = color === 'b' ? palette.furBelly : palette.furAccent;
  const foot = enableShadows(
    new THREE.Mesh(new THREE.SphereGeometry(radius * 1.12, 12, 10), pawMat)
  );
  foot.scale.set(1.05, 0.72, 1.32);
  foot.position.set(0, -length, radius * 0.35);
  pawGroup.add(foot);

  return pawGroup;
}

/**
 * Adds a plush fluffy ruff collar around the cat's neck (King & Queen).
 */
function buildFurRuff(material, radius = 0.24, count = 10, puffSize = 0.095) {
  const ruff = new THREE.Group();
  const geo = new THREE.SphereGeometry(puffSize, 12, 10);
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const puff = enableShadows(new THREE.Mesh(geo, material));
    puff.position.set(
      Math.cos(angle) * radius,
      Math.sin(angle * 2) * 0.015,
      Math.sin(angle) * radius
    );
    puff.scale.set(1.0, 0.85, 1.0);
    ruff.add(puff);
  }
  return ruff;
}

/**
 * Piece-specific accessories & crowns so every chess piece type has an
 * unmistakable classic chess silhouette atop its cat character.
 */
function addPieceAccessories(type, color, palette, shared, parts) {
  const { bodyGroup, headGroup, pedestalHeight } = parts;
  const accessoryGroup = new THREE.Group();
  let bellPivot = null;

  if (type === 'p') {
    // Pawn: Cute ribbon collar with a swinging golden bell
    const collar = enableShadows(
      new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 10, 24), palette.fabric)
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.39, 0.03);
    bodyGroup.add(collar);

    bellPivot = new THREE.Group();
    bellPivot.position.set(0, 0.37, 0.2);
    const bell = enableShadows(
      new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), palette.metal)
    );
    bell.position.y = -0.04;
    bellPivot.add(bell);
    bodyGroup.add(bellPivot);
  } else if (type === 'r') {
    // Rook: Miniature castle battlement tower around the base + turret crown on head
    const turretBase = new THREE.Group();
    turretBase.position.y = pedestalHeight;

    const wall = enableShadows(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.39, 0.34, 24, 1, true),
        palette.turretStone
      )
    );
    wall.position.y = 0.17;
    turretBase.add(wall);

    // 6 stone crenels around the turret rim
    const crenelGeo = new THREE.BoxGeometry(0.13, 0.11, 0.09);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const crenel = enableShadows(new THREE.Mesh(crenelGeo, palette.turretStone));
      crenel.position.set(Math.cos(a) * 0.35, 0.36, Math.sin(a) * 0.35);
      crenel.rotation.y = -a + Math.PI / 2;
      turretBase.add(crenel);
    }
    accessoryGroup.add(turretBase);

    // Mini golden battlement coronet on the Rook cat's head
    const crownBand = enableShadows(
      new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.08, 16), palette.metal)
    );
    crownBand.position.set(0, 0.23, 0);
    headGroup.add(crownBand);

    const miniCrenel = new THREE.BoxGeometry(0.06, 0.075, 0.045);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const c = enableShadows(new THREE.Mesh(miniCrenel, palette.metal));
      c.position.set(Math.cos(a) * 0.13, 0.29, Math.sin(a) * 0.13);
      c.rotation.y = -a;
      headGroup.add(c);
    }
  } else if (type === 'n') {
    // Knight: Cavalier scarf & feathered plume helm on a leaping cat
    const scarf = enableShadows(
      new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.042, 10, 24), palette.fabric)
    );
    scarf.rotation.x = Math.PI / 2 + 0.18;
    scarf.position.set(0, 0.52, 0.05);
    bodyGroup.add(scarf);

    // Flowing scarf tail streaming back
    const scarfTail = enableShadows(
      new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.28), palette.fabric)
    );
    scarfTail.position.set(0.08, 0.48, -0.18);
    scarfTail.rotation.x = -0.35;
    scarfTail.rotation.y = 0.25;
    bodyGroup.add(scarfTail);

    // Brass cavalry crest badge + feather plume on head
    const badge = enableShadows(
      new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 14), palette.metal)
    );
    badge.rotation.x = Math.PI / 2;
    badge.position.set(0, 0.21, 0.17);
    headGroup.add(badge);

    const plumeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.22, 0.12),
      new THREE.Vector3(0.03, 0.36, 0.02),
      new THREE.Vector3(0.05, 0.42, -0.16),
      new THREE.Vector3(0.02, 0.31, -0.28)
    ]);
    const plume = enableShadows(
      new THREE.Mesh(new THREE.TubeGeometry(plumeCurve, 16, 0.036, 8, false), palette.fabric)
    );
    headGroup.add(plume);
  } else if (type === 'b') {
    // Bishop: Tall pointed mitre hat with golden sash & jewel finial
    const mitreGroup = new THREE.Group();
    mitreGroup.position.set(0, 0.19, 0.01);

    // Mitre band
    const band = enableShadows(
      new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.165, 0.07, 20), palette.metal)
    );
    band.position.y = 0.03;
    mitreGroup.add(band);

    // Pointed scholar mitre dome
    const mitreBody = enableShadows(
      new THREE.Mesh(new THREE.ConeGeometry(0.165, 0.4, 18), palette.fabric)
    );
    mitreBody.scale.set(0.92, 1.0, 1.08);
    mitreBody.position.y = 0.26;
    mitreGroup.add(mitreBody);

    // Golden vertical rib
    const rib = enableShadows(
      new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.34, 0.22), palette.metal)
    );
    rib.position.y = 0.22;
    mitreGroup.add(rib);

    // Gleaming top finial orb
    const finial = enableShadows(
      new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), palette.gem)
    );
    finial.position.y = 0.48;
    mitreGroup.add(finial);

    headGroup.add(mitreGroup);

    // Scholarly golden stole collar
    const stole = enableShadows(
      new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.032, 10, 24), palette.metal)
    );
    stole.rotation.x = Math.PI / 2 + 0.12;
    stole.position.set(0, 0.62, 0.04);
    bodyGroup.add(stole);
  } else if (type === 'q') {
    // Queen: Plush fur ruff, jeweled collar & 5-point pearl coronet tiara
    const ruffMat = color === 'w' ? palette.furBelly : palette.furBelly;
    const ruff = buildFurRuff(ruffMat, 0.21, 9, 0.082);
    ruff.position.set(0, 0.66, 0.02);
    bodyGroup.add(ruff);

    const pendant = enableShadows(
      new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), palette.gem)
    );
    pendant.position.set(0, 0.58, 0.27);
    bodyGroup.add(pendant);

    const tiara = new THREE.Group();
    tiara.position.set(0, 0.22, 0.02);

    const ring = enableShadows(
      new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.145, 0.085, 22), palette.metal)
    );
    ring.position.y = 0.04;
    tiara.add(ring);

    const pointsCount = 6;
    for (let i = 0; i < pointsCount; i++) {
      const a = (i / pointsCount) * Math.PI * 2;
      const isFront = Math.sin(a) > 0.4;
      const spikeH = isFront ? 0.18 : 0.13;
      const spike = enableShadows(
        new THREE.Mesh(new THREE.ConeGeometry(0.038, spikeH, 6), palette.metal)
      );
      spike.position.set(Math.cos(a) * 0.155, 0.08 + spikeH * 0.45, Math.sin(a) * 0.155);
      spike.rotation.z = -Math.cos(a) * 0.18;
      spike.rotation.x = Math.sin(a) * 0.18;
      tiara.add(spike);

      const pearl = enableShadows(
        new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), shared.pearl)
      );
      pearl.position.set(Math.cos(a) * 0.17, 0.09 + spikeH * 0.92, Math.sin(a) * 0.17);
      tiara.add(pearl);
    }

    // Center sapphire/ruby crown orb
    const centerOrb = enableShadows(
      new THREE.Mesh(new THREE.SphereGeometry(0.055, 14, 12), palette.gem)
    );
    centerOrb.position.set(0, 0.14, 0);
    tiara.add(centerOrb);

    headGroup.add(tiara);
  } else if (type === 'k') {
    // King: Grand lion-cat mane ruff, velvet royal cape, & imperial crown with cross finial
    const maneMat = color === 'w' ? palette.furBelly : palette.furAccent;
    const mane = buildFurRuff(maneMat, 0.25, 11, 0.105);
    mane.position.set(0, 0.74, 0.02);
    bodyGroup.add(mane);

    // Royal draped cape down the back
    const capeGeo = new THREE.CylinderGeometry(0.24, 0.36, 0.72, 18, 1, true, Math.PI * 0.65, Math.PI * 0.7);
    const cape = enableShadows(new THREE.Mesh(capeGeo, palette.fabric));
    cape.position.set(0, 0.41, -0.02);
    bodyGroup.add(cape);

    // Gold clasp at chest
    const clasp = enableShadows(
      new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), palette.metal)
    );
    clasp.position.set(0, 0.65, 0.28);
    bodyGroup.add(clasp);

    // Iconic Imperial Crown + Cross Finial
    const crown = new THREE.Group();
    crown.position.set(0, 0.24, 0);

    const crownRing = enableShadows(
      new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.155, 0.11, 22), palette.metal)
    );
    crownRing.position.y = 0.05;
    crown.add(crownRing);

    const velvetCap = enableShadows(
      new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), palette.fabric)
    );
    velvetCap.position.y = 0.08;
    crown.add(velvetCap);

    // Crossed golden crown arches
    const archGeo = new THREE.TorusGeometry(0.16, 0.022, 8, 22, Math.PI);
    const arch1 = enableShadows(new THREE.Mesh(archGeo, palette.metal));
    arch1.position.y = 0.09;
    crown.add(arch1);

    const arch2 = enableShadows(new THREE.Mesh(archGeo, palette.metal));
    arch2.rotation.y = Math.PI / 2;
    arch2.position.y = 0.09;
    crown.add(arch2);

    // Unmistakable Royal King Cross on top
    const crossVert = enableShadows(
      new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.22, 0.048), palette.metal)
    );
    crossVert.position.y = 0.34;
    crown.add(crossVert);

    const crossHoriz = enableShadows(
      new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.048, 0.048), palette.metal)
    );
    crossHoriz.position.y = 0.37;
    crown.add(crossHoriz);

    headGroup.add(crown);
  }

  return { accessoryGroup, bellPivot };
}

/**
 * Factory function creating a full articulated 3D Cat Chess Piece.
 *
 * @param {'p'|'r'|'n'|'b'|'q'|'k'} type
 * @param {'w'|'b'} color
 * @param {string} id - Unique piece instance ID
 */
export function createCatPiece(type, color, id) {
  const palettes = getPalettes();
  const palette = palettes[color];
  const shared = palettes.shared;

  // Distinct proportions per chess piece rank for instant readability
  const specs = {
    p: { pedR: 0.35, pedH: 0.14, bodyR: 0.23, bodyH: 0.38, headR: 0.21, headY: 0.56, earScale: 1.15, tailLen: 0.13, fluffy: false },
    r: { pedR: 0.41, pedH: 0.17, bodyR: 0.26, bodyH: 0.54, headR: 0.23, headY: 0.72, earScale: 0.96, tailLen: 0.16, fluffy: false },
    n: { pedR: 0.41, pedH: 0.17, bodyR: 0.24, bodyH: 0.56, headR: 0.22, headY: 0.74, earScale: 1.08, tailLen: 0.17, fluffy: false },
    b: { pedR: 0.40, pedH: 0.17, bodyR: 0.23, bodyH: 0.64, headR: 0.22, headY: 0.82, earScale: 1.02, tailLen: 0.17, fluffy: false },
    q: { pedR: 0.44, pedH: 0.19, bodyR: 0.26, bodyH: 0.70, headR: 0.24, headY: 0.90, earScale: 1.04, tailLen: 0.19, fluffy: true },
    k: { pedR: 0.46, pedH: 0.20, bodyR: 0.29, bodyH: 0.78, headR: 0.26, headY: 0.98, earScale: 0.98, tailLen: 0.20, fluffy: true }
  };
  const spec = specs[type];

  const root = new THREE.Group();
  root.name = `CatPiece_${color}_${type}_${id}`;

  // White cats face -Z (towards Black), Black cats face +Z (towards White)
  const facingYaw = color === 'w' ? Math.PI : 0;
  const visualGroup = new THREE.Group();
  visualGroup.rotation.y = facingYaw;
  root.add(visualGroup);

  // 1. Pedestal Base
  const pedestal = buildPedestal(palette, shared, spec.pedR, spec.pedH);
  visualGroup.add(pedestal);

  // 2. Articulated Cat Body Group (seated atop pedestal)
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = spec.pedH;
  visualGroup.add(bodyGroup);

  // Sculpted seated feline torso (pear-shaped lathe for organic posture)
  const torsoPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(spec.bodyR * 0.95, 0.02),
    new THREE.Vector2(spec.bodyR * 1.06, spec.bodyH * 0.24),
    new THREE.Vector2(spec.bodyR * 0.92, spec.bodyH * 0.56),
    new THREE.Vector2(spec.bodyR * 0.74, spec.bodyH * 0.84),
    new THREE.Vector2(spec.bodyR * 0.56, spec.bodyH),
    new THREE.Vector2(0, spec.bodyH)
  ];
  const torso = enableShadows(
    new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 24), palette.furPrimary)
  );
  torso.scale.set(0.96, 1.0, 1.06);
  bodyGroup.add(torso);

  // Plush chest bib / belly patch
  const bib = enableShadows(
    new THREE.Mesh(
      new THREE.SphereGeometry(spec.bodyR * 0.72, 16, 14),
      palette.furBelly
    )
  );
  bib.scale.set(0.84, 1.15, 0.62);
  bib.position.set(0, spec.bodyH * 0.52, spec.bodyR * 0.52);
  bodyGroup.add(bib);

  // Rounded hind haunches on each side
  const haunchGeo = new THREE.SphereGeometry(spec.bodyR * 0.52, 14, 12);
  [-1, 1].forEach((side) => {
    const haunch = enableShadows(new THREE.Mesh(haunchGeo, palette.furPrimary));
    haunch.scale.set(0.86, 0.95, 1.15);
    haunch.position.set(side * spec.bodyR * 0.62, spec.bodyH * 0.24, -spec.bodyR * 0.14);
    bodyGroup.add(haunch);
  });

  // Front articulated paws
  const pawLen = spec.bodyH * 0.54;
  const pawRad = spec.bodyR * 0.24;
  const frontLeftPaw = buildFrontPaw(palette, color, pawLen, pawRad);
  const frontRightPaw = buildFrontPaw(palette, color, pawLen, pawRad);

  if (type === 'n') {
    // Knight Cat: Dynamic rearing/leaping silhouette!
    torso.rotation.x = -0.34;
    torso.position.z = -0.04;
    bib.rotation.x = -0.34;
    bib.position.z = spec.bodyR * 0.46;

    frontLeftPaw.position.set(-spec.bodyR * 0.52, spec.bodyH * 0.72, spec.bodyR * 0.56);
    frontLeftPaw.rotation.x = -1.18;
    frontLeftPaw.rotation.z = 0.16;

    frontRightPaw.position.set(spec.bodyR * 0.52, spec.bodyH * 0.78, spec.bodyR * 0.58);
    frontRightPaw.rotation.x = -1.42;
    frontRightPaw.rotation.z = -0.18;
  } else {
    frontLeftPaw.position.set(-spec.bodyR * 0.44, pawLen + 0.04, spec.bodyR * 0.62);
    frontRightPaw.position.set(spec.bodyR * 0.44, pawLen + 0.04, spec.bodyR * 0.62);
  }
  bodyGroup.add(frontLeftPaw, frontRightPaw);

  // 3. Articulated Head
  const { headGroup, leftEar, rightEar, eyelids } = buildCatHead(palette, shared, {
    headRadius: spec.headR,
    earScale: spec.earScale,
    color,
    fluffyCheeks: type === 'k' || type === 'p' ? 1.12 : 1.0
  });
  headGroup.position.set(0, spec.headY, type === 'n' ? 0.12 : 0.06);
  bodyGroup.add(headGroup);

  // 4. Articulated Multi-Segment Tail
  const { tailRoot, tailSegments } = buildArticulatedTail(palette, color, {
    segmentLength: spec.tailLen,
    baseRadius: spec.bodyR * 0.21,
    fluffy: spec.fluffy,
    curlUp: type === 'n' ? 0.52 : 0.36
  });
  tailRoot.position.set(0, 0.14, -spec.bodyR * 0.88);
  bodyGroup.add(tailRoot);

  // 5. Piece-Specific Crowns, Turrets, Mitres, Bells & Capes
  const { accessoryGroup, bellPivot } = addPieceAccessories(type, color, palette, shared, {
    bodyGroup,
    headGroup,
    pedestalHeight: spec.pedH
  });
  visualGroup.add(accessoryGroup);

  // Tag all child meshes for clean raycast picking
  const pieceMeta = {
    type: 'piece',
    pieceId: id,
    pieceType: type,
    color,
    square: null
  };
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.userData = { ...obj.userData, ...pieceMeta };
    }
  });

  // Animation rig state stored cleanly on root.userData
  root.userData = {
    ...pieceMeta,
    catRig: {
      visualGroup,
      bodyGroup,
      headGroup,
      leftEar,
      rightEar,
      frontLeftPaw,
      frontRightPaw,
      eyelids,
      tailRoot,
      tailSegments,
      bellPivot,
      baseYaw: facingYaw,
      baseHeadY: headGroup.position.y,
      baseBodyY: bodyGroup.position.y,
      leftPawRestX: frontLeftPaw.rotation.x,
      rightPawRestX: frontRightPaw.rotation.x,
      phase: Math.random() * Math.PI * 2,
      nextBlinkAt: 1.5 + Math.random() * 4.2,
      blinkProgress: -1,
      nextEarTwitchAt: 2.0 + Math.random() * 5.0,
      earTwitchSide: 1,
      earTwitchProgress: -1,
      isHovered: false,
      isSelected: false,
      isInCheck: false,
      isCelebrating: false,
      isCaptured: false,
      lookTargetYaw: 0
    }
  };

  return root;
}
