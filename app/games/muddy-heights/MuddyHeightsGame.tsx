"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";

type Upgrade = "size" | "bounce" | "splat" | "corn";
type Upgrades = Record<Upgrade, number>;
const SHOP: { key: Upgrade; name: string; desc: string; cost: number }[] = [
  { key: "size", name: "🍔 Burger", desc: "Bigger poo", cost: 500 },
  { key: "bounce", name: "🌶️ Hot Chili", desc: "Higher bounce", cost: 500 },
  { key: "splat", name: "🍬 Bubblegum", desc: "Bigger splashes", cost: 500 },
  { key: "corn", name: "🌽 Sweetcorn", desc: "Visible golden kernels", cost: 500 },
];

function loadSave() {
  const empty = { money: 0, best: 0, upgrades: { size: 0, bounce: 0, splat: 0, corn: 0 } };
  try {
    const saved = JSON.parse(localStorage.getItem("muddy-heights") || "{}");
    return {
      money: Math.max(0, Number(saved.money) || 0),
      best: Math.max(0, Number(saved.best) || 0),
      upgrades: {
        size: Math.max(0, Number(saved.upgrades?.size) || 0),
        bounce: Math.max(0, Number(saved.upgrades?.bounce) || 0),
        splat: Math.max(0, Number(saved.upgrades?.splat) || 0),
        corn: Math.max(0, Number(saved.upgrades?.corn) || 0),
      },
    };
  } catch { return empty; }
}

export default function MuddyHeightsGame() {
  const mount = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<"menu" | "playing" | "over">("menu");
  const [score, setScore] = useState(0);
  const [messages, setMessages] = useState<string[]>([]);
  const [power, setPower] = useState(0);
  const [hasLaunched, setHasLaunched] = useState(false);
  const [slowMotion, setSlowMotion] = useState(false);
  const [money, setMoney] = useState(0);
  const [best, setBest] = useState(0);
  const [upgrades, setUpgrades] = useState<Upgrades>({ size: 0, bounce: 0, splat: 0, corn: 0 });
  const [run, setRun] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const saved = loadSave();
    setMoney(saved.money); setBest(saved.best); setUpgrades(saved.upgrades); setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) {
      try { localStorage.setItem("muddy-heights", JSON.stringify({ money, best, upgrades })); } catch { /* Storage unavailable. */ }
    }
  }, [money, best, upgrades, loaded]);

  const start = useCallback(() => {
    setScore(0); setMessages([]); setPower(0); setHasLaunched(false); setSlowMotion(false); setRun((v) => v + 1); setPhase("playing");
  }, []);

  const buy = (key: Upgrade, baseCost: number) => {
    const cost = baseCost * (upgrades[key] + 1);
    if (money < cost) return;
    setMoney((v) => v - cost);
    setUpgrades((v) => ({ ...v, [key]: v[key] + 1 }));
  };

  useEffect(() => {
    if (phase === "over") {
      setMoney((v) => v + score);
      setBest((v) => Math.max(v, score));
    }
  }, [phase]); // Final score is fixed when phase changes.

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (phase !== "playing" && e.key === "Enter") start();
      if (phase === "playing" && e.key.toLowerCase() === "r") start();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [phase, start]);

  useEffect(() => {
    if (phase !== "playing" || !mount.current) return;
    const el = mount.current;
    let disposed = false, raf = 0;
    let endTimer: ReturnType<typeof setTimeout> | undefined;
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.shadowMap.enabled = true;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#bca8d3");
    scene.fog = new THREE.Fog("#bca8d3", 100, 260);
    const camera = new THREE.PerspectiveCamera(62, el.clientWidth / Math.max(el.clientHeight, 1), 0.1, 500);
    scene.add(new THREE.HemisphereLight("#ffffff", "#667755", 1.4));
    const sun = new THREE.DirectionalLight("#fff2d0", 2.2);
    sun.position.set(40, 80, 30); sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -80, right: 80, top: 80, bottom: -80 });
    sun.shadow.mapSize.set(2048, 2048); scene.add(sun);

    const materials: THREE.Material[] = [], geometries: THREE.BufferGeometry[] = [];
    const mat = (c: string) => { const m = new THREE.MeshStandardMaterial({ color: c, flatShading: true }); materials.push(m); return m; };
    const box = (w: number, h: number, d: number, c: string, x: number, y: number, z: number, parent: THREE.Object3D = scene) => {
      const geometry = new THREE.BoxGeometry(w, h, d); geometries.push(geometry);
      const mesh = new THREE.Mesh(geometry, mat(c)); mesh.position.set(x, y, z);
      mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
    };
    const ROOF = 65;
    const solidBuildings: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }[] = [];
    box(400, 1, 400, "#77717f", 0, -0.5, 0);
    box(400, 0.2, 7, "#aaa4ae", 0, 0.1, 3.5);
    box(400, 0.1, 22, "#4c4854", 0, 0.05, 18);
    box(400, 0.2, 7, "#aaa4ae", 0, 0.1, 32.5);
    for (let x = -200; x < 200; x += 8) box(4, 0.12, 0.4, "#f5f5f5", x, 0.11, 18);
    box(400, 0.2, 4, "#aaa4ae", 0, 0.1, 0);
    box(400, 0.2, 4, "#aaa4ae", 0, 0.1, 36);
    for (let x = -120; x <= 120; x += 40) {
      const poleGeometry = new THREE.CylinderGeometry(0.1, 0.16, 7, 7); geometries.push(poleGeometry);
      const pole = new THREE.Mesh(poleGeometry, mat("#625b70")); pole.position.set(x, 3.5, 6.5); scene.add(pole);
      box(1.4, 0.18, 0.5, "#625b70", x + 0.55, 6.8, 6.5);
      box(0.65, 0.24, 0.55, "#ffe6a1", x + 1.1, 6.65, 6.5);
      const secondPole = new THREE.Mesh(poleGeometry, mat("#625b70")); secondPole.position.set(x, 3.5, 29.5); scene.add(secondPole);
      box(1.4, 0.18, 0.5, "#625b70", x + 0.55, 6.8, 29.5);
      box(0.65, 0.24, 0.55, "#ffe6a1", x + 1.1, 6.65, 29.5);
    }
    // Small street furniture gives the pavements the cluttered, lived-in feel of the original.
    for (let x = -108; x <= 108; x += 36) {
      [-1, 1].forEach((side) => {
        const z = side < 0 ? 4.7 : 31.3;
        // Wooden bench with metal legs.
        box(3.2, 0.22, 0.8, "#9a6848", x, 0.9, z);
        box(3.2, 0.2, 0.18, "#9a6848", x, 1.28, z - side * 0.28);
        box(0.16, 0.85, 0.16, "#55515d", x - 1.25, 0.48, z);
        box(0.16, 0.85, 0.16, "#55515d", x + 1.25, 0.48, z);
        // Bright public litter bin.
        box(0.85, 1.15, 0.8, "#398f83", x + 7, 0.68, z + side * 1.2);
        box(0.92, 0.12, 0.86, "#286e68", x + 7, 1.3, z + side * 1.2);
        // A little street tree in a square planter.
        box(1.8, 0.55, 1.8, "#8c7c70", x - 7, 0.3, z - side * 1.2);
        const trunk = new THREE.CylinderGeometry(0.16, 0.22, 2.4, 7); geometries.push(trunk);
        const trunkMesh = new THREE.Mesh(trunk, mat("#765039"));
        trunkMesh.position.set(x - 7, 1.75, z - side * 1.2); trunkMesh.castShadow = true; scene.add(trunkMesh);
        const crown = new THREE.IcosahedronGeometry(1.35, 1); geometries.push(crown);
        const leaves = new THREE.Mesh(crown, mat(side < 0 ? "#65a66d" : "#78ad68"));
        leaves.position.set(x - 7, 3.35, z - side * 1.2); leaves.castShadow = true; scene.add(leaves);
      });
    }
    box(5, 1.4, 1.8, "#b84e63", 34, 0.8, 2.2);
    box(5.4, 0.25, 2.2, "#d65e6d", 34, 1.65, 2.2);
    box(0.2, 2.4, 0.2, "#604c68", 31.8, 2.8, 2.2);
    box(0.2, 2.4, 0.2, "#604c68", 36.2, 2.8, 2.2);
    box(5.2, 0.3, 2.4, "#e66c7d", 34, 4, 2.2);
    // Interactive street vendors and cafe furniture add more targets to aim for.
    const vendorStands: { g: THREE.Group; hit: boolean; name: string }[] = [];
    const makeHotDogStand = (x: number, z: number) => {
      const g = new THREE.Group(); scene.add(g);
      box(3.8, 1.15, 1.5, "#e34b35", 0, 1.05, 0, g);
      box(4.1, 0.16, 1.7, "#f6d46a", 0, 1.72, 0, g);
      box(3.9, 0.22, 1.55, "#f4f0df", 0, 1.87, 0, g);
      box(3.5, 0.12, 1.3, "#3b8b77", 0, 2.15, 0, g);
      box(0.16, 1.9, 0.16, "#604c68", -1.85, 2.95, 0, g);
      box(0.16, 1.9, 0.16, "#604c68", 1.85, 2.95, 0, g);
      box(4.1, 0.2, 1.8, "#e9bd51", 0, 3.9, 0, g);
      box(3.8, 0.12, 1.5, "#d34a37", 0, 4.04, 0, g);
      for (let i = -1; i <= 1; i++) {
        const sausage = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.55, 3, 7), mat("#b65a31"));
        sausage.rotation.z = Math.PI / 2; sausage.position.set(i * 0.75, 2.02, 0.2); g.add(sausage);
      }
      g.position.set(x, 0, z);
      vendorStands.push({ g, hit: false, name: "HOT DOG STAND!" });
    };
    makeHotDogStand(-34, 5.7);
    makeHotDogStand(48, 30.3);
    const makeFruitCart = (x: number, z: number) => {
      const g = new THREE.Group(); scene.add(g);
      box(3.3, 0.95, 1.5, "#8b5539", 0, 0.85, 0, g);
      box(3.5, 0.16, 1.65, "#e2b65b", 0, 1.38, 0, g);
      ["#e94b42", "#e9c84d", "#68a85c", "#e98c3d", "#bd6ab0"].forEach((colour, i) => {
        const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.27, 8, 7), mat(colour));
        fruit.position.set(-1.15 + i * 0.57, 1.72 + (i % 2) * 0.08, 0); g.add(fruit);
      });
      g.position.set(x, 0, z);
      vendorStands.push({ g, hit: false, name: "FRUIT CART SMASH!" });
    };
    makeFruitCart(28, 5.8);
    for (let x = -75; x <= 75; x += 50) {
      const z = x % 2 ? 5.1 : 30.9;
      const table = new THREE.Group(); scene.add(table);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.16, 12), mat("#f2e5c9"));
      top.position.y = 1.45; table.add(top);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 1.4, 8), mat("#66545a"));
      leg.position.y = 0.72; table.add(leg);
      const umbrella = new THREE.Mesh(new THREE.ConeGeometry(1.8, 0.75, 12), mat(x % 3 ? "#e56d73" : "#5a9eb1"));
      umbrella.position.y = 2.5; table.add(umbrella);
      table.position.set(x, 0, z);
    }
    box(20, ROOF, 16, "#76618d", 0, ROOF / 2, -8);
    box(20.5, 1, 16.5, "#35a48c", 0, ROOF + 0.5, -8);
    solidBuildings.push({ minX: -10.25, maxX: 10.25, minY: 0, maxY: ROOF + 1, minZ: -16.25, maxZ: 0.25 });
    for (let y = 4; y < ROOF - 2; y += 5) for (let x = -7; x <= 7; x += 4.5) box(2.5, 3, 0.2, "#cfe8ff", x, y, 0.05);
    const buildingColours = ["#8e78ad", "#a58bbd", "#c08eaa", "#76628f", "#b77e9c", "#9a88bd"];
    for (let x = -200; x < 200; x += 18) {
      if (Math.abs(x) < 14) continue;
      const h = 15 + ((x * 7919) % 30 + 30) % 30;
      box(16, h, 14, buildingColours[Math.abs(x) % 6], x, h / 2, -8);
      solidBuildings.push({ minX: x - 8, maxX: x + 8, minY: 0, maxY: h, minZ: -15, maxZ: -1 });
      for (let floor = 3; floor < h - 2; floor += 4) {
        for (let windowX = -5; windowX <= 5; windowX += 5) {
          box(2.1, 2.2, 0.18, "#51415f", x + windowX, floor, -0.86);
        }
      }
    }
    for (let x = -200; x < 200; x += 18) {
      const h = 12 + ((x * 31) % 25 + 25) % 25;
      box(16, h, 14, buildingColours[Math.abs(x + 3) % 6], x, h / 2, 44);
      solidBuildings.push({ minX: x - 8, maxX: x + 8, minY: 0, maxY: h, minZ: 37, maxZ: 51 });
      for (let floor = 3; floor < h - 2; floor += 4) {
        for (let windowX = -5; windowX <= 5; windowX += 5) {
          box(2.1, 2.2, 0.18, "#51415f", x + windowX, floor, 36.86);
        }
      }
    }
    const roofGuy = new THREE.Group(); scene.add(roofGuy);
    box(1.2, 1.6, 0.8, "#238b50", 0, ROOF + 2.6, -0.8, roofGuy);
    box(0.8, 0.8, 0.8, "#f1c27d", 0, ROOF + 3.8, -0.8, roofGuy);
    box(0.38, 1.5, 0.38, "#244b9b", -0.28, ROOF + 0.9, -0.8, roofGuy);
    box(0.38, 1.5, 0.38, "#244b9b", 0.28, ROOF + 0.9, -0.8, roofGuy);

    const size = 0.9 + upgrades.size * 0.35;
    const poo = new THREE.Group(), pooMat = mat("#6b3e1f");
    const pooProfile = [
      new THREE.Vector2(0, -size),
      new THREE.Vector2(size * 0.58, -size * 0.82),
      new THREE.Vector2(size * 0.78, -size * 0.28),
      new THREE.Vector2(size * 0.62, size * 0.22),
      new THREE.Vector2(size * 0.38, size * 0.62),
      new THREE.Vector2(size * 0.16, size * 0.9),
      new THREE.Vector2(0, size * 1.05),
    ];
    const pooGeometry = new THREE.LatheGeometry(pooProfile, 10);
    geometries.push(pooGeometry);
    const pooBody = new THREE.Mesh(pooGeometry, pooMat);
    pooBody.castShadow = true; poo.add(pooBody);
    if (upgrades.corn > 0) {
      const kernelMat = mat("#f4c542");
      for (let i = 0; i < Math.min(18, 6 + upgrades.corn * 3); i++) {
        const angle = (i / Math.min(18, 6 + upgrades.corn * 3)) * Math.PI * 2;
        const kernel = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 5), kernelMat);
        geometries.push(kernel.geometry);
        kernel.position.set(Math.cos(angle) * size * 0.58, size * (0.25 + (i % 3) * 0.23), Math.sin(angle) * size * 0.48);
        kernel.scale.set(1, 0.75, 0.75);
        poo.add(kernel);
      }
    }
    scene.add(poo);
    const pos = new THREE.Vector3(0, ROOF + 1.5, 0.6), vel = new THREE.Vector3();
    let launched = false, charge = 0, chargeDir = 1;
    let landed = false, settledTime = 0, ended = false, lastSplat = 0, currentScore = 0, lastPower = 0, bounceCount = 0, slowMoActive = false;
    const splats: { x: number; z: number; r: number }[] = [], splatMat = mat("#5a3216");
    const particleGeometry = new THREE.SphereGeometry(0.13, 7, 5); geometries.push(particleGeometry);
    const particleMaterial = mat("#70401f");
    const particles: { mesh: THREE.Mesh; vx: number; vy: number; vz: number; life: number }[] = [];
    const addBurst = (x: number, y: number, z: number, count: number, force: number) => {
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(particleGeometry, particleMaterial);
        const angle = Math.random() * Math.PI * 2, lift = 0.25 + Math.random() * 0.95;
        mesh.position.set(x, y, z); mesh.scale.setScalar(0.55 + Math.random() * 1.4); scene.add(mesh);
        particles.push({ mesh, vx: Math.cos(angle) * force * (0.35 + Math.random()), vy: force * lift, vz: Math.sin(angle) * force * (0.35 + Math.random()), life: 0.65 + Math.random() * 0.55 });
      }
    };
    const addSplat = (x: number, z: number, r: number) => {
      const blobs = [{ x: 0, z: 0, scale: 1 }, { x: -0.72, z: 0.18, scale: 0.58 }, { x: 0.7, z: -0.22, scale: 0.52 }, { x: 0.12, z: 0.7, scale: 0.48 }, { x: -0.25, z: -0.72, scale: 0.42 }];
      blobs.forEach((blob) => {
        const g = new THREE.CircleGeometry(r * blob.scale, 16); geometries.push(g);
        const m = new THREE.Mesh(g, splatMat); m.rotation.x = -Math.PI / 2;
        m.position.set(x + blob.x * r, 0.25 + Math.random() * 0.015, z + blob.z * r);
        m.scale.set(1.15, 0.78, 1); scene.add(m);
      });
      splats.push({ x, z, r: r * 1.25 });
    };
    const onSplat = (x: number, z: number) => splats.some((s) => (s.x - x) ** 2 + (s.z - z) ** 2 < s.r * s.r);
    let audioContext: AudioContext | null = null;
    const playSound = (kind: "launch" | "splat" | "hit" | "crash" | "slow") => {
      try {
        if (!audioContext) audioContext = new window.AudioContext();
        const ctx = audioContext;
        if (ctx.state === "suspended") void ctx.resume();
        const osc = ctx.createOscillator(), gain = ctx.createGain(), startAt = ctx.currentTime;
        const settings = {
          launch: [180, 620, 0.32, 0.12, "sawtooth"],
          splat: [115, 42, 0.24, 0.2, "triangle"],
          hit: [260, 85, 0.16, 0.13, "square"],
          crash: [95, 28, 0.42, 0.2, "sawtooth"],
          slow: [420, 180, 0.45, 0.07, "sine"],
        }[kind];
        osc.type = settings[4] as OscillatorType;
        osc.frequency.setValueAtTime(settings[0] as number, startAt);
        osc.frequency.exponentialRampToValueAtTime(settings[1] as number, startAt + (settings[2] as number));
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(settings[3] as number, startAt + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + (settings[2] as number));
        osc.connect(gain); gain.connect(ctx.destination); osc.start(startAt); osc.stop(startAt + (settings[2] as number) + 0.02);
      } catch { /* Audio is optional; gameplay must continue if unavailable. */ }
    };
    const log: string[] = [];
    const award = (n: number, reason: string) => {
      currentScore += n; setScore(currentScore); log.unshift("+" + n + " " + reason); setMessages(log.slice(0, 6));
    };
    type Ped = { g: THREE.Group; dir: number; speed: number; down: boolean; hitT: number; secretMouth: boolean; mouth: THREE.Mesh; eyes: THREE.Mesh[]; pupils: THREE.Mesh[]; brows: THREE.Mesh[]; arms: THREE.Mesh[] };
    const peds: Ped[] = [], shirts = ["#e53e3e", "#38a169", "#d69e2e", "#805ad5", "#dd6b20", "#319795", "#ed64a6"];
    for (let i = 0; i < 64; i++) {
      const g = new THREE.Group();
      const shirt = shirts[i % 7];
      box(0.9, 1.2, 0.5, shirt, 0, 1.6, 0, g);
      box(0.22, 0.85, 0.3, shirt, -0.62, 1.55, 0, g);
      box(0.22, 0.85, 0.3, shirt, 0.62, 1.55, 0, g);
      box(0.28, 0.75, 0.3, "#2d3748", -0.22, 0.38, 0, g);
      box(0.28, 0.75, 0.3, "#2d3748", 0.22, 0.38, 0, g);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), mat("#f1c27d"));
      geometries.push(head.geometry); head.position.set(0, 2.5, 0); head.castShadow = true; g.add(head);
      const secretMouth = i === 17;
      const eyeGeo = new THREE.SphereGeometry(0.065, 8, 6); geometries.push(eyeGeo);
      const eyeMeshes: THREE.Mesh[] = [], pupils: THREE.Mesh[] = [], brows: THREE.Mesh[] = [];
      [-0.15, 0.15].forEach((eyeX) => {
        const eye = new THREE.Mesh(eyeGeo, mat("#ffffff"));
        eye.position.set(eyeX, 2.59, 0.315); g.add(eye); eyeMeshes.push(eye);
        const pupilGeometry = new THREE.SphereGeometry(0.035, 7, 5); geometries.push(pupilGeometry);
        const pupil = new THREE.Mesh(pupilGeometry, mat("#202020"));
        pupil.position.set(eyeX, 2.58, 0.37); g.add(pupil); pupils.push(pupil);
        const brow = box(0.19, 0.045, 0.055, "#59402f", eyeX, 2.73, 0.34, g);
        brows.push(brow);
      });
      const mouthGeometry = new THREE.BoxGeometry(secretMouth ? 0.3 : 0.2, secretMouth ? 0.24 : 0.1, 0.07);
      geometries.push(mouthGeometry);
      const mouth = new THREE.Mesh(mouthGeometry, mat("#402020"));
      mouth.position.set(0, secretMouth ? 2.34 : 2.36, 0.35); g.add(mouth);
      if (secretMouth) box(0.16, 0.08, 0.035, "#e65c66", 0, 2.31, 0.395, g);
      const arms = [g.children[1], g.children[2]].filter((child): child is THREE.Mesh => child instanceof THREE.Mesh);
      const z = Math.random() < 0.5 ? 1.2 + Math.random() * 4.5 : 30.3 + Math.random() * 4.5;
      g.position.set(-112 + Math.random() * 224, 0.2, z); scene.add(g);
      const dir = Math.random() < 0.5 ? 1 : -1;
      // Keep faces turned toward the street camera while they walk sideways.
      g.rotation.y = 0;
      peds.push({ g, dir, speed: 2 + Math.random() * 2.5, down: false, hitT: 0, secretMouth, mouth, eyes: eyeMeshes, pupils, brows, arms });
    }

    type TrafficCar = { g: THREE.Group; dir: number; speed: number; crashed: boolean; windowHit: boolean; vx: number; vz: number; spin: number; halfLength: number };
    const cars: TrafficCar[] = [], carColours = ["#c53030", "#2b6cb0", "#f6e05e", "#f7fafc", "#2f855a", "#1a202c"];
    for (let i = 0; i < 18; i++) {
      const isBus = i === 17;
      const g = new THREE.Group(), c = isBus ? "#e9c84d" : carColours[i % 6];
      if (isBus) {
        box(8.5, 2.1, 2.6, c, 0, 1.35, 0, g);
        box(8.1, 1.15, 2.42, "#a6dce7", 0, 2.0, 0, g);
        for (let windowX = -3.1; windowX <= 3.1; windowX += 1.55) {
          box(1.25, 0.8, 0.06, "#8bbfce", windowX, 2.0, 1.32, g);
        }
        box(0.18, 1.4, 2.5, "#d5ad35", -3.9, 1.55, 0, g);
      } else {
        box(4.4, 1.2, 2.2, c, 0, 1.1, 0, g);
        box(2.4, 1, 2, c, -0.2, 2.2, 0, g);
        box(2.3, 0.8, 2.05, "#a0d8ef", -0.2, 2.2, 0, g);
      }
      const wheelPositions: [number, number][] = isBus
        ? [[3, 1.3], [-3, 1.3], [3, -1.3], [-3, -1.3]]
        : [[1.4, 1.1], [-1.4, 1.1], [1.4, -1.1], [-1.4, -1.1]];
      wheelPositions.forEach(([wx, wz]) => {
        const geometry = new THREE.CylinderGeometry(isBus ? 0.65 : 0.5, isBus ? 0.65 : 0.5, 0.4, 10); geometries.push(geometry);
        const wheel = new THREE.Mesh(geometry, mat("#111")); wheel.rotation.x = Math.PI / 2; wheel.position.set(wx, 0.5, wz); g.add(wheel);
      });
      const dir = i % 2 ? 1 : -1, z = dir > 0 ? 24 : 12;
      g.position.set(-150 + i * (300 / 18) + Math.random() * 5, 0, z); g.rotation.y = dir > 0 ? 0 : Math.PI; scene.add(g);
      cars.push({ g, dir, speed: isBus ? 6 + Math.random() * 2 : 9 + Math.random() * 5, crashed: false, windowHit: false, vx: 0, vz: 0, spin: 0, halfLength: isBus ? 4.25 : 2.2 });
    }

    const keys: Record<string, boolean> = {};
    const keyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase(); if (k === " " || k.startsWith("arrow")) e.preventDefault();
      if (k === " " && !keys[k] && !launched) {
        launched = true;
        setHasLaunched(true);
        playSound("launch");
        const launchPower = charge;
        vel.set(0, 9.5 + launchPower * 2.5 + upgrades.bounce * 0.8, 11 + launchPower * 5);
        setPower(launchPower);
      }
      keys[k] = true;
    };
    const keyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase(); keys[k] = false;
    };
    window.addEventListener("keydown", keyDown); window.addEventListener("keyup", keyUp);
    const resize = () => {
      if (disposed) return;
      renderer.setSize(el.clientWidth, Math.max(el.clientHeight, 1));
      camera.aspect = el.clientWidth / Math.max(el.clientHeight, 1); camera.updateProjectionMatrix();
    };
    const observer = new ResizeObserver(resize); observer.observe(el); window.addEventListener("resize", resize); resize();
    let last = performance.now(), shakeTime = 0, shakeStrength = 0;
    let cameraYaw = 0;
    const camPos = new THREE.Vector3(0, ROOF + 24, 12);
    const onMouseMove = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (!rect.width) return;
      cameraYaw = THREE.MathUtils.clamp(((e.clientX - rect.left) / rect.width - 0.5) * 1.8, -0.9, 0.9);
    };
    renderer.domElement.addEventListener("mousemove", onMouseMove);

    const animate = () => {
      if (disposed) return;
      const now = performance.now(), frameDt = Math.min(0.033, (now - last) / 1000); last = now;
      const shouldSlowMo = launched && !ended && pos.y < 18 && vel.y < -7;
      if (shouldSlowMo !== slowMoActive) { slowMoActive = shouldSlowMo; if (slowMoActive) playSound("slow"); setSlowMotion(slowMoActive); }
      const dt = frameDt * (shouldSlowMo ? 0.38 : 1);
      if (!launched) {
        charge += chargeDir * dt * 1.35;
        if (charge >= 1) { charge = 1; chargeDir = -1; }
        if (charge <= 0) { charge = 0; chargeDir = 1; }
        if (now - lastPower > 45) { lastPower = now; setPower(charge); }
      }
      if (launched && !ended) {
        const ix = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
        const iz = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0);
        if (pos.y > size + 0.15) {
          vel.x += -ix * 9 * dt;
          vel.z += iz * 9 * dt;
        } else if (ix || iz) {
          // The original lets you guide the poo after it lands as well.
          pos.x += -ix * 4.5 * dt;
          pos.z += iz * 4.5 * dt;
        }
        vel.y -= 22 * dt;
        pos.addScaledVector(vel, dt);

        // Solid building collision: use an expanded box for the poo's radius,
        // then push it back to the nearest face and reflect the incoming motion.
        for (let i = 0; i < solidBuildings.length; i++) {
          const wall = solidBuildings[i];
          const minX = wall.minX - size, maxX = wall.maxX + size;
          const minY = wall.minY - size, maxY = wall.maxY + size;
          const minZ = wall.minZ - size, maxZ = wall.maxZ + size;
          if (pos.x <= minX || pos.x >= maxX || pos.y <= minY || pos.y >= maxY || pos.z <= minZ || pos.z >= maxZ) continue;

          const faces = [
            { depth: pos.x - minX, axis: "x", value: minX - 0.02, normal: -1 },
            { depth: maxX - pos.x, axis: "x", value: maxX + 0.02, normal: 1 },
            { depth: pos.y - minY, axis: "y", value: minY - 0.02, normal: -1 },
            { depth: maxY - pos.y, axis: "y", value: maxY + 0.02, normal: 1 },
            { depth: pos.z - minZ, axis: "z", value: minZ - 0.02, normal: -1 },
            { depth: maxZ - pos.z, axis: "z", value: maxZ + 0.02, normal: 1 },
          ];
          faces.sort((a, b) => a.depth - b.depth);
          const face = faces[0];
          if (face.axis === "x") {
            pos.x = face.value;
            if (vel.x * face.normal < 0) vel.x = -vel.x * 0.38;
            vel.z *= 0.82;
          } else if (face.axis === "y") {
            pos.y = face.value;
            if (vel.y * face.normal < 0) vel.y = -vel.y * 0.32;
            vel.x *= 0.82; vel.z *= 0.82;
          } else {
            pos.z = face.value;
            if (vel.z * face.normal < 0) vel.z = -vel.z * 0.38;
            vel.x *= 0.82;
          }
          break;
        }
        if (pos.z < 0.6 && pos.y < ROOF) { pos.z = 0.6; vel.z = Math.abs(vel.z) * 0.35; }
        if (pos.z > 35.4 && pos.y < ROOF) { pos.z = 35.4; vel.z = -Math.abs(vel.z) * 0.35; }
        if (pos.y < size) {
          const impactSpeed = Math.max(0, -vel.y);
          pos.y = size;
          if (impactSpeed > 2.2) {
            bounceCount++;
            const splashRadius = 1.4 + upgrades.splat * 0.85 + Math.min(2.5, impactSpeed / 13);
            addSplat(pos.x, pos.z, splashRadius);
            addBurst(pos.x, Math.max(0.5, pos.y), pos.z, 28 + upgrades.splat * 5, 5 + impactSpeed * 0.22);
            shakeTime = 0.38; shakeStrength = Math.min(0.9, impactSpeed * 0.025);
            playSound("splat");
            if (!landed) { landed = true; award(25, "BIG SPLAT!"); }
            else if (impactSpeed > 4) award(10, "BOUNCE SPLASH!");
            const bounceStrength = Math.min(0.68, 0.34 + upgrades.bounce * 0.055);
            const nextBounce = impactSpeed * bounceStrength;
            vel.y = nextBounce > 2.25 ? nextBounce : 0;
          } else {
            vel.y = 0;
          }
          const groundDrag = Math.pow(0.035, dt);
          vel.x *= groundDrag;
          vel.z *= groundDrag;
          if (now - lastSplat > 220 && impactSpeed > 3) {
            lastSplat = now;
            addSplat(pos.x, pos.z, 0.55 + upgrades.splat * 0.3);
          }
        }
        if (landed) {
          const groundDrag = Math.pow(0.035, dt);
          vel.x *= groundDrag;
          vel.z *= groundDrag;
          if (Math.abs(vel.y) < 0.05 && Math.hypot(vel.x, vel.z) < 0.35) settledTime += dt;
          else settledTime = 0;
        }
        poo.rotation.x += vel.z * dt * 0.5;
        poo.rotation.z -= vel.x * dt * 0.5;
        if (settledTime > 1.1 || pos.y < -5) {
          ended = true;
          endTimer = setTimeout(() => { if (!disposed) setPhase("over"); }, 850);
        }
      }
      poo.position.copy(pos);
      for (let i = particles.length - 1; i >= 0; i--) {
        const particle = particles[i]; particle.life -= frameDt; particle.vy -= 13 * dt;
        particle.mesh.position.x += particle.vx * dt; particle.mesh.position.y += particle.vy * dt; particle.mesh.position.z += particle.vz * dt;
        particle.mesh.rotation.x += dt * 5; particle.mesh.rotation.z += dt * 4;
        if (particle.life <= 0 || particle.mesh.position.y < 0.1) { scene.remove(particle.mesh); particles.splice(i, 1); }
      }

      peds.forEach((p) => {
        if (p.down) { p.hitT += dt; p.g.rotation.z = Math.min(Math.PI / 2, p.hitT * 6) * p.dir; p.g.position.y = 0.4; p.mouth.scale.y = 1.8; return; }
        const distanceToPoo = pos.distanceTo(p.g.position);
        const scared = launched && distanceToPoo < 22;
        const panic = scared ? Math.max(0, 1 - distanceToPoo / 22) : 0;
        const faceX = THREE.MathUtils.clamp((pos.x - p.g.position.x) * 0.035, -0.075, 0.075);
        const faceY = THREE.MathUtils.clamp((pos.y - 2.5) * 0.018, -0.035, 0.07);
        p.mouth.scale.set(1 + panic * 0.55, 1 + panic * 3.1, 1);
        p.eyes.forEach((eye) => { eye.scale.y = 1 + panic * 0.75; });
        p.pupils.forEach((pupil) => { pupil.position.x = (pupil.position.x < 0 ? -0.15 : 0.15) + faceX; pupil.position.y = 2.58 + faceY; });
        p.brows.forEach((brow, index) => { brow.rotation.z = (index === 0 ? -1 : 1) * panic * 0.48; brow.position.y = 2.73 + panic * 0.045; });
        p.arms.forEach((arm, index) => { arm.rotation.z = (index === 0 ? 1 : -1) * panic * 1.65; });
        p.g.position.x += p.dir * p.speed * (scared ? 2.2 : 1) * dt;
        if (Math.abs(p.g.position.x) > 120) p.g.position.x = -p.dir * 120;
        const d = Math.hypot(p.g.position.x - pos.x, p.g.position.z - pos.z);
        if (launched && d < size + 0.8 && pos.y < 3.5) {
          p.down = true; p.hitT = 0;
          addBurst(p.g.position.x, 1.8, p.g.position.z, 12, 3.2);
          playSound("hit");
          if (p.secretMouth && pos.y > 1.8) award(500, "SECRET MOUTH SHOT!");
          else award(100, "Direct hit!");
        }
        else if (onSplat(p.g.position.x, p.g.position.z)) { p.down = true; p.hitT = 0; playSound("hit"); award(60, "Slipped!"); }
      });

      vendorStands.forEach((stand) => {
        if (stand.hit || !launched || pos.y > 4.5) return;
        if (Math.hypot(pos.x - stand.g.position.x, pos.z - stand.g.position.z) < size + 2.2) {
          stand.hit = true;
          stand.g.rotation.z = pos.x < stand.g.position.x ? -0.75 : 0.75;
          stand.g.rotation.x = 0.28;
          addBurst(stand.g.position.x, 1.8, stand.g.position.z, 24, 4.5);
          addSplat(pos.x, pos.z, 1.5 + upgrades.splat * 0.4);
          playSound("crash"); award(350, stand.name);
        }
      });

      cars.forEach((c) => {
        if (c.crashed) {
          c.g.position.x += c.vx * dt; c.g.position.z += c.vz * dt; c.vx *= 1 - dt * 1.5; c.vz *= 1 - dt * 1.5;
          c.g.rotation.y += c.spin * dt; c.spin *= 1 - dt * 1.2;
        } else {
          c.g.position.x += c.dir * c.speed * dt;
          if (Math.abs(c.g.position.x) > 160) c.g.position.x = -c.dir * 160;
          const front = c.g.position.x + c.dir * c.halfLength;
          // Secret shot: thread the poo through the pavement-side car window.
          const windowZ = c.g.position.z + c.dir * 1.05;
          const throughWindow = launched && !c.windowHit && pos.y > 1.45 && pos.y < 3.05
            && Math.abs(pos.x - c.g.position.x) < (c.halfLength > 3 ? 1.15 : 0.95)
            && Math.abs(pos.z - windowZ) < 0.82;
          if (throughWindow) {
            c.windowHit = true; c.crashed = true;
            c.vx = c.dir * c.speed * 0.35; c.vz = -c.dir * 3.5; c.spin = 3.5;
            addBurst(pos.x, pos.y, pos.z, 22, 4.2);
            playSound("crash"); award(500, "THROUGH THE WINDOW!");
            if (landed) { vel.y = Math.max(vel.y, 6.5 + upgrades.bounce); settledTime = 0; }
          } else if (onSplat(front, c.g.position.z)) {
            c.crashed = true; c.vx = c.dir * c.speed; c.vz = (Math.random() - 0.5) * 8;
            c.spin = (Math.random() < 0.5 ? -1 : 1) * 6; playSound("crash"); award(150, "Car skid!");
          } else if (launched && Math.hypot(front - pos.x, c.g.position.z - pos.z) < size + 2 && pos.y < 4) {
            c.crashed = true; c.vx = c.dir * c.speed * 0.5; c.vz = 4; c.spin = 4;
            addBurst(pos.x, 1.5, pos.z, 20, 4.5); playSound("crash");
            award(200, "Windshield hit!");
            if (landed) { vel.y = Math.max(vel.y, 7 + upgrades.bounce); settledTime = 0; }
          }
          cars.forEach((other) => {
            if (other !== c && other.crashed && Math.abs(other.g.position.z - c.g.position.z) < 3 && Math.abs(other.g.position.x - front) < 2.5) {
              c.crashed = true; c.vx = c.dir * c.speed * 0.4; c.vz = (Math.random() - 0.5) * 4; c.spin = 3;
              other.vx += c.dir * 5; other.spin += 3; playSound("crash"); award(250, "Pile-up!");
            }
          });
        }
        if (c.crashed) peds.forEach((p) => {
          if (!p.down && c.g.position.distanceTo(p.g.position) < 2.5 && Math.hypot(c.vx, c.vz) > 2) {
            p.down = true; p.hitT = 0; award(120, "Bowled over!");
          }
        });
      });

      // Keep the camera high and inside the open street corridor so the rows of
      // tall buildings cannot sit between the camera and the falling poo.
      const focus = launched ? pos : new THREE.Vector3(0, ROOF + 1.5, 0.6);
      // Tight, low follow camera keeps street-level reactions large in frame.
      const cameraX = focus.x + Math.sin(cameraYaw) * (launched ? 4.5 : 13);
      const cameraZ = THREE.MathUtils.clamp(focus.z + Math.cos(cameraYaw) * (launched ? 7.5 : 10), 3.5, 33);
      const target = new THREE.Vector3(cameraX, focus.y + (launched ? 5.5 : 25), cameraZ);
      camPos.lerp(target, 1 - Math.pow(launched ? 0.008 : 0.025, frameDt));
      camera.position.copy(camPos);
      if (shakeTime > 0) {
        shakeTime = Math.max(0, shakeTime - frameDt);
        const shake = shakeStrength * (shakeTime / 0.38);
        camera.position.x += (Math.random() - 0.5) * shake;
        camera.position.y += (Math.random() - 0.5) * shake;
      }
      camera.lookAt(focus.x, launched ? pos.y + 0.15 : ROOF - 12, focus.z);
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      disposed = true; cancelAnimationFrame(raf); if (endTimer) clearTimeout(endTimer);
      window.removeEventListener("keydown", keyDown); window.removeEventListener("keyup", keyUp);
      renderer.domElement.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("resize", resize); observer.disconnect();
      geometries.forEach((g) => g.dispose()); materials.forEach((m) => m.dispose());
      particles.forEach((particle) => scene.remove(particle.mesh));
      if (audioContext) { void audioContext.close(); audioContext = null; }
      renderer.dispose(); renderer.domElement.remove();
    };
  }, [phase, run, upgrades]);

  return (
    <main className="muddy-page">
      <header className="muddy-header">
        <a href="/" className="muddy-back">← All games</a>
        <div className="muddy-brand">SHH <span>DESIGN</span></div>
      </header>
      <section className="muddy-shell">
        <div className="muddy-heading">
          <div><div className="muddy-kicker">ENDLESS CITY SANDBOX</div><h1>MUDDY HEIGHTS</h1><p>No levels. No final boss. Just one city, endless drops and escalating chaos.</p></div>
          <div className="muddy-best"><span>PERSONAL BEST</span><strong>{best.toLocaleString()}</strong></div>
        </div>
        <div className="muddy-game-frame">
          <div ref={mount} className="muddy-game-canvas" />
          {phase === "playing" && <>
            {slowMotion && <div className="muddy-slowmo">S L O W&nbsp; M O T I O N</div>}
            <div className="muddy-score"><strong>{score.toLocaleString()}</strong><small>CASH EARNED: ${score.toLocaleString()}</small>{messages.map((m, i) => <span key={i} style={{ opacity: 1 - i * 0.15 }}>{m}</span>)}</div>
            <div className="muddy-instructions">{hasLaunched ? <>W A S D / arrows to steer<br />Move mouse to look around<br />R to restart</> : <>Press <b>SPACE</b> to drop (power is forgiving)<br />W A S D / arrows to steer in the air<br />Move mouse to look around<br />R to restart</>}</div>
            {!hasLaunched && <div className="muddy-power-wrap"><span>LAUNCH POWER · SPACE TO DROP</span><div className="muddy-power-track"><div className="muddy-power-fill" style={{ width: String(power * 100) + "%" }} /></div></div>}
          </>}
          {phase !== "playing" && <div className="muddy-overlay"><div className="muddy-menu-card">
            <div className="muddy-menu-icon">💩</div><div className="muddy-kicker">THE ORIGINAL-STYLE ENDLESS ARCADE</div><h2>MUDDY HEIGHTS</h2>
            <p>WHAT DID YOU EAT!?<br />Pick your food, then GO POOP!</p>
            {phase === "over" && <div className="muddy-final-score"><span>DROP COMPLETE · RUN SCORE</span><strong>{score.toLocaleString()}</strong></div>}
            <div className="muddy-wallet"><span>BEST: {best.toLocaleString()}</span><span>CASH: <b>{"$" + money.toLocaleString()}</b></span></div>
            <div className="muddy-shop">{SHOP.map((item) => {
              const cost = item.cost * (upgrades[item.key] + 1);
              return <button type="button" key={item.key} className="muddy-upgrade" onClick={() => buy(item.key, item.cost)} disabled={money < cost}>
                <strong>{item.name}</strong><span>{item.desc}</span><small>{"LVL " + upgrades[item.key] + " · $" + cost}</small>
              </button>;
            })}</div>
            <button type="button" className="muddy-play-button" onClick={start}>{phase === "menu" ? "GO POOP" : "GO AGAIN"} <span>→</span></button>
            <div className="muddy-enter-hint">PRESS ENTER TO PLAY</div>
          </div></div>}
        </div>
        <div className="muddy-controls"><span><i /> TIME YOUR SPACE-BAR LAUNCH</span><span>W A S D / ARROWS TO STEER</span><span>MOUSE TO LOOK AROUND</span><span>R TO RESTART</span></div>
      </section>
      <footer className="muddy-footer">ENDLESS ARCADE MODE · NO FINAL LEVEL</footer>
    </main>
  );
}
