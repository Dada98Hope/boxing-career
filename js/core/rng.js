/* Seeded random numbers. Same seed + same fighters + same rules = same fight. */
(function (root) {
  const BX = (root.BX = root.BX || {});

  class RNG {
    constructor(seed) {
      this.s = (typeof seed === 'string' ? RNG.hash(seed) : seed) >>> 0;
    }
    static hash(str) {
      let h = 2166136261;
      for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
      return h >>> 0;
    }
    next() {
      let t = (this.s = (this.s + 0x6d2b79f5) >>> 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    range(a, b) { return a + (b - a) * this.next(); }
    int(a, b) { return Math.floor(this.range(a, b + 1)); }
    chance(p) { return this.next() < p; }
    pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
    gauss(mean = 0, sd = 1) {
      const u = 1 - this.next(), v = this.next();
      return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }
    /* entries: [[value, weight], ...] */
    weighted(entries) {
      let sum = 0;
      for (const e of entries) sum += e[1];
      let r = this.next() * sum;
      for (const e of entries) if ((r -= e[1]) <= 0) return e[0];
      return entries[entries.length - 1][0];
    }
  }

  BX.RNG = RNG;
  BX.clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  BX.lerp = (a, b, t) => a + (b - a) * t;
  BX.logistic = (x) => 1 / (1 + Math.exp(-x));
})(globalThis);
