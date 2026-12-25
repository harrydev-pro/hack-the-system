/** Axis-aligned boxes on the XZ plane. Player collision is a circle vs these boxes. */
export interface Box2 {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

let current: Box2[] = []

export const setColliders = (boxes: Box2[]) => {
  current = boxes
}

export const getColliders = () => current

/** Centre + size helper: box(cx, cz, width, depth). */
export const box = (cx: number, cz: number, w: number, d: number): Box2 => ({
  minX: cx - w / 2,
  maxX: cx + w / 2,
  minZ: cz - d / 2,
  maxZ: cz + d / 2,
})

/** Push a circle out of every box it overlaps. Two passes settle corners. */
export function resolveCircle(x: number, z: number, r: number, boxes: Box2[]): [number, number] {
  for (let pass = 0; pass < 2; pass++) {
    for (const b of boxes) {
      const cx = Math.max(b.minX, Math.min(x, b.maxX))
      const cz = Math.max(b.minZ, Math.min(z, b.maxZ))
      const dx = x - cx
      const dz = z - cz
      const d2 = dx * dx + dz * dz
      if (d2 >= r * r) continue
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2)
        x = cx + (dx / d) * r
        z = cz + (dz / d) * r
      } else {
        // Centre is inside the box — exit along the shallowest axis.
        const pen = [x - b.minX + r, b.maxX - x + r, z - b.minZ + r, b.maxZ - z + r]
        const i = pen.indexOf(Math.min(...pen))
        if (i === 0) x = b.minX - r
        else if (i === 1) x = b.maxX + r
        else if (i === 2) z = b.minZ - r
        else z = b.maxZ + r
      }
    }
  }
  return [x, z]
}
