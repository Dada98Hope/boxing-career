/* The body painter. Draws the solid shapes from skeleton.js with WebGL, so that an arm can be under
   a chin and over a shoulder at once, from straight above or from a tilted camera.
     const s = BX.Solid.get();            // null when the browser has no WebGL 2
     s.draw(shapes, { x, y, a, scale, tilt }, w, h) -> canvas to lay over the mat (shadows included)
   Shapes are ray-traced egg and tapered-limb forms, then lit in a second pass. */
(function (root) {
  const BX = (root.BX = root.BX || {});
  const N = 24, FAR = 40, SHADOW = 1536;

  const VS = `#version 300 es
  layout(location=0) in vec2 q; layout(location=1) in vec4 A; layout(location=2) in vec4 B; layout(location=3) in vec4 F; layout(location=4) in vec4 C; layout(location=5) in vec4 D; layout(location=6) in vec4 E;
  uniform mat3 V; uniform vec3 O; uniform vec2 K;
  flat out vec4 a, b, f; flat out vec4 col, col2, ext; out vec2 pos;
  void main() {
    a = vec4(V * (A.xyz - O), A.w); float egg = E.y; vec2 lo, hi;
    if (egg > .5) { b = vec4(V * B.xyz, B.w); f = vec4(V * F.xyz, F.w); vec3 w = cross(b.xyz, f.xyz); vec2 r = sqrt(a.w*a.w*b.xy*b.xy + b.w*b.w*f.xy*f.xy + f.w*f.w*w.xy*w.xy) + .01; lo = a.xy - r; hi = a.xy + r; }
    else { b = vec4(V * (B.xyz - O), B.w); f = vec4(0); lo = min(a.xy - a.w, b.xy - b.w) - .01; hi = max(a.xy + a.w, b.xy + b.w) + .01; }
    col = C; col2 = D; ext = E; pos = mix(lo, hi, q); gl_Position = vec4(pos.x * K.x, -pos.y * K.y, 0, 1);
  }`;
  const FS = `#version 300 es
  precision highp float;
  flat in vec4 a, b, f; flat in vec4 col, col2, ext; in vec2 pos; uniform sampler2D faces; uniform float bare;
  layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
  float hash(vec3 p) { return fract(sin(dot(floor(p), vec3(12.99, 78.23, 37.72))) * 43758.55); }
  float line(float d, float w) { return 1. - smoothstep(0., w, abs(d)); }
  void main() {
    vec3 n; float z; float t = 0., r0 = 1.; vec3 L = vec3(0), U = vec3(0);
    if (ext.y > .5) {
      vec3 X = b.xyz, Y = f.xyz, W = cross(X, Y), r = vec3(a.w, b.w, f.w), d = vec3(pos - a.xy, 0.);
      vec3 p = vec3(dot(d, X), dot(d, Y), dot(d, W)) / r, v = vec3(X.z, Y.z, W.z) / r;
      float A = dot(v, v), B = dot(p, v), C = dot(p, p) - 1., h = B * B - A * C; if (h < 0.) discard;
      float s = (-B + sqrt(h)) / A; U = p + v * s; L = U * r; r0 = r.x; z = a.z + s; vec3 g = U / r; n = normalize(X * g.x + Y * g.y + W * g.z);
      if (col.w == 3. && col2.w < 1.5) {                   // hair stops at the hairline, a beard under the cheekbones
        if (col2.w < -1.) { if (L.z > .1 || (L.z > .02 && L.x > .12) || L.x < -.06) discard; }
        else if (U.x > .16 + col2.w * -.3 + max(0., U.z) * 1.05 || (U.z < -.1 && U.x > -.12) || U.z < -.62) discard;
      }
      if (col.w == 1. && col2.w < 1.5) t = U.z > col2.w ? 1. : 0.;
    } else {
      vec3 ro = vec3(pos, 30.), ba = b.xyz - a.xyz, oa = ro - a.xyz, ob = ro - b.xyz; float rr = a.w - b.w, m0 = dot(ba, ba), m1 = dot(ba, oa), m2 = -ba.z, m3 = -oa.z, m5 = dot(oa, oa), m6 = -ob.z, m7 = dot(ob, ob), d2 = m0 - rr * rr;
      float k2 = d2 - m2 * m2, k1 = d2 * m3 - m1 * m2 + m2 * rr * a.w, k0 = d2 * m5 - m1 * m1 + m1 * rr * a.w * 2. - m0 * a.w * a.w, h = k1 * k1 - k0 * k2, s = 1e9;
      if (h >= 0. && abs(k2) > 1e-6) { float s1 = (-sqrt(h) - k1) / k2, y = m1 - a.w * rr + s1 * m2; if (y > 0. && y < d2) { s = s1; n = normalize(d2 * (oa + vec3(0, 0, -s)) - ba * y); t = y / d2; } }
      if (s > 1e8) {
        float h1 = m3 * m3 - m5 + a.w * a.w, h2 = m6 * m6 - m7 + b.w * b.w;
        if (h1 > 0.) { s = -m3 - sqrt(h1); n = (oa + vec3(0, 0, -s)) / a.w; t = 0.; }
        if (h2 > 0.) { float s2 = -m6 - sqrt(h2); if (s2 < s) { s = s2; n = (ob + vec3(0, 0, -s)) / b.w; t = 1.; } }
        if (s > 1e8) discard;
      }
      z = 30. - s; t = t > col2.w ? 1. : 0.;
    }
    gl_FragDepth = .5 - z / ${(FAR * 2).toFixed(1)};
    vec3 c = mix(col.rgb, col2.rgb, t); float wet = .25, m = col.w;
    if (m == 2.) wet = .8; else if (m == 1.) wet = .06; else if (m == 3.) { wet = .2; c *= .72 + .5 * hash(vec3(atan(L.y, L.z) * 26., L.x * 9., 1.)); }
    if (m == 5.) {                                         // a man's front and back
      float front = smoothstep(.1, .35, U.x), rear = smoothstep(.1, .35, -U.x), zz = L.z, k = 0.;
      float waist = step(r0, .36);
      k += front * line(L.y, .03) * step(zz, .3) * .2; k += rear * line(L.y, .035) * .3;
      for (int i = 0; i < 3; i++) k += waist * front * line(zz - (.32 - float(i) * .17), .022) * smoothstep(.24, .12, abs(L.y)) * .12;
      k += waist * front * line(abs(L.y) - .24, .03) * .1; c *= 1. - k * bare;
      c = mix(c, vec3(.62, .13, .17), front * ext.w * .7 * smoothstep(.5, .1, abs(abs(L.y) - .28)) * smoothstep(.35, 0., abs(zz + .1)));
    }
    if (m == 4.) {                                         // his own face, bruises and all
      vec2 uv = vec2((100. - L.y / .0042) / 200., (113. - (L.z + ext.w - .06) / .0042) / 250.); float k = smoothstep(.2, .55, U.x) * smoothstep(1., .92, uv.y) * step(.0, uv.y);
      float cell = ext.z; vec2 at = vec2((mod(cell, 4.) + clamp(uv.x, .01, .99)) / 4., (floor(cell / 4.) + clamp(uv.y, .01, .99)) / 2.); vec4 tx = texture(faces, at); c = mix(c, tx.rgb, k * tx.a);
    }
    o0 = vec4(c, (ext.x + 1.) / 255.); o1 = vec4(n.xy * .5 + .5, wet, 1.);
  }`;
  const QUAD = `#version 300 es
  layout(location=0) in vec2 q; out vec2 uv; void main() { uv = q; gl_Position = vec4(q * 2. - 1., 0, 1); }`;
  const LIT = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o;
  uniform sampler2D t0, t1, td, ts; uniform vec2 px, half2; uniform mat3 Vi, S; uniform vec3 O, So, sun; uniform vec2 Sk; uniform float ppf;
  const vec2 P[12] = vec2[12](vec2(-.33,-.41), vec2(-.84,-.07), vec2(-.7,.46), vec2(-.2,.62), vec2(.96,-.19), vec2(.47,-.48), vec2(.52,.77), vec2(.19,-.89), vec2(.51,.06), vec2(.9,.41), vec2(-.32,-.93), vec2(-.05,.12));
  float depth(vec2 u) { return (.5 - texture(td, u).r) * ${(FAR * 2).toFixed(1)}; }
  float shade(vec3 w, float r, float bias, float turn) {
    vec3 s = S * (w - So); float k = 0.; mat2 R = mat2(cos(turn), sin(turn), -sin(turn), cos(turn));
    for (int i = 0; i < 12; i++) { vec2 u = (s.xy + R * P[i] * r) * Sk; float d = (.5 - texture(ts, vec2(u.x, -u.y) * .5 + .5).r) * ${(FAR * 2).toFixed(1)}; k += smoothstep(bias, bias + .1, d - s.z); }
    return k / 12.;
  }
  void main() {
    vec4 A = texture(t0, uv); float id = floor(A.a * 255. + .5), z = depth(uv), rnd = fract(sin(dot(floor(uv / px), vec2(12.9898, 78.233))) * 43758.5) * 6.28;
    vec2 sc = vec2(uv.x * 2. - 1., 1. - uv.y * 2.) * half2;
    if (id < .5) {                                         // bare canvas: only the shadows fall here
      vec3 w = O + Vi * vec3(sc, 0.), n = Vi * vec3(0, 0, 1.); w += n * (-w.z / n.z);
      float k = shade(w, .16, .05, rnd) * .5, soft = 0.; vec3 up = vec3(0);
      for (int i = 0; i < 12; i++) { vec2 u = (S * (w + vec3(P[i] * .75, 0.) - So)).xy * Sk; float d = (.5 - texture(ts, vec2(u.x, -u.y) * .5 + .5).r) * ${(FAR * 2).toFixed(1)}; soft += step(.05, d - (S * (w + vec3(P[i] * .75, 0.) - So)).z); }
      o = vec4(vec3(.02, .025, .045), 1.) * min(.72, k + soft / 12. * .22); return;
    }
    vec3 T = texture(t1, uv).xyz; vec2 nn = vec2(0); float ws = 0., ao = 0., edge = 0.;
    for (int i = 0; i < 12; i++) {                         // melt neighbouring shapes of one body into each other
      vec2 u = uv + vec2(P[i].x, P[i].y) * .085 * ppf * px; float g = floor(texture(t0, u).a * 255. + .5), dz = abs(depth(u) - z), k = g == id && dz < .1 ? 1. : 0.; nn += (texture(t1, u).xy * 2. - 1.) * k; ws += k;
      vec2 v = uv + P[i] * .34 * ppf * px; float gg = texture(t0, v).a, dd = depth(v) - z; ao += gg > 0. ? smoothstep(.04, .3, dd) * (1. - smoothstep(.7, 1.6, dd)) : 0.;
    }
    vec2 n2 = (nn + (T.xy * 2. - 1.) * 2.) / (ws + 2.); vec3 n = normalize(vec3(n2, sqrt(max(.02, 1. - dot(n2, n2)))));
    for (int i = 0; i < 4; i++) { vec2 e = (i < 2 ? vec2(1, 0) : vec2(0, 1)) * (i % 2 == 0 ? 1. : -1.) * max(1., .02 * ppf) * px; float g = floor(texture(t0, uv + e).a * 255. + .5), dz = depth(uv + e) - z; if (g < .5 || dz > .22) edge = max(edge, 1.); else if (g != id && dz > .02) edge = max(edge, .55); }
    vec3 W = O + Vi * vec3(sc, z), wn = Vi * n; float d = max(0., dot(wn, sun)), sh = shade(W + wn * .05, .07, .09, rnd);
    float sky = .5 + .5 * wn.z, light = .34 + .24 * sky + d * .5 * (1. - sh * .85); light *= 1. - ao / 12. * .85;
    vec3 c = A.rgb; vec3 lit = c * mix(vec3(.62, .56, .68), vec3(1.07, 1.02, .95), clamp(light, 0., 1.)) * light * 1.1;
    vec3 v = Vi * vec3(0, 0, 1), h = normalize(sun + v); lit += T.z * pow(max(0., dot(wn, h)), T.z > .6 ? 46. : 18.) * (1. - sh) * vec3(.5, .48, .44);
    lit += c * pow(1. - n.z, 3.) * .14; lit = mix(lit, c * vec3(.16, .12, .14), edge * .72);
    o = vec4(lit, 1.);
  }`;

  function build() {
    if (typeof root.WebGL2RenderingContext === 'undefined') return null;
    const cv = document.createElement('canvas'), g = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true });
    if (!g || !g.createProgram || !g.getParameter) return null;
    const prog = (v, f) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); g.attachShader(p, x); } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); const u = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name; u[n] = g.getUniformLocation(p, n); } return { p, u }; };
    const tex = (w, h, inner, fmt, type, filter) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, inner, w, h, 0, fmt, type, null); for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, filter); for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); return t; };
    const target = (w, h) => { const t = { w, h, c: tex(w, h, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, g.NEAREST), n: tex(w, h, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, g.NEAREST), d: tex(w, h, g.DEPTH_COMPONENT24, g.DEPTH_COMPONENT, g.UNSIGNED_INT, g.NEAREST), fb: g.createFramebuffer() }; g.bindFramebuffer(g.FRAMEBUFFER, t.fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t.c, 0); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT1, g.TEXTURE_2D, t.n, 0); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, t.d, 0); g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]); return t; };
    const free = (t) => { g.deleteTexture(t.c); g.deleteTexture(t.n); g.deleteTexture(t.d); g.deleteFramebuffer(t.fb); };
    const body = prog(VS, FS), lit = prog(QUAD, LIT), corner = g.createBuffer(), data = g.createBuffer(), va = g.createVertexArray();
    g.bindVertexArray(va); g.bindBuffer(g.ARRAY_BUFFER, corner); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    g.bindBuffer(g.ARRAY_BUFFER, data); for (let i = 0; i < 6; i++) { g.enableVertexAttribArray(i + 1); g.vertexAttribPointer(i + 1, 4, g.FLOAT, false, N * 4, i * 16); g.vertexAttribDivisor(i + 1, 1); }
    const sheet = document.createElement('canvas'); sheet.width = 1024; sheet.height = 640; const sg = sheet.getContext('2d', { willReadFrequently: false }), faces = tex(1024, 640, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, g.LINEAR);
    const sm = target(SHADOW, SHADOW), sun = (() => { const v = [-0.42, -0.55, 1], l = Math.hypot(...v); return v.map((x) => x / l); })(), cells = [];
    let main = null, dirty = false, buf = new Float32Array(N * 700);

    /* right, down and toward-the-camera, as rows */
    const view = (a, tilt) => { const c = Math.cos(a), s = Math.sin(a), ct = Math.cos(tilt), st = Math.sin(tilt); return [[c, -s, 0], [s * ct, c * ct, -st], [s * st, c * st, ct]]; };
    const cols = (R) => new Float32Array([R[0][0], R[1][0], R[2][0], R[0][1], R[1][1], R[2][1], R[0][2], R[1][2], R[2][2]]), rows = (R) => new Float32Array(R.flat());
    const sunView = view(Math.atan2(sun[0], sun[1]), Math.acos(sun[2]));

    return {
      canvas: cv, view,
      /* Give a man a face. key changes when he should be painted again. */
      face(cell, key, f, opts) {
        if (cells[cell] === key) return;
        cells[cell] = key; const x = (cell % 4) * 256, y = Math.floor(cell / 4) * 320;
        sg.save(); sg.beginPath(); sg.rect(x, y, 256, 320); sg.clip(); sg.clearRect(x, y, 256, 320); BX.drawFace(sg, f, { ...opts, x, y, scale: 1.28 }); sg.restore(); dirty = true;
      },
      draw(shapes, cam, w, h) {
        if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        if (!main || main.w !== w || main.h !== h) { if (main) free(main); main = target(w, h); }
        const n = shapes.length; if (n * N > buf.length) buf = new Float32Array(n * N * 1.5);
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (let i = 0; i < n; i++) { const s = shapes[i]; buf.set(s, i * N); if (s[0] < x0) x0 = s[0]; if (s[0] > x1) x1 = s[0]; if (s[1] < y0) y0 = s[1]; if (s[1] > y1) y1 = s[1]; }
        g.bindVertexArray(va); g.bindBuffer(g.ARRAY_BUFFER, data); g.bufferData(g.ARRAY_BUFFER, buf.subarray(0, n * N), g.DYNAMIC_DRAW);
        if (dirty) { g.bindTexture(g.TEXTURE_2D, faces); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, sheet); dirty = false; }
        g.enable(g.DEPTH_TEST); g.depthFunc(g.LESS); g.disable(g.BLEND); g.useProgram(body.p); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, faces); g.uniform1i(body.u.faces, 0); g.uniform1f(body.u.bare, 1);
        const pass = (t, R, O, k) => { g.bindFramebuffer(g.FRAMEBUFFER, t.fb); g.viewport(0, 0, t.w, t.h); g.clearColor(0, 0, 0, 0); g.clearDepth(1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.uniformMatrix3fv(body.u.V, false, cols(R)); g.uniform3fv(body.u.O, O); g.uniform2fv(body.u.K, k); if (n) g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, n); };
        const SO = n ? [(x0 + x1) / 2, (y0 + y1) / 2, 1.5] : [0, 0, 0], reach = n ? Math.max(4, Math.hypot(x1 - x0, y1 - y0) / 2 + 3) : 4, sk = [1 / reach, 1 / reach];
        pass(sm, sunView, SO, sk);
        const R = view(cam.a, cam.tilt || 0), O = [cam.x, cam.y, cam.z || 0], hx = w / 2 / cam.scale, hy = h / 2 / cam.scale;
        pass(main, R, O, [1 / hx, 1 / hy]);
        g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, w, h); g.disable(g.DEPTH_TEST); g.useProgram(lit.p); const u = lit.u;
        [['t0', main.c], ['t1', main.n], ['td', main.d], ['ts', sm.d]].forEach(([k, t], i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t); g.uniform1i(u[k], i); });
        g.uniform2f(u.px, 1 / w, 1 / h); g.uniform2f(u.half2, hx, hy); g.uniformMatrix3fv(u.Vi, false, rows(R)); g.uniformMatrix3fv(u.S, false, cols(sunView)); g.uniform3fv(u.O, O); g.uniform3fv(u.So, SO); g.uniform3fv(u.sun, sun); g.uniform2fv(u.Sk, sk); g.uniform1f(u.ppf, cam.scale);
        g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.activeTexture(g.TEXTURE0);
        return cv;
      },
    };
  }
  let made;
  BX.Solid = { get() { if (made === undefined) { try { made = build(); } catch (e) { made = null; if (root.console) console.error('Solid painter unavailable:', e.message); } } return made; } };
})(globalThis);
