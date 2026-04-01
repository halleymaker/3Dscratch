import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { Color } from "three";
import { useParticlesActions, useStore } from "@/store/useStore";

function hashToSeed(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function EmitterPoints({ emitterId }: { emitterId: string }) {
  const emitter = useStore((s) => s.particles.find((p) => p.id === emitterId));
  const now = Date.now();

  const { positions, color, size } = useMemo(() => {
    if (!emitter) {
      return { positions: new Float32Array(0), color: new Color("#ffffff"), size: 0.06 };
    }
    const rng = mulberry32(hashToSeed(emitter.id));
    const n = Math.max(0, Math.min(5000, Math.floor(emitter.count)));
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      // 简单球形散布
      const u = rng();
      const v = rng();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = Math.pow(rng(), emitter.type === "smoke" ? 1.2 : 0.6) * (emitter.type === "smoke" ? 1.2 : 0.6);
      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.cos(phi);
      const z = r * Math.sin(phi) * Math.sin(theta);
      arr[i * 3 + 0] = x + emitter.position.x;
      arr[i * 3 + 1] = y + emitter.position.y;
      arr[i * 3 + 2] = z + emitter.position.z;
    }
    const c = emitter.type === "smoke" ? new Color("#94A3B8") : new Color("#FBBF24");
    const s = emitter.type === "smoke" ? 0.12 : 0.06;
    return { positions: arr, color: c, size: s };
  }, [emitter]);

  if (!emitter || positions.length === 0) return null;

  const age = Math.max(0, now - emitter.createdAtMs);
  const t = emitter.ttlMs > 0 ? Math.min(1, age / emitter.ttlMs) : 1;
  const opacity = emitter.type === "smoke" ? Math.max(0, 0.5 * (1 - t)) : Math.max(0, 0.9 * (1 - t));

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={size}
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

export function ParticlesLayer() {
  const particles = useStore((s) => s.particles);
  const particleIds = useMemo(() => particles.map((p) => p.id), [particles]);
  const { pruneParticles } = useParticlesActions();

  useFrame(() => {
    pruneParticles();
  });

  // 避免热重载/挂载抖动残留
  useEffect(() => () => pruneParticles(Date.now() + 60_000), [pruneParticles]);

  return (
    <>
      {particleIds.map((id) => (
        <EmitterPoints key={id} emitterId={id} />
      ))}
    </>
  );
}

