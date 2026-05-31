'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const CARD_DATA = [
  { initials: 'NF', name: 'Netflix', color: '#EF4444' },     // Red
  { initials: 'SP', name: 'Spotify', color: '#1DB954' },     // Green
  { initials: 'YT', name: 'YouTube', color: '#FF0000' },     // Red
  { initials: 'AM', name: 'Amazon', color: '#FF9900' },      // Yellow
  { initials: 'AP', name: 'Apple', color: '#FFFFFF' },       // White
  { initials: 'GP', name: 'Google', color: '#4285F4' },      // Blue
  { initials: 'CL', name: 'Claude', color: '#D97706' },      // Amber
];

export default function ThreeBackground() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;

    // 1. Scene, Camera, and Renderer Setup
    const scene = new THREE.Scene();
    
    const camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.z = 8;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    containerRef.current.appendChild(renderer.domElement);

    // 2. Lights Configuration
    const ambientLight = new THREE.AmbientLight(0x0a0f1e, 1.5);
    scene.add(ambientLight);

    const purpleLight = new THREE.PointLight(0x7c3aed, 8, 30);
    purpleLight.position.set(-5, 5, 2);
    scene.add(purpleLight);

    const cyanLight = new THREE.PointLight(0x06b6d4, 8, 30);
    cyanLight.position.set(5, -5, 2);
    scene.add(cyanLight);

    // 3. Floating Space Particles (Debris/Starfield)
    const particleCount = 1500;
    const particleGeometry = new THREE.BufferGeometry();
    const particlePositions = new Float32Array(particleCount * 3);
    const particleColors = new Float32Array(particleCount * 3);

    const colorPurple = new THREE.Color('#7C3AED');
    const colorCyan = new THREE.Color('#06B6D4');

    for (let i = 0; i < particleCount; i++) {
      // Position
      particlePositions[i * 3] = (Math.random() - 0.5) * 20;
      particlePositions[i * 3 + 1] = (Math.random() - 0.5) * 20;
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 15;

      // Color (intermingled purple and cyan)
      const mixedColor = Math.random() > 0.5 ? colorPurple : colorCyan;
      particleColors[i * 3] = mixedColor.r;
      particleColors[i * 3 + 1] = mixedColor.g;
      particleColors[i * 3 + 2] = mixedColor.b;
    }

    particleGeometry.setAttribute(
      'position',
      new THREE.BufferAttribute(particlePositions, 3)
    );
    particleGeometry.setAttribute(
      'color',
      new THREE.BufferAttribute(particleColors, 3)
    );

    // Soft round point texture using Canvas
    const createCircleTexture = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 16;
      canvas.height = 16;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const gradient = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.5)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 16, 16);
      }
      return new THREE.CanvasTexture(canvas);
    };

    const particleMaterial = new THREE.PointsMaterial({
      size: 0.08,
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      map: createCircleTexture(),
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const particles = new THREE.Points(particleGeometry, particleMaterial);
    scene.add(particles);

    // 4. Create Orbiting 3D Glassmorphism Cards
    const cards: THREE.Mesh[] = [];
    const cardParams: {
      radiusX: number;
      radiusZ: number;
      speed: number;
      offset: number;
      rotSpeedX: number;
      rotSpeedY: number;
      yAmplitude: number;
    }[] = [];

    // Helper: Generate dynamic brand text texture using HTML Canvas
    const createTextCardTexture = (initials: string, colorHex: string) => {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 160; // 1.6 : 1.0 ratio
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Subtle dark glass background
        ctx.fillStyle = 'rgba(15, 20, 35, 0.9)';
        ctx.fillRect(0, 0, 256, 160);

        // Border Glow
        ctx.strokeStyle = colorHex;
        ctx.lineWidth = 6;
        ctx.strokeRect(0, 0, 256, 160);

        // Chip placeholder (represented as simple rectangle)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.fillRect(20, 20, 40, 30);

        // Text initials (NF, SP, YT, etc.)
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 64px "Syne", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(initials, 128, 80);

        // Bottom accent glow
        ctx.fillStyle = colorHex;
        ctx.font = 'bold 14px "Inter", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('SUBRADAR', 236, 140);
      }
      const texture = new THREE.CanvasTexture(canvas);
      return texture;
    };

    // Card Geometry: Thin Card
    const cardGeometry = new THREE.BoxGeometry(1.6, 1.0, 0.05);

    CARD_DATA.forEach((data, index) => {
      const texture = createTextCardTexture(data.initials, data.color);
      
      const frontMaterial = new THREE.MeshPhysicalMaterial({
        map: texture,
        roughness: 0.1,
        metalness: 0.2,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
        transparent: true,
        opacity: 0.85,
        transmission: 0.4,
        thickness: 0.5,
      });

      const card = new THREE.Mesh(cardGeometry, frontMaterial);
      scene.add(card);
      cards.push(card);

      // Define orbits and rotation details for card behavior
      cardParams.push({
        radiusX: 4 + Math.random() * 2, // Orbit radius x
        radiusZ: 2 + Math.random() * 2.5, // Orbit radius z
        speed: 0.1 + Math.random() * 0.12, // Orbit speed
        offset: (index / CARD_DATA.length) * Math.PI * 2, // Distributed starting offsets
        rotSpeedX: 0.2 + Math.random() * 0.4,
        rotSpeedY: 0.1 + Math.random() * 0.3,
        yAmplitude: 0.6 + Math.random() * 0.8, // Vertical floating amplitude
      });
    });

    // 5. Animation Loop
    const clock = new THREE.Clock();

    const animate = () => {
      requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Rotate Space Particles (Drift effect)
      particles.rotation.y = elapsedTime * 0.02;
      particles.rotation.x = elapsedTime * 0.01;

      // Animate Orbiting Cards
      cards.forEach((card, index) => {
        const params = cardParams[index];
        const angle = elapsedTime * params.speed + params.offset;

        // Positioning: Elliptical orbit with sinusoidal vertical floating
        card.position.x = Math.cos(angle) * params.radiusX;
        card.position.z = Math.sin(angle) * params.radiusZ;
        card.position.y = Math.sin(elapsedTime * 0.5 + params.offset) * params.yAmplitude;

        // Custom Rotations to show 3D details
        card.rotation.y = angle + elapsedTime * params.rotSpeedY;
        card.rotation.x = Math.sin(elapsedTime * 0.2 + params.offset) * 0.5;
        card.rotation.z = Math.cos(elapsedTime * 0.1 + params.offset) * 0.2;
      });

      renderer.render(scene, camera);
    };

    animate();

    // 6. Handle Window Resizes
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('resize', handleResize);

    // 7. Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      if (container && renderer.domElement) {
        container.removeChild(renderer.domElement);
      }
      // Dispose materials/geometries to prevent memory leaks
      cardGeometry.dispose();
      cards.forEach((card) => {
        const mat = card.material as THREE.Material;
        mat.dispose();
      });
      particleGeometry.dispose();
      particleMaterial.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 pointer-events-none z-0"
      style={{ overflow: 'hidden' }}
    />
  );
}
