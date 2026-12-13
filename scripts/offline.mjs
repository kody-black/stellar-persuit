// Rebundle the published module graph for browsers that block file:// imports.
import { buildSync } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
const read = (path) => readFileSync("dist/" + path, "utf8");
function inlineScript(_, file) {
  const { outputFiles } = buildSync({
    entryPoints: ["dist/" + file],
    bundle: true,
    format: "esm",
    minify: true,
    write: false,
  });
  return (
    '<script type="module">' +
    outputFiles[0].text.replaceAll("</script", "<\\/script") +
    "</script>"
  );
}
const page = read("index.html")
  .replace(/<script async src="[^"]*telemetry.js"><\/script>/, "")
  .replace("<body ", '<body data-offline="true" ')
  .replace(/<link rel="modulepreload"[^>]*>/g, "")
  .replace(/<script [^>]*src="(?:\.)?\/([^"]+)"[^>]*><\/script>/, inlineScript)
  .replace(
    /<link rel="stylesheet" [^>]*href="(?:\.)?\/([^"]+)"[^>]*>/,
    (_, file) => {
      return "<style>" + read(file) + "</style>";
    },
  )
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
  /(?:src|href)="(?:\.)?\/assets\//.test(page) ||
  !page.includes('<script type="module">') ||
  !page.includes("data:image/webp") ||
  page.split("data:audio/mpeg").length !== 3
)
  throw Error("Unexpected Vite output");
writeFileSync(
  "dist/Stellar-Pursuit.html",
  page + "\n<!--" + readFileSync("node_modules/three/LICENSE", "utf8") + "-->",
);
