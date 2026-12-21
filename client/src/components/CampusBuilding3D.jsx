import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Link } from 'react-router-dom';
import { BookOpen, Utensils, Calendar, Sparkles, Move3d } from 'lucide-react';
import { motion } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';

export default function CampusBuilding3D({ stats, isAuthenticated = false }) {
  const { isDark } = useTheme();
  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const [webglReady, setWebglReady] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSmallScreen = window.innerWidth < 768;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !isSmallScreen,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglReady(false);
      return;
    }

    const maxDpr = isSmallScreen ? 1.5 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isDark ? 1.15 : 1.05;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 3.25, 7.6);
    camera.lookAt(0, 0.55, 0);

    // Three-point futuristic studio lighting
    const ambient = new THREE.AmbientLight(isDark ? 0xcbd5ff : 0xffffff, isDark ? 0.9 : 1.25);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, isDark ? 2.1 : 1.9);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);

    const blueLight = new THREE.PointLight(0x3b82f6, isDark ? 5.5 : 3.2, 18);
    blueLight.position.set(-4, 2.5, 4);
    scene.add(blueLight);

    const violetLight = new THREE.PointLight(0x8b5cf6, isDark ? 5.2 : 3.0, 18);
    violetLight.position.set(4.5, 3.2, -3.5);
    scene.add(violetLight);

    const cyanLight = new THREE.PointLight(0x22d3ee, isDark ? 4.4 : 2.6, 14);
    cyanLight.position.set(0, 1.8, 3.8);
    scene.add(cyanLight);

    // Campus root rig for float + mouse tilt + drag orbit
    const rig = new THREE.Group();
    rig.position.y = -0.35;
    const campus = new THREE.Group();
    campus.rotation.y = -0.45;
    rig.add(campus);
    scene.add(rig);

    const disposables = [];
    const track = (item) => {
      disposables.push(item);
      return item;
    };

    // Shared materials
    const deckMat = track(
      new THREE.MeshStandardMaterial({
        color: isDark ? 0x0b132b : 0xe2e8f0,
        roughness: 0.38,
        metalness: isDark ? 0.55 : 0.15,
      })
    );
    const towerMat = track(
      new THREE.MeshPhysicalMaterial({
        color: isDark ? 0x111c3d : 0xf1f5f9,
        roughness: 0.18,
        metalness: isDark ? 0.45 : 0.12,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
      })
    );
    const glassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: isDark ? 0x1d4ed8 : 0x60a5fa,
        emissive: isDark ? 0x1e3a8a : 0x3b82f6,
        emissiveIntensity: isDark ? 0.45 : 0.18,
        roughness: 0.08,
        metalness: 0.25,
        transparent: true,
        opacity: 0.85,
      })
    );
    const cyanGlowMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x22d3ee,
        emissiveIntensity: isDark ? 1.8 : 0.9,
        roughness: 0.2,
      })
    );
    const violetGlowMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x8b5cf6,
        emissive: 0x8b5cf6,
        emissiveIntensity: isDark ? 1.6 : 0.85,
        roughness: 0.2,
      })
    );
    const blueGlowMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        emissive: 0x3b82f6,
        emissiveIntensity: isDark ? 1.6 : 0.85,
        roughness: 0.2,
      })
    );

    // 1. Tiered Architectural Campus Plinth
    const basePlinth = new THREE.Mesh(track(new THREE.CylinderGeometry(2.65, 2.85, 0.22, 8)), deckMat);
    basePlinth.position.y = 0;
    campus.add(basePlinth);

    const plinthRing = new THREE.Mesh(track(new THREE.TorusGeometry(2.74, 0.025, 10, 64)), cyanGlowMat);
    plinthRing.rotation.x = Math.PI / 2;
    plinthRing.position.y = 0.11;
    campus.add(plinthRing);

    const courtyardGrid = new THREE.GridHelper(3.8, 12, isDark ? 0x38bdf8 : 0x6366f1, isDark ? 0x1e293b : 0xcbd5e1);
    courtyardGrid.position.y = 0.115;
    track(courtyardGrid.geometry);
    if (Array.isArray(courtyardGrid.material)) {
      courtyardGrid.material.forEach((m) => track(m));
    } else {
      track(courtyardGrid.material);
    }
    campus.add(courtyardGrid);

    // 2. Main Academic Tower (Center-Back)
    const mainTower = new THREE.Mesh(track(new RoundedBoxGeometry(1.15, 2.05, 1.05, 4, 0.08)), towerMat);
    mainTower.position.set(0, 1.12, -0.32);
    campus.add(mainTower);

    // Illuminated Horizontal Floor Bands on Main Tower
    const bandGeo = track(new THREE.BoxGeometry(1.2, 0.045, 1.1));
    [0.55, 0.92, 1.29, 1.66, 1.98].forEach((y, i) => {
      const band = new THREE.Mesh(bandGeo, i % 2 === 0 ? cyanGlowMat : blueGlowMat);
      band.position.set(0, y, -0.32);
      campus.add(band);
    });

    // Rooftop Glass Atrium & Spire
    const crown = new THREE.Mesh(track(new RoundedBoxGeometry(0.76, 0.34, 0.7, 3, 0.06)), glassMat);
    crown.position.set(0, 2.31, -0.32);
    campus.add(crown);

    const spire = new THREE.Mesh(track(new THREE.ConeGeometry(0.06, 0.65, 8)), cyanGlowMat);
    spire.position.set(0, 2.78, -0.32);
    campus.add(spire);

    // 3. Smart Library Rotunda & Dome (Front-Left Wing)
    const libraryBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.72, 0.78, 0.78, 24)), towerMat);
    libraryBase.position.set(-1.35, 0.5, 0.55);
    campus.add(libraryBase);

    const libraryHalo = new THREE.Mesh(track(new THREE.TorusGeometry(0.75, 0.03, 12, 36)), cyanGlowMat);
    libraryHalo.rotation.x = Math.PI / 2;
    libraryHalo.position.set(-1.35, 0.88, 0.55);
    campus.add(libraryHalo);

    const libraryDome = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.68, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      glassMat
    );
    libraryDome.position.set(-1.35, 0.88, 0.55);
    campus.add(libraryDome);

    // 4. Student Union & Dining Pavilion (Front-Right Wing)
    const diningWing = new THREE.Mesh(track(new RoundedBoxGeometry(1.05, 0.95, 0.9, 4, 0.08)), towerMat);
    diningWing.position.set(1.32, 0.58, 0.45);
    campus.add(diningWing);

    const diningDeck = new THREE.Mesh(track(new RoundedBoxGeometry(0.84, 0.28, 0.72, 3, 0.05)), glassMat);
    diningDeck.position.set(1.32, 1.18, 0.45);
    campus.add(diningDeck);

    const diningTrim = new THREE.Mesh(track(new THREE.BoxGeometry(1.09, 0.045, 0.94)), violetGlowMat);
    diningTrim.position.set(1.32, 0.88, 0.45);
    campus.add(diningTrim);

    // 5. Elevated Glowing Skybridges connecting the wings
    const bridgeLeft = new THREE.Mesh(track(new RoundedBoxGeometry(1.05, 0.16, 0.24, 2, 0.04)), glassMat);
    bridgeLeft.position.set(-0.75, 0.92, 0.12);
    bridgeLeft.rotation.y = -0.58;
    campus.add(bridgeLeft);

    const bridgeRight = new THREE.Mesh(track(new RoundedBoxGeometry(1.02, 0.16, 0.24, 2, 0.04)), glassMat);
    bridgeRight.position.set(0.72, 0.92, 0.06);
    bridgeRight.rotation.y = 0.55;
    campus.add(bridgeRight);

    // 6. Glowing Pathways & Traveling Light Pulses around the Campus
    const pathCurves = [
      new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(-2.15, 0.15, 0.4),
          new THREE.Vector3(-1.3, 0.16, 1.68),
          new THREE.Vector3(0.0, 0.18, 2.05),
          new THREE.Vector3(1.35, 0.16, 1.62),
          new THREE.Vector3(2.15, 0.15, 0.2),
          new THREE.Vector3(1.4, 0.16, -1.55),
          new THREE.Vector3(0.0, 0.18, -1.95),
          new THREE.Vector3(-1.45, 0.16, -1.45),
        ],
        true
      ),
      new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(-1.35, 0.18, 0.55),
          new THREE.Vector3(-0.3, 0.2, 0.95),
          new THREE.Vector3(1.32, 0.18, 0.45),
          new THREE.Vector3(0.2, 0.2, -0.32),
        ],
        true
      ),
    ];

    const pulsePackets = [];
    const pulseGeo = track(new THREE.SphereGeometry(0.055, 12, 12));

    pathCurves.forEach((curve, idx) => {
      const tubeGeo = track(new THREE.TubeGeometry(curve, 96, 0.022, 8, true));
      const tubeMesh = new THREE.Mesh(tubeGeo, idx === 0 ? cyanGlowMat : violetGlowMat);
      campus.add(tubeMesh);

      for (let p = 0; p < 3; p++) {
        const pkt = new THREE.Mesh(pulseGeo, idx === 0 ? cyanGlowMat : violetGlowMat);
        campus.add(pkt);
        pulsePackets.push({
          mesh: pkt,
          curve,
          offset: p / 3,
          speed: idx === 0 ? 0.09 : 0.14,
        });
      }
    });

    // 7. Subtle Atmospheric Particles
    const particleCount = isSmallScreen ? 70 : 120;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const r = 2.4 + Math.random() * 2.2;
      const theta = Math.random() * Math.PI * 2;
      pPositions[i * 3] = Math.cos(theta) * r;
      pPositions[i * 3 + 1] = 0.2 + Math.random() * 3.1;
      pPositions[i * 3 + 2] = Math.sin(theta) * r;
    }
    const pGeo = track(new THREE.BufferGeometry());
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = track(
      new THREE.PointsMaterial({
        color: isDark ? 0x67e8f9 : 0x4f46e5,
        size: 0.045,
        transparent: true,
        opacity: isDark ? 0.65 : 0.45,
      })
    );
    const particles = new THREE.Points(pGeo, pMat);
    campus.add(particles);

    // Resize & Visibility Observers
    const updateSize = () => {
      const w = stage.clientWidth || 400;
      const h = stage.clientHeight || 400;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(stage);

    let inViewport = true;
    const io = new IntersectionObserver(([entry]) => {
      inViewport = entry.isIntersecting;
    }, { threshold: 0.05 });
    io.observe(stage);

    // Mouse parallax & Drag-to-orbit
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let velX = 0;
    let velY = 0;
    let mouseTargetX = 0;
    let mouseTargetY = 0;

    const onPointerDown = (e) => {
      dragging = true;
      setIsDragging(true);
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onPointerMove = (e) => {
      const rect = stage.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        mouseTargetY = Math.max(-0.35, Math.min(0.35, nx * 0.45));
        mouseTargetX = Math.max(-0.22, Math.min(0.22, ny * 0.3));
      }
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      velY = dx * 0.0065;
      velX = dy * 0.004;
      campus.rotation.y += velY;
      rig.rotation.x = Math.max(-0.28, Math.min(0.32, rig.rotation.x + velX));
    };

    const onPointerUp = () => {
      dragging = false;
      setIsDragging(false);
    };

    stage.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!inViewport) return;

      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;

      if (!reduceMotion) {
        if (!dragging) {
          campus.rotation.y += 0.18 * dt + velY;
          velY *= 0.92;
          velX *= 0.92;
        }
        rig.position.y = -0.35 + Math.sin(t * 1.4) * 0.06;
        rig.rotation.x += (mouseTargetX - rig.rotation.x) * 0.05;
        rig.rotation.y += (mouseTargetY - rig.rotation.y) * 0.05;
        particles.rotation.y += 0.05 * dt;

        pulsePackets.forEach((pkt) => {
          const u = (pkt.offset + t * pkt.speed) % 1;
          pkt.curve.getPointAt(u, pkt.mesh.position);
        });
      }

      renderer.render(scene, camera);
    };

    if (reduceMotion) {
      pulsePackets.forEach((pkt) => pkt.curve.getPointAt(pkt.offset, pkt.mesh.position));
      renderer.render(scene, camera);
    } else {
      rafId = requestAnimationFrame(animate);
    }

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      stage.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      disposables.forEach((d) => d?.dispose?.());
      renderer.dispose();
    };
  }, [isDark]);

  const floatingMetrics = [
    {
      label: 'Library Occupancy',
      value: isAuthenticated ? `${stats?.booksCount ?? 2} Issued · 74% Open` : 'Demo · 74% Open',
      to: '/library',
      icon: BookOpen,
      pos: 'sm:top-4 sm:right-4',
      delay: 0,
    },
    {
      label: 'Canteen Wait Time',
      value: 'Demo · ~3 min wait',
      to: '/canteen',
      icon: Utensils,
      pos: 'sm:bottom-16 sm:left-4',
      delay: 0.4,
    },
    {
      label: 'Upcoming Events',
      value: `${stats?.upcomingEventsCount ?? 2} Events Live`,
      to: '/events',
      icon: Calendar,
      pos: 'sm:bottom-4 sm:right-4',
      delay: 0.8,
    },
    {
      label: 'Clubs & Updates',
      value: `${stats?.clubsCount ?? 2} Clubs · ${stats?.updatesCount ?? 2} Alerts`,
      to: '/clubs',
      icon: Sparkles,
      pos: 'sm:top-16 sm:left-4',
      delay: 1.2,
    },
  ];

  return (
    <div className="space-y-3">
      <div
        ref={stageRef}
        className={`relative w-full h-[350px] sm:h-[430px] lg:h-[480px] rounded-[24px] bg-[var(--bg-surface)] border border-[var(--glass-border)] shadow-[0_24px_70px_-20px_rgba(34,211,238,0.22)] overflow-hidden select-none touch-pan-y ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        aria-label="Interactive 3D Campus Building Model. Drag to rotate."
      >
        {/* Electric Blue / Violet / Cyan Atmospheric Halo */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(65% 60% at 50% 45%, rgba(59, 130, 246, 0.16), rgba(139, 92, 246, 0.12) 45%, transparent 78%)',
          }}
        />

        {/* Subtle Architectural Grid */}
        <div
          className="absolute inset-0 pointer-events-none opacity-60"
          style={{
            backgroundImage: 'radial-gradient(var(--dot-grid) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
        />

        {/* Three.js Canvas */}
        {webglReady ? (
          <canvas ref={canvasRef} className="relative z-10 w-full h-full block" />
        ) : (
          <div className="relative z-10 w-full h-full flex items-center justify-center">
            <div className="w-36 h-36 rounded-3xl bg-gradient-to-br from-blue-500/30 via-violet-500/30 to-cyan-400/30 border border-[var(--glass-border)] backdrop-blur-md" />
          </div>
        )}

        {/* Top-left Drag Hint */}
        <div className="absolute top-3.5 left-3.5 z-20 pointer-events-none inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--glass-fill)] backdrop-blur-md border border-[var(--glass-border)] text-[11px] font-mono text-[var(--body-muted)]">
          <Move3d className="w-3.5 h-3.5 text-[var(--accent-highlight)]" />
          <span>Drag 3D Campus</span>
        </div>

        {/* Desktop/Tablet Floating Glassmorphism Status Cards */}
        {floatingMetrics.map((m) => {
          const Icon = m.icon;
          return (
            <motion.div
              key={m.label}
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut', delay: m.delay }}
              className={`hidden sm:block absolute z-20 ${m.pos}`}
              onPointerDown={(e) => e.stopPropagation()}
            >
              <Link
                to={m.to}
                className="flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-[var(--glass-fill)] hover:bg-[var(--bg-elevated)] backdrop-blur-xl border border-[var(--glass-border)] hover:border-[var(--border-strong)] shadow-lg transition group"
              >
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500/20 via-violet-500/20 to-cyan-400/20 border border-[var(--glass-border)] flex items-center justify-center text-[var(--accent-highlight)] shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-[var(--body-muted)]">
                    {m.label}
                  </p>
                  <p className="text-xs font-semibold text-[var(--heading)] group-hover:text-[var(--accent-highlight)] transition">
                    {m.value}
                  </p>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </div>

      {/* Mobile Compact 2x2 Status Strip (cleanly below 3D model on <640px) */}
      <div className="grid grid-cols-2 gap-2.5 sm:hidden">
        {floatingMetrics.map((m) => {
          const Icon = m.icon;
          return (
            <Link
              key={m.label}
              to={m.to}
              className="flex items-center gap-2 p-3 rounded-2xl bg-[var(--glass-fill)] border border-[var(--glass-border)] backdrop-blur-md"
            >
              <Icon className="w-4 h-4 text-[var(--accent-highlight)] shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] font-mono text-[var(--body-muted)] truncate">{m.label}</p>
                <p className="text-xs font-medium text-[var(--heading)] truncate">{m.value}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
