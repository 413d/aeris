import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import zlib from "node:zlib"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.resolve(__dirname, "../public/icons")

function makeChunk(type, data = Buffer.alloc(0)) {
  const typeBuf = Buffer.from(type, "ascii")
  const lengthBuf = Buffer.alloc(4)
  lengthBuf.writeUInt32BE(data.length, 0)
  const body = Buffer.concat([typeBuf, data])
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(zlib.crc32(body), 0)
  return Buffer.concat([lengthBuf, body, crcBuf])
}

function encodePng(size) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])

  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr.writeUInt8(8, 8)
  ihdr.writeUInt8(6, 9)
  ihdr.writeUInt8(0, 10)
  ihdr.writeUInt8(0, 11)
  ihdr.writeUInt8(0, 12)

  const rowSize = 1 + size * 4
  const raw = Buffer.alloc(size * rowSize)

  const cx = size / 2
  const cy = size / 2
  const rOut = 0.34 * size
  const rIn = 0.24 * size

  for (let y = 0; y < size; y++) {
    const rowOffset = y * rowSize
    raw[rowOffset] = 0
    for (let x = 0; x < size; x++) {
      const pxOffset = rowOffset + 1 + x * 4
      const dx = x + 0.5 - cx
      const dy = y + 0.5 - cy
      const d = Math.hypot(dx, dy)

      const outerCoverage = Math.max(0, Math.min(1, rOut + 0.5 - d))
      const innerCoverage = Math.max(0, Math.min(1, d - (rIn - 0.5)))
      const coverage = Math.min(outerCoverage, innerCoverage)
      const v = Math.round(coverage * 255)

      raw[pxOffset] = v
      raw[pxOffset + 1] = v
      raw[pxOffset + 2] = v
      raw[pxOffset + 3] = 255
    }
  }

  const idat = zlib.deflateSync(raw)

  return Buffer.concat([
    signature,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", idat),
    makeChunk("IEND"),
  ])
}

fs.mkdirSync(outDir, { recursive: true })

const icons = [
  { name: "icon-192.png", size: 192 },
  { name: "icon-512.png", size: 512 },
  { name: "apple-touch-icon.png", size: 180 },
]

for (const { name, size } of icons) {
  fs.writeFileSync(path.join(outDir, name), encodePng(size))
}
