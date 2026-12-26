// Os caminhos no céu: do núcleo sai uma corrente de luz para cada projeto principal, cada uma para um lado.
// No fim de cada caminho há um corpo diferente: um buraco negro e um pulsar.
// Ficam presos no espaço, como a constelação. `nome` precisa ser igual ao data-nome do projeto no index.html.
// Curva em posição de tela na vista inicial (-1 a 1) e distância além do núcleo: 2 guias, passagem, 2 guias, chegada.
export const PARADAS = [
  { nome: 'Mente em Galáxia', corpo: 'buraco', info: 'O GPT-2 aberto por dentro',
    largo: [[0.06, 0.42, 1], [0.2, 0.74, 2.6], [0.34, 0.6, 4.2], [0.44, 0.5, 5.4], [0.5, 0.4, 6.8], [0.62, 0.52, 8.4]],
    emPe: [[0.2, -0.02, 0.8], [0.5, -0.04, 2], [0.68, 0.04, 3.2], [0.86, 0.12, 4.4], [0.88, 0.27, 5.8], [0.48, 0.34, 7.5]] },
  { nome: 'Pergunte ao Felipe', corpo: 'pulsar', info: 'Um chat sobre a minha carreira',
    // Fora da vista inicial: a pessoa gira o céu (ou segue o caminho) e encontra. Aqui os pontos são direita, altura e fundo.
    vira: 1.57, mundos: [[-1.6, 0.3, -0.2], [-3.4, 0.5, 0.4], [-5.2, 0.3, 1], [-7, 0.1, 1.6], [-9.4, -0.2, 2.4], [-9.6, -0.8, 0.4]],
    emPe: [[-0.25, 0.02, 0.8], [-0.62, 0.02, 2.4], [-0.78, 0.14, 4], [-0.94, 0.26, 5.6], [-0.9, 0.54, 7.6], [-0.42, 0.62, 10]] },
];
const SEG = 80, GAS = 1300, SOMBRA = 0.36, ARCOS = 12, CURVA = 36, RAIOS = 26;
const lim = (x, a, b) => Math.min(b, Math.max(a, x));
const TAU = Math.PI * 2;
const suave = (x) => { const k = lim(x, 0, 1); return k * k * (3 - 2 * k); };

export function criarCaminho({ calmo, cores, etiquetas, projetos, aoClicar }) {
  let foco = null, cresce = 0, forca = 0;
  const paradas = PARADAS.map((d, i) => {
    const p = projetos.find((q) => q.nome === d.nome), b = document.createElement('button'), forte = document.createElement('b'), info = document.createElement('small');
    b.type = 'button'; b.className = 'neb-etq neb-parada'; forte.textContent = d.nome; info.textContent = d.info; b.append(forte, info); etiquetas.append(b);
    const e = { ...d, p, fase: i * 0.45, aceso: 0, etq: b, vis: 0, brilho: 1, px: -999, py: -999, v: [9, 9, -1] };
    b.addEventListener('click', () => aoClicar(e));
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) foco = e; });
    b.addEventListener('blur', () => { if (foco === e) foco = null; });
    return e;
  });
  const dL = new Float32Array(8 * (SEG * 2 * PARADAS.length + ARCOS * CURVA * 2 + RAIOS * 24 + 200)), dP = new Float32Array(8 * 64);
  const novoLote = () => ({ d: new Float32Array(8 * (GAS + 700)), n: 0 }), fundo = novoLote(), frente = novoLote(), fioFundo = { d: new Float32Array(8 * 9000), n: 0 }, fioFrente = { d: new Float32Array(8 * 9000), n: 0 }, sombra = new Float32Array(8);
  // Gás do disco: raio, ângulo, altura, tamanho, brilho. Perto da borda é mais denso e quente.
  const gas = Array.from({ length: GAS }, () => { const k = Math.random() ** 1.7; return [0.56 + k * 0.95, Math.random() * TAU, (Math.random() - 0.5) * 0.03 * (1 + k), 0.6 + Math.random() * 0.8, (0.4 + Math.random() * 0.6) * (1 - k * 0.75)]; });
  // Filetes do disco e da luz dobrada: raio e brilho de cada um, com falhas para parecer gás.
  const FILETES = Array.from({ length: 40 }, (_, i) => { const k = (i + Math.random() * 0.8) / 40; return [0.54 + k * 0.9, (1 - k) ** 1.3 * (0.45 + Math.random() * 0.55), Math.random() * TAU, 1 + (Math.random() * 3 | 0)]; });
  const ARCO = Array.from({ length: 26 }, (_, i) => [(i + Math.random() * 0.7) / 26, 0.5 + Math.random() * 0.5, Math.random() * TAU]);
  const soma = (C, x, y, z) => [C[0] + x, C[1] + y, C[2] + z];
  const EIXO = 0.5; // inclinação do ímã do pulsar
  let disco = null; // eixos do disco do buraco negro no espaço

  // Ponto do caminho de uma parada: 0 é o núcleo, 1 é a chegada.
  const em = ({ pontos }, u) => {
    const i = u < 0.5 ? 0 : 1, k = lim(u, 0, 1) * 2 - i, q = 1 - k, [A, B, C, D] = [0, 1, 2, 3].map((j) => pontos[i * 3 + j]);
    return [0, 1, 2].map((c) => q * q * q * A[c] + 3 * q * q * k * B[c] + 3 * q * k * k * C[c] + k * k * k * D[c]);
  };

  return {
    paradas, em,
    get foco() { return foco; },
    refazer() { paradas.forEach((e) => { e.larg = 0; }); },
    // noEspaco(x, y, além) devolve o ponto do espaço que a vista inicial enxerga ali.
    ancorar(noEspaco, noMundo, largo) { 
      paradas.forEach((e) => { // o caminho não se move: calcula uma vez
        const solto = largo && e.mundos; e.volta = solto ? e.vira : 0;
        e.pontos = [[0, 0, 0], ...(solto ? e.mundos.map((g) => noMundo(...g)) : (largo ? e.largo : e.emPe).map((g) => noEspaco(...g)))]; e.mundo = e.pontos[6];
        e.linha = Array.from({ length: SEG + 1 }, (_, i) => em(e, i / SEG));
      });
      // Disco quase de perfil para quem chega, com uma leve queda para a direita.
      const o = noEspaco(0, 0, 0), menos = (A, B) => { const v = A.map((x, i) => x - B[i]), m = Math.hypot(...v); return v.map((x) => x / m); };
      const X = menos(noEspaco(1, 0, 0), o), Y = menos(noEspaco(0, 1, 0), o), Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
      const gx = -0.24, gy = 0.2, A = X.map((x, i) => x * Math.cos(gx) + Y[i] * Math.sin(gx)), U = Y.map((y, i) => y * Math.cos(gx) - X[i] * Math.sin(gx));
      disco = { A, B: Z.map((z, i) => z * Math.cos(gy) - U[i] * Math.sin(gy)), N: U.map((v, i) => v * Math.cos(gy) + Z[i] * Math.sin(gy)) };
    },

    achar(x, y, raio) {
      let m = null, melhor = raio;
      paradas.forEach((e) => {
        if (!e.fora && (e.v[2] < 0.2 || e.vis < 0.3 && e.brilho < 0.2)) return;
        const d = Math.hypot(e.px - x, e.py - y) - 24, c = e.caixa; if (d < melhor) { melhor = d; m = e; }
        if (c && x > c[0] - 4 && x < c[0] + c[2] + 4 && y > c[1] - 4 && y < c[1] + c[3] + 4) { melhor = -99; m = e; }
      });
      return m;
    },

    // q: motor, vp, projetar, W, H, dpr, t, dt, perto, destino, surge
    desenhar(q) {
      const { t, dt, dpr, W, H } = q; forca += (q.surge - forca) * (calmo ? 1 : Math.min(1, dt * 5)); const surge = forca, vivo = foco || q.perto || q.destino;
      cresce = calmo ? 1 : Math.min(1, cresce + (surge > 0.5 ? dt * 0.42 : 0));
      paradas.forEach((e) => { e.v = q.projetar(e.mundo); e.px = (e.v[0] + 1) * W / 2; e.py = (1 - e.v[1]) * H / 2; e.brilho += ((e === vivo ? 1.45 : vivo ? 0.75 : 1) - e.brilho) * Math.min(1, dt * 6); });

      const ate = suave(cresce), giro = calmo ? 0.6 : t; let n = 0, k = 0, temSombra = false;
      // Escreve direto no vetor: criar listas a cada grão pesava em computador simples.
      const vert = (p, u, cor, a) => { const i = n++ * 8; dL[i] = p[0]; dL[i + 1] = p[1]; dL[i + 2] = p[2]; dL[i + 3] = u; dL[i + 4] = cor[0]; dL[i + 5] = cor[1]; dL[i + 6] = cor[2]; dL[i + 7] = a; };
      const risco = (A, B, u0, u1, cor, a0, a1) => { vert(A, u0, cor, a0); vert(B, u1, cor, a1); };
      const pinta = (x, y, z, tam, cor, a) => { const i = k++ * 8; dP[i] = x; dP[i + 1] = y; dP[i + 2] = z; dP[i + 3] = tam * dpr; dP[i + 4] = cor[0]; dP[i + 5] = cor[1]; dP[i + 6] = cor[2]; dP[i + 7] = a; };
      const grao = (p, tam, cor, a) => pinta(p[0], p[1], p[2], tam, cor, a);

      // As correntes: linha contínua, com uma luz que corre do núcleo para o projeto.
      paradas.forEach((e) => {
        e.aceso += ((e === vivo ? 1 : 0) - e.aceso) * (calmo ? 1 : Math.min(1, dt * 3.5)); let ant = e.linha[0];
        for (let i = 1; i <= SEG; i++) {
          const u = i / SEG; if (u > ate) break; const p = e.linha[i], d = ((u - t * 0.16 - e.fase) % 1 + 1) % 1, onda = calmo ? 0 : Math.exp(-200 * Math.min(d, 1 - d) ** 2);
          const a = ((u < e.aceso ? 0.8 : 0.36) + onda * 0.6) * Math.min(1, u * 7) * surge;
          risco(ant, p, -1, -1, cores.areia, a, a); ant = p;
        }
        const u = (t * 0.16 + e.fase) % 1; if (calmo || u > ate) return;
        const p = em(e, u), w = q.projetar(p)[2]; if (w > 0.3) grao(p, lim(300 / w, 14, 44), cores.areia, 0.8 * Math.min(1, u * 7) * surge);
      });

      paradas.forEach((e) => {
        const w = e.v[2]; if (w < 0.3) return;
        const nasce = suave((ate - 0.88) * 8), f = e.brilho * nasce * surge, px = H * 1.19 / w; // px: quantos pixels tem uma unidade ali
        if (f < 0.01 || e.v[0] < -1.6 || e.v[0] > 1.6 || e.v[1] < -1.8 || e.v[1] > 1.8) return;
        const longe = px < 90; // de longe, menos detalhe: não dá para ver a diferença
        if (e.corpo === 'buraco') {
          const { A, B, N } = disco, [gx, gy, gz] = [q.giro.subarray(0, 3), q.giro.subarray(3, 6), q.giro.subarray(6, 9)], M = e.mundo, E = nasce, unid = px * dpr;
          const joga = (L, x, y, z, tam, cor, a) => { const i = L.n++ * 8, d = L.d; d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = tam; d[i + 4] = cor[0]; d[i + 5] = cor[1]; d[i + 6] = cor[2]; d[i + 7] = a; };
          fundo.n = frente.n = 0;
          for (let i = 0; i < GAS; i += longe ? 2 : 1) { // o disco: a metade de trás fica atrás da sombra
            const [ra, a, h, t0, luz] = gas[i], g = a + giro * 0.42 / ra ** 1.5, c = Math.cos(g) * ra * E, s = Math.sin(g) * ra * E;
            const x = A[0] * c + B[0] * s + N[0] * h, y = A[1] * c + B[1] * s + N[1] * h, z = A[2] * c + B[2] * s + N[2] * h, lado = x * gz[0] + y * gz[1] + z * gz[2];
            const vem = 1 - 0.72 * Math.cos(g); // o lado que vem na nossa direção brilha mais
            joga(lado < 0 ? fundo : frente, M[0] + x, M[1] + y, M[2] + z, Math.max(2.2 * dpr, unid * 0.036 * t0), ra < 0.74 ? cores.branco : ra < 1.05 ? cores.areia : cores.sol, luz * vem * f * (longe ? 0.5 : 0.62));
          }
          // Luz de trás dobrada pela gravidade: um arco por cima e outro, mais fraco, por baixo.
          fioFundo.n = fioFrente.n = 0;
          for (let j = 0; j < FILETES.length; j += longe ? 2 : 1) { // o gás em órbita, contínuo
            const [ra, luz, fase, voltas] = FILETES[j], C = longe ? 40 : 88, anda = giro * 0.42 / ra ** 1.5, cor = ra < 0.72 ? cores.branco : ra < 1 ? cores.areia : cores.sol; let ax, ay, az, aa;
            for (let i = 0; i <= C; i++) {
              const g = i / C * TAU, c = Math.cos(g) * ra * E, s = Math.sin(g) * ra * E, x = A[0] * c + B[0] * s, y = A[1] * c + B[1] * s, z = A[2] * c + B[2] * s;
              const al = luz * (1 - 0.72 * Math.cos(g)) * (0.62 + 0.38 * Math.sin((g - anda) * voltas + fase)) * f * (longe ? 0.5 : 0.62);
              if (i) { const L = x * gz[0] + y * gz[1] + z * gz[2] < 0 ? fioFundo : fioFrente; joga(L, M[0] + ax, M[1] + ay, M[2] + az, -1, cor, aa); joga(L, M[0] + x, M[1] + y, M[2] + z, -1, cor, al); }
              ax = x; ay = y; az = z; aa = al;
            }
          }
          for (let j = 0; j < ARCO.length; j += longe ? 2 : 1) { // a luz dobrada: larga em cima, estreita embaixo
            const [k, luz, fase] = ARCO[j], C = longe ? 44 : 96, cor = k < 0.35 ? cores.branco : k < 0.75 ? cores.areia : cores.sol; let ax, ay, aa;
            for (let i = 0; i <= C; i++) {
              const g = i / C * TAU, alto = 0.5 + 0.5 * Math.sin(g), ra = (SOMBRA + 0.05 + k * (0.07 + 0.21 * alto)) * E, x = Math.cos(g) * ra, y = Math.sin(g) * ra;
              const al = luz * (1 - k) ** 1.1 * (0.3 + 0.7 * alto) * (1 - 0.5 * Math.cos(g)) * (0.75 + 0.25 * Math.sin(g * 2 - giro * 0.5 + fase)) * f * (longe ? 0.55 : 0.6);
              if (i) { joga(fioFrente, M[0] + gx[0] * ax + gy[0] * ay, M[1] + gx[1] * ax + gy[1] * ay, M[2] + gx[2] * ax + gy[2] * ay, -1, cor, aa); joga(fioFrente, M[0] + gx[0] * x + gy[0] * y, M[1] + gx[1] * x + gy[1] * y, M[2] + gx[2] * x + gy[2] * y, -1, cor, al); }
              ax = x; ay = y; aa = al;
            }
          }
          // Anel de luz: a borda fina da sombra.
          const na = longe ? 90 : 220;
          for (let i = 0; i < na; i++) { const g = i / na * TAU, ra = (SOMBRA + 0.03) * E, c = Math.cos(g) * ra, s = Math.sin(g) * ra; joga(frente, M[0] + gx[0] * c + gy[0] * s, M[1] + gx[1] * c + gy[1] * s, M[2] + gx[2] * c + gy[2] * s, Math.max(1.8 * dpr, unid * 0.026), cores.branco, 0.6 * f); }
          joga(fundo, M[0], M[1], M[2], unid * 3, cores.sol, 0.16 * f); // calor em volta
          sombra.set([M[0], M[1], M[2], unid * SOMBRA * E * 2.75, 1, 1, 1, 7 * Math.min(1, f)]); temSombra = true;
        } else {
          const ci = Math.cos(EIXO), si = Math.sin(EIXO), c = Math.cos(giro * 0.5), s = Math.sin(giro * 0.5);
          const gira = (x, y, z) => { const x1 = x * ci + y * si, y1 = -x * si + y * ci; return soma(e.mundo, x1 * c - z * s, y1, x1 * s + z * c); };
          const campo = (az, L, th) => { const r = L * Math.sin(th) ** 2 * nasce, p = r * Math.sin(th); return gira(p * Math.cos(az), r * Math.cos(th), p * Math.sin(az)); };
          for (let j = 0; j < ARCOS; j++) { let A = null; const az = j / ARCOS * TAU, L = j % 2 ? 1.05 : 0.72;
            const C = longe ? 20 : CURVA; for (let i = 0; i <= C; i++) { const B = campo(az, L, 0.1 + (Math.PI - 0.2) * i / C); if (A) risco(A, B, calmo ? -1 : (i - 1) / C, calmo ? -1 : i / C, cores.lilas, 0.42 * f, 0.42 * f); A = B; } }
          // Feixes: um leque de linhas em cone, forte no núcleo e apagado na ponta.
          for (const lado of [1, -1]) for (let j = 0; j < RAIOS; j += longe ? 2 : 1) {
            const az = j * 2.4, ab = 0.15 * Math.sqrt(j / RAIOS); let A = gira(0, 0, 0);
            for (let i = 1; i <= 5; i++) { const d = i / 5 * 2.3 * nasce, B = gira(Math.cos(az) * ab * d, lado * d, Math.sin(az) * ab * d); risco(A, B, -1, -1, j % 3 ? cores.lilas : cores.branco, (1 - (i - 1) / 5) ** 1.6 * 0.5 * f, (1 - i / 5) ** 1.6 * 0.5 * f); A = B; }
          }
          grao(e.mundo, lim(px * 0.95, 30, 230), cores.lilas, f); grao(e.mundo, lim(px * 0.34, 14, 80), cores.branco, f * 1.3);
        }
      });
      q.motor.linhas(dL, n, q.vp, calmo ? 0 : t, 1);
      q.motor.pontos(dP, k, q.vp, true);
      if (temSombra) { // atrás, sombra e frente, nesta ordem
        const { gl } = q.motor;
        q.motor.pontos(fundo.d, fundo.n, q.vp, false); q.motor.linhas(fioFundo.d, fioFundo.n, q.vp, 0, 1);
        gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR); q.motor.pontos(sombra, 1, q.vp, false); gl.blendFunc(gl.ONE, gl.ONE); // apaga o que está atrás
        q.motor.linhas(fioFrente.d, fioFrente.n, q.vp, 0, 1); q.motor.pontos(frente.d, frente.n, q.vp, false);
      }
    },

    nomear(caixas, km, limites, some, projetar, direita) {
      const surge = forca, W = innerWidth, H = innerHeight;
      [...paradas].reverse().forEach((e) => {
        if (!e.larg) { e.larg = e.etq.offsetWidth; e.alt = e.etq.offsetHeight; }
        const w = e.larg, h = e.alt, H0 = innerHeight * 0.95, d = lim(H0 * (e.corpo === 'pulsar' ? 1 : 0.72) / Math.max(e.v[2], 1), 26, 70);
        const lugares = [[e.px - w / 2, e.py + d], [e.px + d + 4, e.py - h / 2], [e.px - w - d - 4, e.py - h / 2], [e.px - w / 2, e.py - d - h]];
        // Fora da tela: o nome espera na borda, na altura em que o caminho some.
        const fora = !some && (e.v[2] < 0.3 || Math.abs(e.v[0]) > 1.02), lado = e.mundo[0] * direita[0] + e.mundo[1] * direita[1] + e.mundo[2] * direita[2] < 0 ? 'esq' : 'dir';
        e.fora = fora; if (fora) {
          let y = H * 0.4, alto = H, baixo = 0; // alto e baixo: por onde a linha passa no trecho que o nome ocuparia
          for (const p of e.linha) { const v = projetar(p); if (v[2] < 0.3 || Math.abs(v[0]) > 1) break; y = (1 - v[1]) * H / 2; if (Math.abs(v[0]) > 1 - 2 * (w + 24) / W) { alto = Math.min(alto, y); baixo = Math.max(baixo, y); } }
          if (!baixo) alto = baixo = y;
          const x = lado === 'esq' ? limites[0] + 10 : limites[2] - w - 10;
          lugares.length = 0; for (const v of [alto - h - 10, baixo + 12, alto - h - 60, baixo + 62, alto - h - 110, baixo + 112]) lugares.push([x, lim(v, 110, H - 190)]);
        }
        e.etq.classList.toggle('borda-esq', fora && lado === 'esq'); e.etq.classList.toggle('borda-dir', fora && lado === 'dir');
        const pos = !some && (fora || e.v[2] > 0.3) && lugares.find(([x, y]) => x > limites[0] && x + w < limites[2] && y > limites[1] && y + h < limites[3]
          && !caixas.some((c) => x < c[0] + c[2] && x + w > c[0] && y < c[1] + c[3] && y + h > c[1]));
        if (pos) { e.pos = pos; caixas.push([...pos, w, h]); if (!fora) caixas.push([e.px - 26, e.py - 26, 52, 52]); e.caixa = [...pos, w, h]; } else e.caixa = null;
        e.vis += ((pos ? 1 : 0) - e.vis) * Math.min(1, km * 2.4);
        const o = e.vis * surge * suave((suave(cresce) - 0.88) * 8), [x, y] = e.pos || [e.px, e.py];
        e.etq.style.opacity = o < 0.02 ? 0 : o.toFixed(2); e.etq.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
        e.etq.classList.toggle('acesa', e === foco || e.brilho > 1.2);
      });
    },
  };
}
