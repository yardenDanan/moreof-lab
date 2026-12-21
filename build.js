import { build } from "esbuild";
import { mkdir, writeFile, readFile } from "node:fs/promises";
await mkdir("dist", { recursive: true });
for (const [entry, output] of [
  ["client.js", "client"],
  ["style.css", "style"],
]) {
  const result = await build({
    entryPoints: ["dashboard/" + entry],
    bundle: true,
    minify: true,
    write: false,
    loader: { ".woff2": "dataurl" },
    legalComments: "inline",
  });
  await writeFile("dist/" + output + ".txt", result.outputFiles[0].contents);
}

const notices = [];
for (const path of [
  "chart.js/LICENSE.md",
  "@kurkle/color/LICENSE",
  "lucide/LICENSE",
  "jose/LICENSE.md",
  "oauth4webapi/LICENSE.md",
  "@fontsource-variable/manrope/LICENSE",
  "@fontsource-variable/inter/LICENSE",
]) {
  notices.push(path + "\n" + (await readFile("node_modules/" + path, "utf8")));
}
await writeFile("dist/notices.txt", notices.join("\n\n"));
