import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { imageSize } from "image-size";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(root, "public");
const blogImagesDir = path.join(publicDir, "images", "blog");
const outputFile = path.join(root, "lib", "blog-image-sizes.json");
const imageExtensions = new Set([".jpg", ".jpeg", ".png", ".gif", ".webp", ".avif"]);

const sizes = {};

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(fullPath);
    } else if (imageExtensions.has(path.extname(entry.name).toLowerCase())) {
      try {
        const { width, height } = imageSize(fs.readFileSync(fullPath));
        if (width && height) {
          const url =
            "/" +
            path.relative(publicDir, fullPath).split(path.sep).join("/");
          sizes[url] = [width, height];
        }
      } catch (err) {
        console.warn(`Skipping ${fullPath}: ${err.message}`);
      }
    }
  }
}

if (fs.existsSync(blogImagesDir)) {
  walk(blogImagesDir);
}

const lines = Object.keys(sizes)
  .sort()
  .map((url) => `  ${JSON.stringify(url)}: [${sizes[url].join(", ")}]`);

fs.writeFileSync(outputFile, `{\n${lines.join(",\n")}\n}\n`);
console.log(`Wrote ${Object.keys(sizes).length} blog image sizes to ${path.relative(root, outputFile)}`);
