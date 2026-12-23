/* Camaleão 3D da página inicial. WebGL2 puro, sem biblioteca.
   A malha (camaleao3d.json) são as facetas da logo transformadas em poliedros: de frente, o desenho é o da logo.
   As peças são ligadas por molas. Arrastar o camaleão dobra, arrastar o fundo gira, um toque muda a cor, dois toques desmontam.
   Se o navegador não tiver WebGL2, a versão em SVG continua no lugar. */
(() => {
  const caixa = document.querySelector('[data-camaleao]'); if (!caixa) return;
  // só no computador: precisa de mouse e de tela larga. No celular e no tablet fica o desenho 2D, e nada disto é baixado
  if (!matchMedia('(hover:hover) and (pointer:fine) and (min-width:1024px)').matches) return;
  const palco = caixa.closest('[data-palco3d]'), svg = caixa.querySelector('svg'), mando = caixa.querySelector('.mando');
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;

  const comeca = M => {
    const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true }); if (!gl) return;
    cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', caixa.dataset.rotulo);

    // ---------- quatérnios e vetores ----------
    const qm = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
    const qe = (x, y, z, t) => { const s = Math.sin(t / 2); return [x * s, y * s, z * s, Math.cos(t / 2)] }, qn = a => { const l = 1 / Math.hypot(...a); return a.map(v => v * l) }, qi = a => [-a[0], -a[1], -a[2], a[3]];
    const qv = (a, v) => { const [X, Y, Z, W] = a, tx = 2 * (Y * v[2] - Z * v[1]), ty = 2 * (Z * v[0] - X * v[2]), tz = 2 * (X * v[1] - Y * v[0]); return [v[0] + W * tx + Y * tz - Z * ty, v[1] + W * ty + Z * tx - X * tz, v[2] + W * tz + X * ty - Y * tx] };
    const qs = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1; return qn(a.map((v, i) => lerp(v, b[i] * s, t))) };

    // ---------- peças ----------
    const P = M.pec, n = P.length, N = n + 6, V = k => new Float32Array(n * k);
    const r0 = V(3), p = V(3), v = V(3), q = V(4), w = V(3), alvo = V(3), dir = V(3), F = V(3), ka = V(1), cabeca = V(1), fase = V(1), raio = V(1), cauda = new Uint8Array(n);
    P.forEach((k, i) => {
      const [x, y, z] = k.o, L = Math.hypot(x, y - .6, z * 2.2) || 1; k.o.forEach((e, j) => r0[i * 3 + j] = p[i * 3 + j] = e); q[i * 4 + 3] = 1;
      dir[i * 3] = x / L; dir[i * 3 + 1] = (y - .6) / L; dir[i * 3 + 2] = z * 2.6 / L + Math.sign(z) * .35; fase[i] = i * 2.399 % 6.283; raio[i] = Math.max(...k.v.map(e => Math.hypot(...e)));
      ka[i] = k.s ? 14 : lerp(42, 2.3, clamp((k.g - .9) / 3.2, 0, 1)); cauda[i] = y < -2.2 && !k.s ? 1 : 0; cabeca[i] = k.s ? 0 : clamp((y - 2.6) / 1.1, 0, 1); if (cabeca[i]) ka[i] = Math.max(ka[i], 16 * cabeca[i]);
    });
    const lig = M.lig, viz = P.map(() => []); lig.forEach(([a, b]) => { viz[a].push(b); viz[b].push(a) });

    // vértices: posição na peça, normal da face e número da peça. A posição de cada peça vai numa textura.
    const vt = []; const face = (a, b, c, d, e = .985) => { const u = b.map((x, i) => x - a[i]), t = c.map((x, i) => x - a[i]), m = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]], l = Math.hypot(...m) || 1; for (const x of [a, b, c]) vt.push(x[0] * e, x[1] * e, x[2] * e, m[0] / l, m[1] / l, m[2] / l, d) };
    P.forEach((k, i) => { for (let t = 0; t < k.f.length; t += 3) face(k.v[k.f[t]], k.v[k.f[t + 1]], k.v[k.f[t + 2]], i) });
    // olhos: três icosaedros subdivididos de cada lado (torre, íris e pupila)
    const f = (1 + 5 ** .5) / 2, ico = [[-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f], [0, -1, -f], [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1]].map(e => { const l = Math.hypot(...e); return e.map(x => x / l) });
    const esfera = (r, z, d) => '0b5 051 017 07a 0ab 159 5b4 ba2 a76 718 394 342 326 368 389 495 24b 62a 867 981'.split(' ').forEach(t => { const [a, b, c] = [...t].map(x => ico[parseInt(x, 16)]), me = (x, y) => { const s = x.map((e, i) => e + y[i]), l = Math.hypot(...s); return s.map(e => e / l) }, x = me(a, b), y = me(b, c), k = me(c, a), g = e => [e[0] * r, e[1] * r, e[2] * r + z]; for (const T of [[a, x, k], [b, y, x], [c, k, y], [x, y, k]]) face(...T.map(g), d, 1) });
    const olhos = [1, -1].map((s, j) => { [[.215, 0], [.135, .125], [.082, .205]].forEach(([r, z], k) => esfera(r, z, n + j * 3 + k)); let b = 0, m = 1e9; P.forEach((k, i) => { if (k.s || Math.sign(k.o[2]) !== s) return; const d = Math.hypot(k.o[0] - 2.54, k.o[1] - 4.12); if (d < m) { m = d; b = i } }); return { s, b, d: [2.54 - P[b].o[0], 4.12 - P[b].o[1], s * .56 - P[b].o[2]], q: [0, 0, 0, 1] } });

    // ---------- cores ----------
    const lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4, C = h => [1, 3, 5].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255));
    const TEMA = [M.cor, ['#20722A', '#20722A', '#14532A', '#D3C846', '#A9C94A', '#2DA379', '#8DB53C', '#58B96A', '#14532A', '#2DA379', '#C9E08A', '#3C8F3A'], ['#A3262A', '#B8322D', '#7E1D2B', '#E24040', '#D3C846', '#D68029', '#F09A3E', '#E2653A', '#7E1D2B', '#D68029', '#F3E38A', '#C2452E'], ['#064F60', '#0B6B80', '#064F60', '#58E6C3', '#BFEFE6', '#2C77B7', '#7FD6DA', '#279AA0', '#2C3C97', '#3FB9B1', '#58E6C3', '#3068C3']].map(t => t.map(C));
    let tema = 0; const agora = P.map(k => [...TEMA[0][k.c]]), de = P.map((k, i) => [...agora[i]]), ini = V(1).fill(-9), muda = new Uint8Array(n);
    const pinta = (t, o) => { tema = t; mando.querySelectorAll('[data-tema]').forEach((b, i) => b.setAttribute('aria-pressed', i === t)); for (let i = 0; i < n; i++) { de[i] = [...agora[i]]; ini[i] = tp + Math.hypot(p[i * 3] - o[0], p[i * 3 + 1] - o[1], p[i * 3 + 2] - o[2]) * .13; muda[i] = 1 } };

    // ---------- física: molas que respeitam a rotação de cada peça ----------
    let tp = 0, sep = 0, sepA = 0, cola = 1, solta = -9, pega = null; const dt = 1 / 120, K = 760, olhar = [0, 0, 8], olh = [0, 0, 8], u1 = [0, 0, 0], u2 = [0, 0, 0], m9 = new Float64Array(9);
    const rot = (i, x, y, z, o) => { const a = i * 4, X = q[a], Y = q[a + 1], Z = q[a + 2], W = q[a + 3], tx = 2 * (Y * z - Z * y), ty = 2 * (Z * x - X * z), tz = 2 * (X * y - Y * x); o[0] = x + W * tx + Y * tz - Z * ty; o[1] = y + W * ty + Z * tx - X * tz; o[2] = z + W * tz + X * ty - Y * tx };
    const mat = (x, y, z, w) => { m9[0] = 1 - 2 * (y * y + z * z); m9[1] = 2 * (x * y - z * w); m9[2] = 2 * (x * z + y * w); m9[3] = 2 * (x * y + z * w); m9[4] = 1 - 2 * (x * x + z * z); m9[5] = 2 * (y * z - x * w); m9[6] = 2 * (x * z - y * w); m9[7] = 2 * (y * z + x * w); m9[8] = 1 - 2 * (x * x + y * y); return m9 };
    const passo = () => {
      tp += dt; const ds = tp - solta; cola = ds < .75 ? 0 : clamp((ds - .75) / 1.5, 0, 1); const g = cola * cola, kk = K * g; sepA += (sep - sepA) * .06;
      const giro = clamp(olh[0] * .035, -.3, .3), incl = clamp((olh[1] - 3) * .02, -.16, .16), resp = Math.sin(tp * 1.9) * .022;
      for (let i = 0; i < n; i++) {
        const a = i * 3, h = cabeca[i], s = P[i].s; let x = r0[a], y = r0[a + 1], z = r0[a + 2];
        if (h) { const X = x - 1.7, Y = y - 2.7, c = Math.cos(giro * h), e = Math.sin(giro * h); x = 1.7 + X * c + z * e; z = -X * e + z * c; y = 2.7 + Y + incl * h * X * .5 }
        if (cauda[i]) { const e = clamp((-2.2 - r0[a + 1]) / 3, 0, 1); z += Math.sin(tp * 1.25 - e * 1.6) * .26 * e; x += Math.sin(tp * .8) * .07 * e } else if (!s) z *= 1 + resp;
        if (s) { x += Math.sin(tp * .7 + fase[i]) * .045; y += Math.cos(tp * .6 + fase[i] * 1.7) * .055 }
        const e = sepA * (1 + .35 * Math.sin(fase[i])); x += dir[a] * e; y += dir[a + 1] * e; z += dir[a + 2] * e; alvo[a] = x; alvo[a + 1] = y; alvo[a + 2] = z; const k = (ka[i] + sepA * 26) * g + (1 - cola) * (ds < .75 ? 0 : 30 * cola + 2) + (s ? 6 * g : 0);
        F[a] = (x - p[a]) * k; F[a + 1] = (y - p[a + 1]) * k - (ds < .75 ? 7 : 0); F[a + 2] = (z - p[a + 2]) * k;
      }
      if (kk > 0) for (let l = 0; l < lig.length; l++) {
        const i = lig[l][0], j = lig[l][1], a = i * 3, b = j * 3, x = alvo[b] - alvo[a], y = alvo[b + 1] - alvo[a + 1], z = alvo[b + 2] - alvo[a + 2]; rot(i, x, y, z, u1); rot(j, x, y, z, u2);
        for (let c = 0; c < 3; c++) { const e = (p[b + c] - p[a + c] - (u1[c] + u2[c]) * .5) * kk; F[a + c] += e; F[b + c] -= e }
      }
      if (pega) for (const [i, k, ...o] of pega.l) for (let c = 0; c < 3; c++) F[i * 3 + c] += clamp((pega.t[c] + o[c] - p[i * 3 + c]) * k, -420, 420);
      const am = Math.exp(-(ds < .75 ? .9 : lerp(5, 3.4, cola)) * dt);
      for (let i = 0; i < n; i++) { const a = i * 3; for (let c = 0; c < 3; c++) { v[a + c] = (v[a + c] + F[a + c] * dt) * am; p[a + c] += v[a + c] * dt } gira(i) }
    };
    const gira = i => {
      const a = i * 3, b = i * 4; let X = q[b], Y = q[b + 1], Z = q[b + 2], W = q[b + 3]; const wl = Math.hypot(w[a], w[a + 1], w[a + 2]);
      if (wl > .01) { const h = wl * dt * .5, s = Math.sin(h) / wl, c = Math.cos(h), x = w[a] * s, y = w[a + 1] * s, z = w[a + 2] * s;[X, Y, Z, W] = [c * X + x * W + y * Z - z * Y, c * Y + y * W + z * X - x * Z, c * Z + z * W + x * Y - y * X, c * W - x * X - y * Y - z * Z]; const f = 1 - cola * .12; w[a] *= f; w[a + 1] *= f; w[a + 2] *= f }
      if (cola > .02) {
        const L = viz[i];
        if (L.length > 1 && !P[i].s) { // rotação que melhor explica a posição dos vizinhos (Müller et al., 2016)
          const r = mat(X, Y, Z, W); let ax = 0, ay = 0, az = 0, d = 1e-6;
          for (const j of L) { const c = j * 3, rx = alvo[c] - alvo[a], ry = alvo[c + 1] - alvo[a + 1], rz = alvo[c + 2] - alvo[a + 2], px = p[c] - p[a], py = p[c + 1] - p[a + 1], pz = p[c + 2] - p[a + 2], qx = r[0] * rx + r[1] * ry + r[2] * rz, qy = r[3] * rx + r[4] * ry + r[5] * rz, qz = r[6] * rx + r[7] * ry + r[8] * rz; ax += qy * pz - qz * py; ay += qz * px - qx * pz; az += qx * py - qy * px; d += Math.abs(qx * px + qy * py + qz * pz) }
          const kf = .55 * cola / (d + .05), tx = ax * kf, ty = ay * kf, tz = az * kf; let mx = 0, my = 0, mz = 0, mw = 0; for (const j of L) { const c = j * 4, s = q[c] * X + q[c + 1] * Y + q[c + 2] * Z + q[c + 3] * W < 0 ? -1 : 1; mx += q[c] * s; my += q[c + 1] * s; mz += q[c + 2] * s; mw += q[c + 3] * s }
          const t = .1 * cola, l = 1 / (Math.hypot(mx, my, mz, mw) || 1); X = lerp(X, mx * l, t); Y = lerp(Y, my * l, t); Z = lerp(Z, mz * l, t); W = lerp(W, mw * l, t); const o = (cola < 1 ? .03 : .002) * cola * (ka[i] > 8 ? 3 : 1); X *= 1 - o; Y *= 1 - o; Z *= 1 - o; W = lerp(W, W < 0 ? -1 : 1, o);
          [X, Y, Z, W] = [X + .5 * (tx * W + ty * Z - tz * Y), Y + .5 * (ty * W + tz * X - tx * Z), Z + .5 * (tz * W + tx * Y - ty * X), W - .5 * (tx * X + ty * Y + tz * Z)];
        } else { const s = W < 0 ? -1 : 1, o = .03 * cola, g = P[i].s ? Math.sin(tp * .5 + fase[i]) * .22 : 0; X = lerp(X, g * .6 * s, o); Y = lerp(Y, g * s, o); Z = lerp(Z, 0, o); W = lerp(W, s, o) }
      }
      const l = 1 / (Math.hypot(X, Y, Z, W) || 1); q[b] = X * l; q[b + 1] = Y * l; q[b + 2] = Z * l; q[b + 3] = W * l;
    };
    const estoura = o => { solta = tp; for (let i = 0; i < n; i++) { const a = i * 3, x = p[a] - o[0], y = p[a + 1] - o[1], z = p[a + 2] - o[2] + (P[i].o[2] >= 0 ? .25 : -.25), d = Math.hypot(x, y, z) + .3, s = (2.4 + 3.4 / (d + .5)) / d; v[a] += x * s; v[a + 1] += y * s + 2; v[a + 2] += z * s * 1.35; for (let c = 0; c < 3; c++) w[a + c] = (Math.random() - .5) * 14 } };

    // ---------- desenho ----------
    const prog = (a, b) => { const g = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]]) { const h = gl.createShader(t); gl.shaderSource(h, '#version 300 es\nprecision highp float;precision highp sampler2DShadow;precision highp sampler2D;' + s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(g, h) } gl.bindAttribLocation(g, 0, 'a'); gl.bindAttribLocation(g, 1, 'b'); gl.bindAttribLocation(g, 2, 'k'); gl.linkProgram(g); const u = {}; for (let i = 0; i < gl.getProgramParameter(g, gl.ACTIVE_UNIFORMS); i++) { const e = gl.getActiveUniform(g, i).name; u[e] = gl.getUniformLocation(g, e) } return { g, u } };
    const VS = 'layout(location=0)in vec3 a;layout(location=1)in vec3 b;layout(location=2)in float k;uniform sampler2D T;uniform vec4 G;vec3 r(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}vec3 mundo(out vec3 no){int i=int(k);vec4 p=texelFetch(T,ivec2(i,0),0),q=texelFetch(T,ivec2(i,1),0);vec3 x=a;x.y*=p.w;no=r(G,r(q,b));return r(G,r(q,x)+p.xyz);}';
    // sol fixo no espaço da câmera; S leva do mundo para o mapa de sombra
    const SO = [-.358, .597, .717], ux = [.895, 0, .447], uy = [.267, .802, -.534], sm = `mat3 S=mat3(${[0, 1, 2].map(i => [ux[i], uy[i], SO[i]].join(',')).join(',')});`;
    const p1 = prog(VS + sm + 'void main(){vec3 n;vec3 x=S*mundo(n);gl_Position=vec4(x.xy/9.5,-x.z/11.,1.);}', 'void main(){}');
    const p2 = prog(VS + sm + 'uniform vec4 C;uniform float D;uniform vec2 E;out vec3 n,x,s;out vec4 c;void main(){x=mundo(n);vec3 e=S*(x+n*.05);s=vec3(e.xy/9.5,-e.z/11.)*.5+.5;c=texelFetch(T,ivec2(int(k),2),0);float z=D-x.z;gl_Position=vec4((x.x-C.z)*C.x+E.x*z,(x.y-C.w)*C.y+E.y*z,z*1.02-2.,z);}',
      'in vec3 n,x,s;in vec4 c;uniform sampler2DShadow H;uniform float D;out vec4 o;void main(){vec3 N=normalize(n),V=normalize(vec3(0,0,D)-x),L=vec3(-.358,.597,.717),B=vec3(.645,.242,-.725);float h=0.;for(int i=0;i<4;i++)h+=texture(H,s+vec3(vec2(i&1,i>>1)-.5,-1.2)/1024.);h*=.25;float l=max(dot(N,L),0.)*h,b=max(dot(N,B),0.);vec3 d=mix(vec3(.042,.175,.235),vec3(.82,.92,.94),N.y*.5+.5)*.70+vec3(1.,.93,.78)*.86*l+vec3(.16,.75,.79)*.5*b;float e=pow(max(dot(N,normalize(L+V)),0.),mix(18.,90.,c.a))*h*mix(.10,.9,c.a);vec3 k=c.rgb*d+e+pow(1.-max(dot(N,V),0.),4.)*.05*vec3(.5,.9,1.);o=vec4(mix(k*12.92,1.055*pow(max(k,0.),vec3(1./2.4))-.055,step(.0031308,k)),1.);}');
    const arr = new Float32Array(vt), qtd = arr.length / 7, va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);[[0, 3, 0], [1, 3, 12], [2, 1, 24]].forEach(([i, t, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, t, gl.FLOAT, false, 28, o) });
    const dado = new Float32Array(N * 12), tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 3, 0, gl.RGBA, gl.FLOAT, dado); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    const LS = 1024, so = gl.createTexture(), fb = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, so); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, LS, LS); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, so, 0); gl.enable(gl.DEPTH_TEST);
    [[.025, .045, .31, .1], [.65, .58, .06, .5], [.001, .008, .012, 1]].forEach((c, i) => [0, 3].forEach(j => dado.set(c, (N * 2 + n + j + i) * 4))); P.forEach((k, i) => dado.set([...agora[i], 0], (N * 2 + i) * 4));

    const CX = .121, CY = -.105, ALT = 9.62, fv = Math.tan(13 * Math.PI / 180); let Wc = 1, Hc = 1, D0 = 30, un0 = 40, ex = 0, ey = 0, pr = Math.min(2, devicePixelRatio || 1), giroQ = [0, 0, 0, 1];
    const mede = () => { const r = cv.getBoundingClientRect(); if (!r.width) return; Wc = r.width; Hc = r.height; const v = svg.getBoundingClientRect(); un0 = v.height / ALT; ex = v.left + v.width / 2 - r.left - Wc / 2; ey = v.top + v.height / 2 - r.top - Hc / 2; D0 = Hc / (un0 * 2 * fv); cv.width = Math.round(Wc * pr); cv.height = Math.round(Hc * pr) };
    const recuo = () => 1 + sepA * .21, desenha = () => {
      for (let i = 0; i < n; i++) { const a = i * 4, b = (N + i) * 4; for (let c = 0; c < 3; c++) dado[a + c] = p[i * 3 + c]; dado[a + 3] = 1; for (let c = 0; c < 4; c++) dado[b + c] = q[a + c]; if (muda[i]) { const t = clamp((tp - ini[i]) / .4, 0, 1), k = Math.sin(t * Math.PI) * .07, z = TEMA[tema][P[i].c]; for (let c = 0; c < 3; c++) dado[(N * 2 + i) * 4 + c] = agora[i][c] = lerp(de[i][c], z[c], t) + k; if (t === 1) muda[i] = 0 } }
      olhos.forEach((e, j) => { rot(e.b, ...e.d, u1); const o = [0, 1, 2].map(c => p[e.b * 3 + c] + u1[c]); let d = olh.map((x, c) => x - o[c]); d[2] = e.s * Math.max(Math.abs(d[2]) * .6, d[2] * e.s, 2.2); const l = Math.hypot(...d); d = d.map(x => x / l); e.q = qs(e.q, qn(d[2] < -.9999 ? [1, 0, 0, 0] : [-d[1], d[0], 0, 1 + d[2]]), .14); const pisca = !calmo && (tp % 4.6 < .13 || tp % 7.3 < .1) ? .12 : 1; for (let k = 0; k < 3; k++) { const i = n + j * 3 + k; dado.set([...o, pisca], i * 4); dado.set(e.q, (N + i) * 4) } });
      gl.bindVertexArray(va); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, 3, gl.RGBA, gl.FLOAT, dado);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, LS, LS); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(p1.g); gl.uniform1i(p1.u.T, 0); gl.uniform4fv(p1.u.G, giroQ); gl.drawArrays(gl.TRIANGLES, 0, qtd);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(p2.g); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, so); gl.uniform1i(p2.u.T, 0); gl.uniform1i(p2.u.H, 1); gl.uniform1f(p2.u.D, D0 * recuo()); gl.uniform4fv(p2.u.G, giroQ); gl.uniform4f(p2.u.C, Hc / Wc / fv, 1 / fv, CX, CY); gl.uniform2f(p2.u.E, 2 * ex / Wc, -2 * ey / Hc); gl.drawArrays(gl.TRIANGLES, 0, qtd);
    };

    // ---------- dedo e mouse ----------
    const raioDe = e => { const r = cv.getBoundingClientRect(), un = un0 / recuo(), D = D0 * recuo(), x = (e.clientX - r.left - Wc / 2 - ex) / un, y = -(e.clientY - r.top - Hc / 2 - ey) / un, i = qi(giroQ); return { o: qv(i, [CX, CY, D]), d: qv(i, [x, y, -D]) } }; // ponto = o + d*t; t=1 cai no plano do centro
    const acha = ({ o, d }) => {
      let m = 9, id = -1; const dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2];
      for (let i = 0; i < n; i++) {
        const a = i * 3, x = p[a] - o[0], y = p[a + 1] - o[1], z = p[a + 2] - o[2], t = (x * d[0] + y * d[1] + z * d[2]) / dd; if ((x - d[0] * t) ** 2 + (y - d[1] * t) ** 2 + (z - d[2] * t) ** 2 > raio[i] ** 2) continue;
        const Q = qi([q[i * 4], q[i * 4 + 1], q[i * 4 + 2], q[i * 4 + 3]]), O = qv(Q, [-x, -y, -z]), E = qv(Q, d), k = P[i];
        for (let j = 0; j < k.f.length; j += 3) { const A = k.v[k.f[j]], B = k.v[k.f[j + 1]], G = k.v[k.f[j + 2]], e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [G[0] - A[0], G[1] - A[1], G[2] - A[2]], h = [E[1] * e2[2] - E[2] * e2[1], E[2] * e2[0] - E[0] * e2[2], E[0] * e2[1] - E[1] * e2[0]], de = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2]; if (Math.abs(de) < 1e-9) continue; const s = [O[0] - A[0], O[1] - A[1], O[2] - A[2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / de; if (u < 0 || u > 1) continue; const c = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]], w = (E[0] * c[0] + E[1] * c[1] + E[2] * c[2]) / de; if (w < 0 || u + w > 1) continue; const T = (e2[0] * c[0] + e2[1] * c[1] + e2[2] * c[2]) / de; if (T > 0 && T < m) { m = T; id = i } }
      }
      return id < 0 ? null : { id, t: m, x: o.map((e, c) => e + d[c] * m) };
    };
    let dedo = null, toque = null, ult = 0, mexeu = false, ocioso = 0, voltar = false, vx = 0, vy = 0, rampa = 0;
    const vira = (dx, dy) => { const s = 5.4 / (un0 * ALT * 1.2); giroQ = qn(qm(qe(1, 0, 0, dy * s), qm(qe(0, 1, 0, dx * s), giroQ))) }, mira = e => { const r = raioDe(e); for (let c = 0; c < 3; c++) olhar[c] = r.o[c] + r.d[c] * .5 };
    cv.addEventListener('pointerdown', e => {
      if (dedo) return; cv.setPointerCapture(e.pointerId); const r = raioDe(e), h = acha(r); dedo = { id: e.pointerId, x: e.clientX, y: e.clientY }; vx = vy = 0; ocioso = 0; voltar = false; toque = { x: e.clientX, y: e.clientY, t: performance.now(), h };
      if (h) { const l = []; for (let i = 0; i < n; i++) { const o = [0, 1, 2].map(c => p[i * 3 + c] - h.x[c]), k = P[h.id].s ? (i === h.id ? 420 : 0) : P[i].s ? 0 : 520 * Math.exp(-(o[0] ** 2 + o[1] ** 2 + o[2] ** 2) / .42); if (k > 12) l.push([i, k, ...o]) } pega = { t: [...h.x], o: h.x, T: h.t, l } } cv.style.cursor = 'grabbing';
    });
    cv.addEventListener('pointermove', e => {
      if (!dedo || e.pointerId !== dedo.id) { if (!dedo && e.pointerType === 'mouse') cv.style.cursor = acha(raioDe(e)) ? 'pointer' : 'grab'; return }
      const dx = e.clientX - dedo.x, dy = e.clientY - dedo.y; dedo.x = e.clientX; dedo.y = e.clientY; ocioso = 0; if (toque && Math.hypot(e.clientX - toque.x, e.clientY - toque.y) > 9) { toque = null; mexeu = true; caixa.classList.add('mexeu') }
      if (pega) { const r = raioDe(e), d = r.o.map((x, c) => x + r.d[c] * pega.T - pega.o[c]), L = Math.hypot(...d), k = L > 3.4 ? 3.4 / L : 1; pega.t = d.map((x, c) => pega.o[c] + x * k) } else { vira(dx, dy); vx = lerp(vx, dx, .5); vy = lerp(vy, dy, .5) }
    });
    const fim = e => {
      if (!dedo || e.pointerId !== dedo.id) return; dedo = pega = null; cv.style.cursor = '';
      if (toque?.h && e.type === 'pointerup' && performance.now() - toque.t < 350) { const t = performance.now(), o = toque.h.x; mexeu = true; caixa.classList.add('mexeu'); if (t - ult < 330) { estoura(o); ult = 0 } else { ult = t; pinta((tema + 1) % TEMA.length, o); const z = qv(qi(giroQ), [0, 0, -1]); for (let i = 0; i < n; i++) { const a = i * 3, s = 5.5 * Math.exp(-((p[a] - o[0]) ** 2 + (p[a + 1] - o[1]) ** 2 + (p[a + 2] - o[2]) ** 2) / .8); for (let c = 0; c < 3; c++) v[a + c] += z[c] * s } } liga() } toque = null;
    };
    cv.addEventListener('pointerup', fim); cv.addEventListener('pointercancel', fim); if (!calmo) addEventListener('pointermove', e => { if (vis && e.pointerType === 'mouse') { mira(e); ocioso = Math.min(ocioso, 3) } }, { passive: true });

    // ---------- laço: só roda com o camaleão na tela ----------
    let vis = false, id = 0, ant = 0, ac = 0, lento = 0;
    const quadro = t => {
      id = 0; if (!vis || document.hidden || !cv.isConnected) return; const d = Math.min(.05, (t - ant) / 1e3 || 0); ant = t; ac += d; let k = 0; while (ac >= dt && k++ < 6) { passo(); ac -= dt } if (ac > dt) ac = 0; ocioso += d; for (let c = 0; c < 3; c++) olh[c] += (olhar[c] - olh[c]) * .09;
      if (!dedo) { if (ocioso > 4.5 && (mexeu || rampa === 0)) voltar = true; if (voltar) { giroQ = qs(giroQ, [0, 0, 0, 1], 1 - Math.exp(-d * 2.2)); if (Math.abs(giroQ[3]) > .99999) { voltar = false; mexeu = false; rampa = 0 } } else if (mexeu) { vira(vx, vy); const f = Math.exp(-d * 2.6); vx *= f; vy *= f } else if (!calmo) { rampa += d; const g = clamp(rampa / 4, 0, 1), s = g * g * (3 - 2 * g); giroQ = qm(qe(1, 0, 0, Math.sin(rampa * .35) * .07 * s), qe(0, 1, 0, -Math.sin(rampa * .45) * .5 * s)); if (ocioso > 5) { olhar[0] = Math.sin(tp * .6) * 6; olhar[1] = 3 + Math.sin(tp * .43) * 4; olhar[2] = 8 } } }
      desenha(); if (d > .03) lento++; else lento = Math.max(0, lento - 1); if (lento > 45 && pr > 1) { lento = 0; pr = Math.max(1, pr * .72); mede() } if (!calmo || dedo || mexeu || tp - solta < 5 || muda.some(x => x) || Math.abs(sep - sepA) > .01) id = requestAnimationFrame(quadro);
    };
    const liga = () => { if (!id && vis && !document.hidden) { ant = performance.now(); id = requestAnimationFrame(quadro) } };
    if (calmo) cv.addEventListener('pointerdown', () => liga());
    palco.prepend(cv); mede(); const prova = gl.createQuery(); gl.beginQuery(gl.ANY_SAMPLES_PASSED, prova); desenha(); gl.endQuery(gl.ANY_SAMPLES_PASSED); new ResizeObserver(() => { mede(); desenha(); liga() }).observe(palco); new IntersectionObserver(e => { vis = e[0].isIntersecting; liga() }).observe(cv); document.addEventListener('visibilitychange', liga);
    const volta2d = () => { cv.remove(); caixa.classList.remove('vivo') }; cv.addEventListener('webglcontextlost', volta2d);
    // o desenho 2D só sai de cena depois que a placa de vídeo confirma que o 3D foi desenhado
    let vezes = 0; const confere = () => { if (gl.getQueryParameter(prova, gl.QUERY_RESULT_AVAILABLE)) { if (gl.getQueryParameter(prova, gl.QUERY_RESULT)) { cv.classList.add('pronto'); caixa.classList.add('vivo') } else volta2d() } else if (++vezes < 180) requestAnimationFrame(confere); else volta2d() }; requestAnimationFrame(confere);
    mando.querySelectorAll('[data-tema]').forEach((b, i) => b.onclick = () => { pinta(i, [2.5, 4.5, 0]); liga() }); const espalha = mando.querySelector('[data-espalha]'); espalha.oninput = () => { sep = espalha.value / 100 * 2; espalha.style.setProperty('--p', espalha.value + '%'); ocioso = 0; liga() };
    caixa.teste = { p, r0, v, get g() { return giroQ }, set g(x) { giroQ = x; mexeu = true; ocioso = 0 }, passo, desenha, estoura, acha, raioDe, TEMA, pinta };
  };
  // espera a página terminar de abrir para não atrasar o conteúdo
  const baixa = () => fetch(caixa.dataset.camaleao).then(r => r.json()).then(comeca).catch(e => console.warn('Camaleão 3D indisponível:', e)), quando = () => setTimeout(baixa, calmo ? 0 : 1300);
  if (document.readyState === 'complete') quando(); else addEventListener('load', quando);
})();
