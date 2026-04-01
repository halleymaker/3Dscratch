import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { PREFABS, getPrefabById } from "@/core/assets/prefabs";
import { getMaterialPresetById } from "@/core/assets/materials";
import type { PrefabDefinition } from "@/core/assets/prefabs";

function PrefabMesh({ prefab }: { prefab: PrefabDefinition }) {
  const preset = getMaterialPresetById(prefab.defaultMaterialId);
  const params = preset?.params ?? {};
  return (
    <mesh rotation={[0.35, 0.6, 0]} castShadow receiveShadow>
      {prefab.geometry === "sphere" ? (
        <sphereGeometry args={[0.5, 24, 16]} />
      ) : prefab.geometry === "capsule" ? (
        <capsuleGeometry args={[0.35, 0.6, 8, 16]} />
      ) : (
        <boxGeometry args={[1, 1, 1]} />
      )}
      <meshStandardMaterial
        color={prefab.defaultColor}
        metalness={params.metalness}
        roughness={params.roughness}
        transparent={params.transparent}
        opacity={params.opacity}
      />
    </mesh>
  );
}

export function PrefabThumbnail({ prefabId }: { prefabId: string }) {
  const prefab = getPrefabById(prefabId) ?? PREFABS[0] ?? null;
  if (!prefab) {
    return <div className="h-12 w-12 rounded border border-slate-700 bg-slate-950/40" />;
  }

  return (
    <div className="h-12 w-12 rounded border border-slate-700 overflow-hidden bg-slate-950/40">
      <Canvas
        shadows={false}
        frameloop="demand"
        camera={{ position: [2.2, 1.8, 2.2], fov: 45 }}
      >
        <ambientLight intensity={0.8} />
        <directionalLight position={[3, 4, 2]} intensity={1.2} />
        <PrefabMesh prefab={prefab} />
        <OrbitControls enableZoom={false} enablePan={false} enableRotate={false} />
      </Canvas>
    </div>
  );
}

