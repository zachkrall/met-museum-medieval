import { useThree } from "@react-three/fiber";
import { useRef, useEffect } from "react";
import { clamp } from "remeda";
import { Vector3 } from "three";

import { DragGesture, WheelGesture, PinchGesture } from "@use-gesture/vanilla";

export function CustomControls({
  bounds,
  onPan,
}: {
  bounds: { minX: number; maxX: number; minY: number; maxY: number };
  onPan: () => void;
}) {
  const { camera, gl, invalidate } = useThree();
  const cameraRef = useRef(camera);
  cameraRef.current = camera;
  const onPanRef = useRef(onPan);
  onPanRef.current = onPan;
  const startCamera = useRef(new Vector3());
  const dragZoom = useRef(1);
  const startZoom = useRef(0);

  // Register pointer events on the canvas itself for panning
  useEffect(() => {
    const canvas = gl.domElement;

    if (canvas) {
      canvas.style.touchAction = "manipulation";

      const dragGesture = new DragGesture(
        canvas,
        ({ first, pinching, cancel, movement: [mx, my] }) => {
          if (pinching) {
            return cancel();
          }

          const cam = cameraRef.current;
          const pos = cam.position;

          if (first) {
            startCamera.current.copy(pos);
            dragZoom.current = cam.zoom;
          }
          if (Math.hypot(mx, my) > 6) {
            onPanRef.current();
          }

          cam.position.set(
            clamp(startCamera.current.x - mx / dragZoom.current, {
              min: bounds.minX * 0.9,
              max: bounds.maxX * 0.9,
            }),
            clamp(startCamera.current.y + my / dragZoom.current, {
              min: bounds.minY * 0.9,
              max: bounds.maxY * 0.9,
            }),
            pos.z
          );
          invalidate();
        },
        {
          eventOptions: { passive: false },
          preventScroll: true,
        }
      );

      const wheelGesture = new WheelGesture(
        canvas,
        ({ pinching, delta: [_, dy] }) => {
          if (pinching) {
            return;
          }
          const cam = cameraRef.current;
          const zoomFactor = 0.01;

          cam.zoom = clamp(cam.zoom - dy * zoomFactor, {
            min: 20,
            max: 80,
          });

          cam.updateProjectionMatrix();
          invalidate();
        },
        {
          eventOptions: { passive: false },
        }
      );

      const pinchGesture = new PinchGesture(
        canvas,
        ({ first, offset: [scale] }) => {
          if (first) {
            startZoom.current = cameraRef.current.zoom;
          }

          const cam = cameraRef.current;

          cam.zoom = clamp(startZoom.current * scale, {
            min: 20,
            max: 80,
          });

          cam.updateProjectionMatrix();
          invalidate();
        },
        {
          eventOptions: { passive: false },
        }
      );

      return () => {
        dragGesture.destroy();
        wheelGesture.destroy();
        pinchGesture.destroy();
      };
    }
  }, [bounds.maxX, bounds.maxY, bounds.minX, bounds.minY, gl.domElement, invalidate]);

  return null;
}
