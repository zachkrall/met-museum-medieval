import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Plot } from "./components/Plot";
import { useGetObjects } from "./api/useGetObjects";
import { LoadingSpinner } from "./components/LoadingSpinner";
import { useCallback, useState } from "react";
import { MotionConfig } from "framer-motion";

const queryClient = new QueryClient();

function Main() {
  const objects = useGetObjects();
  const [isLoadingAtlas, setIsLoadingAtlas] = useState(true);
  const onAtlasLoaded = useCallback(() => setIsLoadingAtlas(false), []);

  if (objects.isLoading) {
    return (
     <LoadingSpinner label="Loading embedding..."/>
    );
  }

  return <>
    <Plot objects={objects} onAtlasLoaded={onAtlasLoaded} />
    {isLoadingAtlas ? (
      <LoadingSpinner label="Loading images..."/>
    ) : null}
  </>
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <Main />
      </MotionConfig>
    </QueryClientProvider>
  );
}

export default App;
