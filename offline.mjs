// Package Vite's single entry and both sky textures for file:// use.
import { readFileSync, writeFileSync } from "node:fs";
const read = (path) => readFileSync("dist/" + path, "utf8");
const page = read("index.html")
  .replace(
    /<script [^>]*src="\/([^"]+)"[^>]*><\/script>/,
    (_, file) =>
      '<script type="module">' +
      read(file).replaceAll("</script", "<\\/script") +
      "</script>",
  )
  .replace(/<link rel="stylesheet" [^>]*href="\/([^"]+)"[^>]*>/, (_, file) => {
    return "<style>" + read(file) + "</style>";
  })
  .replace(/\s+data-fallback="[^"]+"/g, "")
  .replace(
    /data-(ride|finale)="\.\/([\w-]+\.mp3)"/g,
    (_, key, file) =>
      "data-" +
      key +
      '="data:audio/mpeg;base64,' +
      readFileSync("dist/" + file).toString("base64") +
      '"',
  )
  .replace(
    /src="(?:\.)?\/(\w+\.webp)"/g,
    (_, image) =>
      'src="data:image/webp;base64,' +
      readFileSync("dist/" + image).toString("base64") +
      '"',
  );
if (
  page.includes('src="/assets/') ||
  !page.includes("data:image/webp") ||
  page.split("data:audio/mpeg").length !== 3
)
  throw Error("Unexpected Vite output");
writeFileSync(
  "dist/Stellar-Pursuit.html",
  page + "\n<!--" + readFileSync("node_modules/three/LICENSE", "utf8") + "-->",
);
