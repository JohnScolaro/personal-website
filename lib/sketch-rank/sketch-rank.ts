import meta2023 from "../../public/images/sketch-rank/2023/meta.json";
import meta2024 from "../../public/images/sketch-rank/2024/meta.json";
import meta2025 from "../../public/images/sketch-rank/2025/meta.json";
import meta2026 from "../../public/images/sketch-rank/2026/meta.json";

interface SketchRankMetaData {
  [key: string]: {
    author: string;
    title: string;
    description: string;
  };
}

const sketchRankMetaDataByYear: Record<string, SketchRankMetaData> = {
  "2023": meta2023,
  "2024": meta2024,
  "2025": meta2025,
  "2026": meta2026,
};

// Define the function to count sketches in a year using the metadata keys
export function getNumSketchRankPhotos(year: string): number {
  return Object.keys(getSketchRankMetaData(year)).length;
}

export function getSketchRankMetaData(year: string): SketchRankMetaData {
  const metaData = sketchRankMetaDataByYear[year];
  if (!metaData) {
    throw new Error(`No SketchRank metadata found for year ${year}`);
  }
  return metaData;
}
