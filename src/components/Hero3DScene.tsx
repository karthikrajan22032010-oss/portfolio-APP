"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { AnimationIntensity } from "@/lib/types";

interface Hero3DSceneProps {
  primaryColor: string;
  accentColor: string;
  intensity?: AnimationIntensity;
  enabled?: boolean;
}

export function Hero3DScene({
  primaryColor,
  accentColor,
  intensity = "balanced",
  enabled = true,
}: Hero3DSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    if (!enabled) {
      setFallback(true);
      return;
    }

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      setFallback(true);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: window.innerWidth >= 768,
        alpha: true,
        powerPreference: "low-power",
      });
    } catch {
      setFallback(true);
      return;
    }

    const isMobile = window.innerWidth < 768;
    const width = container.clientWidth || 280;
    const height = container.clientHeight || 280;
    renderer.setPixelRatio(isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 1.8, 5.4);
    camera.lookAt(0, 0, 0);

    // Lighting
    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.3);
    keyLight.position.set(4, 6, 4);
    scene.add(keyLight);
    const rimLight = new THREE.PointLight(new THREE.Color(primaryColor), 2.4, 14);
    rimLight.position.set(-3, 2, 3);
    scene.add(rimLight);
    const accentLight = new THREE.PointLight(new THREE.Color(accentColor), 1.8, 12);
    accentLight.position.set(3, -1.5, 2.5);
    scene.add(accentLight);

    const group = new THREE.Group();
    scene.add(group);

    // Disposables registry
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };

    const primary = new THREE.Color(primaryColor);
    const accent = new THREE.Color(accentColor);

    // 1. PCB Carrier Board
    const pcbMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(2.5, 0.12, 2.5)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: primary,
          roughness: 0.42,
          metalness: 0.32,
        }),
      ),
    );
    group.add(pcbMesh);

    // 2. Subtle PCB wireframe circuit overlay
    const gridHelper = new THREE.LineSegments(
      trackGeo(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.54, 0.13, 2.54))),
      trackMat(
        new THREE.LineBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.35,
        }),
      ),
    );
    group.add(gridHelper);

    // 3. Raised Microcontroller IC Die Package
    const chipMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.18, 0.24, 1.18)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x0f172a,
          roughness: 0.35,
          metalness: 0.65,
        }),
      ),
    );
    chipMesh.position.y = 0.18;
    group.add(chipMesh);

    // Inner silicon core wafer accent
    const coreMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.46, 0.04, 0.46)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: accent,
          emissive: accent,
          emissiveIntensity: 0.45,
          metalness: 0.85,
          roughness: 0.2,
        }),
      ),
    );
    coreMesh.position.y = 0.31;
    group.add(coreMesh);

    // 4. Metallic IC Leads / Pins along all 4 sides
    const pinGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.08, 0.24));
    const pinMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        metalness: 0.88,
        roughness: 0.22,
      }),
    );
    const offsets = [-0.42, -0.14, 0.14, 0.42];
    for (const offset of offsets) {
      const north = new THREE.Mesh(pinGeo, pinMat);
      north.position.set(offset, 0.1, -0.71);
      group.add(north);
      const south = new THREE.Mesh(pinGeo, pinMat);
      south.position.set(offset, 0.1, 0.71);
      group.add(south);
      const west = new THREE.Mesh(pinGeo, pinMat);
      west.rotation.y = Math.PI / 2;
      west.position.set(-0.71, 0.1, offset);
      group.add(west);
      const east = new THREE.Mesh(pinGeo, pinMat);
      east.rotation.y = Math.PI / 2;
      east.position.set(0.71, 0.1, offset);
      group.add(east);
    }

    // 5. Orbiting RF / Signal Wave Ring
    const ringSegments = isMobile ? 48 : 80;
    const signalRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.92, 0.025, 10, ringSegments)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: primary,
          emissive: primary,
          emissiveIntensity: 0.4,
          transparent: true,
          opacity: 0.78,
        }),
      ),
    );
    signalRing.rotation.x = Math.PI / 2.25;
    group.add(signalRing);

    // 6. Floating Signal Telemetry Nodes
    const nodeGeo = trackGeo(new THREE.SphereGeometry(0.075, isMobile ? 10 : 16, isMobile ? 10 : 16));
    const nodeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: accent,
        emissive: accent,
        emissiveIntensity: 0.65,
      }),
    );
    const orbitNodes: THREE.Mesh[] = [];
    const nodeCount = isMobile ? 3 : 5;
    for (let i = 0; i < nodeCount; i += 1) {
      const m = new THREE.Mesh(nodeGeo, nodeMat);
      group.add(m);
      orbitNodes.push(m);
    }

    group.rotation.x = 0.25;
    group.rotation.y = -0.4;

    const speedFactor =
      intensity === "minimal" ? 0.35 : intensity === "subtle" ? 0.65 : 1.0;

    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (isMobile) return;
      const rect = container.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const onResize = () => {
      const w = container.clientWidth || 280;
      const h = container.clientHeight || 280;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    let inView = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    io.observe(container);

    let tabVisible = !document.hidden;
    const onVis = () => {
      tabVisible = !document.hidden;
    };
    document.addEventListener("visibilitychange", onVis);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      if (!inView || !tabVisible) return;

      const t = clock.getElapsedTime() * speedFactor;
      const targetRotY = -0.4 + t * 0.42 + pointerX * 0.35;
      const targetRotX = 0.25 + Math.sin(t * 0.65) * 0.1 + pointerY * 0.22;

      group.rotation.y += (targetRotY - group.rotation.y) * 0.06;
      group.rotation.x += (targetRotX - group.rotation.x) * 0.06;
      group.position.y = Math.sin(t * 1.1) * 0.08;

      signalRing.rotation.z = t * 0.32;
      for (let i = 0; i < orbitNodes.length; i += 1) {
        const angle = t * 0.9 + (i * Math.PI * 2) / orbitNodes.length;
        orbitNodes[i].position.set(
          Math.cos(angle) * 1.92,
          Math.sin(angle * 2) * 0.32,
          Math.sin(angle) * 1.92,
        );
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVis);
      io.disconnect();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      renderer.dispose();
    };
  }, [primaryColor, accentColor, intensity, enabled]);

  if (fallback || !enabled) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-3xl border border-[var(--theme-line)] bg-[var(--theme-surface)]/80 p-6">
        <svg viewBox="0 0 120 120" className="h-36 w-36" fill="none" aria-hidden="true">
          <rect x="26" y="26" width="68" height="68" rx="14" stroke={primaryColor} strokeWidth="3.5" fill={primaryColor} fillOpacity="0.1" />
          <rect x="44" y="44" width="32" height="32" rx="6" fill={accentColor} fillOpacity="0.85" />
          <path d="M40 12V26M60 12V26M80 12V26M40 94V108M60 94V108M80 94V108M12 40H26M12 60H26M12 80H26M94 40H108M94 60H108M94 80H108" stroke={primaryColor} strokeWidth="3" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      aria-label="Interactive 3D ECE Microcontroller & Signal Visualization"
      className="h-full w-full select-none"
    />
  );
}
