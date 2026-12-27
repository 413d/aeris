import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import vue from "@vitejs/plugin-vue"
import { defineConfig, type Plugin } from "vite"

const SHELL_URLS = [
  "./",
  "./manifest.webmanifest",
  "./favicon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
]

function stampServiceWorker(): Plugin {
  return {
    name: "aeris-stamp-sw",
    apply: "build",
    generateBundle(_options, bundle) {
      const rootDir = path.dirname(fileURLToPath(import.meta.url))
      const swTemplatePath = path.resolve(rootDir, "public/sw.js")
      const swTemplate = fs.readFileSync(swTemplatePath, "utf8")

      const assetFiles = Object.keys(bundle)
        .filter((fileName) => fileName.startsWith("assets/"))
        .sort()

      const hash = crypto.createHash("sha256")
      hash.update(swTemplate)
      for (const fileName of Object.keys(bundle).sort()) {
        const entry = bundle[fileName]
        if (!entry) continue
        hash.update(fileName)
        if (entry.type === "chunk") {
          hash.update(entry.code)
        } else {
          hash.update(entry.source)
        }
      }
      const shortHash = hash.digest("hex").slice(0, 12)
      const cacheName = `aeris-${shortHash}`
      const precacheUrls = [...SHELL_URLS, ...assetFiles.map((fileName) => `./${fileName}`)]

      if (!/const CACHE = "[^"]*"/.test(swTemplate)) {
        throw new Error("Could not find CACHE declaration in public/sw.js")
      }
      if (!/const PRECACHE_URLS = \[[\s\S]*?\]/.test(swTemplate)) {
        throw new Error("Could not find PRECACHE_URLS declaration in public/sw.js")
      }

      const stamped = swTemplate
        .replace(/const CACHE = "[^"]*"/, `const CACHE = ${JSON.stringify(cacheName)}`)
        .replace(
          /const PRECACHE_URLS = \[[\s\S]*?\]/,
          `const PRECACHE_URLS = ${JSON.stringify(precacheUrls, null, 2)}`,
        )

      this.emitFile({
        type: "asset",
        fileName: "sw.js",
        source: stamped,
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: "./",
  plugins: [vue(), stampServiceWorker()],
})
