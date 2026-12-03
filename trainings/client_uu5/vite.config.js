import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const root = path.dirname(fileURLToPath(import.meta.url));

// uu5 ships extra files as webpack chunks and loads them from /chunks/<package>/.
// Vite does not publish those paths, so the desktop table (sorter icon) crashes the page.
// Esbuild turns the UMD `this` into module exports, so a chunk that registers on
// window never reaches the table. Keep the webpack jsonp callback on globalThis.
function bindJsonpToWindow(code) {
  return code.replaceAll(/this\[("__webpack_jsonp_[^"]+")\]/g, "globalThis[$1]");
}

const uu5JsonpWindow = {
  name: "uu5-jsonp-window",
  setup(build) {
    build.onLoad({ filter: /[\\/]dist[\\/]uu5[^\\/]*\.js$/ }, async (args) => {
      const contents = await fs.promises.readFile(args.path, "utf8");
      if (!contents.includes("__webpack_jsonp_")) return null;
      return { contents: bindJsonpToWindow(contents), loader: "js" };
    });
  },
};

function uu5Chunks() {
  return {
    name: "uu5-chunks",
    transform(code, id) {
      if (!id.includes(`${path.sep}dist${path.sep}`) || !code.includes("__webpack_jsonp_")) return null;
      const next = bindJsonpToWindow(code);
      return next === code ? null : next;
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const file = chunkFile(req.url || "");
        if (!file) return next();
        res.setHeader("Content-Type", "text/javascript; charset=utf-8");
        fs.createReadStream(file).pipe(res);
      });
    },
    closeBundle() {
      const modules = path.join(root, "node_modules");
      for (const name of fs.readdirSync(modules)) {
        const from = path.join(modules, name, "dist", "chunks");
        if (!fs.existsSync(from)) continue;
        fs.cpSync(from, path.join(root, "dist", "chunks"), { recursive: true });
      }
    },
  };
}

function chunkFile(url) {
  const pathname = decodeURIComponent(url.split("?")[0]);
  if (!pathname.startsWith("/chunks/") || pathname.includes("..")) return null;
  const relative = pathname.slice("/chunks/".length);
  const pkg = relative.split("/")[0];
  if (!pkg || !/^[\w.@+-]+$/.test(pkg)) return null;
  const file = path.resolve(root, "node_modules", pkg, "dist", "chunks", relative);
  const allowed = path.resolve(root, "node_modules", pkg, "dist", "chunks") + path.sep;
  if (!file.startsWith(allowed) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return null;
  return file;
}

export default defineConfig({
  plugins: [react(), uu5Chunks()],
  optimizeDeps: {
    esbuildOptions: {
      plugins: [uu5JsonpWindow],
    },
  },
  server: {
    port: 5174,
    strictPort: true,
    proxy: {
      "/api": "http://127.0.0.1:4080",
    },
  },
});
