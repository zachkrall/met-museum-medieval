import { Canvas, useThree } from "@react-three/fiber";
import { useGetObjects } from "../api/useGetObjects";
import { OrthographicCamera } from "@react-three/drei";
import { Suspense, useEffect, useRef, useState } from "react";
import { CustomControls } from "./CustomControls";
import { SelectedObject } from "./SelectedObject";
import { AnimatePresence } from "framer-motion";
import { ImageInstance, type CardRect } from "./ImageInstance";
import { gsap } from "gsap";
import { cn } from "../utils/cn";
import { useBoundingBox } from "../hooks/useBoundingBox";
import { Title } from "./TItle";

function PlotInner({
  objects,
  selectedIndex,
  onSelect,
  onAtlasLoaded,
}: {
  objects: ReturnType<typeof useGetObjects>;
  selectedIndex: number | null;
  onSelect: (index: number, origin: CardRect) => void;
  onAtlasLoaded: () => void;
}) {
  const bounds = useBoundingBox(objects.data ?? []);

  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);
  const suppressSelectionUntil = useRef(0);

  useEffect(() => {
    if (selectedIndex === null || !objects.data) return;
    const x = objects.data[selectedIndex].x ?? 0;
    const y = objects.data[selectedIndex].y ?? 0;
    const z = 1;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.to(camera.position, {
      x,
      y,
      z,
      duration: reduceMotion ? 0 : 0.7,
      ease: "power4.out",
      overwrite: true,
      onUpdate: invalidate,
    });

    gsap.to(camera, {
      zoom: 70,
      duration: reduceMotion ? 0 : 0.7,
      ease: "power4.out",
      overwrite: true,
      onUpdate: () => {
        camera.updateProjectionMatrix();
        invalidate();
      },
    });
  }, [camera, invalidate, objects.data, selectedIndex]);

  return (
    <>
      <OrthographicCamera makeDefault position={[0, 0, 10]} zoom={70} />

      {objects.data ? (
        <Suspense fallback={null}>
          <ImageInstance
            images={objects.data}
            selectedIndex={selectedIndex}
            onSelect={(index, origin) => {
              if (performance.now() < suppressSelectionUntil.current) return;
              onSelect(index, origin);
            }}
            onAtlasLoaded={onAtlasLoaded}
          />
        </Suspense>
      ) : null}

      <CustomControls
        bounds={bounds}
        onPan={() => {
          // Browsers may still dispatch a click after releasing a drag.
          suppressSelectionUntil.current = performance.now() + 300;
        }}
      />
    </>
  );
}

export function Plot({
  objects,
  onAtlasLoaded,
}: {
  objects: ReturnType<typeof useGetObjects>;
  onAtlasLoaded: () => void;
}) {
  const [selection, setSelection] = useState<{ index: number; origin?: CardRect } | null>(null);
  const selectedIndex = selection?.index ?? null;

  return (
    <div
      className={cn(
        "fixed inset-0",
        // a dotted background using radial gradient and background-size and repeat
        "bg-black",
        "bg-[radial-gradient(rgba(255,255,255,0.15)_1px,transparent_1px)] [background-size:16px_16px]",
        "overflow-hidden"
      )}
    >
      <Canvas frameloop="demand" dpr={[1, 2]} className={'select-none overflow-hidden [&_*]:overflow-hidden'}>
        <PlotInner
          objects={objects}
          selectedIndex={selectedIndex}
          onSelect={(index, origin) => setSelection({ index, origin })}
          onAtlasLoaded={onAtlasLoaded}
        />
      </Canvas>

      <Title/>

      <AnimatePresence initial={false}>
        {selectedIndex !== null && objects.data ? (
          <SelectedObject
            key={"selected-object"}
            id={String(objects.data[selectedIndex].objectID)}
            atlasIndex={selectedIndex}
            atlasCount={objects.data.length}
            origin={selection?.origin}
            onPrevious={() => setSelection({ index: (selectedIndex - 1 + objects.data!.length) % objects.data!.length })}
            onNext={() => setSelection({ index: (selectedIndex + 1) % objects.data!.length })}
            onDismiss={() => setSelection(null)}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}
