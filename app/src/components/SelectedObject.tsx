import { motion, useReducedMotion } from "framer-motion";
import { ChevronLeftIcon, ChevronRightIcon, LoaderIcon, XIcon } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useGetObjectById } from "../api/useGetObjectById";
import type { CardRect } from "./ImageInstance";

const buttonClass =
  "border border-white rounded-full size-12 grid place-content-center transition-opacity duration-150 hover:opacity-60";

export function SelectedObject({
  id,
  atlasIndex,
  atlasCount,
  origin,
  onPrevious,
  onNext,
  onDismiss,
}: {
  id: string;
  atlasIndex: number;
  atlasCount: number;
  origin?: CardRect;
  onPrevious: () => void;
  onNext: () => void;
  onDismiss: () => void;
}) {
  const query = useGetObjectById({ id });
  const reduceMotion = useReducedMotion();
  const initialId = useRef(id);
  const frameRef = useRef<HTMLDivElement>(null);
  const [target, setTarget] = useState<CardRect | null>(null);
  const [flightDone, setFlightDone] = useState(!origin || !!reduceMotion);
  const [loadedImageId, setLoadedImageId] = useState<string | null>(null);

  useLayoutEffect(() => {
    const measure = () => {
      const rect = frameRef.current?.getBoundingClientRect();
      if (rect) {
        setTarget({
          left: rect.left,
          top: rect.top,
          width: rect.width,
          height: rect.height,
        });
      }
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [query.data?.title, query.data?.medium, query.isError, query.isLoading]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") onPrevious();
      if (event.key === "ArrowRight") onNext();
      if (event.key === "Escape") onDismiss();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onDismiss, onNext, onPrevious]);

  const isOpeningCard = !!origin && !reduceMotion && initialId.current === id;
  const imageLoaded = loadedImageId === id;
  const showImage = imageLoaded && (!isOpeningCard || flightDone);
  const columns = Math.ceil(Math.sqrt(atlasCount));
  const rows = Math.ceil(atlasCount / columns);
  const column = atlasIndex % columns;
  const row = Math.floor(atlasIndex / columns);

  return (
    <motion.div
      className="fixed inset-0 text-white"
      role="dialog"
      aria-modal="true"
      aria-label="Museum object"
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15, ease: "easeOut" }}
    >
      <motion.div
        className="fixed inset-0 bg-black/80"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
      />

      <motion.div
        className="fixed inset-0 overflow-y-auto"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
      >
        <div className="min-h-full flex flex-col items-center justify-center gap-4 px-4 py-6">
          <div ref={frameRef} className="relative w-full max-w-96 aspect-square shrink-0">
            {query.isLoading && (
              <div className="absolute inset-0 grid place-content-center">
                <LoaderIcon className="size-5 animate-spin opacity-50" aria-label="Loading object" />
              </div>
            )}
            {query.data?.primaryImage && (
              <motion.img
                key={id}
                src={query.data.primaryImage}
                alt={query.data.title}
                decoding="async"
                onLoad={() => setLoadedImageId(id)}
                className="absolute inset-0 size-full object-contain"
                initial={{ opacity: 0 }}
                animate={{ opacity: showImage ? 1 : 0 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
              />
            )}
          </div>

          <div className="min-h-20 w-full max-w-xl text-center flex flex-col justify-center" aria-live="polite">
            {query.isLoading && <p className="text-neutral-400">Loading object...</p>}
            {query.isError && (
              <>
                <h1 className="text-3xl font-display">Alas, woe betide us</h1>
                <p className="pt-2">This object could not be retrieved</p>
              </>
            )}
            {query.data && (
              <>
                <h1 className="text-3xl font-display">
                  {query.data.title} ({query.data.objectDate})
                </h1>
                <p className="pt-2">{query.data.medium}</p>
              </>
            )}
          </div>

          <nav className="flex gap-3" aria-label="Object navigation">
            <button onClick={onPrevious} aria-label="Previous object" className={buttonClass}>
              <ChevronLeftIcon className="size-5" />
            </button>
            <button onClick={onDismiss} aria-label="Close object" className={buttonClass}>
              <XIcon className="size-4" />
            </button>
            <button onClick={onNext} aria-label="Next object" className={buttonClass}>
              <ChevronRightIcon className="size-5" />
            </button>
          </nav>
        </div>
      </motion.div>

      {isOpeningCard && target && (
        <motion.div
          className="pointer-events-none fixed z-20"
          style={{
            left: origin.left,
            top: origin.top,
            width: origin.width,
            height: origin.height,
            transformOrigin: "top left",
            backgroundImage: 'url("/atlas.webp")',
            backgroundRepeat: "no-repeat",
            backgroundSize: `${columns * 100}% ${rows * 100}%`,
            backgroundPosition: `${(column / (columns - 1)) * 100}% ${((rows - 1 - row) / (rows - 1)) * 100}%`,
          }}
          initial={{ x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 1 }}
          animate={{
            x: target.left - origin.left,
            y: target.top - origin.top,
            scaleX: target.width / Math.max(origin.width, 1),
            scaleY: target.height / Math.max(origin.height, 1),
            opacity: flightDone && imageLoaded ? 0 : 1,
          }}
          transition={{
            x: { type: "spring", duration: 0.45, bounce: 0 },
            y: { type: "spring", duration: 0.45, bounce: 0 },
            scaleX: { type: "spring", duration: 0.45, bounce: 0 },
            scaleY: { type: "spring", duration: 0.45, bounce: 0 },
            opacity: { duration: 0.2, ease: "easeOut" },
          }}
          onAnimationComplete={() => setFlightDone(true)}
        />
      )}
    </motion.div>
  );
}
