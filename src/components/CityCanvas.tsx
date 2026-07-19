"use client";

import { useMemo, useRef, useEffect, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls, Line } from "@react-three/drei";
import * as THREE from "three";
import type { Building, CityLayout, DependencyEdge } from "@/lib/types";

// ── colour helpers ─────────────────────────────────────────────────────────
function churnHeat(churn: number, maxChurn: number): THREE.Color {
  // cool teal (low) → amber → hot red (high)
  const t = maxChurn > 0 ? Math.min(churn / maxChurn, 1) : 0;
  const cold = new THREE.Color(0x1b3a4b);
  const warm = new THREE.Color(0xf59e0b);
  const c = cold.clone().lerp(warm, t);
  return c;
}

function displayColor(b: Building, maxChurn: number): THREE.Color {
  const base = churnHeat(b.churn, maxChurn);
  // Blend toward danger-red by risk — the "risk glow".
  return base.lerp(new THREE.Color(0xef4444), b.risk * 0.85);
}

const HILITE = new THREE.Color(0x38bdf8);
const SELECT = new THREE.Color(0xffffff);

// ── buildings (single instanced draw call) ─────────────────────────────────
function Buildings({
  layout,
  highlight,
  selected,
  onSelect,
}: {
  layout: CityLayout;
  highlight: Set<string>;
  selected: string | null;
  onSelect: (path: string) => void;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const maxChurn = useMemo(
    () => Math.max(1, ...layout.buildings.map((b) => b.churn)),
    [layout]
  );

  // Position + scale each instance once.
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    layout.buildings.forEach((b, i) => {
      dummy.position.set(b.x, b.height / 2, b.z);
      dummy.scale.set(
        Math.max(b.w * 0.92, 0.05),
        b.height,
        Math.max(b.d * 0.92, 0.05)
      );
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [layout]);

  // Recolour on highlight / selection change.
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    layout.buildings.forEach((b, i) => {
      let color: THREE.Color;
      if (selected === b.path) color = SELECT;
      else if (highlight.has(b.path)) color = HILITE;
      else color = displayColor(b, maxChurn);
      mesh.setColorAt(i, color);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [layout, highlight, selected, maxChurn]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, layout.buildings.length]}
      castShadow
      receiveShadow
      onClick={(e) => {
        e.stopPropagation();
        if (e.instanceId != null) onSelect(layout.buildings[e.instanceId].path);
      }}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "default")}
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial roughness={0.55} metalness={0.15} vertexColors />
    </instancedMesh>
  );
}

// ── dependency arcs for the selected building ──────────────────────────────
function DependencyArcs({
  selected,
  layout,
  edges,
}: {
  selected: string | null;
  layout: CityLayout;
  edges: DependencyEdge[];
}) {
  const arcs = useMemo(() => {
    if (!selected) return [];
    const byPath = new Map(layout.buildings.map((b) => [b.path, b]));
    const from = byPath.get(selected);
    if (!from) return [];
    const related = edges.filter(
      (e) => e.from === selected || e.to === selected
    );
    const lines: { points: THREE.Vector3[]; color: string }[] = [];
    for (const e of related) {
      const other = byPath.get(e.from === selected ? e.to : e.from);
      if (!other) continue;
      const a = new THREE.Vector3(from.x, from.height, from.z);
      const b = new THREE.Vector3(other.x, other.height, other.z);
      const mid = a
        .clone()
        .add(b)
        .multiplyScalar(0.5);
      mid.y += a.distanceTo(b) * 0.35 + 4;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      lines.push({
        points: curve.getPoints(24),
        color: e.from === selected ? "#38bdf8" : "#a78bfa",
      });
    }
    return lines;
  }, [selected, layout, edges]);

  return (
    <>
      {arcs.map((arc, i) => (
        <Line key={i} points={arc.points} color={arc.color} lineWidth={1.5} transparent opacity={0.8} />
      ))}
    </>
  );
}

function Scene({
  layout,
  edges,
  highlight,
  selected,
  onSelect,
  theme,
}: {
  layout: CityLayout;
  edges: DependencyEdge[];
  highlight: Set<string>;
  selected: string | null;
  onSelect: (path: string) => void;
  theme: "light" | "dark";
}) {
  const { camera } = useThree();
  useEffect(() => {
    camera.position.set(70, 55, 70);
    camera.lookAt(0, 0, 0);
  }, [camera]);

  const half = layout.bounds.w / 2;
  const t = theme === "light"
    ? { bg: "#eef2f7", ground: "#dbe3ec", grid1: "#c2ccd8", grid2: "#d5dce4", ambient: 0.85 }
    : { bg: "#05070d", ground: "#0a0f1a", grid1: "#12202f", grid2: "#0d1826", ambient: 0.6 };

  return (
    <>
      <color attach="background" args={[t.bg]} />
      <fog attach="fog" args={[t.bg, 90, 260]} />
      <ambientLight intensity={t.ambient} />
      <directionalLight position={[60, 90, 40]} intensity={1.1} castShadow />
      <directionalLight position={[-40, 30, -50]} intensity={0.3} color="#38bdf8" />

      {/* ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow onClick={() => onSelect("")}>
        <planeGeometry args={[layout.bounds.w + 30, layout.bounds.d + 30]} />
        <meshStandardMaterial color={t.ground} roughness={1} />
      </mesh>
      <gridHelper args={[layout.bounds.w + 30, 30, t.grid1, t.grid2]} position={[0, 0, 0]} />

      <Buildings layout={layout} highlight={highlight} selected={selected} onSelect={onSelect} />
      <DependencyArcs selected={selected} layout={layout} edges={edges} />

      <OrbitControls
        enableDamping
        dampingFactor={0.08}
        maxPolarAngle={Math.PI / 2.15}
        minDistance={20}
        maxDistance={220}
        target={[0, 0, 0]}
      />
      {/* keep half referenced for potential bounds framing */}
      <group visible={false} position={[half, 0, half]} />
    </>
  );
}

export default function CityCanvas(props: {
  layout: CityLayout;
  edges: DependencyEdge[];
  highlight: Set<string>;
  selected: string | null;
  onSelect: (path: string) => void;
}) {
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  useEffect(() => {
    const read = () =>
      setTheme(
        (document.documentElement.dataset.theme as "light" | "dark") || "dark"
      );
    read();
    const obs = new MutationObserver(read);
    obs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => obs.disconnect();
  }, []);

  return (
    <Canvas shadows dpr={[1, 1.75]} camera={{ fov: 50, near: 0.1, far: 500 }}>
      <Scene {...props} theme={theme} />
    </Canvas>
  );
}
