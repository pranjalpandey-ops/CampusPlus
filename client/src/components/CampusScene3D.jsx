import React, { useRef, useMemo, useState, Component } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback || null;
    }
    return this.props.children;
  }
}

function GlowPath({ points, color, pulseSpeed = 1.4, phase = 0, reducedMotion = false }) {
  const pulseRef = useRef(null);

  const curve = useMemo(() => {
    const vecs = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
    return new THREE.CatmullRomCurve3(vecs);
  }, [points]);

  const tubeGeo = useMemo(() => new THREE.TubeGeometry(curve, 24, 0.032, 8, false), [curve]);

  useFrame(({ clock }) => {
    if (reducedMotion || !pulseRef.current) return;
    const t = ((clock.getElapsedTime() * pulseSpeed * 0.28 + phase) % 1 + 1) % 1;
    const pos = curve.getPointAt(t);
    pulseRef.current.position.copy(pos);
  });

  return (
    <group>
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.85}
          roughness={0.25}
          metalness={0.4}
          transparent
          opacity={0.78}
        />
      </mesh>
      <mesh ref={pulseRef}>
        <sphereGeometry args={[0.075, 12, 12]} />
        <meshStandardMaterial
          color="#ffffff"
          emissive={color}
          emissiveIntensity={2.2}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function CampusBuilding({
  position,
  size,
  color,
  emissiveColor,
  highlighted = false,
  roofType = 'flat',
}) {
  const [w, h, d] = size;

  return (
    <group position={[position[0], position[1] + h / 2, position[2]]}>
      {/* Main architectural block */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          color={highlighted ? '#1e293b' : '#111b33'}
          metalness={0.55}
          roughness={0.28}
        />
      </mesh>

      {/* Luminous horizontal facade strip */}
      <mesh position={[0, h * 0.14, 0]}>
        <boxGeometry args={[w + 0.04, Math.max(0.08, h * 0.12), d + 0.04]} />
        <meshStandardMaterial
          color={color}
          emissive={emissiveColor}
          emissiveIntensity={highlighted ? 1.5 : 0.85}
          roughness={0.2}
          metalness={0.3}
        />
      </mesh>

      {/* Lower plinth accent */}
      <mesh position={[0, -h / 2 + 0.07, 0]}>
        <boxGeometry args={[w + 0.08, 0.1, d + 0.08]} />
        <meshStandardMaterial
          color={color}
          emissive={emissiveColor}
          emissiveIntensity={0.45}
          roughness={0.35}
        />
      </mesh>

      {/* Roof ornament */}
      {roofType === 'spire' && (
        <group position={[0, h / 2, 0]}>
          <mesh position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.12, 0.36, 0.36, 6]} />
            <meshStandardMaterial color={color} emissive={emissiveColor} emissiveIntensity={1.1} metalness={0.6} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.54, 0]}>
            <octahedronGeometry args={[0.14, 0]} />
            <meshStandardMaterial color="#ffffff" emissive={color} emissiveIntensity={1.8} />
          </mesh>
        </group>
      )}

      {roofType === 'dome' && (
        <mesh position={[0, h / 2 + 0.08, 0]}>
          <sphereGeometry args={[Math.min(w, d) * 0.4, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial
            color={color}
            emissive={emissiveColor}
            emissiveIntensity={0.9}
            metalness={0.5}
            roughness={0.25}
          />
        </mesh>
      )}

      {roofType === 'awning' && (
        <mesh position={[0, h / 2 + 0.07, 0]}>
          <cylinderGeometry args={[Math.min(w, d) * 0.48, Math.min(w, d) * 0.68, 0.14, 8]} />
          <meshStandardMaterial
            color={color}
            emissive={emissiveColor}
            emissiveIntensity={1.0}
            metalness={0.4}
            roughness={0.3}
          />
        </mesh>
      )}
    </group>
  );
}

function CampusWorld({ focusZone = 'campus', pointerRef, reducedMotion = false }) {
  const rootRef = useRef(null);
  const beaconRingRef = useRef(null);
  const satelliteGroupRef = useRef(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (rootRef.current) {
      if (reducedMotion) {
        rootRef.current.rotation.y = 0.45;
      } else {
        const px = pointerRef.current?.x || 0;
        const py = pointerRef.current?.y || 0;
        const autoYaw = t * 0.18 + px * 0.45;
        const targetPitch = 0.06 + py * 0.12;
        rootRef.current.rotation.y += (autoYaw - rootRef.current.rotation.y) * 0.06;
        rootRef.current.rotation.x += (targetPitch - rootRef.current.rotation.x) * 0.06;
      }
    }

    if (!reducedMotion && beaconRingRef.current) {
      beaconRingRef.current.rotation.z = t * 0.35;
    }
    if (!reducedMotion && satelliteGroupRef.current) {
      satelliteGroupRef.current.rotation.y = -t * 0.32;
      satelliteGroupRef.current.position.y = Math.sin(t * 1.3) * 0.06;
    }
  });

  const baseY = -0.55;

  return (
    <group ref={rootRef} position={[0, -0.15, 0]}>
      {/* Main dark navy stepped campus base */}
      <mesh position={[0, baseY - 0.12, 0]} receiveShadow>
        <cylinderGeometry args={[2.55, 2.75, 0.22, 48]} />
        <meshStandardMaterial color="#091124" metalness={0.55} roughness={0.35} />
      </mesh>
      <mesh position={[0, baseY + 0.01, 0]} receiveShadow>
        <cylinderGeometry args={[2.35, 2.42, 0.06, 48]} />
        <meshStandardMaterial color="#0e1a36" metalness={0.45} roughness={0.4} />
      </mesh>

      {/* Outer luminous ring */}
      <mesh ref={beaconRingRef} position={[0, baseY + 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.46, 0.025, 12, 72]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.9} metalness={0.7} roughness={0.2} />
      </mesh>

      {/* Central Plaza Platform */}
      <mesh position={[0, baseY + 0.06, 0]}>
        <cylinderGeometry args={[0.72, 0.8, 0.08, 24]} />
        <meshStandardMaterial color="#162547" metalness={0.5} roughness={0.3} />
      </mesh>

      {/* 1. Central Academic Hub (Electric Blue) */}
      <CampusBuilding
        position={[0, baseY + 0.08, 0]}
        size={[0.68, 1.52, 0.68]}
        color="#3b82f6"
        emissiveColor="#2563eb"
        roofType="spire"
        highlighted={focusZone === 'campus' || focusZone === 'admin'}
      />

      {/* 2. Smart Library Pavilion (Cyan) — North-West */}
      <CampusBuilding
        position={[-1.32, baseY + 0.04, -0.58]}
        size={[0.88, 0.96, 0.72]}
        color="#22d3ee"
        emissiveColor="#0891b2"
        roofType="flat"
        highlighted={focusZone === 'library' || focusZone === 'campus'}
      />
      {/* Library annex wing */}
      <CampusBuilding
        position={[-1.58, baseY + 0.04, 0.08]}
        size={[0.45, 0.56, 0.54]}
        color="#06b6d4"
        emissiveColor="#0e7490"
        highlighted={focusZone === 'library'}
      />

      {/* 3. Dining / Canteen Pavilion (Orange) — South-East */}
      <CampusBuilding
        position={[1.28, baseY + 0.04, 0.68]}
        size={[0.82, 0.72, 0.78]}
        color="#f97316"
        emissiveColor="#ea580c"
        roofType="awning"
        highlighted={focusZone === 'cafeteria' || focusZone === 'dining' || focusZone === 'campus'}
      />

      {/* 4. Events & Clubs Amphitheater (Violet) — North-East */}
      <CampusBuilding
        position={[1.15, baseY + 0.04, -0.95]}
        size={[0.82, 0.88, 0.82]}
        color="#8b5cf6"
        emissiveColor="#7c3aed"
        roofType="dome"
        highlighted={focusZone === 'club' || focusZone === 'events' || focusZone === 'campus'}
      />

      {/* 5. Innovation & Notes Research Wing (Emerald) — South-West */}
      <CampusBuilding
        position={[-0.95, baseY + 0.04, 1.15]}
        size={[0.74, 0.78, 0.68]}
        color="#10b981"
        emissiveColor="#059669"
        roofType="flat"
        highlighted={focusZone === 'notes' || focusZone === 'campus'}
      />

      {/* Glowing Cyber Pathways linking wings to central plaza */}
      <GlowPath
        points={[
          [0, baseY + 0.09, 0],
          [-0.65, baseY + 0.09, -0.25],
          [-1.25, baseY + 0.09, -0.55],
        ]}
        color="#22d3ee"
        phase={0.1}
        reducedMotion={reducedMotion}
      />
      <GlowPath
        points={[
          [0, baseY + 0.09, 0],
          [0.62, baseY + 0.09, 0.34],
          [1.22, baseY + 0.09, 0.66],
        ]}
        color="#f97316"
        phase={0.35}
        reducedMotion={reducedMotion}
      />
      <GlowPath
        points={[
          [0, baseY + 0.09, 0],
          [0.58, baseY + 0.09, -0.45],
          [1.12, baseY + 0.09, -0.92],
        ]}
        color="#a78bfa"
        phase={0.6}
        reducedMotion={reducedMotion}
      />
      <GlowPath
        points={[
          [0, baseY + 0.09, 0],
          [-0.45, baseY + 0.09, 0.56],
          [-0.92, baseY + 0.09, 1.12],
        ]}
        color="#34d399"
        phase={0.85}
        reducedMotion={reducedMotion}
      />

      {/* Floating data nodes orbiting lightly above skyline */}
      <group ref={satelliteGroupRef} position={[0, 1.28, 0]}>
        {[
          { pos: [1.55, 0.1, 0], color: '#f97316' },
          { pos: [-1.55, -0.05, 0.2], color: '#22d3ee' },
          { pos: [0.15, 0.18, -1.45], color: '#a78bfa' },
          { pos: [-0.25, -0.1, 1.45], color: '#10b981' },
        ].map((node, idx) => (
          <mesh key={idx} position={node.pos}>
            <octahedronGeometry args={[0.09, 0]} />
            <meshStandardMaterial
              color={node.color}
              emissive={node.color}
              emissiveIntensity={1.6}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

export default function CampusScene3D({ focusZone = 'campus', className = '' }) {
  const pointerRef = useRef({ x: 0, y: 0 });
  const [hovered, setHovered] = useState(false);

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const fallbackUI = (
    <div className="w-full h-full flex flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-[#0B142B] via-[#0F1B38] to-[#080E1E] border border-slate-700/40 p-6 text-center">
      <div className="w-16 h-16 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center mb-3">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-cyan-400 via-blue-500 to-violet-500" />
      </div>
      <p className="text-sm font-semibold text-white">Campus+ Smart Hub</p>
      <p className="text-xs text-slate-400 mt-1">Interactive 3D Campus Ecosystem</p>
    </div>
  );

  return (
    <div
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2,
          y: ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2,
        };
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        pointerRef.current = { x: 0, y: 0 };
      }}
      className={`relative rounded-2xl overflow-hidden border border-slate-700/40 bg-gradient-to-br from-[#081024] via-[#0B152E] to-[#090D1F] shadow-2xl ${className}`}
      aria-label="Interactive 3D Campus Ecosystem Model"
    >
      {/* Soft top-left & bottom-right stage glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(60% 50% at 22% 20%, rgba(34,211,238,0.16), transparent 70%), radial-gradient(55% 50% at 82% 80%, rgba(139,92,246,0.16), transparent 72%)',
        }}
      />

      <WebGLErrorBoundary fallback={fallbackUI}>
        <Canvas
          camera={{ position: [0, 2.35, 5.1], fov: 38 }}
          dpr={[1, 1.75]}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          style={{ width: '100%', height: '100%' }}
        >
          <ambientLight intensity={0.75} />
          <hemisphereLight args={['#bae6fd', '#0f172a', 0.9]} />
          <directionalLight position={[5, 7, 5]} intensity={1.85} color="#fff7ed" />
          <pointLight position={[-3.5, 2.4, -2]} intensity={8} color="#22d3ee" distance={10} />
          <pointLight position={[3.5, 2.0, 2.2]} intensity={7} color="#f97316" distance={10} />
          <pointLight position={[2.8, 2.5, -3.0]} intensity={7} color="#8b5cf6" distance={10} />
          <CampusWorld
            focusZone={focusZone}
            pointerRef={pointerRef}
            reducedMotion={reducedMotion}
          />
        </Canvas>
      </WebGLErrorBoundary>

      {/* Subtle Bottom Zone Legend Pill */}
      <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-950/75 backdrop-blur-md border border-slate-700/50 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            <span>Library</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-orange-500" />
            <span>Dining</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-violet-400" />
            <span>Events</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>Notes</span>
          </span>
        </div>
        <span className="text-[11px] font-mono text-cyan-300/90 hidden sm:inline">
          {hovered ? 'Interactive 3D Orbit' : 'Live 3D Campus'}
        </span>
      </div>
    </div>
  );
}
