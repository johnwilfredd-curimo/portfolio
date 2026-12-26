import { ink } from '../lib/theme'

/** a small + */
export function cross(out: CanvasRenderingContext2D, x: number, y: number, arm: number, thick: number) {
  out.fillRect(x - arm, y - thick / 2, arm * 2, thick)
  out.fillRect(x - thick / 2, y - arm, thick, arm * 2)
}

/** Thin lines and changing numbers between the blocks that are out. */
export function traceLinks(out: CanvasRenderingContext2D, links: { x: number; y: number; value: number }[], k: number, alpha = 1) {
  out.lineWidth = Math.max(1, k * 0.75)
  out.strokeStyle = out.fillStyle = ink()
  out.font = `500 ${11 * k}px "IBM Plex Mono", monospace`
  links.forEach((p, i) => {
    if (i) {
      out.globalAlpha = 0.45 * alpha
      out.beginPath()
      out.moveTo(links[i - 1].x, links[i - 1].y)
      out.lineTo(p.x, p.y)
      out.stroke()
    }
    out.globalAlpha = alpha
    cross(out, p.x, p.y, 5 * k, k)
    out.fillText(p.value.toFixed(0), p.x + 8 * k, p.y - 6 * k)
  })
  out.globalAlpha = 1
}
