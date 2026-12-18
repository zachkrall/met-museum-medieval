import { useQuery } from "@tanstack/react-query";

export const useGetObjects = () => {
  return useQuery({
    queryKey: ["objectsEmbedding"],
    queryFn: async function () {
      const response = await fetch("/embedding.json");
      if (!response.ok) throw new Error("Could not load the collection map");
      const json = await response.json();

      return json as { objectID: number; x: number; y: number }[];
    },
  });
};
