const SPOTS = 10
/** seconds until nothing of a spot is left */
const LIFE = 1.2
/** seconds between two spots, so that none is dropped while it can still be seen */
const STEP = LIFE / (SPOTS - 1.5)

/** Where the pointer has been over a scene in the last second, newest first: x, y, age and strength of each spot. */
export class Trail {
  readonly spots = new Float32Array(SPOTS * 4)
  /** how much of the net is alight, 0 to 1, for the sound */
  energy = 0
  /** false when there is nothing to draw */
  on = false
  private last = [0, 0]
  private inside = false

  private push(x: number, y: number, power: number) {
    this.spots.copyWithin(4, 0, (SPOTS - 1) * 4)
    this.spots.set([x, y, 0, power], 0)
  }

  /** x and y in units of half the subject's height */
  update(dt: number, x: number, y: number, near: boolean) {
    const { spots } = this, went = near && this.inside ? Math.hypot(x - this.last[0], y - this.last[1]) : 0
    this.last = [x, y]
    for (let i = 0; i < SPOTS; i++) {
      spots[i * 4 + 2] += dt
      if (spots[i * 4 + 2] > LIFE) spots[i * 4 + 3] = 0
    }
    if (!near) this.inside = false
    else if (!this.inside) {
      // a new stroke is not joined to the last one
      this.push(x, y, 0)
      this.push(x, y, 1)
      this.push(x, y, 1)
      this.inside = true
    } else if (Math.hypot(x - spots[0], y - spots[1]) > 0.02 && went > 0.001) {
      if (spots[2] > STEP) this.push(x, y, 1)
      else {
        // until the next spot is due, the newest one goes with the pointer
        spots[0] = x
        spots[1] = y
      }
    }
    this.on = false
    for (let i = 0; i < SPOTS; i++) if (spots[i * 4 + 3] > 0) this.on = true
    const speed = Math.min(1, went / Math.max(dt, 0.001) / 2.6), want = Math.max(speed, this.on ? 0.24 : 0)
    this.energy += (want - this.energy) * Math.min(1, dt * (want > this.energy ? 12 : 4.5))
  }
}
