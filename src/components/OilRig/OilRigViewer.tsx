import { useRef, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";

// Danh sách các mesh được phép highlight và click với tên hiển thị
const INTERACTIVE_MESHES: Record<string, string> = {
  '93': 'Thùng hàng ngoại vi',
  '99': 'Thùng hàng trung tâm',
  '54': 'Cầu điều hướng',
  '110': 'Trục cần cẩu',
  '196': 'Cuộn thép',
  // Thêm mesh khác ở đây theo format: 'mesh_id': 'Display Name'
};

type OilRigViewerProps = {
  modelPath: string;
  scale?: number;
  autoRotate?: boolean;
  onMeshClick?: (meshInfo: MeshInfo) => void;
  restrictInteraction?: boolean; // Nếu true: chỉ cho phép hover mesh trong INTERACTIVE_MESHES. Nếu false: cho phép tất cả
};

export type MeshInfo = {
  name: string;
  displayName?: string; // Tên hiển thị cho người dùng
  position: THREE.Vector3;
  vertices: number;
  triangles: number;
  material: string;
  dimensions: THREE.Vector3;
};

export function OilRigViewer({ 
  modelPath, 
  scale = 1,
  autoRotate = false,
  onMeshClick,
  restrictInteraction = false
}: OilRigViewerProps) {
  const groupRef = useRef<THREE.Group>(null);
  const { scene } = useGLTF(modelPath);

  // Collect all meshes from the scene
  const sceneClone = useMemo(() => {
    const cloned = scene.clone();
    
    console.log('Oil Rig Model loaded and cloned');
    const box = new THREE.Box3().setFromObject(cloned);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    console.log('Model size:', size);
    console.log('Model center:', center);
    
    let meshCount = 0;
    // Collect all meshes and clone their materials for independent control
    cloned.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        meshCount++;
        
        // Clone materials so each mesh can be highlighted independently
        if (Array.isArray(child.material)) {
          child.material = child.material.map(mat => {
            const matClone = mat.clone();
            if (matClone instanceof THREE.MeshStandardMaterial || matClone instanceof THREE.MeshPhysicalMaterial) {
              if (!matClone.emissive) {
                matClone.emissive = new THREE.Color(0x000000);
              }
              matClone.emissiveIntensity = 0;
            }
            return matClone;
          });
        } else {
          const matClone = child.material.clone();
          if (matClone instanceof THREE.MeshStandardMaterial || matClone instanceof THREE.MeshPhysicalMaterial) {
            if (!matClone.emissive) {
              matClone.emissive = new THREE.Color(0x000000);
            }
            matClone.emissiveIntensity = 0;
          }
          child.material = matClone;
        }
        
        console.log(`Mesh ${meshCount}:`, {
          name: child.name || 'Unnamed',
          parent: child.parent?.name || 'Root',
          hasGeometry: !!child.geometry,
          materialType: Array.isArray(child.material) ? `Array[${child.material.length}]` : child.material?.type
        });
      }
    });
    
    console.log(`Total meshes found: ${meshCount}`);
    return cloned;
  }, [scene]);

  // Optional auto-rotation
  useFrame((_, delta) => {
    if (groupRef.current && autoRotate) {
      groupRef.current.rotation.y += delta * 0.3;
    }
  });

  // Create handlers that work with specific meshes
  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    const mesh = event.object as THREE.Mesh;
    
    // Only allow clicking on interactive meshes if restrictInteraction is enabled
    if (restrictInteraction && !(mesh.name in INTERACTIVE_MESHES)) {
      console.log('Click ignored for:', mesh.name);
      return;
    }
    
    console.log('Clicked mesh:', mesh.name);
    
    if (mesh && mesh.geometry) {
      const geometry = mesh.geometry as THREE.BufferGeometry;
      const box = new THREE.Box3().setFromObject(mesh);
      const dimensions = box.getSize(new THREE.Vector3());
      
      const meshInfo: MeshInfo = {
        name: mesh.name || 'Unnamed Component',
        displayName: INTERACTIVE_MESHES[mesh.name] || mesh.name,
        position: mesh.position.clone(),
        vertices: geometry.attributes.position?.count || 0,
        triangles: geometry.index ? geometry.index.count / 3 : geometry.attributes.position?.count / 3 || 0,
        material: (mesh.material as THREE.Material).type || 'Unknown',
        dimensions: dimensions
      };
      
      console.log('Mesh info:', meshInfo);
      onMeshClick?.(meshInfo);
    }
  };

  const handlePointerOver = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    const mesh = event.object as THREE.Mesh;
    
    if (mesh && mesh instanceof THREE.Mesh) {
      // Only allow highlighting for meshes in INTERACTIVE_MESHES list if restrictInteraction is enabled
      if (restrictInteraction && !(mesh.name in INTERACTIVE_MESHES)) {
        return;
      }
      
      document.body.style.cursor = 'pointer';
      console.log('Hovering:', mesh.name);
      
      // Highlight only this specific mesh
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      materials.forEach((mat) => {
        if ((mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial)) {
          if (!mat.emissive) {
            mat.emissive = new THREE.Color(0x000000);
          }
          mat.emissive.setHex(0x4444ff);
          mat.emissiveIntensity = 0.5;
        }
      });
    }
  };

  const handlePointerOut = (event: ThreeEvent<PointerEvent>) => {
    event.stopPropagation();
    const mesh = event.object as THREE.Mesh;
    
    if (mesh && mesh instanceof THREE.Mesh) {
      // Only process for interactive meshes if restrictInteraction is enabled
      if (restrictInteraction && !(mesh.name in INTERACTIVE_MESHES)) {
        return;
      }
      
      document.body.style.cursor = 'default';
      
      // Remove highlight from this specific mesh only
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      materials.forEach((mat) => {
        if ((mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial)) {
          mat.emissive.setHex(0x000000);
          mat.emissiveIntensity = 0;
        }
      });
    }
  };

  return (
    <group ref={groupRef} scale={scale} position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <primitive 
        object={sceneClone}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      />
    </group>
  );
}

// Preload the model
useGLTF.preload('/oil-rig.glb');
