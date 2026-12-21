import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Link } from 'react-router-dom';
import { BookOpen, Utensils, Calendar, Award, Sparkles, Lock, Move3d } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const STUDENT_NODES = [
  { id: 'library', label: 'Library', to: '/library', color: '#C6F135', lightColor: '#65A30D', icon: BookOpen },
  { id: 'canteen', label: 'Canteen', to: '/canteen', color: '#22D3EE', lightColor: '#0D9488', icon: Utensils },
  { id: 'events', label: 'Events', to: '/events', color: '#A3E635', lightColor: '#16A34A', icon: Calendar },
  { id: 'clubs', label: 'Clubs', to: '/clubs', color: '#38BDF8', lightColor: '#0284C7', icon: Award },
];

const PUBLIC_NODES = [
  { id: 'updates', label: 'Updates', to: '/updates', color: '#C6F135', lightColor: '#65A30D', icon: Sparkles, locked: false },
  { id: 'clubs', label: 'Clubs', to: '/clubs', color: '#22D3EE', lightColor: '#0D9488', icon: Award, locked: false },
  { id: 'library', label: 'Library', to: '/library', color: '#94A3B8', lightColor: '#64748B', icon: Lock, locked: true },
  { id: 'canteen', label: 'Canteen', to: '/canteen', color: '#94A3B8', lightColor: '#64748B', icon: Lock, locked: true },
];

function createGlowTexture(innerHex, midHex) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerHex);
  grad.addColorStop(0.35, midHex);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export default function CampusOrbital3D({ stats, isAuthenticated = false }) {
  const { isDark } = useTheme();
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const activeNodeRef = useRef(null);
  const [webglReady, setWebglReady] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [activeNode, setActiveNode] = useState(null);
  const activeNodes = isAuthenticated ? STUDENT_NODES : PUBLIC_NODES;
  const activeNodesRef = useRef(activeNodes);
  activeNodesRef.current = activeNodes;

  useEffect(() => {
    activeNodeRef.current = activeNode;
  }, [activeNode]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglReady(false);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isDark ? 1.18 : 1.08;

    const scene = new THREE.Scene();

    // Studio environment HDR reflections for crisp glass speculars
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = isDark ? 1.15 : 0.95;
    roomEnv.dispose();

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(0, 0.12, 8.1);

    // Three-point studio lighting + Relay rim accents
    const keyLight = new THREE.DirectionalLight(0xffffff, isDark ? 2.6 : 2.2);
    keyLight.position.set(4.5, 5.5, 6);
    scene.add(keyLight);

    const limeRim = new THREE.PointLight(isDark ? 0xc6f135 : 0x65a30d, isDark ? 5.5 : 3.4, 16);
    limeRim.position.set(-3.4, -2.0, 3.2);
    scene.add(limeRim);

    const cyanRim = new THREE.PointLight(isDark ? 0x22d3ee : 0x0d9488, isDark ? 4.2 : 2.8, 16);
    cyanRim.position.set(3.4, 2.5, -2.2);
    scene.add(cyanRim);

    // Rig: pivot (gentle levitation + mouse tilt) > spin (drag + inertia)
    const pivot = new THREE.Group();
    pivot.position.y = 0.18;
    const spin = new THREE.Group();
    pivot.add(spin);
    scene.add(pivot);

    // 0. Volumetric backdrop glow sprite
    const haloTexture = createGlowTexture(
      isDark ? 'rgba(198, 241, 53, 0.36)' : 'rgba(101, 163, 13, 0.22)',
      isDark ? 'rgba(34, 211, 238, 0.12)' : 'rgba(13, 148, 136, 0.08)'
    );
    const haloMat = new THREE.SpriteMaterial({
      map: haloTexture,
      transparent: true,
      depthWrite: false,
      blending: isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const haloSprite = new THREE.Sprite(haloMat);
    haloSprite.scale.set(5.4, 5.4, 1);
    haloSprite.position.z = -1.2;
    pivot.add(haloSprite);

    // 1. Sculptural Iridescent Smoked-Glass Mobius Torus Knot
    const knotGeo = new THREE.TorusKnotGeometry(0.88, 0.24, 220, 44, 2, 3);
    const knotMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(isDark ? '#141a12' : '#e8eee6'),
      roughness: isDark ? 0.09 : 0.11,
      metalness: isDark ? 0.22 : 0.08,
      transmission: 0.72,
      thickness: 1.8,
      ior: 1.52,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      iridescence: 1.0,
      iridescenceIOR: 1.4,
      transparent: true,
      opacity: 0.96,
    });
    const knotMesh = new THREE.Mesh(knotGeo, knotMat);
    spin.add(knotMesh);

    // 2. Luminous Inner Spine Filament running inside the Torus Knot
    const spineGeo = new THREE.TorusKnotGeometry(0.88, 0.028, 220, 12, 2, 3);
    const spineMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isDark ? '#c6f135' : '#65a30d'),
      emissive: new THREE.Color(isDark ? '#c6f135' : '#4d7c0f'),
      emissiveIntensity: isDark ? 1.8 : 0.9,
      roughness: 0.2,
      metalness: 0.4,
    });
    const spineMesh = new THREE.Mesh(spineGeo, spineMat);
    spin.add(spineMesh);

    // 3. Central Faceted Reactor Core
    const reactorGeo = new THREE.OctahedronGeometry(0.32, 0);
    const reactorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isDark ? '#22d3ee' : '#0d9488'),
      emissive: new THREE.Color(isDark ? '#22d3ee' : '#0f766e'),
      emissiveIntensity: isDark ? 1.4 : 0.7,
      roughness: 0.15,
      metalness: 0.85,
    });
    const reactorMesh = new THREE.Mesh(reactorGeo, reactorMat);
    spin.add(reactorMesh);

    // 4. Relay-Style Continuous Flowing Energy Ribbon (GLSL Shader along 3D closed spline)
    const ribbonPoints = [];
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      const r = 1.72 + Math.sin(a * 2) * 0.24;
      ribbonPoints.push(
        new THREE.Vector3(
          Math.cos(a) * r,
          Math.sin(a * 2) * 0.56,
          Math.sin(a) * r
        )
      );
    }
    const ribbonCurve = new THREE.CatmullRomCurve3(ribbonPoints, true);
    const ribbonGeo = new THREE.TubeGeometry(ribbonCurve, 180, 0.022, 10, true);
    const ribbonShaderMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(isDark ? '#c6f135' : '#65a30d') },
        uColorB: { value: new THREE.Color(isDark ? '#22d3ee' : '#0d9488') },
        uBaseAlpha: { value: isDark ? 0.22 : 0.28 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uBaseAlpha;
        varying vec2 vUv;
        void main() {
          float flow1 = fract(vUv.x - uTime * 0.22);
          float pulse1 = smoothstep(0.65, 1.0, flow1);
          float flow2 = fract(vUv.x - uTime * 0.22 + 0.5);
          float pulse2 = smoothstep(0.72, 1.0, flow2);
          vec3 col = mix(uColorB, uColorA, pulse1);
          float alpha = uBaseAlpha + pulse1 * 0.78 + pulse2 * 0.55;
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
        }
      `,
    });
    const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonShaderMat);
    ribbonMesh.rotation.set(0.32, 0.15, -0.22);
    spin.add(ribbonMesh);

    // 5. Precision Machined Gyroscope Ring + 48 Radial Tick Marks (InstancedMesh)
    const gimbalGroup = new THREE.Group();
    gimbalGroup.rotation.set(1.12, 0.28, 0.18);
    spin.add(gimbalGroup);

    const gimbalGeo = new THREE.TorusGeometry(1.96, 0.012, 14, 140);
    const gimbalMat = new THREE.MeshStandardMaterial({
      color: isDark ? 0x3f4a3f : 0x94a3b8,
      metalness: 0.85,
      roughness: 0.25,
      transparent: true,
      opacity: 0.72,
    });
    const gimbalRing = new THREE.Mesh(gimbalGeo, gimbalMat);
    gimbalGroup.add(gimbalRing);

    const tickCount = 48;
    const tickGeo = new THREE.BoxGeometry(0.018, 0.085, 0.018);
    const tickMat = new THREE.MeshBasicMaterial({
      color: isDark ? 0xc6f135 : 0x65a30d,
      transparent: true,
      opacity: 0.72,
    });
    const tickMesh = new THREE.InstancedMesh(tickGeo, tickMat, tickCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < tickCount; i++) {
      const angle = (i / tickCount) * Math.PI * 2;
      const radius = 2.06;
      dummy.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
      dummy.rotation.set(0, 0, angle - Math.PI / 2);
      const isMajor = i % 6 === 0;
      dummy.scale.set(isMajor ? 1.5 : 1, isMajor ? 1.7 : 0.9, 1);
      dummy.updateMatrix();
      tickMesh.setMatrixAt(i, dummy.matrix);
    }
    tickMesh.instanceMatrix.needsUpdate = true;
    gimbalGroup.add(tickMesh);

    // 6. Four 3D Beveled Glass Campus Monolith Slabs orbiting in 3D space
    const monoliths = [];
    const slabGeo = new RoundedBoxGeometry(0.32, 0.40, 0.075, 3, 0.032);
    const slabEdgeGeo = new THREE.EdgesGeometry(slabGeo);
    const beaconGeo = new THREE.BoxGeometry(0.18, 0.035, 0.09);

    const slabColors = isDark
      ? [0xc6f135, 0x22d3ee, 0xa3e635, 0x38bdf8]
      : [0x65a30d, 0x0d9488, 0x0b0f0d, 0x0284c7];

    slabColors.forEach((hex, idx) => {
      const nodeGroup = new THREE.Group();

      const slabMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(isDark ? '#111611' : '#ffffff'),
        roughness: 0.14,
        metalness: 0.15,
        transmission: 0.48,
        thickness: 0.5,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.92,
      });
      const slabMesh = new THREE.Mesh(slabGeo, slabMat);
      nodeGroup.add(slabMesh);

      const edgeMat = new THREE.LineBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.85,
      });
      const edgeLines = new THREE.LineSegments(slabEdgeGeo, edgeMat);
      nodeGroup.add(edgeLines);

      const beaconMat = new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: isDark ? 1.5 : 0.7,
        roughness: 0.2,
      });
      const beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
      beaconMesh.position.y = 0.09;
      nodeGroup.add(beaconMesh);

      nodeGroup.userData = {
        tOffset: idx / 4,
        speed: 0.055,
        mats: [slabMat, edgeMat, beaconMat],
      };

      spin.add(nodeGroup);
      monoliths.push(nodeGroup);
    });

    // 7. Layered Depth Micro-Particles
    const particleCount = 140;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 1.6 + Math.random() * 1.9;
      pPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pPositions[i * 3 + 2] = r * Math.cos(phi);
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: isDark ? 0xc6f135 : 0x65a30d,
      size: 0.036,
      transparent: true,
      opacity: isDark ? 0.55 : 0.35,
    });
    const particles = new THREE.Points(pGeo, pMat);
    spin.add(particles);

    // Initial sculpted 3/4 tilt
    spin.quaternion.setFromEuler(new THREE.Euler(0.24, -0.38, 0.08));

    // Size syncing
    const syncSize = () => {
      const rect = stage.getBoundingClientRect();
      const w = Math.max(rect.width, 280);
      const h = Math.max(rect.height, 280);
      const aspect = w / h;
      renderer.setSize(w, h, false);
      camera.aspect = aspect;
      camera.position.z = aspect < 1 ? 8.8 / Math.max(aspect, 0.78) : 8.3;
      camera.updateProjectionMatrix();
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(stage);

    // Drag & pointer tilt physics
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let velX = 0;
    let velY = 0;
    let pointerOffsetX = 0;
    let pointerOffsetY = 0;
    let lastMoveTime = performance.now();

    const axisX = new THREE.Vector3(1, 0, 0);
    const axisY = new THREE.Vector3(0, 1, 0);
    const qTmp = new THREE.Quaternion();

    const rotateScreen = (dxRad, dyRad) => {
      qTmp.setFromAxisAngle(axisY, dxRad);
      spin.quaternion.premultiply(qTmp);
      qTmp.setFromAxisAngle(axisX, dyRad);
      spin.quaternion.premultiply(qTmp);
      spin.quaternion.normalize();
    };

    const onPointerDown = (e) => {
      dragging = true;
      setIsDragging(true);
      lastX = e.clientX;
      lastY = e.clientY;
      velX = 0;
      velY = 0;
      lastMoveTime = performance.now();
      stage.setPointerCapture?.(e.pointerId);
    };

    const onPointerMove = (e) => {
      const rect = stage.getBoundingClientRect();
      pointerOffsetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerOffsetY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

      if (!dragging) return;
      const now = performance.now();
      const dt = Math.max((now - lastMoveTime) / 1000, 0.008);
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      lastMoveTime = now;

      const radX = dx * 0.0065;
      const radY = dy * 0.0055;
      rotateScreen(radX, radY);

      velX = THREE.MathUtils.clamp(radX / dt, -8, 8);
      velY = THREE.MathUtils.clamp(radY / dt, -8, 8);
    };

    const onPointerUp = (e) => {
      if (!dragging) return;
      dragging = false;
      setIsDragging(false);
      if (performance.now() - lastMoveTime > 90) {
        velX = 0;
        velY = 0;
      }
      stage.releasePointerCapture?.(e.pointerId);
    };

    const onPointerLeave = () => {
      pointerOffsetX = 0;
      pointerOffsetY = 0;
    };

    stage.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    stage.addEventListener('pointerleave', onPointerLeave);

    // Pause rendering when scrolled off-screen
    let visible = true;
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(stage);

    let rafId = 0;
    let prevTime = performance.now();
    const ribbonEuler = new THREE.Euler(0.32, 0.15, -0.22);

    const positionMonolith = (nodeGroup, u) => {
      const pt = ribbonCurve.getPointAt(u % 1);
      pt.applyEuler(ribbonEuler);
      nodeGroup.position.copy(pt);
    };

    // Place initial monolith positions for reduce-motion render
    monoliths.forEach((m) => {
      positionMonolith(m, m.userData.tOffset);
      m.lookAt(0, 0, 0);
    });

    const renderLoop = (now) => {
      rafId = requestAnimationFrame(renderLoop);
      if (!visible) {
        prevTime = now;
        return;
      }

      const dt = Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;
      const t = now * 0.001;

      if (!reduceMotion) {
        if (!dragging) {
          const decay = Math.exp(-3.4 * dt);
          velX *= decay;
          velY *= decay;
          const autoSpin = 0.24 * dt;
          rotateScreen(velX * dt + autoSpin, velY * dt);
        }

        pivot.position.y = 0.18 + Math.sin(t * 1.15) * 0.045;
        pivot.rotation.y = THREE.MathUtils.lerp(pivot.rotation.y, pointerOffsetX * 0.16, 0.08);
        pivot.rotation.x = THREE.MathUtils.lerp(pivot.rotation.x, pointerOffsetY * 0.11, 0.08);

        ribbonShaderMat.uniforms.uTime.value = t;

        knotMesh.rotation.z += dt * 0.14;
        spineMesh.rotation.z += dt * 0.14;
        reactorMesh.rotation.y -= dt * 0.72;
        reactorMesh.rotation.x += dt * 0.36;
        gimbalGroup.rotation.z -= dt * 0.16;
        particles.rotation.y += dt * 0.06;

        monoliths.forEach((m, idx) => {
          const u = (m.userData.tOffset + t * m.userData.speed) % 1;
          positionMonolith(m, u);
          m.lookAt(0, 0, 0);
          m.rotateY(Math.PI);

          const isFocused = activeNodesRef.current[idx]?.id === activeNodeRef.current;
          const targetScale = isFocused ? 1.48 : 1.0;
          const nextScale = THREE.MathUtils.lerp(m.scale.x, targetScale, 0.14);
          m.scale.setScalar(nextScale);
        });
      }

      renderer.render(scene, camera);
    };

    if (reduceMotion) {
      renderer.render(scene, camera);
    } else {
      rafId = requestAnimationFrame(renderLoop);
    }

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      stage.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      stage.removeEventListener('pointerleave', onPointerLeave);
      haloTexture.dispose();
      haloMat.dispose();
      knotGeo.dispose();
      knotMat.dispose();
      spineGeo.dispose();
      spineMat.dispose();
      reactorGeo.dispose();
      reactorMat.dispose();
      ribbonGeo.dispose();
      ribbonShaderMat.dispose();
      gimbalGeo.dispose();
      gimbalMat.dispose();
      tickGeo.dispose();
      tickMat.dispose();
      slabGeo.dispose();
      slabEdgeGeo.dispose();
      beaconGeo.dispose();
      monoliths.forEach((m) => {
        m.userData.mats.forEach((mat) => mat.dispose());
      });
      pGeo.dispose();
      pMat.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [isDark]);

  const dynamicStats = isAuthenticated
    ? {
        library: `${stats?.booksCount ?? 0} Books`,
        canteen: `${stats?.activeOrders ?? 0} Active`,
        events: `${stats?.upcomingEventsCount ?? 0} Live`,
        clubs: `${stats?.clubsCount ?? 0} Active`,
      }
    : {
        updates: `${stats?.updatesCount ?? 0} Live`,
        clubs: `${stats?.clubsCount ?? 0} Active`,
        library: 'Locked',
        canteen: 'Locked',
      };

  return (
    <div
      ref={stageRef}
      className={`relative w-full h-[360px] sm:h-[420px] lg:h-[460px] rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.45)] overflow-hidden select-none touch-pan-y ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
      aria-label="Interactive 3D Campus Nexus. Drag to rotate."
    >
      {/* Relay lime/emerald ambient horizon glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(65% 60% at 50% 45%, var(--stream-beam), transparent 75%)',
        }}
      />

      {/* Subtle architectural dot matrix */}
      <div
        className="absolute inset-0 pointer-events-none opacity-60"
        style={{
          backgroundImage: 'radial-gradient(var(--dot-grid) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      />

      {/* WebGL Canvas */}
      {webglReady ? (
        <canvas ref={canvasRef} className="relative z-10 w-full h-full block" />
      ) : (
        <div className="relative z-10 w-full h-full flex items-center justify-center">
          <div className="w-40 h-40 rounded-3xl bg-[var(--accent-primary)] rotate-12 shadow-2xl opacity-85" />
        </div>
      )}

      {/* Minimal Top Hint Pill */}
      <div className="absolute top-3.5 left-3.5 z-20 pointer-events-none flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--bg-glass)] backdrop-blur-md border border-[var(--border-hairline)] text-[11px] font-mono text-[var(--text-secondary)]">
        <Move3d className="w-3.5 h-3.5 text-[var(--accent-highlight)]" />
        <span>Drag 3D Nexus</span>
      </div>

      {/* Bottom Interactive Floating Node Chips */}
      <div className="absolute bottom-3.5 inset-x-3.5 z-20 flex flex-wrap items-center justify-center sm:justify-between gap-2">
        {activeNodes.map((node) => {
          const Icon = node.icon;
          const isHovered = activeNode === node.id;
          const iconHex = isDark ? node.color : node.lightColor;
          return (
            <Link
              key={node.id}
              to={node.to}
              onMouseEnter={() => setActiveNode(node.id)}
              onMouseLeave={() => setActiveNode(null)}
              onPointerDown={(e) => e.stopPropagation()}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full border backdrop-blur-md transition-all text-xs font-semibold ${
                isHovered
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] border-[var(--accent-primary)] -translate-y-0.5 shadow-lg'
                  : node.locked
                  ? 'bg-[var(--bg-glass)] hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-hairline)]'
                  : 'bg-[var(--bg-glass)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-hairline)]'
              }`}
            >
              <Icon
                className="w-3.5 h-3.5"
                style={{ color: isHovered ? 'currentColor' : iconHex }}
              />
              <span>{node.label}</span>
              <span
                className={`text-[10px] font-mono ${
                  isHovered ? 'opacity-80' : 'text-[var(--text-muted)]'
                }`}
              >
                {dynamicStats[node.id]}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
