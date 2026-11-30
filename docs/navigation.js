/* Local velocity smoothing; integrated in seconds, independent of keyboard repeat. */
(function (root) {
  class SmoothFlight {
    constructor(response = 5) {
      this.response = Math.max(1, Math.min(30, response));
      this.velocity = [0, 0, 0];
      this.nudge = [0, 0, 0];
    }
    reset() {
      this.velocity.fill(0);
      this.nudge.fill(0);
    }
    pulse(axis, amount) {
      this.nudge[axis] += amount;
    }
    update(dt, input, speed) {
      dt = Math.max(0, Math.min(0.1, dt));
      const len = Math.hypot(...input),
        u = input.map((x) => x / Math.max(1, len));
      const k = this.response,
        decay = Math.exp(-k * dt),
        out = [];
      for (let i = 0; i < 3; i++) {
        const target = u[i] * speed,
          old = this.velocity[i];
        out[i] =
          target * dt +
          ((old - target) * (1 - decay)) / k +
          (this.nudge[i] * (1 - decay)) / k;
        this.velocity[i] = target + (old - target) * decay;
        this.nudge[i] *= decay;
      }
      return out;
    }
  }
  root.Navigation = Object.freeze({ SmoothFlight });
})(globalThis);
