import { motion, useReducedMotion } from "framer-motion";
import { useGetObjectById } from "../api/useGetObjectById";
import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "lucide-react";
import { LoadingSpinner } from "./LoadingSpinner";
import { match } from "ts-pattern";
import { useEffect } from "react";

export function SelectedObject({
  id,
  onPrevious,
  onNext,
  onDismiss,
}: {
  id: string;
  onPrevious: () => void;
  onNext: () => void;
  onDismiss: () => void;
}) {
  const query = useGetObjectById({ id });
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") onPrevious();
      if (event.key === "ArrowRight") onNext();
      if (event.key === "Escape") onDismiss();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onDismiss, onNext, onPrevious]);

  return (
    <motion.div className={"fixed inset-0 text-white"} role="dialog" aria-modal="true" aria-label="Museum object">
      <motion.div
        className={"bg-black/80 fixed inset-0"}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
      />

      <motion.div
        className={"fixed inset-0 place-content-center grid overflow-auto p-4 pb-24"}
        initial={{ opacity: 0, y: reduceMotion ? 0 : 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: reduceMotion ? 0 : -12 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
      >
        {match(query)
          .with({ isLoading: true }, () => (
            <LoadingSpinner label={"Loading object..."} />
          ))
          .with({ isError: true }, () => (
            <div className={"w-full max-w-xl flex flex-col items-center"}>
              <div className={"text-center py-4"}>
                <h1 className={"text-3xl font-display"}>Alas, woe betide us</h1>
                <p className={"pt-2"}>This object could not be retrieved</p>
              </div>
            </div>
          ))
          .otherwise(({ data }) => {
            return (
              <div className={"w-full max-w-xl flex flex-col items-center"}>
                <div
                  className={
                    "shrink-0 grow-0 relative w-full max-w-96 [transform:translateZ(0)] select-none"
                  }
                >
                  <LoadingSpinner label={""} showBackground={false} />
                  <img
                    src={data?.primaryImage}
                    alt={data?.title ?? "Museum object"}
                    decoding="async"
                    className={"relative w-full h-auto max-h-96 object-contain"}
                  />
                </div>
                <div className={"text-center py-4"}>
                  <h1 className={"text-3xl font-display"}>
                    {data?.title} ({data?.objectDate})
                  </h1>
                  <p className={"pt-2"}>{data?.medium}</p>
                </div>
              </div>
            );
          })}
      </motion.div>
      <nav className="fixed bottom-6 left-1/2 z-10 flex -translate-x-1/2 gap-3" aria-label="Object navigation">
        <button onClick={onPrevious} aria-label="Previous object" className="border border-white rounded-full size-12 grid place-content-center transition-opacity duration-150 hover:opacity-60">
          <ChevronLeftIcon className="size-5" />
        </button>
        <button onClick={onDismiss} aria-label="Close object" className="border border-white rounded-full size-12 grid place-content-center transition-opacity duration-150 hover:opacity-60">
          <XIcon className="size-4" />
        </button>
        <button onClick={onNext} aria-label="Next object" className="border border-white rounded-full size-12 grid place-content-center transition-opacity duration-150 hover:opacity-60">
          <ChevronRightIcon className="size-5" />
        </button>
      </nav>
    </motion.div>
  );
}
