import * as THREE from "three";
import gsap from "gsap";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import fontData from "three/examples/fonts/helvetiker_bold.typeface.json";
import { proofPose, sectorPoints, RADIUS } from "../lib/geometry.js";
import { BEE_THEME, INTRO_DURATION, STORY_DURATION, DISC_RADIUS, SECTOR_COUNT, SECTOR_COLORS, DESKTOP_FLIP_DURATION, between, lerp, medallionOutline, stageAt, cameraBounds, hiveLayout, ENTRANCE_DELAY } from "../lib/beeConfig.js";

import { createSmallHive } from "./smallHive.js";
import { createHiveRenderer, createHivePrimitives } from "./hive/rendering.js";
import { createHiveProjection } from "./hive/projection.js";

const font = new FontLoader().parse(fontData);

/** The automatic 3D introduction and ten display-only honeycomb cells. */
export function createBeeScene({ canvas, host, hitTargets, onStage, onFinish, onMenu, music, reduced = false }) {
  let disposed = false, raf = 0, width = 1, height = 1, lastTime = 0;
  let opened = false, finished = false, hovered = null, active = true;
  const pointerMedia = window.matchMedia("(hover: hover) and (pointer: fine)");
  let lastStage = "", layout = hiveLayout(1366, 900);
  const clock = { seconds: 0 }, expansion = { value: 0 };
  const pointer = new THREE.Vector2(), viewPointer = new THREE.Vector2();
  const rendering = createHiveRenderer(canvas);
  const { renderer, scene, camera } = rendering;
  const resources = createHivePrimitives();
  const { mesh, material, tube, prism, updatePrism, materials } = resources;

  // Exact WE MATH theme accent.
  // MeshBasicMaterial + toneMapped=false keeps the configured accent visually unchanged
  // by scene lights / environment / ACES Filmic tone mapping.
  const honey = material(BEE_THEME.honey), cream = material(BEE_THEME.cream);
  const gold = material(BEE_THEME.honeyLight, { metalness: 0.55, roughness: 0.24 });
  function text(value, size, parent, m = cream, depth = 0.025) {
    const g = new TextGeometry(value, { font, size, depth, curveSegments: 5, bevelEnabled: true, bevelThickness: Math.min(0.008, size * 0.025), bevelSize: Math.min(0.006, size * 0.02), bevelSegments: 2 });
    g.computeBoundingBox();
    const box = g.boundingBox;
    g.translate(-(box.max.x + box.min.x) / 2, -(box.max.y + box.min.y) / 2, 0);
    return mesh(g, m, parent);
  }
  const world = new THREE.Group();
  scene.add(world);
  const shadow = new THREE.ShadowMaterial({ color: 0x715238, opacity: 0 });
  materials.add(shadow);
  const wall = mesh(new THREE.PlaneGeometry(70, 70), shadow, scene, [0, 0, -1.4]);
  wall.castShadow = false;

  // Opening: individual solid letters. W and M are articulated solid strokes.
  const word = new THREE.Group();
  world.add(word);

  const wordFront = material(BEE_THEME.honey);
  const wordSide = material(BEE_THEME.edge);
  const strokeMaterial = material(BEE_THEME.honey, { transparent: true });
  const letterMaterials = [wordFront, wordSide];

  // A narrow highlight travels across the same 3D letters, after their entrance.
  const shine = { value: 0 }, shineX = { value: -5 };

  for (const m of [wordFront, wordSide, strokeMaterial]) {
    m.onBeforeCompile = shader => {
      shader.uniforms.uShine = shine;
      shader.uniforms.uShineX = shineX;

      shader.vertexShader =
        "varying vec3 vWordPosition;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvWordPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;"
        );

      shader.fragmentShader =
        "uniform float uShine;\nuniform float uShineX;\nvarying vec3 vWordPosition;\n" +
        shader.fragmentShader.replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
          float offset =
            (vWordPosition.x + vWordPosition.y * 0.38 - uShineX) * 2.8;

          float band =
            exp(-offset * offset) * uShine;

          diffuseColor.rgb =
            mix(
              diffuseColor.rgb,
              vec3(1.0, 0.95, 0.80),
              band * 0.8
            );

          totalEmissiveRadiance +=
            vec3(1.0, 0.86, 0.57) * band * 0.55;`
        );
    };

    m.customProgramCacheKey = () =>
      "we-math-word-shine";
  }

  const wordLetters = [];
  const glyphSpecs = ["W", "E", " ", "M", "A", "T", "H"];
  let wordWidth = 0;
  for (const char of glyphSpecs) {
    if (char === " ") { wordWidth += 0.4; continue; }
    const obj = char === "W" || char === "M" ? new THREE.Group() : text(char, 1.1, word, letterMaterials, 0.24);
    let size = 1.12;
    if (obj.geometry) { obj.geometry.computeBoundingBox(); size = obj.geometry.boundingBox.max.x - obj.geometry.boundingBox.min.x; }
    if (char === "W" || char === "M") {
      word.add(obj);
      for (let i = 0; i < 4; i++) mesh(new RoundedBoxGeometry(0.155, 1, 0.24, 2, 0.03), strokeMaterial, obj);
      for (let i = 0; i < 5; i++) {
        const joint = mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.24, 16), strokeMaterial, obj);
        joint.rotation.x = Math.PI / 2;
      }
    }
    obj.position.x = wordWidth + size / 2;
    wordWidth += size + 0.16;
    wordLetters.push({ char, obj, size, startX: obj.position.x });
  }
  wordWidth -= 0.16;
  for (const glyph of wordLetters) { glyph.startX -= wordWidth / 2; glyph.obj.position.x = glyph.startX; }
  const wShape = [[-0.5, 0.56], [-0.27, -0.56], [0, 0.13], [0.27, -0.56], [0.5, 0.56]];
  const mShape = [[-0.5, -0.56], [-0.5, 0.56], [0, -0.21], [0.5, 0.56], [0.5, -0.56]];
  function renderWord(t) {
    word.visible = t < 6.1;
    if (!word.visible) return;
    const entrance = Math.min(1, clock.seconds / 1.05);
    const back = 1 + 2.70158 * (entrance - 1) ** 3 + 1.70158 * (entrance - 1) ** 2;
    word.scale.setScalar(Math.max(0.001, back));
    word.position.y = -0.28 * (1 - between(clock.seconds, 0, 1.05));
    word.rotation.x = 0.35 * (1 - between(clock.seconds, 0, 1.05));
    shine.value = between(clock.seconds, 1.08, 1.22) * (1 - between(clock.seconds, 1.98, 2.15));
    shineX.value = lerp(-4.5, 4.5, between(clock.seconds, 1.08, 2.15));
    const delayedT = Math.max(0, t - 0.55);
    const focus = between(delayedT, 1.65, 3.05);
    const morph = between(delayedT, 3.18, 5.2);
    const vanish = 1 - between(t, 5.25, 6.05);
    strokeMaterial.opacity = vanish;
    for (const glyph of wordLetters) {
      if (glyph.char !== "W" && glyph.char !== "M") {
        const fade = 1 - between(t, 1.6, 2.6);
        glyph.obj.visible = fade > 0.001;
        glyph.obj.scale.setScalar(Math.max(0.001, fade));
        glyph.obj.position.y = (1 - fade) * 0.5;
        continue;
      }
      glyph.obj.position.x = 0;
      const path = glyph.char === "W" ? wShape : mShape;
      const indexOffset = glyph.char === "W" ? 0 : 4;
      const points = path.map(([x, y], i) => {
        const a = glyph.char === "M" ? -Math.PI * focus : 0;
        const fx = (x * Math.cos(a) - y * Math.sin(a)) * 1.42 + (glyph.char === "W" ? -1.5 : 1.5);
        const fy = (x * Math.sin(a) + y * Math.cos(a)) * 1.42;
        return new THREE.Vector3(lerp(lerp(x + glyph.startX, fx, focus), (i + indexOffset - 3.5) * (72 / 172 * DISC_RADIUS), morph), lerp(lerp(y, fy, focus), (i % 2 ? -1 : 1) * 88 / 172 * DISC_RADIUS, morph), 0.04);
      });
      glyph.obj.visible = vanish > 0.001;
      for (let i = 0; i < 4; i++) {
        const a = points[i], b = points[i + 1], object = glyph.obj.children[i];
        object.position.copy(a).add(b).multiplyScalar(0.5);
        object.scale.y = a.distanceTo(b);
        object.rotation.z = -Math.atan2(b.x - a.x, b.y - a.y);
      }
      for (let i = 0; i < 5; i++) glyph.obj.children[i + 4].position.copy(points[i]);
    }
  }

  const proof = new THREE.Group();
  proof.name = "intro-proof";
  world.add(proof);
  const sectorMats = SECTOR_COLORS.map(color => material(color, { transparent: true }));
  // All pieces share one rigid wedge. Only the bevel changes during the merge.
  const unit = DISC_RADIUS / RADIUS;
  const outline = sectorPoints({ x: 0, y: 0, angle: 0 })
    .map(v => ({ x: v.x * unit, y: -v.y * unit })).reverse();
  const wedge = prism(outline, 0.24, 0.008);
  const mergeColor = new THREE.Color(BEE_THEME.honey);
  let lastUnion = 0;
  const sectors = Array.from({ length: SECTOR_COUNT }, (_, i) => {
    // Scatter rotates about the world origin, bending about the wedge tip.
    const pivot = new THREE.Group();
    proof.add(pivot);
    const piece = mesh(wedge, sectorMats[i % 2], pivot);
    piece.name = `intro-sector-${i}`;
    const offset = i - (SECTOR_COUNT - 1) / 2;
    return { pivot, piece, dx: Math.sign(offset) * (0.15 + Math.abs(offset) * 0.025),
      wave1: Math.sin(i * 2.17), wave2: Math.cos(i * 1.43) };
  });

  function renderProof(t) {
    proof.visible = t >= 5.05 && t < 13.08;
    if (!proof.visible) return;
    const strength = between(t, 5.05, 5.75);
    const union = between(t, 12.1, 12.9);
    sectorMats.forEach((m, i) => {
      m.opacity = strength;
      m.color.set(SECTOR_COLORS[i]).lerp(mergeColor, union);
    });
    if (union !== lastUnion) {
      updatePrism(wedge, outline, 0.24, 0.008 * (1 - union));
      lastUnion = union;
    }

    const scatter = between(t, 5.05, 5.8) * (1 - between(t, 5.8, 7.3));
    // proofPose already eases each movement. Avoid a second hold after settling.
    const p = t <= 7.3 ? 0.405
      : t < 9.25 ? lerp(0.405, 0.455, (t - 7.3) / 1.95)
      : t < 11.3 ? lerp(0.455, 0.585, (t - 9.25) / 2.05)
      : lerp(0.6, 0.66, Math.min(1, (t - 11.3) / 1.2));
    sectors.forEach(({ pivot, piece, dx, wave1, wave2 }, i) => {
      const pose = proofPose(i, p);
      piece.position.set(pose.x * unit, -pose.y * unit, 0);
      piece.rotation.z = -pose.angle;
      pivot.position.set(dx * scatter, wave1 * 0.75 * scatter, wave2 * 0.55 * scatter);
      pivot.rotation.set(wave2 * 0.65 * scatter, wave1 * 0.85 * scatter, wave2 * 0.55 * scatter);
    });
  }

  const emblem = new THREE.Group();
  world.add(emblem);

  const face = mesh(
    prism(medallionOutline(0), 0.32, 0.045),
    honey,
    emblem
  );

  const label = new THREE.Group();
  emblem.add(label);

  const labelTop = text(
    "WE",
    0.66,
    label,
    cream,
    0.06
  );
  labelTop.position.set(0, 0.48, 0.22);

  const labelBottom = text(
    "MATH",
    0.66,
    label,
    cream,
    0.06
  );
  labelBottom.position.set(0, -0.38, 0.22);

  const rim = tube(
    medallionOutline(
      1,
      DISC_RADIUS * 0.96,
      60
    ).map(v => [v.x, v.y, 0.21]),
    0.012,
    gold,
    emblem,
    true
  );

  const smallHive = createSmallHive({ world, mesh, prism, tube, material, gold });
  const { buttons } = smallHive;

  const { placeHit, placeFace } = createHiveProjection({ camera, hitTargets, getSize: () => ({ width, height }) });

  // Once the menu has stayed open for 10 seconds, gently showcase the cells
  // one after another. Hover/focus always wins, so normal interaction is unchanged.
  const AUTO_FLIP_DELAY = 1.5;
  const AUTO_FLIP_INTERVAL = 14;
  const AUTO_FLIP_STAGGER = 0.3;
  const AUTO_FLIP_VISIBLE_HOLD = 4;
  let autoFlipStartedAt = Number.POSITIVE_INFINITY;

function getAutoFlipRank(button) {
  const ordered = [...buttons].sort((a, b) => {
    const aPos = homeCellPosition(a.item);
    const bPos = homeCellPosition(b.item);

    // Laptop + phone landscape: left -> right
    if (layout.desktopMenu) {
      return aPos.x - bPos.x || bPos.y - aPos.y;
    }

    // Phone portrait: top -> bottom
    return bPos.y - aPos.y || aPos.x - bPos.x;
  });

  return ordered.findIndex(
    candidate => candidate.item.id === button.item.id
  );
}

  function updateFlip(button) {
    const now = performance.now() / 1000;
    const desktopHover = layout.desktopMenu && hovered === button.item.id;
    const autoBlockedByHover = layout.desktopMenu && Boolean(hovered);
    const autoEnabled = opened && !reduced && active;
    if (!autoEnabled) autoFlipStartedAt = Number.POSITIVE_INFINITY;
    else if (!Number.isFinite(autoFlipStartedAt)) autoFlipStartedAt = now + AUTO_FLIP_DELAY;

    const cycle = autoEnabled && now >= autoFlipStartedAt
      ? (now - autoFlipStartedAt) % AUTO_FLIP_INTERVAL
      : -1;
    
      const count = buttons.length;

const forwardRank = getAutoFlipRank(button);
const reverseRank = count - 1 - forwardRank;

// أول موجة
const forwardStart =
  forwardRank * AUTO_FLIP_STAGGER;

// آخر خلية تخلص قلب + مدة بقاء الوجه الخلفي
const reverseBase =
  (count - 1) * AUTO_FLIP_STAGGER +
  DESKTOP_FLIP_DURATION +
  AUTO_FLIP_VISIBLE_HOLD;

// موجة الرجوع بالعكس
const reverseStart =
  reverseBase +
  reverseRank * AUTO_FLIP_STAGGER;

const autoTarget =
  cycle >= forwardStart &&
  cycle < reverseStart;
  
    const target = opened
      && (desktopHover || (!autoBlockedByHover && autoTarget))
      ? 1
      : 0;

    if (reduced) {
      gsap.killTweensOf(button.flip);
      button.flip.value = target;
      button.flipTarget = target;
    } else if (button.flipTarget !== target) {
      button.flipTarget = target;
      gsap.killTweensOf(button.flip);
      gsap.to(button.flip, { value: target, duration: DESKTOP_FLIP_DURATION, ease: "power2.inOut" });
    }
    // Only the inner small-cell panel turns horizontally with its content.
    button.pivot.rotation.y = -Math.PI * button.flip.value;
  }
  let lastMorph = -1;
  function drawIntro() {
    const t = Math.max(0, clock.seconds - ENTRANCE_DELAY);
    const stage = stageAt(clock.seconds);
    if (stage !== lastStage) { lastStage = stage; onStage(stage); }
    renderWord(t); renderProof(t);
    const merge = between(t, 12.82, 13.08);
    emblem.visible = t > 12.82;
    const morph = between(t, 14.6, 16.35);
    if (Math.abs(morph - lastMorph) > 0.00001) { updatePrism(face.geometry, medallionOutline(morph), 0.32, 0.045); lastMorph = morph; }
    // The solid disc grows from within the finished circle, covering its seams.
    face.scale.setScalar(merge);
    const letterIn = between(t, 13.12, 14.3);
    label.visible = letterIn > 0;
    label.scale.setScalar(Math.max(letterIn, 0.001));
    label.position.z = (1 - letterIn) * 0.3;
    rim.visible = morph > 0.99;
    world.rotation.set(lerp(0.04, 0.13, between(t, 2, 6)) * (1 - between(t, 14, 16.8) * 0.5), -0.13 * between(t, 2, 5) + 0.06 * between(t, 14, 16.8), -0.015 * between(t, 5, 7) * (1 - between(t, 14, 16.8)));
    emblem.scale.setScalar(lerp(1, layout.centerScale, between(t, 14.6, 16.8)));
    shadow.opacity = 0.14 * between(t, 2.8, 6);
  }
  function resize() {
    const rect = host.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    width = rect.width; height = rect.height;
    renderer.setSize(width, height, false);
    const bounds = cameraBounds(width, height);
    camera.left = -bounds.width / 2; camera.right = bounds.width / 2;
    camera.top = bounds.height / 2; camera.bottom = -bounds.height / 2;
    camera.updateProjectionMatrix();
    const next = hiveLayout(width, height, pointerMedia.matches);
    if (next.desktopMenu !== layout.desktopMenu) hovered = null;
    layout = next;
    host.dataset.layout = layout.desktopMenu ? "desktop" : "classic";
    smallHive.applyLayout(layout);
  }
  const observer = new ResizeObserver(resize); observer.observe(host); resize();
  pointerMedia.addEventListener("change", resize);
  const pointerMove = (event) => { const rect = canvas.getBoundingClientRect(); pointer.set((event.clientX - rect.left) / width * 2 - 1, (event.clientY - rect.top) / height * 2 - 1); };
  const pointerLeave = () => pointer.set(0, 0);
  host.addEventListener("pointermove", pointerMove, { passive: true });
  host.addEventListener("pointerleave", pointerLeave);

  // ------------------------------------------------------------
  // HOME HIVE LAYOUT
  // Laptop: regular 2-3-3-3 honeycomb.
  // Mobile: 11-cell ring around the large center hexagon.
  // ------------------------------------------------------------

const MOBILE_HOME_POSITIONS = {
  // top
  research:     { x:  0.00, y:  3.78 },

  // upper arc
  assistant:    { x: -1.75, y:  3.02 },
  parents:      { x:  1.75, y:  3.02 },

  // mid-upper sides
  workshops:    { x: -3.00, y:  1.62 },
  initiatives:  { x:  3.00, y:  1.62 },

  // mid-lower sides
  students:     { x: -3.00, y: -0.42 },
  competitions: { x:  3.00, y: -0.42 },

  // lower arc
  teachers:     { x: -2.18, y: -2.18 },
  museum:       { x:  2.18, y: -2.18 },

  // bottom pair
  alquds:       { x: -0.99, y: -3.80 },
  steam:        { x:  0.99, y: -3.80 },
};

const DESKTOP_HOME_SLOTS = {
  // العمود الأول: 2
  assistant:    { column: 0, row:  0.5 },
  workshops:    { column: 0, row: -0.5 },

  // العمود الثاني: 3
  students:     { column: 1, row:  1 },
  teachers:     { column: 1, row:  0 },
  parents:      { column: 1, row: -1 },

  // العمود الثالث: 3 - منخفض نصف صف
  initiatives:  { column: 2, row:  0.5 },
  competitions: { column: 2, row: -0.5 },
  museum:       { column: 2, row: -1.5 },

  // العمود الرابع: 3 - يرجع مثل العمود الثاني
  alquds:       { column: 3, row:  1 },
  research:     { column: 3, row:  0 },
  steam:        { column: 3, row: -1 },
};

  function homeCellPosition(item) {
    // Laptop / desktop honeycomb
    if (layout.desktopMenu) {
      const referenceCell =
        layout.desktop.cells.students ||
        Object.values(layout.desktop.cells)[0];

      const slot = DESKTOP_HOME_SLOTS[item.id];

      if (!slot || !referenceCell) {
        return layout.desktop.cells[item.id];
      }

      // One common radius for every small hexagon.
      const cellScale = Math.min(
        referenceCell.scale.x,
        referenceCell.scale.y
      );

      // One common spacing factor.
      // Change ONLY this number if you want more/less space.
const gapFactor = 1.08;

// شبكة hex حقيقية:
// المسافة بين أي خليتين متجاورتين متساوية بكل الاتجاهات.
const stepX = 1.5 * cellScale * gapFactor;
const stepY = Math.sqrt(3) * cellScale * gapFactor;

// نرفع المجموعة شوي حتى صف المتحف السفلي يظل داخل الشاشة.
const baseY =
  layout.desktop.center.y +
  stepY * 0.20;

const centerHalfWidth =
  DISC_RADIUS * layout.desktop.centerScale.x;

const firstColumnX =
  layout.desktop.center.x +
  centerHalfWidth +
  cellScale * 1.45 +
  1;

return {
  x: firstColumnX + slot.column * stepX,
  y: baseY + slot.row * stepY,

  scale: {
    x: cellScale,
    y: cellScale,
  },
};
    }

    // Mobile ring
    if (layout.mode === "mobile") {
      return MOBILE_HOME_POSITIONS[item.id] || item.mobile;
    }

    return item.desktop;
  }
  function frame(now) {
    if (disposed || !active) return;
    const dt = Math.min((now - (lastTime || now)) / 1000, 0.05); lastTime = now;
    drawIntro();
    const spread = layout.desktopMenu ? between(expansion.value, 0, 0.74) : 0;
    viewPointer.lerp(reduced ? new THREE.Vector2() : pointer, 1 - Math.exp(-dt * 3.5));
    if (finished && !reduced) {
      world.rotation.x += viewPointer.y * 0.024;
      world.rotation.y += viewPointer.x * 0.04;
    }
    // Straighten the open desktop composition to match the measured reference.
    // The intro and classic/mobile camera movement are unchanged.
    if (layout.desktopMenu) {
      world.rotation.x *= 1 - spread;
      world.rotation.y *= 1 - spread;
      world.rotation.z *= 1 - spread;
      emblem.position.x = layout.desktop.center.x * spread;
      emblem.position.y = layout.desktop.center.y * spread;
      if (finished) emblem.scale.set(
        lerp(layout.centerScale, layout.desktop.centerScale.x, spread),
        lerp(layout.centerScale, layout.desktop.centerScale.y, spread),
        lerp(layout.centerScale, layout.desktop.centerScale.x, spread),
      );
    } else {
      emblem.position.x = 0;
      emblem.position.y = 0;
    }
    buttons.forEach((button, i) => {
      const { item, group, tileMat } = button;
      const progress = layout.desktopMenu
        ? between(expansion.value, 0.22 + i * 0.015, 0.82 + i * 0.015)
        : between(expansion.value, i * 0.022, 0.78 + i * 0.022);
      button.progress = progress;
      const position = homeCellPosition(item);
      group.visible = progress > 0.001;
      group.position.set(position.x * progress, position.y * progress, -0.5 * (1 - progress));
      if (layout.desktopMenu) {
        const size = Math.max(0.001, progress), scale = position.scale;
        group.scale.set(scale.x * size, scale.y * size, scale.x * size);
      } else {
        group.scale.setScalar(layout.tileRadius * Math.max(0.001, progress) * (hovered === item.id ? 1.025 : 1));
      }
      group.rotation.z = (1 - progress) * (position.x > 0 ? -0.3 : 0.3);
      updateFlip(button);
      if (!layout.desktopMenu) tileMat.color.lerp(new THREE.Color(hovered === item.id ? "#FFF8E9" : BEE_THEME.cream), 0.12);
      else tileMat.color.set(BEE_THEME.cream);
    });
    emblem.position.z = hovered === "center" ? 0.05 : 0;
    scene.updateMatrixWorld();
    if (finished) {
      placeHit("center", emblem, DISC_RADIUS, 0.22);
      if (opened) for (const button of buttons) {
        const { item, group, progress, front, back, flip } = button;
        const hit = placeHit(item.id, group, 1, 0.16, progress);
        if (hit) smallHive.syncContrast(button, hit.element);
        if (hit) {
          placeFace(hit.element.querySelector(".bee-cell-front"), front, hit);
          placeFace(hit.element.querySelector(".bee-cell-back"), back, hit);
          hit.element.dataset.face = flip.value > 0.5 ? "label" : "icon";
        }
      }
    }
    renderer.render(scene, camera);
    if (!document.hidden && active) raf = requestAnimationFrame(frame);
  }
  let muted = false, attempt = 0, pending = false;
  const gestures = ["click", "keydown", "pointerup"];
  function clearRetry() {
    for (const type of gestures) window.removeEventListener(type, retryMusic, true);
  }
  function retryMusic(event) {
    if (!event.isTrusted || event.key === "Escape") return;
    playMusic();
  }
  function pauseMusic() {
    clearRetry();
    attempt++;
    pending = false;
    music?.pause();
  }
  function muteIntro() {
    muted = true;
    pauseMusic();
  }
  function playMusic() {
    if (!music || disposed || reduced || muted || finished || !active ||
        document.hidden || pending || !music.paused) return;
    clearRetry();
    const id = ++attempt;
    pending = true;
    const sync = () => {
      const time = timeline.time();
      if (Math.abs(time - music.currentTime) > 0.08) music.currentTime = time;
    };
    // Join the current frame on a late gesture without restarting the intro.
    if (music.readyState >= 1) sync();
    music.play().then(() => {
      if (id !== attempt || disposed) return;
      pending = false;
      sync();
    }).catch(error => {
      if (id !== attempt || disposed) return;
      pending = false;
      if (error.name === "NotAllowedError") {
        for (const type of gestures) window.addEventListener(type, retryMusic, true);
      }
    });
  }
  const timeline = gsap.timeline({ paused: true, onComplete() { finished = true; pauseMusic(); onFinish(); } });
  timeline.to(clock, { seconds: STORY_DURATION, duration: INTRO_DURATION, ease: "none" });
  function start() {
    clock.seconds = 0; lastStage = ""; finished = false; opened = false; expansion.value = 0;
    hovered = null; onMenu(false);
    gsap.killTweensOf(expansion);
    for (const button of buttons) { gsap.killTweensOf(button.flip); button.flip.value = 0; button.flipTarget = 0; }
    timeline.restart();
    if (reduced) timeline.progress(1);
    if (document.hidden) timeline.pause();
  }
  function skip() { timeline.progress(1).pause(); }
  function toggleMenu() {
    if (!finished) return;
    opened = !opened;
    onMenu(opened);
    gsap.killTweensOf(expansion);
    gsap.to(expansion, { value: opened ? 1 : 0, duration: reduced ? 0 : 1.05, ease: "power2.inOut" });
  }
  const visibility = () => {
    cancelAnimationFrame(raf);
    if (document.hidden || !active) { timeline.pause(); pauseMusic(); }
    else {
      if (!finished) { timeline.resume(); playMusic(); }
      lastTime = 0; raf = requestAnimationFrame(frame);
    }
  };
  document.addEventListener("visibilitychange", visibility);
  start(); playMusic(); raf = requestAnimationFrame(frame);
  return {
    skip, toggleMenu, muteIntro,
    setActive(value) {
      active = value;
      cancelAnimationFrame(raf);
      if (!active) { timeline.pause(); pauseMusic(); }
      else if (!document.hidden) {
        resize();
        if (!finished) { timeline.resume(); playMusic(); }
        lastTime = 0; raf = requestAnimationFrame(frame);
      }
    },
    hover(id) { hovered = id; },
    setReduced(value) {
      reduced = value;
      if (value) { skip(); gsap.killTweensOf(expansion); expansion.value = opened ? 1 : 0; }
    },
    dispose() {
      disposed = true; pauseMusic(); cancelAnimationFrame(raf); timeline.kill(); gsap.killTweensOf(expansion);
      observer.disconnect(); document.removeEventListener("visibilitychange", visibility);
      pointerMedia.removeEventListener("change", resize);
      for (const button of buttons) gsap.killTweensOf(button.flip);
      host.removeEventListener("pointermove", pointerMove); host.removeEventListener("pointerleave", pointerLeave);
      resources.dispose();
      smallHive.dispose();
      rendering.dispose();
    },
  };
}
