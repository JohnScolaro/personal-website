import fs from "fs";
import matter from "gray-matter";
import path from "path";
// Precomputed dimensions for images in public/images/blog, so image files
// don't need to be read with fs (and traced into serverless bundles) at runtime.
import blogImageSizes from "./blog-image-sizes.json";

const postsDirectory = path.join(process.cwd(), "posts");

type PostData = {
  id: string;
  date: string;
  title: string;
  description: string;
  tags: string[];
};

export function getSortedPostsData(): PostData[] {
  // Get file names under /posts
  const fileNames = fs.readdirSync(postsDirectory);
  const allPostsData = fileNames.map((fileName) => {
    // Remove ".md" from file name to get id
    const id = fileName.replace(/\.md$/, "");

    // Read markdown file as string
    const fullPath = path.join(postsDirectory, fileName);
    const fileContents = fs.readFileSync(fullPath, "utf8");

    // Use gray-matter to parse the post metadata section
    const matterResult = matter(fileContents);

    // Combine the data with the id
    return {
      id: id,
      date: matterResult.data.date,
      title: matterResult.data.title,
      description: matterResult.data.description,
      tags: matterResult.data.tags || [],
    };
  });
  // Sort posts by date
  return allPostsData.sort((a, b) => (a.date < b.date ? 1 : -1));
}

export function getSortedCustomPostsData(): PostData[] {
  return [
    {
      id: "sunshine-coast-marathon-2024",
      date: "2024-08-17",
      title: "Sunshine Coast Marathon Festival 2024 Results",
      description:
        "A visualisation of the results from the Sunshine Coast Marathon 2024",
      tags: ["Running", "Data Visualisation"],
    },
    {
      id: "brisbanes-best-restaurants-2025",
      date: "2025-04-04",
      title: "Brisbane's Best Restaurants 2025",
      description:
        "I do some data analysis to find Brisbane's best restaurants.",
      tags: ["Brisbane", "Data Visualisation"],
    },
    {
      id: "llm-fight-club",
      date: "2025-04-19",
      title: "LLM Fight Club",
      description:
        "Using technology to answer important questions like: Who would win in a fight, X or Y.",
      tags: ["AI"],
    },
    {
      id: "do-llms-have-style",
      date: "2025-06-30",
      title: "Do LLMs have style?",
      description:
        "A quick experiment of the stylistic tastes of LLMs in frontend design.",
      tags: ["AI", "Programming"],
    },
  ];
}

export function getAllPostIds() {
  const fileNames = fs.readdirSync(postsDirectory);
  return fileNames.map((fileName) => {
    return {
      params: {
        id: fileName.replace(/\.md$/, ""),
      },
    };
  });
}

interface AllPostData {
  id: string;
  markdown: string;
  date: Date;
  title: string;
  description: string;
  imageSizes: Record<string, { width: number; height: number }>;
}

export async function getPostData(id: string): Promise<AllPostData> {
  const fullPath = path.join(postsDirectory, `${id}.md`);
  const fileContents = fs.readFileSync(fullPath, "utf8");

  // Use gray-matter to parse the post metadata section
  const matterResult = matter(fileContents);

  // Use some fancy regex I stole from the internet to get images
  const imageSizes: AllPostData["imageSizes"] = {};
  const iterator = matterResult.content.matchAll(/\!\[.*]\((.*)\)/g);
  let match: IteratorResult<RegExpMatchArray, any>;
  while (!(match = iterator.next()).done) {
    const [, src] = match.value;

    const dimensions = (blogImageSizes as Record<string, number[]>)[src];
    if (dimensions) {
      const [width, height] = dimensions;
      imageSizes[src] = { width, height };
    } else {
      console.error(`Can't get dimensions for ${src}`);
    }
  }

  // Combine the data with the id and the markdown
  return {
    id: id,
    markdown: matterResult.content,
    title: matterResult.data.title,
    description: matterResult.data.description,
    date: matterResult.data.date,
    imageSizes: imageSizes,
  };
}
