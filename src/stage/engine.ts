import { day } from '../lib/theme'
import type { Air } from './air'
import { onLetters } from '../lib/faces'
import { etch } from './etch'
import { compile, noise, openGL, SCREEN, texture, type Pass } from './gl'
import { box, cross, hash, look, mix, sub, times, unit, type V3 } from './math'
import * as S from './shaders'
import { Blocks, camera, STRIDE, type Grains, type Shot } from './shot'
import type { Web } from './web'

type Picture = { texture: WebGLTexture; frame: WebGLFramebuffer; w: number; h: number }
type Set = { w: number; h: number; many: WebGLFramebuffer; stores: WebGLRenderbuffer[]; scene: Picture; ice: Picture; blur: Picture[]; used: number }

const passes = {
  block: [S.BLOCK_VERT, S.BLOCK_FRAG],
  shadow: [S.SHADOW_VERT, S.SHADOW_FRAG],
  edge: [S.EDGE_VERT, S.EDGE_FRAG],
  floor: [S.FLOOR_VERT, S.FLOOR_FRAG],
  stir: [S.STIR_VERT, S.STIR_FRAG, 'vPlace', 'vSpeed'],
  grain: [S.GRAIN_VERT, S.GRAIN_FRAG],
  wall: [S.WALL_VERT, S.WALL_FRAG],
  pane: [SCREEN, S.PANE_FRAG],
  ice: [S.BLOCK_VERT, S.ICE_FRAG],
  copy: [SCREEN, S.COPY_FRAG],
  down: [SCREEN, S.DOWN_FRAG],
  up: [SCREEN, S.UP_FRAG],
  grade: [SCREEN, S.GRADE_FRAG],
  stroke: [S.STROKE_VERT, S.STROKE_FRAG],
  facet: [S.FACET_VERT, S.FACET_FRAG],
  web: [SCREEN, S.WEB_FRAG],
} satisfies Record<string, [string, string, ...string[]]>

const SHADE = 1024

/** One WebGL context for every scene on the page. A scene is drawn here and copied into its own canvas. */
export class Engine {
  readonly canvas: HTMLCanvasElement
  readonly gl: WebGL2RenderingContext
  private pass!: Record<keyof typeof passes, Pass>
  private solid!: { vao: WebGLVertexArrayObject; count: number }[]
  private edges!: WebGLVertexArrayObject
  private live!: WebGLBuffer
  private kept = new Map<Blocks, { buffer: WebGLBuffer; n: number }>()
  private shade!: { frame: WebGLFramebuffer; map: WebGLTexture }
  private sets = new Map<string, Set>()
  private tick = 0
  private samples = 4

  private constructor(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
    this.canvas = canvas
    this.gl = gl
  }

  static async start() {
    const canvas = Object.assign(document.createElement('canvas'), { width: 16, height: 16 })
    const gl = openGL(canvas)
    if (!gl) return null
    const engine = new Engine(canvas, gl)
    engine.pass = await compile(gl, passes)
    engine.build()
    engine.warm()
    return engine
  }

  /** Graphics drivers finish their work on a scene only when it is first drawn. One tiny picture with everything in it keeps the first opened project from stalling. */
  private warm() {
    const block = new Blocks(1)
    block.add([0, 0, 0], [1, 1, 1])
    const floor = { y: -1, foot: [0, 0, 1, 1] as [number, number, number, number], spill: 1, dots: 1, reach: 6, mirror: 1 }
    this.draw({ camera: { eye: [2, 2, 6], at: [0, 0, 0], fov: 30 }, moving: block, ice: { blocks: block, frost: 1 }, floor, sun: 2, time: 0 }, 64, 36, undefined, 1)
  }

  get lost() {
    return this.gl.isContextLost()
  }

  private build() {
    const { gl } = this
    this.samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES))
    this.live = gl.createBuffer()
    this.solid = [1, 2, 3].map((k) => this.rounded(k))
    this.edges = this.edgeLines()
    const grain = noise(), drawings = etch()
    texture(gl, 0, gl.REPEAT, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, grain))
    texture(gl, 1, gl.CLAMP_TO_EDGE, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, drawings))
    // the mark on the lid of the chip follows the letters of the name
    onLetters(() => {
      gl.activeTexture(gl.TEXTURE1)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, etch())
      gl.generateMipmap(gl.TEXTURE_2D)
    })
    const map = gl.createTexture()
    gl.activeTexture(gl.TEXTURE2)
    gl.bindTexture(gl.TEXTURE_2D, map)
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADE, SHADE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    const frame = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, map, 0)
    this.shade = { frame, map }
    gl.enable(gl.CULL_FACE)
  }

  /** instance data sits in attributes 2 to 5 and 7 of every vertex array */
  private instanced(buffer: WebGLBuffer) {
    const { gl } = this
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    ;[2, 3, 4, 5, 7].forEach((at, i) => {
      gl.enableVertexAttribArray(at)
      gl.vertexAttribPointer(at, 4, gl.FLOAT, false, STRIDE * 4, i * 16)
      gl.vertexAttribDivisor(at, 1)
    })
  }

  /** A box whose corners are parts of a sphere, so that one mesh gives boxes, balls and pills of any size. */
  private rounded(k: number) {
    const { gl } = this, verts: number[] = [], index: number[] = []
    const steps = [...Array.from({ length: k + 1 }, (_, i) => [-1 + i / k, -1]), ...Array.from({ length: k + 1 }, (_, i) => [i / k, 1])]
    for (let f = 0; f < 6; f++) {
      const start = verts.length / 6, axis = f >> 1, sign = f % 2 ? 1 : -1
      for (const [v, sv] of steps) {
        for (const [u, su] of steps) {
          const d = [0, 0, 0], s = [0, 0, 0], a = (axis + 1) % 3, b = (axis + 2) % 3
          // even steps along the curve
          d[axis] = sign
          d[a] = Math.tan((u * Math.PI) / 4)
          d[b] = Math.tan((v * Math.PI) / 4)
          s[axis] = sign
          s[a] = su
          s[b] = sv
          const l = Math.hypot(...d)
          verts.push(d[0] / l, d[1] / l, d[2] / l, ...s)
        }
      }
      const n = steps.length
      for (let j = 0; j < n - 1; j++) {
        for (let i = 0; i < n - 1; i++) {
          const p = start + j * n + i
          index.push(...(sign > 0 ? [p, p + 1, p + n, p + 1, p + n + 1, p + n] : [p, p + n, p + 1, p + 1, p + n, p + n + 1]))
        }
      }
    }
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW)
    for (let i = 0; i < 2; i++) {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12)
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW)
    return { vao, count: index.length }
  }

  private edgeLines() {
    const { gl } = this, data: number[] = []
    for (let axis = 0; axis < 3; axis++) for (const a of [-1, 1]) for (const b of [-1, 1]) for (const end of [0, 1]) data.push(axis, a, b, end)
    const vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(6)
    gl.vertexAttribPointer(6, 4, gl.FLOAT, false, 16, 0)
    return vao
  }

  private picture(w: number, h: number, levels = 1): Picture {
    const { gl } = this, made = gl.createTexture()
    gl.activeTexture(gl.TEXTURE7)
    gl.bindTexture(gl.TEXTURE_2D, made)
    gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA16F, w, h)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const frame = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, made, 0)
    return { texture: made, frame, w, h }
  }

  /** Render targets for one size. Scenes of the same size share them; sizes not used for a while are let go. */
  private set(w: number, h: number): Set {
    const key = `${w}x${h}`, { gl } = this
    let set = this.sets.get(key)
    if (!set) {
      const stores = [gl.RGBA16F, gl.DEPTH_COMPONENT24].map((format) => {
        const store = gl.createRenderbuffer()
        gl.bindRenderbuffer(gl.RENDERBUFFER, store)
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER, this.samples, format, w, h)
        return store
      })
      const many = gl.createFramebuffer()
      gl.bindFramebuffer(gl.FRAMEBUFFER, many)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, stores[0])
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, stores[1])
      const blur: Picture[] = []
      for (let bw = w >> 1, bh = h >> 1; blur.length < 6 && Math.min(bw, bh) > 5; bw >>= 1, bh >>= 1) blur.push(this.picture(bw, bh))
      const levels = Math.min(6, Math.floor(Math.log2(Math.max(w, h))) + 1)
      set = { w, h, many, stores, scene: this.picture(w, h, levels), ice: this.picture(w, h), blur, used: 0 }
      this.sets.set(key, set)
    }
    set.used = ++this.tick
    if (this.sets.size > 4) {
      const [old, gone] = [...this.sets].sort((a, b) => a[1].used - b[1].used)[0]
      this.sets.delete(old)
      gl.deleteFramebuffer(gone.many)
      gone.stores.forEach((s) => gl.deleteRenderbuffer(s))
      for (const p of [gone.scene, gone.ice, ...gone.blur]) {
        gl.deleteTexture(p.texture)
        gl.deleteFramebuffer(p.frame)
      }
    }
    return set
  }

  private send(blocks: Blocks, fixed: boolean) {
    const { gl } = this
    if (!fixed) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.live)
      gl.bufferData(gl.ARRAY_BUFFER, blocks.data.subarray(0, blocks.n * STRIDE), gl.STREAM_DRAW)
      return this.live
    }
    let kept = this.kept.get(blocks)
    if (!kept || kept.n !== blocks.n) {
      kept = { buffer: kept?.buffer ?? gl.createBuffer(), n: blocks.n }
      gl.bindBuffer(gl.ARRAY_BUFFER, kept.buffer)
      gl.bufferData(gl.ARRAY_BUFFER, blocks.data.subarray(0, blocks.n * STRIDE), gl.STATIC_DRAW)
      this.kept.set(blocks, kept)
    }
    return kept.buffer
  }

  /** fine: how round the corners of the moving blocks are; -1 for shadows and reflections, where nobody can tell */
  private boxes(shot: Shot, fine: number) {
    const { gl } = this
    const draw = (blocks: Blocks, fixed: boolean, mesh = this.solid[0]) => {
      if (!blocks.n) return
      gl.bindVertexArray(mesh.vao)
      this.instanced(this.send(blocks, fixed))
      gl.drawElementsInstanced(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0, blocks.n)
    }
    shot.fixed?.forEach((b) => draw(b, true))
    if (fine >= 0) shot.flat?.forEach((b) => draw(b, true))
    if (shot.moving) draw(shot.moving, false, this.solid[1 + fine])
  }

  /** A figure made of grains whose movement is worked out on the graphics card. goals: for each figure, where every grain belongs and which way its surface faces. */
  grains(goals: { places: Float32Array; faces: Float32Array }[]): Grains {
    const { gl } = this, count = goals[0].places.length / 4
    const make = (data: Float32Array, use: number) => {
      const buffer = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(gl.ARRAY_BUFFER, data, use)
      return buffer
    }
    const cold = goals[0].places.map((v, i) => (i % 4 === 3 ? 0 : v)), rest = new Float32Array(count * 4).map((_, i) => (i % 4 === 3 ? hash(i * 0.37) : 0))
    // two of each: one is read while the other is written
    const sides = [0, 1].map(() => ({ place: make(cold, gl.DYNAMIC_COPY), speed: make(rest, gl.DYNAMIC_COPY) }))
    const made = goals.map((g) => ({ place: make(g.places, gl.STATIC_DRAW), face: make(g.faces, gl.STATIC_DRAW) }))
    const ways = sides.map((from, i) => {
      const vao = gl.createVertexArray(), feed = gl.createTransformFeedback(), to = sides[1 - i]
      gl.bindVertexArray(vao)
      ;[from.place, from.speed, made[0].place, made[0].face].forEach((buffer, at) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.enableVertexAttribArray(at)
        gl.vertexAttribPointer(at, 4, gl.FLOAT, false, 0, 0)
      })
      gl.bindVertexArray(null)
      gl.bindBuffer(gl.ARRAY_BUFFER, null)
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, feed)
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, to.place)
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 1, to.speed)
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null)
      gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, null)
      return { vao, feed }
    })
    return { count, ways, goals: made, goal: 0, now: 0 }
  }

  /** One step in time for every grain. step 0 puts them all in their places at once. hand: where the pointer is, go: how fast it moves. */
  stir(g: Grains, o: { goal: number; step: number; time: number; turn: number; pull: number; burst: number; at: V3; hand: V3; go: V3; on: number }) {
    const { gl } = this, { u, program } = this.pass.stir
    if (gl.isContextLost()) return
    if (g.goal !== o.goal) {
      g.goal = o.goal
      for (const { vao } of g.ways) {
        gl.bindVertexArray(vao)
        ;[g.goals[o.goal].place, g.goals[o.goal].face].forEach((buffer, i) => {
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
          gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, 0, 0)
        })
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, null)
    }
    const way = g.ways[g.now]
    gl.useProgram(program)
    u.i('uGrain', 0)
    u.f('uTime', o.time)
    u.f('uStep', o.step)
    u.f('uTurn', o.turn)
    u.f('uPull', o.pull)
    u.f('uBurst', o.burst)
    u.f('uHandOn', o.on)
    u.v3('uAt', o.at)
    u.v3('uHand', o.hand)
    u.v3('uHandGo', o.go)
    gl.bindVertexArray(way.vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, null)
    gl.enable(gl.RASTERIZER_DISCARD)
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, way.feed)
    gl.beginTransformFeedback(gl.POINTS)
    gl.drawArrays(gl.POINTS, 0, g.count)
    gl.endTransformFeedback()
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null)
    gl.disable(gl.RASTERIZER_DISCARD)
    g.now = 1 - g.now
  }

  private written = new Map<string, WebGLTexture>()
  /** a line of words as a picture that repeats; it is only ever shown out of focus */
  private words(text: string) {
    let made = this.written.get(text)
    if (!made) {
      const { gl } = this, sheet = Object.assign(document.createElement('canvas'), { width: 2048, height: 64 }), c = sheet.getContext('2d')!
      c.font = '600 46px "IBM Plex Mono", monospace'
      c.fillStyle = '#fff'
      c.textBaseline = 'middle'
      const wide = c.measureText(text).width
      c.scale(2048 / wide, 1)
      c.fillText(text, 0, 34)
      gl.activeTexture(gl.TEXTURE5)
      made = texture(gl, 5, gl.REPEAT, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, sheet))
      this.written.set(text, made)
    }
    return made
  }

  private flat?: { sheet: Picture; strokes: WebGLVertexArrayObject; facets: WebGLVertexArrayObject; stroke: WebGLBuffer; facet: WebGLBuffer }
  /** The page's background as points, lines and thin triangles. Everything adds up in one picture, which is then held below most and coloured. */
  web(web: Web, time: number, air: Air, most: number, out: CanvasRenderingContext2D) {
    const { gl, pass } = this, { w, h } = web
    if (gl.isContextLost()) return
    this.fit(w, h)
    if (!this.flat) {
      const [strokes, facets] = [gl.createVertexArray(), gl.createVertexArray()], [stroke, facet] = [gl.createBuffer(), gl.createBuffer()]
      gl.bindVertexArray(strokes)
      gl.bindBuffer(gl.ARRAY_BUFFER, stroke)
      for (let i = 0; i < 4; i++) {
        gl.enableVertexAttribArray(i)
        gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 64, i * 16)
        gl.vertexAttribDivisor(i, 1)
      }
      gl.bindVertexArray(facets)
      gl.bindBuffer(gl.ARRAY_BUFFER, facet)
      gl.enableVertexAttribArray(0)
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 24, 0)
      gl.enableVertexAttribArray(1)
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 8)
      this.flat = { sheet: this.picture(w, h), strokes, facets, stroke, facet }
    }
    const { flat } = this
    if (flat.sheet.w !== w || flat.sheet.h !== h) {
      gl.deleteTexture(flat.sheet.texture)
      gl.deleteFramebuffer(flat.sheet.frame)
      flat.sheet = this.picture(w, h)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, flat.sheet.frame)
    gl.viewport(0, 0, w, h)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.CULL_FACE)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    if (web.m) {
      gl.useProgram(pass.facet.program)
      pass.facet.u.v2('uView', w, h)
      gl.bindVertexArray(flat.facets)
      gl.bindBuffer(gl.ARRAY_BUFFER, flat.facet)
      gl.bufferData(gl.ARRAY_BUFFER, web.corners.subarray(0, web.m * 6), gl.STREAM_DRAW)
      gl.drawArrays(gl.TRIANGLES, 0, web.m)
    }
    gl.useProgram(pass.stroke.program)
    pass.stroke.u.v2('uView', w, h)
    gl.bindVertexArray(flat.strokes)
    gl.bindBuffer(gl.ARRAY_BUFFER, flat.stroke)
    gl.bufferData(gl.ARRAY_BUFFER, web.strokes.subarray(0, web.n * 16), gl.STREAM_DRAW)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, web.n)
    gl.disable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, this.canvas.height - h, w, h)
    gl.bindVertexArray(this.edges)
    gl.activeTexture(gl.TEXTURE3)
    gl.bindTexture(gl.TEXTURE_2D, flat.sheet.texture)
    gl.useProgram(pass.web.program)
    const { u } = pass.web
    u.i('uFrom', 3)
    u.i('uGrain', 0)
    u.f('uTime', time)
    u.f('uDay', day.now)
    u.f('uWideness', w / h)
    u.f('uMost', most)
    u.v3('uLow', air.low)
    u.v3('uHigh', air.high)
    u.v3('uFog', air.fog)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.enable(gl.CULL_FACE)
    out.globalCompositeOperation = 'copy'
    out.drawImage(this.canvas, 0, 0, w, h, 0, 0, w, h)
  }

  /** the shared canvas only ever grows, because changing its size is slow */
  private fit(w: number, h: number) {
    if (this.canvas.width < w) this.canvas.width = w
    if (this.canvas.height < h) this.canvas.height = h
  }

  /** Draw one scene, w by h pixels, and copy it to a canvas. */
  draw(shot: Shot, w: number, h: number, out?: CanvasRenderingContext2D, fine = 0) {
    const { gl, pass } = this
    if (gl.isContextLost()) return
    this.fit(w, h)
    const set = this.set(w, h), cam = camera(shot.camera, w / h), { eye } = shot.camera
    const key = unit(shot.key ?? [-0.5, 0.9, -0.62]), power = shot.keyPower ?? 1.5, size = shot.sun ?? 0, mid = shot.sunAt ?? [0, 0, 0]
    const sun = times(box(size || 1, 0.1, 60), look([mid[0] + key[0] * 30, mid[1] + key[1] * 30, mid[2] + key[2] * 30], mid))
    const fade = shot.fade ?? [40, 50], floor = shot.floor, bright = day.now, { rub } = shot
    const reach = Math.hypot(...sub(shot.camera.at, eye)), half = Math.tan((shot.camera.fov * Math.PI) / 360) * reach

    if (size) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.shade.frame)
      gl.viewport(0, 0, SHADE, SHADE)
      gl.enable(gl.DEPTH_TEST)
      gl.depthMask(true)
      gl.disable(gl.BLEND)
      gl.clear(gl.DEPTH_BUFFER_BIT)
      gl.useProgram(pass.shadow.program)
      pass.shadow.u.m4('uSun', sun)
      gl.enable(gl.POLYGON_OFFSET_FILL)
      gl.polygonOffset(1.5, 3)
      this.boxes(shot, -1)
      gl.disable(gl.POLYGON_OFFSET_FILL)
    }

    const at = new Float32Array(16), tint = new Float32Array(16)
    shot.lamps?.slice(0, 4).forEach(([x, y, z, reach, light, h], i) => {
      at.set([x, y, z, reach], i * 4)
      tint.set([h?.[0] ?? 1, h?.[1] ?? 1, h?.[2] ?? 1, light], i * 4)
    })
    const light = ({ u }: Pass) => {
      u.i('uGrain', 0)
      u.i('uShade', 2)
      u.m4('uSun', sun)
      u.v3('uKey', key)
      u.f('uKeyPower', power)
      u.f('uShadowOn', size ? 1 : 0)
      u.f('uFill', shot.fill ?? 0)
      u.v4s('uPool', new Float32Array(shot.pool ?? [0, 0, 0, 0]))
      u.v4s('uLamp', at)
      u.v4s('uLampTint', tint)
      u.m4('uCam', cam)
      u.v2('uFade', ...fade)
      u.f('uTime', shot.time)
      u.f('uDay', bright)
    }
    const lines = ({ u }: Pass, on = true) => {
      u.f('uRub', on && rub?.trail.on ? 1 : 0)
      if (!rub) return
      u.v4s('uTouch', rub.trail.spots)
      u.v2('uWide', w / h / rub.size, 1 / rub.size)
      u.f('uPx', 2 / (h * rub.size))
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, set.many)
    gl.viewport(0, 0, w, h)
    gl.clearColor(0, 0, 0, 0)
    gl.enable(gl.DEPTH_TEST)
    gl.depthMask(true)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

    const blocks = (flip: boolean) => {
      gl.useProgram(pass.block.program)
      light(pass.block)
      lines(pass.block, !flip)
      const { u } = pass.block
      u.i('uEtch', 1)
      u.f('uFlow', shot.flow ?? 0)
      u.v3('uRun', shot.run ?? [0, 0.2, 0.95])
      u.f('uPulse', shot.pulse ?? 0)
      u.f('uBump', shot.bump ?? 0.75)
      u.f('uFlip', flip ? 1 : 0)
      u.f('uGround', floor?.y ?? 0)
      u.v3('uEye', flip ? [eye[0], 2 * (floor?.y ?? 0) - eye[1], eye[2]] : eye)
      gl.frontFace(flip ? gl.CW : gl.CCW)
      this.boxes(shot, flip ? -1 : fine)
      gl.frontFace(gl.CCW)
    }
    if (floor) {
      // nothing is mirrored in the light look
      if (floor.mirror && bright < 0.5) {
        blocks(true)
        gl.clear(gl.DEPTH_BUFFER_BIT)
      }
      gl.useProgram(pass.floor.program)
      light(pass.floor)
      const { u } = pass.floor
      u.v3('uEye', eye)
      u.f('uGround', floor.y)
      u.f('uReach', floor.reach)
      u.v2('uFade', floor.reach * 0.35, floor.reach * 0.98)
      u.v4s('uFoot', new Float32Array(floor.foot))
      u.f('uSpill', floor.spill)
      u.f('uDots', floor.dots)
      u.f('uMirror', floor.mirror)
      u.v3('uHue', floor.hue ?? [1, 1, 1])
      gl.bindVertexArray(this.edges)
      gl.disable(gl.CULL_FACE)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      gl.enable(gl.CULL_FACE)
    }
    blocks(false)
    if (shot.grains) {
      const { on, size, turn: way, hue } = shot.grains
      gl.useProgram(pass.grain.program)
      light(pass.grain)
      const { u } = pass.grain
      u.v3('uEye', eye)
      u.f('uTurn', way)
      u.f('uSize', (size * h) / Math.tan((shot.camera.fov * Math.PI) / 360))
      u.v4s('uHue', new Float32Array(hue))
      gl.bindVertexArray(on.ways[on.now].vao)
      gl.drawArrays(gl.POINTS, 0, on.count)
    }
    if (shot.wall) {
      const { words, radius, low, high, turn: way, alpha } = shot.wall, picture = this.words(words)
      gl.useProgram(pass.wall.program)
      gl.activeTexture(gl.TEXTURE5)
      gl.bindTexture(gl.TEXTURE_2D, picture)
      const { u } = pass.wall
      u.i('uWords', 5)
      u.m4('uCam', cam)
      u.v4s('uWall', new Float32Array([radius, low, high, way]))
      u.f('uAlpha', alpha)
      u.f('uDay', bright)
      gl.blendFunc(gl.ONE, gl.ONE)
      gl.depthMask(false)
      gl.disable(gl.CULL_FACE)
      gl.bindVertexArray(this.edges)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 146)
      gl.enable(gl.CULL_FACE)
      gl.depthMask(true)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    }
    if (rub?.pane && rub.trail.on) {
      const ahead = unit(sub(shot.camera.at, eye)), right = unit(cross(ahead, [0, 1, 0])), up = cross(right, ahead), wide = half * (w / h), [sx, sy] = shot.camera.shift ?? [0, 0]
      gl.useProgram(pass.pane.program)
      lines(pass.pane)
      const { u } = pass.pane
      u.i('uGrain', 0)
      u.m4('uCam', cam)
      u.v3('uMid', shot.camera.at.map((v, i) => v - right[i] * sx * wide - up[i] * sy * half))
      u.v3('uRight', right.map((v) => v * wide))
      u.v3('uUp', up.map((v) => v * half))
      u.f('uPane', rub.pane)
      gl.disable(gl.DEPTH_TEST)
      gl.disable(gl.CULL_FACE)
      gl.bindVertexArray(this.edges)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.enable(gl.CULL_FACE)
      gl.enable(gl.DEPTH_TEST)
    }
    if (shot.wires?.alpha) {
      gl.useProgram(pass.edge.program)
      pass.edge.u.m4('uCam', cam)
      pass.edge.u.f('uDraw', shot.wires.drawn)
      pass.edge.u.f('uAlpha', shot.wires.alpha)
      pass.edge.u.f('uDay', bright)
      if (bright < 0.5) gl.blendFunc(gl.ONE, gl.ONE)
      gl.depthMask(false)
      gl.bindVertexArray(this.edges)
      this.instanced(this.send(shot.wires.blocks, true))
      gl.drawArraysInstanced(gl.LINES, 0, 24, shot.wires.blocks.n)
      gl.depthMask(true)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    }

    const resolve = () => {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, set.many)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, set.scene.frame)
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST)
      gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT])
    }
    resolve()
    gl.activeTexture(gl.TEXTURE3)
    let scene = set.scene

    if (shot.ice) {
      const { u } = pass.ice, { ice } = shot
      gl.bindTexture(gl.TEXTURE_2D, set.scene.texture)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.bindFramebuffer(gl.FRAMEBUFFER, set.many)
      gl.disable(gl.DEPTH_TEST)
      gl.disable(gl.BLEND)
      gl.disable(gl.CULL_FACE)
      gl.useProgram(pass.copy.program)
      pass.copy.u.i('uFrom', 3)
      gl.bindVertexArray(this.edges)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.enable(gl.CULL_FACE)
      gl.enable(gl.BLEND)
      gl.useProgram(pass.ice.program)
      light(pass.ice)
      lines(pass.ice)
      u.v3('uHue', ice.hue ?? [1, 1, 1])
      u.i('uBehind', 3)
      u.v3('uEye', eye)
      u.v2('uView', w, h)
      u.f('uFrost', ice.frost)
      u.f('uFringe', 0.12 + (shot.fringe ?? 0) * 3)
      u.f('uFlip', 0)
      gl.bindVertexArray(this.solid[2].vao)
      this.instanced(this.send(ice.blocks, false))
      for (const back of [1, 0]) {
        u.f('uBack', back)
        gl.cullFace(back ? gl.FRONT : gl.BACK)
        gl.blendFunc(gl.ONE, back ? gl.ONE : gl.ZERO)
        gl.drawElementsInstanced(gl.TRIANGLES, this.solid[2].count, gl.UNSIGNED_SHORT, 0, ice.blocks.n)
      }
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, set.many)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, set.ice.frame)
      gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST)
      scene = set.ice
    }

    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.BLEND)
    gl.disable(gl.CULL_FACE)
    gl.bindVertexArray(this.edges)
    gl.useProgram(pass.down.program)
    pass.down.u.i('uFrom', 3)
    let from = scene
    set.blur.forEach((to, i) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame)
      gl.viewport(0, 0, to.w, to.h)
      gl.bindTexture(gl.TEXTURE_2D, from.texture)
      pass.down.u.v2('uTexel', 1 / from.w, 1 / from.h)
      pass.down.u.f('uCut', i ? 0 : mix(0.32, 0.96, bright))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      from = to
    })
    gl.useProgram(pass.up.program)
    pass.up.u.i('uFrom', 3)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    for (let i = set.blur.length - 1; i > 0; i--) {
      const to = set.blur[i - 1]
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame)
      gl.viewport(0, 0, to.w, to.h)
      gl.bindTexture(gl.TEXTURE_2D, set.blur[i].texture)
      pass.up.u.v2('uTexel', 1 / set.blur[i].w, 1 / set.blur[i].h)
      pass.up.u.f('uGain', 0.86)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }
    gl.disable(gl.BLEND)

    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, this.canvas.height - h, w, h)
    gl.useProgram(pass.grade.program)
    const { u } = pass.grade
    gl.bindTexture(gl.TEXTURE_2D, scene.texture)
    gl.activeTexture(gl.TEXTURE4)
    gl.bindTexture(gl.TEXTURE_2D, set.blur[0].texture)
    u.i('uScene', 3)
    u.i('uBloom', 4)
    u.i('uGrain', 0)
    u.v2('uView', w, h)
    u.f('uGlow', shot.glow ?? 0.16)
    // on a pale page the split colours would draw blue outlines
    u.f('uFringe', (shot.fringe ?? 0.0012) * mix(1, 0.2, bright))
    u.f('uSmear', shot.smear ?? 0)
    u.f('uExposure', shot.exposure ?? 1)
    u.f('uDim', shot.dim ?? 1)
    u.v4s('uEdge', new Float32Array(shot.edge ?? [0, 0, 0, 0]))
    u.v4s('uQuiet', new Float32Array(shot.quiet ?? [2, 2, 2, 2]))
    u.f('uTime', shot.time)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.enable(gl.CULL_FACE)

    if (out) {
      out.globalCompositeOperation = 'copy'
      out.drawImage(this.canvas, 0, 0, w, h, 0, 0, w, h)
      out.globalCompositeOperation = 'source-over'
    }
  }
}
