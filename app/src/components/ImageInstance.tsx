import * as THREE from "three";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { forceCollide, forceSimulation, forceX, forceY } from "d3";
import { gsap } from "gsap";

interface ImageInstance {
  objectID: number;
  x: number;
  y: number;
}

const THUMBNAIL_SIZE = 50;

export const ImageInstance = memo(function ImageInstance({
  images,
  onSelect,
  onAtlasLoaded,
}: {
  images: ImageInstance[];
  onSelect: (index: number) => void;
  onAtlasLoaded: () => void;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const invalidate = useThree((state) => state.invalidate);
  const atlasTexture = useTexture("/atlas.webp");

  const material = useMemo(() => {
    // Upload the decoded image directly instead of copying a full-size canvas.
    atlasTexture.flipY = false;
    atlasTexture.minFilter = THREE.LinearFilter;
    atlasTexture.magFilter = THREE.LinearFilter;
    atlasTexture.needsUpdate = true;
    return new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uAtlasTexture: { value: atlasTexture },
        hoveredIndex: { value: -1 },
        hoverScale: { value: 1 },
      },
      vertexShader: `
        attribute vec2 instanceUV;
        attribute vec2 instanceScale;
        uniform float hoveredIndex;
        uniform float hoverScale;
        varying vec2 vUV;
        void main() {
          // Stay one pixel inside this 50px tile so linear filtering
          // cannot pull colors from the neighboring museum object.
          vec2 tileUV = clamp(uv, vec2(0.02), vec2(0.98));
          vec2 flippedUV = vec2(tileUV.x, 1.0 - tileUV.y);
          vUV = flippedUV * instanceScale + instanceUV;
          float scale = (float(gl_InstanceID) == hoveredIndex) ? hoverScale : 1.0;
          vec3 modifiedPosition = position * scale;
          if (float(gl_InstanceID) == hoveredIndex) modifiedPosition.z -= 0.1;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(modifiedPosition, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uAtlasTexture;
        varying vec2 vUV;
        void main() {
          gl_FragColor = texture2D(uAtlasTexture, vUV);
        }
      `,
    });
  }, [atlasTexture]);

  useEffect(() => {
    onAtlasLoaded();
  }, [onAtlasLoaded]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const cols = Math.ceil(Math.sqrt(images.length));
    const rows = Math.ceil(images.length / cols);
    const atlasWidth = (atlasTexture.image as HTMLImageElement).width;
    const atlasHeight = (atlasTexture.image as HTMLImageElement).height;
    const uvArray = new Float32Array(images.length * 2);
    const scaleArray = new Float32Array(images.length * 2);
    const matrix = new THREE.Matrix4();
    const positions = images.map(({ x, y }) => ({ x, y }));

    images.forEach(({ x, y }, i) => {
      matrix.setPosition(x, y, 0);
      mesh.setMatrixAt(i, matrix);
      uvArray[i * 2] = ((i % cols) * THUMBNAIL_SIZE) / atlasWidth;
      uvArray[i * 2 + 1] =
        ((rows - 1 - Math.floor(i / cols)) * THUMBNAIL_SIZE) / atlasHeight;
      scaleArray[i * 2] = THUMBNAIL_SIZE / atlasWidth;
      scaleArray[i * 2 + 1] = THUMBNAIL_SIZE / atlasHeight;
    });
    mesh.geometry.setAttribute(
      "instanceUV",
      new THREE.InstancedBufferAttribute(uvArray, 2)
    );
    mesh.geometry.setAttribute(
      "instanceScale",
      new THREE.InstancedBufferAttribute(scaleArray, 2)
    );
    mesh.instanceMatrix.needsUpdate = true;
    invalidate();

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const simulation = forceSimulation(positions)
      .force("x", forceX((_, i) => images[i].x).strength(0.1))
      .force("y", forceY((_, i) => images[i].y).strength(0.1))
      .force("collide", forceCollide().radius(0.6).iterations(3))
      .alphaDecay(0.06)
      .alphaMin(0.005)
      .on("tick", () => {
        positions.forEach(({ x, y }, i) => {
          matrix.setPosition(x, y, 0);
          mesh.setMatrixAt(i, matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
        invalidate();
      });
    return () => {
      simulation.stop();
    };
  }, [atlasTexture, images, invalidate]);

  useEffect(() => {
    const uniform = material.uniforms.hoverScale;
    gsap.killTweensOf(uniform);
    material.uniforms.hoveredIndex.value = hoveredIndex ?? -1;
    uniform.value = 1;
    invalidate();
    if (hoveredIndex !== null && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.to(uniform, {
        value: 1.2,
        duration: 0.18,
        ease: "power2.out",
        onUpdate: invalidate,
      });
    } else if (hoveredIndex !== null) {
      uniform.value = 1.2;
      invalidate();
    }
    return () => gsap.killTweensOf(uniform);
  }, [hoveredIndex, invalidate, material]);

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, images.length]}
      onPointerMove={(event) => {
        if (event.instanceId !== undefined) setHoveredIndex(event.instanceId);
      }}
      onPointerOut={() => setHoveredIndex(null)}
      onClick={(event) => {
        if (event.instanceId !== undefined) onSelect(event.instanceId);
      }}
    >
      <planeGeometry args={[1, 1]} />
      <primitive attach="material" object={material} />
    </instancedMesh>
  );
});
