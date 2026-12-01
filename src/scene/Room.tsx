import { Html, RoundedBox } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import type { SectionId } from "../data";
import { spotify } from "../spotify";
import { useNav } from "../nav";

type V3 = [number, number, number];

/* ------------------------------------------------------------------ palette */
const C = {
  wall: "#f4f1fb",
  wallSide: "#ebe7f7",
  floor: "#e4d6c0",
  rugA: "#7fc8c1",
  rugB: "#bfe6dd",
  rugC: "#f4f1fb",
  desk: "#fffaf3",
  wood: "#c99c6b",
  chair: "#b9a8ea",
  hoodie: "#7ea0f0",
  pants: "#46506b",
  skin: "#f0c4a4",
  hair: "#241a1b",
  screenFrame: "#4a4660",
  cork: "#b98d68",
  frame: "#e0c08f",
  leaf: "#79c25a",
  leafDark: "#4fa23f",
  pot: "#fffaf3",
};

/* ------------------------------------------------------------------ helpers */
function Box({
  p,
  s,
  c,
  r = [0, 0, 0],
  rough = 0.85,
  cast = true,
  receive = true,
}: {
  p: V3;
  s: V3;
  c: string;
  r?: V3;
  rough?: number;
  cast?: boolean;
  receive?: boolean;
}) {
  return (
    <mesh position={p} rotation={r} castShadow={cast} receiveShadow={receive}>
      <boxGeometry args={s} />
      <meshStandardMaterial color={c} roughness={rough} />
    </mesh>
  );
}

function Ball({ p, r, c, sc = [1, 1, 1] }: { p: V3; r: number; c: string; sc?: V3 }) {
  return (
    <mesh position={p} scale={sc} castShadow receiveShadow>
      <sphereGeometry args={[r, 32, 24]} />
      <meshStandardMaterial color={c} roughness={0.8} />
    </mesh>
  );
}

/** Wraps an object so it highlights on hover and scrolls to a section on click. */
function Clickable({ section, children, position = [0, 0, 0], onActivate }: { section: SectionId; children: ReactNode; position?: V3; onActivate?: () => void }) {
  const { go, section: current } = useNav();
  const off = current === "contact"; // the room is hidden behind the Connect scene, so it must not react
  const group = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);

  useFrame((_, dt) => {
    if (!group.current) return;
    const s = THREE.MathUtils.damp(group.current.scale.x, hover ? 1.045 : 1, 10, dt);
    group.current.scale.setScalar(s);
  });

  useEffect(() => {
    document.body.style.cursor = hover ? "pointer" : "";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hover]);

  return (
    <group position={position}>
      <group
        ref={group}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          if (off) return;
          e.stopPropagation();
          setHover(true);
        }}
        onPointerOut={() => setHover(false)}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (off) return;
          e.stopPropagation();
          if (onActivate) onActivate();
          else go(section);
        }}
      >
        {children}
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ textures */
function useCanvasTexture(draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, w: number, h: number) {
  return useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const paint = () => {
      draw(ctx, w, h);
      tex.needsUpdate = true;
    };
    paint();
    // redraw once web fonts are ready so handwriting on notes renders correctly
    if (document.fonts?.ready) void document.fonts.ready.then(paint);
    return tex;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

const CODE_COLORS = ["#f2a490", "#9ad1c9", "#c4b5ef", "#f4d58d", "#a8d5f2", "#dfe3ee"];
const ROW_H = 22;

/** Small bits of shared state so the girl, the mouse, the screens and the chat bubble stay in step. */
const activity = {
  pingAt: -1e9, // when the chat bubble last popped up (seconds)
  pingUntil: -1e9,
  mouse: 0, // 0..1, how much she is using the mouse right now
  mx: 0, // mouse offset on the pad
  mz: 0,
  scroll: [0, 0], // target scroll (px) of the left and right screens
};

// deterministic pseudo-random number for a given code row
const rowHash = (seed: number, row: number, k: number) => {
  let h = (seed * 73856093) ^ (row * 19349663) ^ (k * 83492791);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};

function paintCode(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number, scroll: number) {
  ctx.fillStyle = "#2f3342";
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 26, w, h - 26);
  ctx.clip();
  const first = Math.floor(scroll / ROW_H);
  for (let r = first; r < first + Math.ceil(h / ROW_H) + 1; r++) {
    const y = 46 + (r - first) * ROW_H - (scroll - first * ROW_H);
    const indent = Math.floor(rowHash(seed, Math.floor(r / 3), 9) * 4);
    const segs = 1 + Math.floor(rowHash(seed, r, 1) * 3);
    let x = 22 + indent * 26;
    for (let i = 0; i < segs; i++) {
      const len = 30 + rowHash(seed, r, 2 + i) * 110;
      ctx.fillStyle = CODE_COLORS[Math.floor(rowHash(seed, r, 20 + i) * CODE_COLORS.length)];
      ctx.beginPath();
      ctx.roundRect(x, y, len, 9, 4);
      ctx.fill();
      x += len + 10;
    }
  }
  ctx.restore();
  ctx.fillStyle = "#3b3f52";
  ctx.fillRect(0, 0, w, 26);
  ["#f2877a", "#f4d58d", "#79c25a"].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(18 + i * 18, 13, 5, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawScreen(seed: number) {
  return (ctx: CanvasRenderingContext2D, w: number, h: number) => paintCode(ctx, w, h, seed, 0);
}

/* plain paper sheets with soft, blurred "text" lines, held on the board with big pushpins */
function drawPaper(bg: string, seed: number) {
  return (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "rgba(80,90,110,0.38)";
    ctx.shadowColor = "rgba(80,90,110,0.55)";
    ctx.shadowBlur = 7;
    for (let i = 0; i < 7; i++) {
      const rnd = ((seed * 9301 + i * 49297) % 233280) / 233280;
      const y = 92 + i * 26;
      const len = i === 6 ? 70 + rnd * 40 : 130 + rnd * 70;
      ctx.fillRect(34, y, len, 8);
    }
  };
}

function Paper({ p, r, bg, seed, pin = true, size = [0.5, 0.62] }: { p: V3; r: number; bg: string; seed: number; pin?: boolean; size?: [number, number] }) {
  const tex = useCanvasTexture(drawPaper(bg, seed), 256, 320);
  return (
    <group position={p} rotation={[0, 0, r]}>
      <mesh castShadow>
        <planeGeometry args={size} />
        <meshStandardMaterial map={tex} roughness={0.95} />
      </mesh>
      {pin && (
        <group position={[0, size[1] * 0.36, 0.01]} rotation={[0.35, -0.3, 0]}>
          <mesh position={[0, 0, 0.02]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.03, 0.03, 0.05, 14]} />
            <meshStandardMaterial color="#d9626f" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.06]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.075, 0.05, 20]} />
            <meshStandardMaterial color="#dc6a77" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.088]} scale={[1, 1, 0.55]} castShadow>
            <sphereGeometry args={[0.075, 20, 14]} />
            <meshStandardMaterial color="#e2737f" roughness={0.3} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function Screen({ p, ry, seed, id }: { p: V3; ry: number; seed: number; id: 0 | 1 }) {
  const cur = useRef(0);
  const { tex, ctx } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 320;
    const ctx = canvas.getContext("2d")!;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    paintCode(ctx, 512, 320, seed, 0);
    tex.needsUpdate = true;
    return { tex, ctx };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // the code slides up a line or two at a time when she scrolls
  useFrame((_, dt) => {
    const target = activity.scroll[id];
    if (Math.abs(target - cur.current) < 0.05) return;
    const step = Math.min(dt, 0.05) * 90;
    cur.current += Math.sign(target - cur.current) * Math.min(step, Math.abs(target - cur.current));
    paintCode(ctx, 512, 320, seed, cur.current);
    tex.needsUpdate = true;
  });
  return (
    <group position={p} rotation={[0, ry, 0]}>
      {/* stand */}
      <Box p={[0, -0.62, 0]} s={[0.09, 0.4, 0.09]} c="#5b5775" />
      <Box p={[0, -0.82, 0.02]} s={[0.55, 0.035, 0.32]} c="#5b5775" />
      {/* bezel */}
      <mesh castShadow>
        <boxGeometry args={[1.3, 0.82, 0.07]} />
        <meshStandardMaterial color={C.screenFrame} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.037]}>
        <planeGeometry args={[1.2, 0.72]} />
        <meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.55} toneMapped={false} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ pieces */
function Structure() {
  // Walls and floor run far past the screen edges so the room fills the page.
  return (
    <group>
      <Box p={[6.2, -0.1, 6.7]} s={[19.6, 0.2, 18.6]} c={C.floor} cast={false} />
      <Box p={[6.1, 5.9, -2.675]} s={[19.8, 12, 0.15]} c={C.wall} cast={false} />
      <Box p={[-3.675, 5.9, 6.7]} s={[0.15, 12, 18.8]} c={C.wallSide} cast={false} />
      {/* skirting */}
      <Box p={[6.2, 0.09, -2.57]} s={[19.6, 0.18, 0.06]} c="#fff8ee" cast={false} />
      <Box p={[-3.57, 0.09, 6.7]} s={[0.06, 0.18, 18.6]} c="#fff8ee" cast={false} />
      {/* rug */}
      <Box p={[0.3, 0.012, 0.35]} s={[4.6, 0.024, 3.2]} c={C.rugA} cast={false} />
      <Box p={[0.3, 0.026, 0.35]} s={[3.9, 0.024, 2.6]} c={C.rugB} cast={false} />
      <Box p={[0.3, 0.04, 0.35]} s={[3.1, 0.024, 2.0]} c={C.rugC} cast={false} />
    </group>
  );
}

function Mouse() {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (g.current) g.current.position.set(activity.mx, 0, activity.mz);
  });
  return (
    <group ref={g}>
      <mesh position={[0.9, 1.095, -1.68]} scale={[0.07, 0.04, 0.11]} castShadow>
        <sphereGeometry args={[1, 20, 14]} />
        <meshStandardMaterial color="#f2877a" roughness={0.5} />
      </mesh>
      <Box p={[0.9, 1.12, -1.74]} s={[0.012, 0.012, 0.04]} c="#fffaf3" />
      <Box p={[0.9, 1.1, -1.76]} s={[0.1, 0.004, 0.004]} c="#c4554a" />
    </group>
  );
}

function Desk() {
  return (
    <group>
      <Box p={[0.2, 1.0, -1.9]} s={[3.6, 0.1, 1.3]} c={C.desk} />
      {[
        [-1.45, -2.4],
        [-1.45, -1.4],
        [1.85, -2.4],
        [1.85, -1.4],
      ].map(([x, z], i) => (
        <Box key={i} p={[x, 0.475, z]} s={[0.12, 0.95, 0.12]} c={C.wood} />
      ))}
      {/* keyboard + mouse */}
      <Box p={[0.15, 1.07, -1.72]} s={[0.95, 0.03, 0.3]} c="#e6e1f2" />
      {/* mouse pad and mouse */}
      <Box p={[0.9, 1.056, -1.68]} s={[0.42, 0.012, 0.34]} c="#5b5775" />
      <Mouse />
      {/* pencil cup */}
      <mesh position={[1.35, 1.14, -2.25]} castShadow>
        <cylinderGeometry args={[0.1, 0.1, 0.18, 20]} />
        <meshStandardMaterial color="#a8d5f2" roughness={0.6} />
      </mesh>
      <Box p={[1.33, 1.3, -2.25]} s={[0.025, 0.28, 0.025]} c="#f4d58d" r={[0.1, 0, 0.12]} />
      <Box p={[1.38, 1.3, -2.25]} s={[0.025, 0.3, 0.025]} c="#e0566a" r={[-0.1, 0, -0.15]} />
    </group>
  );
}


/** A small sleeping cat on the rug. Now and then it lifts its head and yawns. */
function Cat() {
  const { section } = useNav();
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Mesh>(null);
  const head = useRef<THREE.Group>(null);
  const mouth = useRef<THREE.Mesh>(null);
  const next = useRef(4 + Math.random() * 2); // seconds until the next yawn
  const yawnStart = useRef(-10);
  const FUR = "#f0a35a";
  const FUR_D = "#d9853a";

  useFrame(() => {
    const t = nowSec();
    if (t > next.current) {
      yawnStart.current = t;
      next.current = t + 8 + Math.random() * 5;
    }
    const dur = 3;
    const p = (t - yawnStart.current) / dur;
    const awake = p >= 0 && p <= 1 ? Math.sin(Math.PI * p) ** 0.5 : 0; // head up, then back to sleep
    const mouthOpen = p >= 0.2 && p <= 0.8 ? Math.sin(((p - 0.2) / 0.6) * Math.PI) : 0;

    // the body lies on its side inside the rotated group; the head is outside it so it stays upright
    if (body.current) body.current.scale.set(0.7 + Math.sin(t * 1.6) * 0.02, 1.0, 1.35);
    if (head.current) {
      head.current.position.y = 0.09 + 0.045 * awake;
      head.current.rotation.x = 0.4 * awake;
    }
    if (mouth.current) mouth.current.scale.set(1, 0.001 + 1.2 * mouthOpen, 1);
  });

  return (
    <group position={[1.45, 0.052, -0.3]} rotation={[0, Math.PI + 0.5, 0]} scale={1.7}>
      <group ref={root}>
        <group position={[0, 0.095, 0]} rotation={[0, 0, Math.PI / 2]}>
        {/* curled-up body */}
        <mesh ref={body} position={[0, 0.085, 0.02]} scale={[0.7, 1.0, 1.35]} castShadow>
          <sphereGeometry args={[0.13, 28, 20]} />
          <meshStandardMaterial color={FUR} roughness={0.95} />
        </mesh>
        {/* stripes along the back */}
        {[-0.06, 0, 0.06].map((z, i) => (
          <mesh key={i} position={[0, 0.162, 0.06 + z]} scale={[1.4, 0.18, 0.35]}>
            <sphereGeometry args={[0.05, 10, 8]} />
            <meshStandardMaterial color={FUR_D} roughness={1} />
          </mesh>
        ))}
        {/* tail curled along the desk */}
        <group position={[-0.07, 0.085, 0.02]} rotation={[0, Math.PI / 2, 0]}>
          <mesh rotation={[0, 0, 2.6]} castShadow>
            <torusGeometry args={[0.16, 0.026, 10, 28, Math.PI * 1.05]} />
            <meshStandardMaterial color={FUR} roughness={0.95} />
          </mesh>
        </group>
        </group>

        {/* the head stays upright, resting on its paws, and tips back to yawn */}
        {/* front paws, tucked under the chin */}
        {[-1, 1].map((sx) => (
          <mesh key={sx} position={[-0.085 + sx * 0.05, 0.03, -0.25]} scale={[0.8, 0.55, 1.4]} castShadow>
            <sphereGeometry args={[0.035, 14, 10]} />
            <meshStandardMaterial color="#fff1dc" roughness={1} />
          </mesh>
        ))}
        {/* head: resting on the paws, lifts to yawn */}
        <group ref={head} position={[-0.085, 0.09, -0.19]}>
          <mesh scale={[1.12, 0.95, 1]} castShadow>
            <sphereGeometry args={[0.095, 24, 18]} />
            <meshStandardMaterial color={FUR} roughness={0.95} />
          </mesh>
          {[-1, 1].map((sx) => (
            <group key={sx} position={[sx * 0.06, 0.075, 0]} rotation={[0, 0, -sx * 0.25]}>
              <mesh castShadow>
                <coneGeometry args={[0.035, 0.07, 4]} />
                <meshStandardMaterial color={FUR} roughness={0.95} />
              </mesh>
              <mesh position={[0, -0.005, -0.014]} scale={0.6}>
                <coneGeometry args={[0.035, 0.07, 4]} />
                <meshStandardMaterial color="#f4a9b8" roughness={1} />
              </mesh>
            </group>
          ))}
          {/* closed, sleepy eyes */}
          {[-1, 1].map((sx) => (
            <mesh key={sx} position={[sx * 0.038, 0.01, -0.088]} rotation={[0, 0, Math.PI]}>
              <torusGeometry args={[0.015, 0.0045, 6, 12, Math.PI]} />
              <meshStandardMaterial color="#2b2220" roughness={0.5} />
            </mesh>
          ))}
          {/* nose and muzzle */}
          <mesh position={[0, -0.012, -0.093]} scale={[1, 0.7, 0.6]}>
            <sphereGeometry args={[0.011, 10, 8]} />
            <meshStandardMaterial color="#e8788c" roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.04, -0.082]} scale={[1.3, 0.8, 0.6]}>
            <sphereGeometry args={[0.028, 14, 10]} />
            <meshStandardMaterial color="#fff1dc" roughness={1} />
          </mesh>
          {/* yawning mouth */}
          <mesh ref={mouth} position={[0, -0.052, -0.098]} scale={[1, 0.001, 1]}>
            <sphereGeometry args={[0.022, 14, 10]} />
            <meshStandardMaterial color="#b0384f" roughness={0.7} />
          </mesh>
        </group>
      </group>
      {/* little z's while it sleeps */}
      {section !== "contact" && (
        <Html position={[-0.05, 0.34, -0.15]} center zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
          <div className="zzz" aria-hidden>
            <span>z</span>
            <span>z</span>
            <span>Z</span>
          </div>
        </Html>
      )}
    </group>
  );
}

function Monitors() {
  return (
    <Clickable section="projects">
      <Screen p={[-0.45, 1.88, -2.25]} ry={0.2} seed={3} id={0} />
      <Screen p={[0.85, 1.88, -2.25]} ry={-0.2} seed={11} id={1} />
    </Clickable>
  );
}

const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const nowSec = () => performance.now() / 1000;
const FACE_CAMERA = -2.52; // rotation (rad) that makes her face the camera from the front-right
const PERSON_AT: V3 = [0.15, 0, -0.85];

/** A tapered cylinder between two points (legs). rA is the radius at `from`, rB at `to`. */
function Bone({ from, to, rA, rB, c, rough = 0.85 }: { from: V3; to: V3; rA: number; rB: number; c: string; rough?: number }) {
  const { pos, quat, len } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const dir = b.clone().sub(a);
    const length = dir.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return { pos: a.add(b).multiplyScalar(0.5), quat: q, len: length };
  }, [from, to]);
  return (
    <mesh position={pos} quaternion={quat} castShadow receiveShadow>
      <cylinderGeometry args={[rB, rA, len, 20]} />
      <meshStandardMaterial color={c} roughness={rough} />
    </mesh>
  );
}

const ARM_BONE = 0.45;

/** A two-bone arm (shoulder, bent elbow, hand) solved every frame so it bends like a real arm. */
function DynArm({ shoulder, side, c, getHand, band }: { shoulder: V3; side: 1 | -1; c: string; getHand: () => V3; band?: string }) {
  const upper = useRef<THREE.Mesh>(null);
  const fore = useRef<THREE.Mesh>(null);
  const elbow = useRef<THREE.Mesh>(null);
  const hand = useRef<THREE.Mesh>(null);
  const thread = useRef<THREE.Mesh>(null);
  const tmp = useMemo(
    () => ({
      s: new THREE.Vector3(),
      h: new THREE.Vector3(),
      e: new THREE.Vector3(),
      dir: new THREE.Vector3(),
      pole: new THREE.Vector3(),
      perp: new THREE.Vector3(),
      d: new THREE.Vector3(),
      up: new THREE.Vector3(0, 1, 0),
    }),
    [],
  );
  const place = (m: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => {
    tmp.d.copy(b).sub(a);
    const len = tmp.d.length();
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(tmp.up, tmp.d.normalize());
    m.scale.set(1, len, 1);
  };
  useFrame(() => {
    if (!upper.current || !fore.current || !elbow.current || !hand.current) return;
    tmp.s.set(...shoulder);
    tmp.h.set(...getHand());
    tmp.dir.copy(tmp.h).sub(tmp.s);
    const dist = Math.min(tmp.dir.length(), ARM_BONE * 2 - 0.02);
    tmp.dir.normalize();
    // keep the elbow pointing down and slightly out
    tmp.pole.set(side * 0.6, -1, 0.25);
    tmp.perp.copy(tmp.pole).addScaledVector(tmp.dir, -tmp.pole.dot(tmp.dir)).normalize();
    const a = dist / 2;
    const hgt = Math.sqrt(Math.max(ARM_BONE * ARM_BONE - a * a, 0));
    tmp.e.copy(tmp.s).addScaledVector(tmp.dir, a).addScaledVector(tmp.perp, hgt);
    tmp.h.copy(tmp.s).addScaledVector(tmp.dir, dist);
    place(upper.current, tmp.s, tmp.e);
    place(fore.current, tmp.e, tmp.h);
    elbow.current.position.copy(tmp.e);
    hand.current.position.copy(tmp.h);
    if (thread.current) {
      // a thin band around the wrist, near the hand end of the forearm
      tmp.d.copy(tmp.h).sub(tmp.e);
      thread.current.position.copy(tmp.e).addScaledVector(tmp.d, 0.86);
      thread.current.quaternion.setFromUnitVectors(tmp.up, tmp.d.normalize());
    }
  });
  return (
    <>
      <mesh position={shoulder} castShadow>
        <sphereGeometry args={[0.095, 20, 16]} />
        <meshStandardMaterial color={c} roughness={0.9} />
      </mesh>
      <mesh ref={upper} castShadow>
        <cylinderGeometry args={[0.078, 0.098, 1, 18]} />
        <meshStandardMaterial color={c} roughness={0.9} />
      </mesh>
      <mesh ref={elbow} castShadow>
        <sphereGeometry args={[0.08, 16, 12]} />
        <meshStandardMaterial color={c} roughness={0.9} />
      </mesh>
      <mesh ref={fore} castShadow>
        <cylinderGeometry args={[0.062, 0.08, 1, 18]} />
        <meshStandardMaterial color={c} roughness={0.9} />
      </mesh>
      {band && (
        <mesh ref={thread}>
          <cylinderGeometry args={[0.058, 0.058, 0.03, 18, 1, true]} />
          <meshStandardMaterial color={band} roughness={0.7} side={THREE.DoubleSide} />
        </mesh>
      )}
      <mesh ref={hand} castShadow scale={[1, 0.85, 1.25]}>
        <sphereGeometry args={[0.058, 18, 14]} />
        <meshStandardMaterial color={C.skin} roughness={0.8} />
      </mesh>
    </>
  );
}

const TORSO_PROFILE = [
  [0.27, 0],
  [0.28, 0.06],
  [0.25, 0.2],
  [0.225, 0.36],
  [0.245, 0.5],
  [0.27, 0.6],
  [0.255, 0.68],
  [0.2, 0.75],
  [0.13, 0.8],
  [0.085, 0.82],
  [0.07, 0.86],
].map(([r, y]) => new THREE.Vector2(r, y));

/**
 * The whole person (chair included) lives in one group that spins around the
 * chair post. At the top of the page she turns to wave hello, on About she
 * faces you, and in the final scene she waves the whole time.
 */
function Girl() {
  const { section, night } = useNav();
  const sectionRef = useRef<SectionId>(section);
  sectionRef.current = section;
  const t0 = useRef(-1e9); // when the current greeting started (seconds)
  const person = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const nextMouse = useRef(0);
  const mouseEnd = useRef(0);
  const lookAmt = useRef(0);
  const scrolledFor = useRef(-1);
  const turnAmt = useRef(0);
  const waveAmt = useRef(0);
  const [hi, setHi] = useState(false);

  // The greeting starts on the first frame actually drawn after arriving, so a slow
  // first load never makes her miss it.
  const pending = useRef(true);
  const timers = useRef<number[]>([]);
  useEffect(() => {
    pending.current = section === "home" || section === "about";
    t0.current = -1e9;
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    if (section !== "home") setHi(false);
  }, [section]);
  useEffect(
    () => () => {
      timers.current.forEach((t) => window.clearTimeout(t));
    },
    [],
  );

  useFrame((_, dt) => {
    const sec = sectionRef.current;
    if (pending.current && (sec === "home" || sec === "about")) {
      pending.current = false;
      t0.current = nowSec() + (sec === "home" ? 0.5 : 0.3);
      if (sec === "home") {
        timers.current.push(window.setTimeout(() => setHi(true), 700));
        timers.current.push(window.setTimeout(() => setHi(false), 4200));
      }
    }
    const e = nowSec() - t0.current;
    let turn = 0;
    let wave = 0;
    if (sec === "contact") {
      turn = 1;
      wave = 1;
    } else if (sec === "home") {
      turn = e > 0.2 && e < 3.7 ? 1 : 0;
      wave = e > 0.7 && e < 3.4 ? 1 : 0;
    } else if (sec === "about") {
      turn = 1;
      wave = e > 0.6 && e < 2.4 ? 1 : 0;
    }
    turnAmt.current = THREE.MathUtils.damp(turnAmt.current, turn, 4.5, Math.min(dt, 0.05));
    waveAmt.current = THREE.MathUtils.damp(waveAmt.current, wave, 7, Math.min(dt, 0.05));
    if (person.current) person.current.rotation.y = FACE_CAMERA * turnAmt.current;

    // Small bits of life while she works: now and then she grabs the mouse and scrolls her code,
    // and when a chat notification pops up she glances over at the other monitor.
    const now = nowSec();
    const k = Math.min(dt, 0.05);
    const working = turnAmt.current < 0.15 && sec !== "contact";
    const pinging = now > activity.pingAt && now < activity.pingUntil;
    if (working) {
      if (nextMouse.current === 0) nextMouse.current = now + 4;
      if (now > nextMouse.current && !pinging) {
        mouseEnd.current = now + 2.6;
        nextMouse.current = now + 8 + Math.random() * 5;
        activity.scroll[1] += ROW_H * (1 + Math.floor(Math.random() * 3));
      }
    }
    const usingMouse = working && !pinging && now < mouseEnd.current;
    activity.mouse = THREE.MathUtils.damp(activity.mouse, usingMouse ? 1 : 0, 6, k);
    activity.mx = 0.06 * Math.sin(now * 3.1) * activity.mouse;
    activity.mz = 0.035 * Math.sin(now * 2.3 + 1) * activity.mouse;

    const looking = working && sec === "home" && now > activity.pingAt + 0.35 && now < activity.pingUntil - 0.6;
    lookAmt.current = THREE.MathUtils.damp(lookAmt.current, looking ? 1 : 0, 5, k);
    if (looking && scrolledFor.current !== activity.pingAt) {
      scrolledFor.current = activity.pingAt;
      activity.scroll[0] += ROW_H * 2; // the message shows up on the other screen
    }
    if (head.current) {
      head.current.rotation.y = 0.62 * lookAmt.current;
      head.current.rotation.x = 0.06 * lookAmt.current;
    }
  });

  const SH_R: V3 = [0.25, 1.43, -0.14];
  const SH_L: V3 = [-0.25, 1.43, -0.14];
  const rightHand = (): V3 => {
    const now = nowSec();
    const typeK = 1 - turnAmt.current;
    const typing: V3 = [0.19, 1.12 + 0.012 * Math.sin(now * 13), -0.8];
    const rest: V3 = [0.2, 0.93, -0.36];
    const wave: V3 = [0.62 + 0.12 * Math.sin(now * 10), 2.22, -0.1];
    const mouse: V3 = [0.75 + activity.mx, 1.17, -0.83 + activity.mz];
    const base = lerp3(lerp3(rest, typing, typeK), mouse, activity.mouse * typeK);
    return lerp3(base, wave, waveAmt.current);
  };
  const leftHand = (): V3 => {
    const now = nowSec();
    const typeK = 1 - turnAmt.current;
    const typing: V3 = [-0.17, 1.12 + 0.012 * Math.sin(now * 13 + 1.4), -0.8];
    const rest: V3 = [-0.2, 0.93, -0.36];
    return lerp3(rest, typing, typeK);
  };

  const outfit = night
    ? { top: "#6c69b8", trim: "#58559d", pants: "#b9aae9", shoe: "#f4a9c0", fuzzy: true } // pajamas and fuzzy slippers
    : { top: "#3a4670", trim: "#2c3659", pants: "#8fb3dc", shoe: "#fffaf3", fuzzy: false }; // navy sweatshirt, light jeans and sneakers
  const hairPhiStart = (3 * Math.PI) / 2 + 0.85; // leave a wedge open at the front for the face
  const hairPhiLen = Math.PI * 2 - 1.7;

  return (
    <>
      <Clickable section="about">
        <group position={PERSON_AT} ref={person}>
          {/* chair */}
          <Box p={[0, 0.6, 0]} s={[0.9, 0.12, 0.9]} c={C.chair} />
          <Box p={[0, 1.0, 0.43]} s={[0.78, 0.42, 0.08]} c={C.chair} />
          <Box p={[0, 0.3, 0]} s={[0.07, 0.5, 0.07]} c="#8d8aa5" />
          {[0, 1, 2, 3, 4].map((i) => {
            const a = (i / 5) * Math.PI * 2 + 0.3;
            return <Box key={i} p={[Math.cos(a) * 0.28, 0.05, Math.sin(a) * 0.28]} s={[0.5, 0.04, 0.07]} c="#8d8aa5" r={[0, -a, 0]} />;
          })}

          {/* torso: one smooth lathe-turned shape, oval in cross-section, leaning slightly */}
          <group position={[0, 0.72, -0.1]} rotation={[-0.1, 0, 0]} scale={[1, 1, 0.8]}>
            <mesh castShadow receiveShadow>
              <latheGeometry args={[TORSO_PROFILE, 36]} />
              <meshStandardMaterial color={outfit.top} roughness={0.95} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0.83, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.085, 0.028, 10, 24]} />
              <meshStandardMaterial color={outfit.trim} roughness={0.95} />
            </mesh>
            <mesh position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.265, 0.03, 10, 32]} />
              <meshStandardMaterial color={outfit.trim} roughness={0.95} />
            </mesh>
          </group>
          <Ball p={[0, 0.74, -0.05]} r={0.27} c={outfit.pants} sc={[1, 0.6, 0.9]} />
          <mesh position={[0, 1.68, -0.18]} castShadow>
            <cylinderGeometry args={[0.055, 0.065, 0.16, 16]} />
            <meshStandardMaterial color={C.skin} roughness={0.8} />
          </mesh>
          {night && (
            // a little moon on the pajama top
            <Ball p={[0.1, 1.3, -0.33]} r={0.07} c="#ffe08a" sc={[1, 1, 0.3]} />
          )}

          {/* head */}
          <group position={[0, 1.95, -0.25]} ref={head}>
            <Ball p={[0, 0, 0]} r={0.29} c={C.skin} />
            <Ball p={[-0.28, -0.02, 0.03]} r={0.045} c={C.skin} />
            <Ball p={[0.28, -0.02, 0.03]} r={0.045} c={C.skin} />
            {/* small gold hoop earrings */}
            {[-1, 1].map((sx) => (
              <mesh key={sx} position={[sx * 0.283, -0.1, -0.035]}>
                <torusGeometry args={[0.033, 0.0065, 8, 20]} />
                <meshStandardMaterial color="#f0c25a" roughness={0.35} metalness={0.4} />
              </mesh>
            ))}
            {/* face */}
            <Ball p={[-0.1, -0.01, -0.265]} r={0.034} c="#2b2220" />
            <Ball p={[0.1, -0.01, -0.265]} r={0.034} c="#2b2220" />
            <Ball p={[-0.17, -0.08, -0.235]} r={0.04} c="#f4a99a" sc={[1, 0.6, 0.4]} />
            <Ball p={[0.17, -0.08, -0.235]} r={0.04} c="#f4a99a" sc={[1, 0.6, 0.4]} />
            <mesh position={[0, -0.1, -0.272]} rotation={[0, 0, Math.PI]}>
              <torusGeometry args={[0.045, 0.009, 8, 16, Math.PI]} />
              <meshStandardMaterial color="#8a4b45" roughness={0.6} />
            </mesh>
            {/* hair: top cap with an open front, a back curtain down to the shoulders, side locks */}
            <mesh position={[0, 0.03, 0.03]} castShadow>
              <sphereGeometry args={[0.315, 40, 28, hairPhiStart, hairPhiLen, 0, Math.PI * 0.74]} />
              <meshStandardMaterial color={C.hair} roughness={0.8} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0.03, 0.01]} castShadow>
              <sphereGeometry args={[0.318, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.33]} />
              <meshStandardMaterial color={C.hair} roughness={0.8} />
            </mesh>
            <mesh position={[0, -0.12, 0.27]} scale={[1, 1.1, 0.55]} castShadow>
              <sphereGeometry args={[0.32, 32, 24]} />
              <meshStandardMaterial color={C.hair} roughness={0.8} />
            </mesh>
            {[-1, 1].map((sx) => (
              <mesh key={sx} position={[sx * 0.27, -0.2, 0.06]} castShadow>
                <capsuleGeometry args={[0.065, 0.26, 6, 12]} />
                <meshStandardMaterial color={C.hair} roughness={0.8} />
              </mesh>
            ))}
          </group>

          {/* arms (animated, they bend at the elbow) */}
          <DynArm shoulder={SH_L} side={-1} c={outfit.top} getHand={leftHand} />
          <DynArm shoulder={SH_R} side={1} c={outfit.top} getHand={rightHand} />

          {/* legs: tapered thigh and shin, knee, shoe */}
          {([-1, 1] as const).map((sd) => (
            <group key={sd}>
              <Bone from={[sd * 0.13, 0.76, -0.1]} to={[sd * 0.13, 0.8, -0.58]} rA={0.125} rB={0.1} c={outfit.pants} />
              <Ball p={[sd * 0.13, 0.8, -0.58]} r={0.102} c={outfit.pants} />
              <Bone from={[sd * 0.13, 0.8, -0.58]} to={[sd * 0.13, 0.16, -0.62]} rA={0.098} rB={0.068} c={outfit.pants} />
              <mesh position={[sd * 0.13, 0.1, -0.55]} scale={[0.9, 0.6, 1.7]} castShadow>
                <sphereGeometry args={[0.1, 24, 18]} />
                <meshStandardMaterial color={outfit.shoe} roughness={outfit.fuzzy ? 1 : 0.6} />
              </mesh>
            </group>
          ))}
        </group>
      </Clickable>

      {hi && (
        <Html position={[0.7, 2.85, -0.8]} center zIndexRange={[20, 0]} style={{ pointerEvents: "none" }}>
          <div className="bubble">Hi, I&apos;m Indrayani!</div>
        </Html>
      )}
    </>
  );
}

function Board() {
  return (
    <group position={[2.45, 2.95, -2.55]}>
      <RoundedBox args={[2.5, 1.55, 0.1]} radius={0.1} smoothness={4} castShadow receiveShadow>
        <meshStandardMaterial color="#e8d8ae" roughness={0.8} />
      </RoundedBox>
      <RoundedBox args={[2.3, 1.35, 0.06]} radius={0.07} smoothness={4} position={[0, 0, 0.03]} receiveShadow>
        <meshStandardMaterial color="#a8927e" roughness={0.95} />
      </RoundedBox>
      <group position={[0, 0, 0.06]}>
        <Paper p={[-0.86, 0.08, 0.004]} r={0.03} bg="#f3f1ec" seed={3} pin={false} />
        <Paper p={[-0.7, 0.14, 0.012]} r={-0.07} bg="#a9c4ea" seed={7} />
        <Paper p={[0.76, -0.2, 0.004]} r={0.08} bg="#f1f1f1" seed={11} size={[0.56, 0.7]} />
      </group>
    </group>
  );
}

function drawMeadow(ctx: CanvasRenderingContext2D, w: number, h: number) {
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.7);
  sky.addColorStop(0, "#4f9be0");
  sky.addColorStop(1, "#bfe3f7");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // big puffy clouds
  const cloud = (x: number, y: number, s: number) => {
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    [[0, 0, 34], [30, -12, 40], [66, 0, 32], [30, 14, 36], [-6, 12, 24], [64, 14, 26]].forEach(([dx, dy, r]) => {
      ctx.beginPath();
      ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = "rgba(190,214,236,0.55)";
    ctx.beginPath();
    ctx.ellipse(x + 32 * s, y + 34 * s, 58 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  cloud(30, 70, 1.5);
  cloud(150, 150, 1.1);
  cloud(10, 190, 0.8);
  // far hill
  ctx.fillStyle = "#7fbf7a";
  ctx.beginPath();
  ctx.moveTo(0, h * 0.62);
  ctx.quadraticCurveTo(w * 0.35, h * 0.5, w * 0.7, h * 0.6);
  ctx.quadraticCurveTo(w * 0.9, h * 0.65, w, h * 0.58);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.fill();
  // little cottage on the far hill
  const hx = w * 0.62, hy = h * 0.575;
  ctx.fillStyle = "#f6ead2";
  ctx.fillRect(hx, hy, 36, 24);
  ctx.fillStyle = "#d9626f";
  ctx.beginPath();
  ctx.moveTo(hx - 5, hy);
  ctx.lineTo(hx + 18, hy - 20);
  ctx.lineTo(hx + 41, hy);
  ctx.fill();
  ctx.fillStyle = "#8a5a3b";
  ctx.fillRect(hx + 14, hy + 9, 9, 15);
  // near hill
  ctx.fillStyle = "#4ea35a";
  ctx.beginPath();
  ctx.moveTo(0, h * 0.78);
  ctx.quadraticCurveTo(w * 0.4, h * 0.66, w, h * 0.8);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.fill();
  // grass strokes and flowers
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) {
    const x = rnd() * w, y = h * 0.74 + rnd() * h * 0.26;
    ctx.strokeStyle = rnd() > 0.5 ? "#3d8c4b" : "#6cbf6a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rnd() - 0.5) * 6, y - 8 - rnd() * 8);
    ctx.stroke();
  }
  const cols = ["#ffffff", "#f4d58d", "#f2a490", "#c4b5ef"];
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath();
    ctx.arc(rnd() * w, h * 0.8 + rnd() * h * 0.2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function ShelfPhoto() {
  // an original painted meadow scene, drawn in code
  const tex = useCanvasTexture(drawMeadow, 300, 370);
  return (
    <mesh position={[0, 0, 0.055]}>
      <planeGeometry args={[0.3, 0.37]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
}

function Shelf() {
  const books: [number, number, string][] = [
    [0.12, 0.5, "#9ad1c9"],
    [0.1, 0.42, "#f2877a"],
    [0.14, 0.55, "#c4b5ef"],
    [0.1, 0.45, "#f4d58d"],
  ];
  let x = -0.88;
  return (
    <Clickable section="education" position={[-1.85, 2.75, -2.4]}>
      <Box p={[0, 0, 0]} s={[1.9, 0.07, 0.4]} c={C.frame} />
      {books.map(([w, h, col], i) => {
        const cx = x + w / 2;
        x += w + 0.015;
        return <Box key={i} p={[cx, 0.035 + h / 2, 0]} s={[w, h, 0.3]} c={col} />;
      })}
      {/* small framed picture */}
      <group position={[0.22, 0.035 + 0.23, 0.02]} rotation={[-0.06, 0, 0]}>
        <Box p={[0, 0, 0]} s={[0.4, 0.46, 0.05]} c="#e0c08f" />
        <Box p={[0, 0, 0.012]} s={[0.35, 0.41, 0.04]} c="#c99c6b" />
        <Suspense fallback={null}>
          <ShelfPhoto />
        </Suspense>
      </group>
      {/* grad cap resting on the shelf beside the frame */}
      <group position={[-0.17, 0.035 - 0.01 * 0.5, 0.02]} rotation={[0, 0.35, 0]} scale={0.5}>
        <Box p={[0, 0.08, 0]} s={[0.3, 0.14, 0.2]} c="#243b6b" />
        <Box p={[0, 0.17, 0]} s={[0.62, 0.035, 0.62]} c="#2f4a85" r={[0, 0.78, 0]} />
        <Ball p={[0, 0.2, 0]} r={0.025} c="#f4d58d" />
        <Box p={[0.22, 0.115, 0.2]} s={[0.02, 0.1, 0.02]} c="#f4d58d" />
        <Ball p={[0.22, 0.05, 0.2]} r={0.03} c="#f4d58d" sc={[1, 1.3, 1]} />
      </group>
      {/* cactus */}
      <mesh position={[0.72, 0.14, 0]} castShadow>
        <cylinderGeometry args={[0.13, 0.1, 0.2, 20]} />
        <meshStandardMaterial color={C.pot} roughness={0.7} />
      </mesh>
      <mesh position={[0.72, 0.4, 0]} castShadow>
        <capsuleGeometry args={[0.07, 0.2, 6, 12]} />
        <meshStandardMaterial color={C.leaf} roughness={0.8} />
      </mesh>
      <mesh position={[0.81, 0.38, 0]} rotation={[0, 0, -0.5]} castShadow>
        <capsuleGeometry args={[0.04, 0.1, 6, 12]} />
        <meshStandardMaterial color={C.leaf} roughness={0.8} />
      </mesh>
    </Clickable>
  );
}

/* vision board: cartoon cut-out cards for the things she likes, drawn on one canvas, no photos */
function drawVision(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const TAU = Math.PI * 2;
  // sage board with a faint dot texture
  ctx.fillStyle = "#74a398";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  for (let y = 18, r = 0; y < h; y += 36, r++) for (let x = 18 + (r % 2) * 18; x < w; x += 36) {
    ctx.beginPath();
    ctx.arc(x, y, 2.4, 0, TAU);
    ctx.fill();
  }
  const font = (px: number) => `600 ${px}px Caveat, 'Comic Sans MS', cursive`;
  const circle = (x: number, y: number, r: number, c: string) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  };
  const rrect = (x: number, y: number, rw: number, rh: number, r: number, c: string) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.roundRect(x, y, rw, rh, r);
    ctx.fill();
  };
  const sparkle = (x: number, y: number, r: number, c: string) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.fill();
  };
  const star = (x: number, y: number, r: number, c: string, rot = 0) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = c;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 ? r * 0.45 : r;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      ctx[i ? "lineTo" : "moveTo"](Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  const heart = (x: number, y: number, r: number, c: string, rot = 0) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(r / 50, r / 50);
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(0, 38);
    ctx.bezierCurveTo(-64, -4, -36, -50, 0, -18);
    ctx.bezierCurveTo(36, -50, 64, -4, 0, 38);
    ctx.fill();
    ctx.restore();
  };
  const shadow = (on: boolean) => {
    ctx.shadowColor = on ? "rgba(15,40,35,0.38)" : "transparent";
    ctx.shadowBlur = on ? 14 : 0;
    ctx.shadowOffsetY = on ? 6 : 0;
  };

  /* ---- little illustrations, drawn around (0,0) inside a 238px square ---- */
  const art = {
    guitar() {
      ctx.save();
      ctx.rotate(0.55);
      ctx.scale(0.8, 0.8);
      rrect(-9, -125, 18, 100, 3, "#7a4a2b");
      rrect(-15, -152, 30, 34, 7, "#4a3126");
      [[-21, -144], [-21, -128], [21, -144], [21, -128]].forEach(([x, y]) => circle(x, y, 5, "#f1d58a"));
      ctx.strokeStyle = "#8a5a35";
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(0, -8, 42, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 46, 58, 0, TAU);
      ctx.stroke();
      circle(0, -8, 42, "#e0a05f");
      circle(0, 46, 58, "#e0a05f");
      circle(0, 34, 17, "#4a3126");
      ctx.strokeStyle = "#c27a48";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 34, 22, 0, TAU);
      ctx.stroke();
      rrect(-22, 74, 44, 9, 3, "#4a3126");
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = 1.6;
      [-5, 0, 5].forEach((x) => {
        ctx.beginPath();
        ctx.moveTo(x, -125);
        ctx.lineTo(x, 78);
        ctx.stroke();
      });
      ctx.restore();
    },
    cupcake() {
      ctx.save();
      ctx.scale(1.05, 1.05);
      ctx.fillStyle = "#f58fa6";
      ctx.beginPath();
      ctx.moveTo(-48, 14);
      ctx.lineTo(48, 14);
      ctx.lineTo(36, 88);
      ctx.lineTo(-36, 88);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 5;
      [-26, -9, 9, 26].forEach((x) => {
        ctx.beginPath();
        ctx.moveTo(x, 18);
        ctx.lineTo(x * 0.75, 86);
        ctx.stroke();
      });
      ctx.fillStyle = "#fff0f5";
      ctx.beginPath();
      ctx.ellipse(0, 8, 56, 24, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#ffd6e2";
      ctx.beginPath();
      ctx.ellipse(0, -16, 42, 22, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#fff0f5";
      ctx.beginPath();
      ctx.ellipse(0, -36, 28, 17, 0, 0, TAU);
      ctx.fill();
      circle(0, -58, 12, "#e0434f");
      ctx.strokeStyle = "#5b8f55";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -68);
      ctx.quadraticCurveTo(6, -80, 16, -80);
      ctx.stroke();
      [["#9fcbf0", -24, -20, 0.5], ["#fbe58a", 14, -26, -0.6], ["#a8dba0", -6, 6, 1.1], ["#f9c27f", 28, 2, 0.2]].forEach(([c, x, y, r]) => {
        ctx.save();
        ctx.translate(x as number, y as number);
        ctx.rotate(r as number);
        rrect(-7, -2.5, 14, 5, 2.5, c as string);
        ctx.restore();
      });
      ctx.restore();
    },
    camera() {
      ctx.save();
      ctx.scale(1.05, 1.05);
      rrect(-30, -62, 60, 30, 8, "#3f4a6b");
      rrect(44, -56, 28, 18, 4, "#ffd666");
      rrect(-84, -42, 168, 108, 16, "#4a5578");
      rrect(-84, -42, 168, 26, 14, "#6b7aa8");
      circle(0, 18, 46, "#2c3350");
      circle(0, 18, 38, "#cfd6ee");
      circle(0, 18, 28, "#5a7bd8");
      circle(0, 18, 14, "#3550a8");
      circle(-9, 8, 7, "rgba(255,255,255,0.85)");
      circle(-62, -26, 6, "#f58fa6");
      ctx.restore();
    },
    plane() {
      ctx.fillStyle = "#ffffff";
      [[-70, -72, 26], [-48, -62, 20], [68, 66, 28], [90, 76, 18]].forEach(([x, y, r]) => circle(x, y, r, "#ffffff"));
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.setLineDash([1, 11]);
      ctx.beginPath();
      ctx.moveTo(-112, 78);
      ctx.bezierCurveTo(-96, 118, -20, 108, -34, 52);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.save();
      ctx.rotate(-0.38);
      ctx.fillStyle = "#e3ecf7";
      ctx.beginPath();
      ctx.moveTo(-4, -4);
      ctx.lineTo(-38, -54);
      ctx.lineTo(-16, -54);
      ctx.lineTo(30, -4);
      ctx.fill();
      ctx.fillStyle = "#fffdf8";
      ctx.beginPath();
      ctx.ellipse(0, 0, 82, 19, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#f58fa6";
      ctx.beginPath();
      ctx.moveTo(-70, -6);
      ctx.lineTo(-96, -46);
      ctx.lineTo(-58, -8);
      ctx.fill();
      ctx.fillStyle = "#d7e4f4";
      ctx.beginPath();
      ctx.moveTo(-8, 6);
      ctx.lineTo(-48, 62);
      ctx.lineTo(-22, 62);
      ctx.lineTo(26, 6);
      ctx.fill();
      [-34, -16, 2, 20, 38].forEach((x) => circle(x, -3, 4.5, "#7fb2e0"));
      ctx.strokeStyle = "#f58fa6";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-60, 9);
      ctx.lineTo(70, 9);
      ctx.stroke();
      ctx.restore();
    },
    globe() {
      ctx.strokeStyle = "#9a6b3f";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(0, 8, 76, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
      rrect(-30, 88, 60, 10, 5, "#9a6b3f");
      circle(0, 0, 64, "#7fc8e8");
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, 64, 0, TAU);
      ctx.clip();
      ctx.fillStyle = "#8fd08a";
      ctx.beginPath();
      ctx.ellipse(-24, -14, 26, 20, 0.4, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(26, 22, 22, 28, -0.3, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(30, -34, 14, 10, 0.2, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 28, 64, 0, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-64, 0);
      ctx.lineTo(64, 0);
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.translate(56, -58);
      ctx.fillStyle = "#f2677f";
      ctx.beginPath();
      ctx.arc(0, -14, 22, Math.PI * 0.85, Math.PI * 0.15);
      ctx.lineTo(0, 30);
      ctx.closePath();
      ctx.fill();
      circle(0, -14, 8, "#fffdf8");
      ctx.restore();
    },
    car() {
      circle(72, -66, 24, "#ffd666");
      circle(-60, -62, 18, "#ffffff");
      circle(-40, -70, 24, "#ffffff");
      circle(-18, -62, 16, "#ffffff");
      rrect(-120, 54, 240, 70, 0, "#6b7089");
      ctx.fillStyle = "#fffdf8";
      [-90, -30, 30, 90].forEach((x) => ctx.fillRect(x - 14, 92, 28, 5));
      ctx.fillStyle = "#f2877a";
      ctx.beginPath();
      ctx.moveTo(-44, -2);
      ctx.lineTo(-28, -38);
      ctx.lineTo(34, -38);
      ctx.lineTo(58, -2);
      ctx.closePath();
      ctx.fill();
      rrect(-80, -6, 160, 52, 16, "#f2877a");
      ctx.fillStyle = "#cfeaf5";
      ctx.beginPath();
      ctx.moveTo(-36, -8);
      ctx.lineTo(-23, -32);
      ctx.lineTo(-3, -32);
      ctx.lineTo(-3, -8);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(6, -8);
      ctx.lineTo(6, -32);
      ctx.lineTo(28, -32);
      ctx.lineTo(46, -8);
      ctx.fill();
      circle(-46, 46, 19, "#3a3a4a");
      circle(-46, 46, 8, "#e0e0e8");
      circle(46, 46, 19, "#3a3a4a");
      circle(46, 46, 8, "#e0e0e8");
      circle(76, 12, 7, "#ffd666");
      circle(-76, 14, 5, "#e0434f");
    },
    dumbbell() {
      ctx.save();
      ctx.rotate(-0.4);
      rrect(-74, -7, 148, 14, 7, "#8a8fa8");
      rrect(-76, -44, 26, 88, 8, "#4a5578");
      rrect(50, -44, 26, 88, 8, "#4a5578");
      rrect(-102, -32, 24, 64, 8, "#6b7aa8");
      rrect(78, -32, 24, 64, 8, "#6b7aa8");
      ctx.restore();
      sparkle(-84, -64, 12, "#ffffff");
      sparkle(86, 60, 14, "#ffffff");
      sparkle(80, -70, 8, "#fff6c2");
    },
    laptop() {
      rrect(-72, -64, 144, 96, 10, "#3d4260");
      const cols = ["#f2a490", "#9ad1c9", "#c4b5ef", "#f4d58d", "#a8d5f2"];
      for (let i = 0; i < 6; i++) rrect(-56 + (i % 2) * 10, -48 + i * 14, 40 + ((i * 37) % 50), 6, 3, cols[i % 5]);
      rrect(-92, 36, 184, 14, 7, "#cfd3e6");
      heart(52, -34, 14, "#f58fa6");
      circle(92, 60, 0, "#fff");
    },
    hills() {
      ctx.fillStyle = "#ffd9b8";
      ctx.fillRect(-119, -119, 238, 160);
      circle(30, -20, 44, "#fff3c4");
      ctx.fillStyle = "#c9b3ec";
      ctx.beginPath();
      ctx.ellipse(-60, 80, 130, 62, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#8fcfc4";
      ctx.beginPath();
      ctx.ellipse(70, 92, 140, 56, 0, 0, TAU);
      ctx.fill();
    },
  };

  const polaroid = (cx: number, cy: number, rot: number, bg: string, draw: () => void, tape: string) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    shadow(true);
    rrect(-135, -150, 270, 300, 8, "#fffdf8");
    shadow(false);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-119, -134, 238, 238);
    ctx.clip();
    ctx.fillStyle = bg;
    ctx.fillRect(-119, -134, 238, 238);
    ctx.translate(0, -15);
    draw();
    ctx.restore();
    ctx.save();
    ctx.translate(0, -150);
    ctx.rotate(0.05);
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = tape;
    ctx.fillRect(-48, -14, 96, 30);
    ctx.strokeStyle = "rgba(255,255,255,0.55)";
    ctx.lineWidth = 6;
    for (let x = -60; x < 60; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, 16);
      ctx.lineTo(x + 30, -14);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
  };

  const sticky = (cx: number, cy: number, rot: number, sw: number, sh: number, c: string, lines: string[], px: number, pin: string) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    shadow(true);
    rrect(-sw / 2, -sh / 2, sw, sh, 8, c);
    shadow(false);
    rrect(-sw / 2, sh / 2 - 26, sw, 26, 8, "rgba(0,0,0,0.06)");
    ctx.fillStyle = "#43342f";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = font(px);
    lines.forEach((ln, i) => ctx.fillText(ln, 0, 8 + (i - (lines.length - 1) / 2) * (px * 0.95)));
    circle(0, -sh / 2 + 20, 13, pin);
    circle(-4, -sh / 2 + 16, 4, "rgba(255,255,255,0.55)");
    ctx.restore();
  };

  // row 1
  polaroid(168, 185, -0.05, "#f9c9b6", art.guitar, "#f7e08a");
  sticky(478, 150, 0.06, 230, 200, "#fbe38a", ["dream", "big"], 62, "#e0566a");
  polaroid(790, 195, 0.04, "#bfe3f5", art.plane, "#c4b5ef");
  polaroid(1100, 182, -0.04, "#dccff6", art.camera, "#f7b99a");
  sticky(1385, 170, 0.07, 240, 210, "#f7b6c6", ["you got", "this"], 58, "#8f7fd6");
  // row 2
  sticky(160, 520, -0.05, 230, 200, "#cfe8df", ["keep", "going"], 62, "#e0566a");
  polaroid(472, 538, 0.05, "#bddcf0", art.car, "#f7e08a");
  polaroid(790, 545, -0.04, "#fbe7a6", art.globe, "#9fd8c9");
  polaroid(1100, 532, 0.05, "#cfe8df", art.cupcake, "#f7b6c6");
  sticky(1388, 520, -0.04, 240, 210, "#a9c9ee", ["trust the", "process"], 56, "#e0566a");
  // row 3
  polaroid(168, 858, 0.04, "#f7c7d4", art.dumbbell, "#9fd8c9");
  polaroid(480, 866, -0.05, "#e9dffb", art.laptop, "#f7e08a");
  sticky(800, 858, 0.03, 320, 200, "#fbd3b6", ["good things", "are coming"], 56, "#8f7fd6");
  sticky(1100, 870, -0.05, 240, 210, "#e4d6fa", ["believe in", "yourself"], 54, "#e0566a");
  polaroid(1390, 856, 0.05, "#ffd9b8", art.hills, "#c4b5ef");

  // stickers between the cards
  star(315, 345, 30, "#ffd666", 0.2);
  heart(640, 352, 28, "#f58fa6", 0.2);
  star(955, 360, 24, "#fff6c2", -0.3);
  heart(1240, 350, 26, "#f9c27f", -0.2);
  star(310, 700, 24, "#fff6c2", 0.3);
  heart(630, 704, 26, "#fbe58a", 0.15);
  star(1245, 700, 30, "#f7b6c6", -0.2);
  heart(1255, 990, 24, "#ffffff", 0.2);
  star(640, 990, 22, "#ffd666", 0.2);
  [[50, 360, 16], [900, 360, 12], [1500, 360, 18], [50, 700, 14], [960, 700, 16], [1500, 700, 14], [320, 1000, 14], [980, 1000, 12], [1500, 1000, 16]].forEach(([x, y, r]) => sparkle(x, y, r, "#ffffff"));
}

function VisionBoard() {
  const tex = useCanvasTexture(drawVision, 1536, 1020);
  return (
    <mesh position={[0.058, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
      <planeGeometry args={[1.5, 0.996]} />
      <meshBasicMaterial map={tex} toneMapped={false} />
    </mesh>
  );
}

function Frame() {
  return (
    <Clickable section="hobbies" position={[-3.52, 2.7, 0.3]}>
      <Box p={[0, 0, 0]} s={[0.07, 1.25, 1.75]} c={C.frame} />
      <Box p={[0.03, 0, 0]} s={[0.04, 1.05, 1.55]} c="#fffaf3" />
      <VisionBoard />
    </Clickable>
  );
}

function Pennants() {
  const n = 7;
  const z0 = -1.1;
  const z1 = 1.7;
  const yAt = (t: number) => 4.2 - 0.3 * Math.sin(t * Math.PI);
  const zAt = (t: number) => z0 + (z1 - z0) * t;
  const cols = ["#f2a490", "#9ad1c9", "#c4b5ef", "#f4d58d", "#f7b6c6", "#a8d5f2", "#bfe0a0"];
  const curve = useMemo(
    () => new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => new THREE.Vector3(-3.49, yAt(i / 11), zAt(i / 11)))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const tri = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.15, 0);
    s.lineTo(0.15, 0);
    s.lineTo(0, -0.38);
    s.closePath();
    return new THREE.ShapeGeometry(s);
  }, []);
  const flags = useRef<(THREE.Group | null)[]>([]);
  useFrame(() => {
    const t = nowSec();
    flags.current.forEach((g, i) => {
      if (g) g.rotation.x = Math.sin(t * 1.1 + i * 0.9) * 0.05;
    });
  });
  return (
    <group>
      <mesh>
        <tubeGeometry args={[curve, 40, 0.012, 6, false]} />
        <meshStandardMaterial color="#d7bb92" roughness={0.9} />
      </mesh>
      {Array.from({ length: n }, (_, i) => {
        const t = (i + 0.5) / n;
        return (
          <group key={i} position={[-3.485, yAt(t), zAt(t)]} ref={(g) => (flags.current[i] = g)}>
            <mesh geometry={tri} rotation={[0, Math.PI / 2, 0]} castShadow>
              <meshStandardMaterial color={cols[i % cols.length]} roughness={0.9} side={THREE.DoubleSide} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function WallDecor() {
  return (
    <>
      <Frame />
      <Pennants />
    </>
  );
}

function MusicBox() {
  const { musicPlaying: playing, openMusic, section } = useNav();
  const musicPlaying = playing && section !== "contact";
  const crank = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (crank.current && musicPlaying) crank.current.rotation.z += dt * 3;
  });
  return (
    <Clickable
      section="music"
      position={[-1.35, 1.2, -1.95]}
      onActivate={() => {
        const wasPlaying = spotify.playing;
        const handled = spotify.toggle();
        // If the browser or Spotify needs a tap inside the player first, show the player.
        if (!handled || !wasPlaying) window.setTimeout(() => !spotify.playing && openMusic(), handled ? 1500 : 0);
      }}
    >
      <Box p={[0, 0, 0]} s={[0.42, 0.34, 0.34]} c="#f0b04a" />
      <Box p={[0, 0.19, 0]} s={[0.46, 0.04, 0.38]} c="#fffaf3" />
      <mesh position={[0, 0, 0.175]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.02, 24]} />
        <meshStandardMaterial color="#3a3f55" roughness={0.6} />
      </mesh>
      <mesh position={[0.22, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.015, 0.015, 0.08, 10]} />
        <meshStandardMaterial color="#8d8aa5" />
      </mesh>
      <mesh ref={crank} position={[0.27, 0.02, 0]}>
        <boxGeometry args={[0.02, 0.12, 0.02]} />
        <meshStandardMaterial color="#8d8aa5" />
      </mesh>
      {musicPlaying && (
        <Html position={[0, 0.35, 0]} center zIndexRange={[5, 0]} style={{ pointerEvents: "none" }}>
          <div className="notes" aria-hidden>
            <span>♪</span>
            <span>♫</span>
            <span>♪</span>
            <span>♬</span>
            <span>♫</span>
          </div>
        </Html>
      )}
    </Clickable>
  );
}

/** A cork coaster with a coffee mug on top. Clicking it opens Connect. */
function Letter() {
  return (
    <Clickable section="contact" position={[1.5, 1.065, -1.4]}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[0.19, 0.19, 0.02, 32]} />
        <meshStandardMaterial color="#d9b98c" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.0105, 0]}>
        <cylinderGeometry args={[0.15, 0.15, 0.002, 32]} />
        <meshStandardMaterial color="#c79f6d" roughness={0.9} />
      </mesh>
      <group position={[0, 0.115, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.105, 0.09, 0.19, 28]} />
          <meshStandardMaterial color="#fffaf3" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.0955, 0]}>
          <cylinderGeometry args={[0.092, 0.092, 0.004, 28]} />
          <meshStandardMaterial color="#6b4430" roughness={0.3} />
        </mesh>
        <mesh position={[0.112, 0.0, 0]}>
          <torusGeometry args={[0.052, 0.015, 8, 18]} />
          <meshStandardMaterial color="#fffaf3" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.045, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.03, 0.01, 8, 12, Math.PI * 1.4]} />
          <meshStandardMaterial color="#f2877a" roughness={0.5} />
        </mesh>
      </group>
    </Clickable>
  );
}

function Leaf({ h, w, k, yaw, lean, c }: { h: number; w: number; k: number; yaw: number; lean: number; c: string }) {
  // a pointed leaf that arches outward: the flat blade is bent along its length
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, h, 6, 14);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = (p.getY(i) + h / 2) / h; // 0 at the base, 1 at the tip
      const taper = Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.04)) ** 0.7; // narrow at both ends
      p.setX(i, p.getX(i) * taper);
      p.setZ(i, k * t * t * h * 0.6 + Math.abs(p.getX(i)) * 0.25); // arch + slight fold along the midrib
      p.setY(i, t * h);
    }
    g.computeVertexNormals();
    return g;
  }, [h, w, k]);
  return (
    <mesh geometry={geo} rotation={[lean, yaw, 0, "YXZ"]} castShadow receiveShadow>
      <meshStandardMaterial color={c} roughness={0.7} side={THREE.DoubleSide} />
    </mesh>
  );
}

function Plant() {
  const leaves = useMemo(() => {
    const out: { h: number; w: number; k: number; yaw: number; lean: number; c: string }[] = [];
    const n = 11;
    for (let i = 0; i < n; i++) {
      const r = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const rr = Math.abs(r);
      out.push({
        h: 0.75 + rr * 0.45,
        w: 0.26 + (1 - rr) * 0.1,
        k: 0.9 + rr * 0.7,
        yaw: (i / n) * Math.PI * 2 + rr * 0.4,
        lean: 0.12 + (i % 3) * 0.14,
        c: ["#4fa23f", "#66b556", "#79c25a"][i % 3],
      });
    }
    return out;
  }, []);
  return (
    <group position={[3.55, 0, -1.7]}>
      {/* saucer, pot, rim and soil */}
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <cylinderGeometry args={[0.36, 0.38, 0.06, 32]} />
        <meshStandardMaterial color="#d9cdbb" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.4, 0.3, 0.56, 32]} />
        <meshStandardMaterial color="#e8896a" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.63, 0]} castShadow>
        <cylinderGeometry args={[0.43, 0.41, 0.09, 32]} />
        <meshStandardMaterial color="#e8896a" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.666, 0]}>
        <cylinderGeometry args={[0.37, 0.37, 0.02, 32]} />
        <meshStandardMaterial color="#5a3b2b" roughness={1} />
      </mesh>
      <group position={[0, 0.67, 0]}>
        {leaves.map((l, i) => (
          <Leaf key={i} {...l} />
        ))}
      </group>
    </group>
  );
}

function FairyLights() {
  const bulbs = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const t = i / 11;
        return [-3.4 + t * 7.4, 4.5 - Math.sin(t * Math.PI) * 0.2, -2.55] as V3;
      }),
    [],
  );
  const cols = ["#f4d58d", "#f2a490", "#9ad1c9", "#c4b5ef"];
  return (
    <group>
      {bulbs.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.06, 12, 10]} />
          <meshStandardMaterial color={cols[i % 4]} emissive={cols[i % 4]} emissiveIntensity={0.8} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ connect scene */
// screen-right and toward-camera directions on the floor plane for the contact camera
const RX = [0.809, 0, -0.588];
const DZ = [0.588, 0, 0.809];
const at = (rx: number, y: number, dz = 0): V3 => [
  PERSON_AT[0] + RX[0] * rx + DZ[0] * dz,
  y,
  PERSON_AT[2] + RX[2] * rx + DZ[2] * dz,
];

function Floaty({ p, phase = 0, amp = 0.08, spin = 0, children }: { p: V3; phase?: number; amp?: number; spin?: number; children: ReactNode }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (!g.current) return;
    const t = nowSec();
    g.current.position.y = p[1] + Math.sin(t * 1.6 + phase) * amp;
    if (spin) g.current.rotation.y = t * spin + phase;
    else g.current.rotation.z = Math.sin(t * 1.2 + phase) * 0.08;
  });
  return (
    <group ref={g} position={p}>
      {children}
    </group>
  );
}

function Solid({ c, emissive = 0.15 }: { c: string; emissive?: number }) {
  return <meshStandardMaterial color={c} emissive={c} emissiveIntensity={emissive} roughness={0.55} />;
}

function Heart() {
  const geo = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(0, -0.5);
    sh.bezierCurveTo(-0.9, 0.05, -0.55, 0.65, 0, 0.3);
    sh.bezierCurveTo(0.55, 0.65, 0.9, 0.05, 0, -0.5);
    return new THREE.ExtrudeGeometry(sh, { depth: 0.18, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 20 });
  }, []);
  return (
    <mesh geometry={geo} scale={0.5} castShadow>
      <Solid c="#f2677f" />
    </mesh>
  );
}

function Star() {
  const geo = useMemo(() => {
    const sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.2 : 0.5;
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    sh.closePath();
    return new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 });
  }, []);
  return (
    <mesh geometry={geo} castShadow>
      <Solid c="#ffcf4d" emissive={0.25} />
    </mesh>
  );
}

function CodeSign() {
  const bar = (p: V3, s: V3, r: number, c = "#fffaf3") => (
    <mesh position={p} rotation={[0, 0, r]} castShadow>
      <boxGeometry args={s} />
      <Solid c={c} emissive={0.2} />
    </mesh>
  );
  return (
    <group>
      <mesh castShadow>
        <boxGeometry args={[1.5, 0.8, 0.1]} />
        <Solid c="#7e63d6" />
      </mesh>
      <group position={[0, 0, 0.07]}>
        {bar([-0.45, 0.1, 0], [0.34, 0.07, 0.04], 0.75)}
        {bar([-0.45, -0.1, 0], [0.34, 0.07, 0.04], -0.75)}
        {bar([0.45, 0.1, 0], [0.34, 0.07, 0.04], -0.75)}
        {bar([0.45, -0.1, 0], [0.34, 0.07, 0.04], 0.75)}
        {bar([0, 0, 0], [0.5, 0.07, 0.04], 1.1, "#f4d58d")}
      </group>
    </group>
  );
}

function MusicNote() {
  return (
    <group>
      <mesh position={[0, 0, 0]} scale={[1.2, 0.9, 0.6]} castShadow>
        <sphereGeometry args={[0.16, 20, 16]} />
        <Solid c="#3b3f66" />
      </mesh>
      <mesh position={[0.17, 0.32, 0]} castShadow>
        <boxGeometry args={[0.045, 0.64, 0.06]} />
        <Solid c="#3b3f66" />
      </mesh>
      <mesh position={[0.3, 0.55, 0]} rotation={[0, 0, -0.6]} castShadow>
        <boxGeometry args={[0.25, 0.07, 0.06]} />
        <Solid c="#3b3f66" />
      </mesh>
    </group>
  );
}

function LaptopProp() {
  const tex = useCanvasTexture(drawScreen(5), 512, 320);
  return (
    <group rotation={[0, 0, 0]}>
      <Box p={[0, 0, 0]} s={[0.9, 0.05, 0.6]} c="#d8d5e6" />
      <group position={[0, 0.03, -0.3]} rotation={[-0.25, 0, 0]}>
        <mesh position={[0, 0.3, 0]} castShadow>
          <boxGeometry args={[0.9, 0.58, 0.04]} />
          <meshStandardMaterial color="#4a4660" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.3, 0.025]}>
          <planeGeometry args={[0.82, 0.5]} />
          <meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.55} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function Mug() {
  return (
    <group>
      <mesh castShadow>
        <cylinderGeometry args={[0.15, 0.13, 0.28, 24]} />
        <meshStandardMaterial color="#f2877a" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.141, 0]}>
        <cylinderGeometry args={[0.125, 0.125, 0.006, 24]} />
        <meshStandardMaterial color="#6b4430" roughness={0.3} />
      </mesh>
      <mesh position={[0.17, 0.0, 0]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.07, 0.022, 8, 16]} />
        <meshStandardMaterial color="#f2877a" roughness={0.5} />
      </mesh>
    </group>
  );
}

function Steam() {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    g.current?.children.forEach((m, i) => {
      const k = ((nowSec() * 0.35 + i / 3) % 1);
      m.position.y = 0.2 + k * 0.5;
      m.position.x = Math.sin(k * 6 + i) * 0.05;
      (m as THREE.Mesh).scale.setScalar(0.6 + k * 0.8);
      ((m as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.55 * (1 - k);
    });
  });
  return (
    <group ref={g}>
      {[0, 1, 2].map((i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.05, 12, 10]} />
          <meshBasicMaterial color="#ffffff" transparent opacity={0.5} />
        </mesh>
      ))}
    </group>
  );
}

function Sparkle({ p, c, s, phase }: { p: V3; c: string; s: number; phase: number }) {
  const g = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (!g.current) return;
    const t = nowSec();
    g.current.rotation.y = t * 1.5 + phase;
    g.current.rotation.x = t * 0.9 + phase;
    g.current.position.y = p[1] + Math.sin(t * 2 + phase) * 0.1;
    g.current.scale.setScalar(s * (0.85 + 0.25 * Math.sin(t * 3 + phase)));
  });
  return (
    <mesh ref={g} position={p}>
      <octahedronGeometry args={[1, 0]} />
      <Solid c={c} emissive={0.5} />
    </mesh>
  );
}

function SmallPlant() {
  return (
    <group>
      <mesh position={[0, 0.17, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.15, 0.34, 20]} />
        <meshStandardMaterial color="#f4a99a" roughness={0.7} />
      </mesh>
      {[-0.4, 0, 0.4].map((r, i) => (
        <mesh key={i} position={[Math.sin(r) * 0.14, 0.62, 0]} rotation={[0, 0, -r]} scale={[0.16, 0.5, 0.08]} castShadow>
          <sphereGeometry args={[0.5, 16, 12]} />
          <meshStandardMaterial color={i === 1 ? C.leafDark : C.leaf} roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
}

function FunStuff() {
  const back = at(0, 2.0, -2.3);
  const backAngle = Math.atan2(DZ[0], DZ[2]);
  return (
    <group>
      {/* backdrop discs */}
      <group position={back} rotation={[0, backAngle, 0]}>
        <mesh>
          <circleGeometry args={[2.5, 64]} />
          <meshBasicMaterial color="#ffd9c7" />
        </mesh>
        <mesh position={[0.5, 0.3, 0.02]}>
          <circleGeometry args={[1.5, 64]} />
          <meshBasicMaterial color="#c4b5ef" />
        </mesh>
        <mesh position={[-0.9, -0.7, 0.04]}>
          <circleGeometry args={[0.8, 48]} />
          <meshBasicMaterial color="#9ad1c9" />
        </mesh>
      </group>
      {/* stage */}
      <mesh position={[PERSON_AT[0], -0.07, PERSON_AT[2]]} receiveShadow>
        <cylinderGeometry args={[2.5, 2.5, 0.14, 64]} />
        <meshStandardMaterial color="#9ad1c9" roughness={0.9} />
      </mesh>
      <mesh position={[PERSON_AT[0], 0.004, PERSON_AT[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.6, 1.75, 64]} />
        <meshBasicMaterial color="#fffaf3" />
      </mesh>

      {/* floating props */}
      <Floaty p={at(-1.5, 3.05, 0)} phase={0.4} amp={0.1}>
        <Heart />
      </Floaty>
      <Floaty p={at(1.75, 3.2, 0)} phase={1.6} amp={0.1} spin={0.9}>
        <Star />
      </Floaty>
      <Floaty p={at(2.0, 1.9, 0.2)} phase={2.4} amp={0.07}>
        <group rotation={[0, 0.63, 0]}>
          <CodeSign />
        </group>
      </Floaty>
      <Floaty p={at(-1.9, 1.9, 0.2)} phase={0.9} amp={0.09}>
        <group rotation={[0, 0.63, 0]}>
          <MusicNote />
        </group>
      </Floaty>
      <Floaty p={at(1.3, 0.75, 0.9)} phase={3.1} amp={0.05}>
        <group rotation={[0, 0.63, 0]}>
          <LaptopProp />
        </group>
      </Floaty>

      {/* things on the stage */}
      <group position={at(-1.45, 0.3, 0.7)}>
        <Box p={[0, -0.15, 0]} s={[0.7, 0.14, 0.5]} c="#f2a490" r={[0, 0.7, 0]} />
        <Box p={[0, 0.0, 0]} s={[0.62, 0.14, 0.46]} c="#9ad1c9" r={[0, 0.5, 0]} />
        <Box p={[0, 0.15, 0]} s={[0.55, 0.14, 0.4]} c="#f4d58d" r={[0, 0.9, 0]} />
        <group position={[0, 0.37, 0]}>
          <Mug />
          <Steam />
        </group>
      </group>
      <group position={at(1.85, 0, 0.1)}>
        <SmallPlant />
      </group>

      {/* sparkles */}
      <Sparkle p={at(-0.8, 3.3, -0.2)} c="#ffcf4d" s={0.1} phase={0} />
      <Sparkle p={at(0.9, 3.5, -0.3)} c="#f2677f" s={0.08} phase={1.3} />
      <Sparkle p={at(2.2, 2.8, 0)} c="#9ad1c9" s={0.09} phase={2.1} />
      <Sparkle p={at(-2.3, 2.9, 0)} c="#c4b5ef" s={0.1} phase={3.3} />
      <Sparkle p={at(0.2, 3.7, -0.5)} c="#ffffff" s={0.07} phase={4.4} />
      <Sparkle p={at(-1.1, 1.0, 0.9)} c="#f4d58d" s={0.07} phase={5.2} />
      <Sparkle p={at(2.4, 1.0, 0.5)} c="#f2a490" s={0.08} phase={0.8} />
    </group>
  );
}


/** Chat notifications that pop up beside the monitors: typing dots, then a short message. */
function ChatPings() {
  const { section } = useNav();
  const [phase, setPhase] = useState<"off" | "dots">("off");
  const active = section === "home";

  useEffect(() => {
    if (!active) {
      setPhase("off");
      return;
    }
    let alive = true;
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(() => alive && fn(), ms));
    const cycle = () => {
      activity.pingAt = nowSec();
      activity.pingUntil = activity.pingAt + 3.2;
      setPhase("dots");
      later(() => {
        setPhase("off");
        later(cycle, 2600);
      }, 3200);
    };
    later(cycle, 4800);
    return () => {
      alive = false;
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [active]);

  if (phase === "off") return null;
  return (
    <Html position={[-1.2, 2.5, -2.1]} center zIndexRange={[15, 0]} style={{ pointerEvents: "none" }}>
      <div className="ping ping--dots" aria-hidden>
        <i />
        <i />
        <i />
      </div>
    </Html>
  );
}

export default function Room() {
  const { section } = useNav();
  const connect = section === "contact";
  // Both scenes stay mounted and are only shown or hidden, so scrolling to Connect never rebuilds anything.
  return (
    <group>
      <group visible={!connect}>
        <Structure />
        <FairyLights />
        <Desk />
        <Cat />
        <Monitors />
        <ChatPings />
        <Board />
        <Shelf />
        <WallDecor />
        <MusicBox />
        <Letter />
        <Plant />
      </group>
      <group visible={connect}>
        <FunStuff />
      </group>
      <Girl />
    </group>
  );
}
