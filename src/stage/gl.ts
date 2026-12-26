import type { Mat } from './math'

export type Uniforms = {
  f(name: string, v: number): void
  i(name: string, v: number): void
  v2(name: string, x: number, y: number): void
  v3(name: string, v: readonly number[]): void
  v4s(name: string, values: Float32Array): void
  m4(name: string, v: Mat): void
}
export type Pass = { program: WebGLProgram; u: Uniforms }

const HEAD = '#version 300 es\nprecision highp float;\nprecision highp sampler2DShadow;\n'
export const SCREEN = `out vec2 vUv; void main() { vUv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(vUv * 2. - 1., 0., 1.); }`

const nextFrame = () => new Promise<number>((done) => requestAnimationFrame(done))

/** WebGL2 with float render targets, or null when the device cannot draw the scenes well. */
export function openGL(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
    failIfMajorPerformanceCaveat: true,
  })
  if (!gl) return null
  // half floats alone cannot be antialiased everywhere, so the full extension is needed
  if (!gl.getExtension('EXT_color_buffer_float')) return null
  return gl
}

function uniforms(gl: WebGL2RenderingContext, program: WebGLProgram): Uniforms {
  // all looked up now: asking after something was drawn would hold up the page until the GPU is done
  const where = new Map<string, WebGLUniformLocation | null>()
  for (let i = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) - 1; i >= 0; i--) {
    const name = gl.getActiveUniform(program, i)!.name.replace('[0]', '')
    where.set(name, gl.getUniformLocation(program, name))
  }
  const at = (name: string) => where.get(name) ?? null
  return {
    f: (n, v) => gl.uniform1f(at(n), v),
    i: (n, v) => gl.uniform1i(at(n), v),
    v2: (n, x, y) => gl.uniform2f(at(n), x, y),
    v3: (n, v) => gl.uniform3f(at(n), v[0], v[1], v[2]),
    v4s: (n, values) => gl.uniform4fv(at(n), values),
    m4: (n, v) => gl.uniformMatrix4fv(at(n), false, v),
  }
}

/** Compile every pass at once and wait without blocking the page. A pass that writes back what it worked out for each point names those values last. */
export async function compile<K extends string>(gl: WebGL2RenderingContext, sources: Record<K, [vertex: string, fragment: string, ...written: string[]]>) {
  const parallel = gl.getExtension('KHR_parallel_shader_compile')
  const names = Object.keys(sources) as K[]
  const made = names.map((name) => {
    const program = gl.createProgram()
    const shaders = ([gl.VERTEX_SHADER, gl.FRAGMENT_SHADER] as const).map((type, i) => {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, HEAD + sources[name][i])
      gl.compileShader(shader)
      gl.attachShader(program, shader)
      return shader
    })
    const written = sources[name].slice(2)
    if (written.length) gl.transformFeedbackVaryings(program, written, gl.SEPARATE_ATTRIBS)
    gl.linkProgram(program)
    return { name, program, shaders }
  })
  if (parallel) {
    while (!gl.isContextLost() && made.some((m) => !gl.getProgramParameter(m.program, parallel.COMPLETION_STATUS_KHR))) await nextFrame()
  }
  const passes = {} as Record<K, Pass>
  for (const { name, program, shaders } of made) {
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(`${name}: ${[gl.getProgramInfoLog(program), ...shaders.map((s) => gl.getShaderInfoLog(s))].filter(Boolean).join('\n') || 'shader failed'}`)
    }
    shaders.forEach((s) => gl.deleteShader(s))
    passes[name] = { program, u: uniforms(gl, program) }
  }
  return passes
}

/** Upload one repeating or clamped texture and give it mipmaps. */
export function texture(gl: WebGL2RenderingContext, unit: number, wrap: number, upload: () => void) {
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic')
  const made = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + unit)
  gl.bindTexture(gl.TEXTURE_2D, made)
  upload()
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap)
  if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8)
  return made
}

/** Three octave noises that tile, so the shaders never compute their own. */
export function noise(size = 256) {
  const data = new Uint8Array(size * size * 4).fill(255)
  const at = (x: number, y: number, s: number) => {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177)
    n = Math.imul(n ^ (n >>> 13), 1274126177)
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295
  }
  const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
  for (let c = 0; c < 3; c++) {
    for (let o = 0, cells = c === 2 ? 32 : 8, gain = 0.5; o < 4; o++, cells *= 2, gain *= 0.5) {
      const grid = Float32Array.from({ length: cells * cells }, (_, k) => at(k % cells, Math.floor(k / cells), c * 17 + o))
      for (let y = 0; y < size; y++) {
        const fy = (y / size) * cells, j = Math.floor(fy), v = ease(fy - j), j1 = (j + 1) % cells
        for (let x = 0; x < size; x++) {
          const fx = (x / size) * cells, i = Math.floor(fx), u = ease(fx - i), i1 = (i + 1) % cells
          const a = grid[j * cells + i] * (1 - u) + grid[j * cells + i1] * u, b = grid[j1 * cells + i] * (1 - u) + grid[j1 * cells + i1] * u
          const k = (y * size + x) * 4 + c
          data[k] = (o ? data[k] : 0) + ((a * (1 - v) + b * v) * gain * 255) / 0.9375
        }
      }
    }
  }
  return data
}
