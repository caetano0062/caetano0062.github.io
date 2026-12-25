import { ORBITAS, PERFIL, lerPlanetas, lerFicha } from './nebulosa-dados.js';
import { criarMotor } from './nebulosa-gl.js';
import { OBJETIVOS, AREAS, criarConstelacao } from './constelacao.js';
import { criarLista } from './lista.js';

const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAN = 0.42, TAU = Math.PI * 2;
const COR = { areia: [0.92, 0.86, 0.66], lilas: [0.72, 0.70, 1], sol: [1, 0.62, 0.14], branco: [0.95, 0.94, 1] };
const lim = (x, a, b) => Math.min(b, Math.max(a, x));
const sorte = (a, b) => a + Math.random() * (b - a);
const sino = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 2;
const no = (tag, classe, texto) => {
  const e = document.createElement(tag); if (classe) e.className = classe; if (texto !== undefined) e.textContent = texto; return e;
};

/* ---------- SQL ---------- */
const PALAVRAS = /('(?:[^']|'')*')|\b(select|from|where|order by|group by|and|like|ilike|desc|asc|limit|true)\b/gi;
function pintarSQL(alvo, texto) {
  alvo.textContent = ''; let i = 0;
  for (const m of texto.matchAll(PALAVRAS)) {
    alvo.append(texto.slice(i, m.index), no('span', m[1] ? 'sql-t' : 'sql-k', m[0])); i = m.index + m[0].length;
  }
  alvo.append(texto.slice(i));
}
const linhas = (n) => `(${n} ${n === 1 ? 'row' : 'rows'})`;
const sqlDe = (p) => `select * from ${p.orbita}\nwhere nome = '${p.nome}';`;

// Digita um comando no estilo do psql: felipe=# na primeira linha, felipe-# nas outras.
function digitar(caixa, sql, resposta) {
  clearInterval(caixa._d); caixa.textContent = '';
  const partes = sql.split('\n').map((l, i) => {
    const d = no('div', 'sql-linha'), c = no('span', 'sql-c');
    d.append(no('span', 'sql-p', i ? 'felipe-# ' : 'felipe=# '), c); d.hidden = i > 0; caixa.append(d);
    return { d, c, l };
  });
  const r = no('div', 'sql-r', `→ ${resposta} `); r.append(no('i', 'cursor')); r.hidden = true; caixa.append(r);
  let k = 0; const total = sql.length;
  const passo = () => {
    k = calmo ? total : k + 2; let resto = k;
    partes.forEach((p, i) => { if (resto > 0 || !i) { p.d.hidden = false; pintarSQL(p.c, p.l.slice(0, Math.max(0, resto))); } resto -= p.l.length + 1; });
    if (k >= total) { clearInterval(caixa._d); r.hidden = false; }
  };
  passo(); if (k < total) caixa._d = setInterval(passo, 22);
}

/* ---------- Captura da página, para ela se desfazer em grãos ---------- */
function capturar(n) {
  const W = innerWidth, H = innerHeight, k = Math.min(1, 700 / W), c = document.createElement('canvas');
  c.width = Math.round(W * k); c.height = Math.round(H * k);
  const x = c.getContext('2d', { willReadFrequently: true }); x.scale(k, k);
  const visivel = (r) => r.bottom > 0 && r.top < H && r.width > 0;
  document.querySelectorAll('.pagina img').forEach((i) => {
    const r = i.getBoundingClientRect(); if (!visivel(r) || !i.complete || !i.naturalWidth) return;
    try { x.drawImage(i, r.left, r.top, r.width, r.height); } catch { /* imagem que o navegador não desenha */ }
  });
  x.fillStyle = '#c9d6e2';
  const anda = document.createTreeWalker(document.querySelector('.pagina'), NodeFilter.SHOW_TEXT), faixa = document.createRange();
  while (anda.nextNode()) {
    const t = anda.currentNode; if (!t.data.trim() || !t.parentElement.checkVisibility()) continue;
    faixa.selectNodeContents(t); const cs = getComputedStyle(t.parentElement);
    x.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; x.textBaseline = 'middle';
    const r = faixa.getClientRects(); if (r.length === 1 && visivel(r[0])) x.fillText(t.data.trim(), r[0].left, r[0].top + r[0].height / 2);
    else for (const q of r) if (visivel(q)) { x.globalAlpha = 0.35; x.fillRect(q.left, q.top + q.height * 0.35, q.width, q.height * 0.3); x.globalAlpha = 1; }
  }
  const ini = new Float32Array(n * 2), cor = new Float32Array(n * 3), claros = [];
  try {
    const d = x.getImageData(0, 0, c.width, c.height).data;
    for (let i = 0; i < d.length; i += 4) {
      const l = (d[i] + d[i + 1] + d[i + 2]) * d[i + 3] / 765;
      if (l > 34 && Math.random() < l / 200) claros.push(i);
    }
    for (let i = 0; i < n; i++) {
      if (claros.length > 400) {
        const j = claros[(Math.random() * claros.length) | 0], q = j / 4;
        ini[i * 2] = ((q % c.width) + Math.random()) / c.width * 2 - 1;
        ini[i * 2 + 1] = 1 - (((q / c.width) | 0) + Math.random()) / c.height * 2;
        cor.set([d[j] / 255, d[j + 1] / 255, d[j + 2] / 255], i * 3);
      }
    }
  } catch { claros.length = 0; }
  if (claros.length <= 400) espalhar(n, ini, cor);
  return { ini, cor };
}
function espalhar(n, ini = new Float32Array(n * 2), cor = new Float32Array(n * 3)) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, r = sorte(1.2, 2.4);
    ini[i * 2] = Math.cos(a) * r; ini[i * 2 + 1] = Math.sin(a) * r; cor.set(COR.lilas, i * 3);
  }
  return { ini, cor };
}

/* ---------- Grãos dos anéis ---------- */
function gerarGraos(n) {
  const g = { n, orb: new Float32Array(n * 4), cor: new Float32Array(n * 3), tam: new Float32Array(n * 2), raios: [] };
  // peso, raio, largura, altura, tamanho, lilás?
  const aneis = [[0.23, 2.28, 0.17, 0.05, 0.0105], [0.22, 3.05, 0.24, 0.07, 0.0115], [0.13, 3.86, 0.18, 0.08, 0.012],
    [0.15, 4.95, 0.5, 0.13, 0.0125], [0.06, 1.65, 0.35, 0.05, 0.008], [0.05, 0.95, 0.3, 0.04, 0.007]];
  for (let i = 0; i < n; i++) {
    let s = Math.random(), r, a = Math.random() * TAU, y, tam, cor = COR.areia, vel;
    const anel = aneis.find((q) => (s -= q[0]) < 0);
    if (anel) {
      r = anel[1] + sino() * anel[2] * 1.6; y = sino() * anel[3] * 1.6; tam = anel[4] * sorte(0.55, 1.5) * (Math.random() < 0.05 ? 2 : 1);
      if (Math.random() < 0.25) cor = COR.branco;
      vel = 0.085 / Math.pow(r, 0.9);
      if (g.raios.length < 1500 && Math.random() < 0.2) g.raios.push([r, a, y, vel]);
    } else if (s < 0.035) { // pontos lilás, maiores
      r = [1.68, 3.28, 4.42][(Math.random() * 3) | 0] + sino() * 0.14; y = sino() * 0.09; tam = sorte(0.026, 0.05); cor = COR.lilas; vel = 0.085 / Math.pow(r, 0.9);
    } else if (s < 0.07) { // poeira solta
      r = Math.sqrt(Math.random()) * 6; y = sino() * 1.6; tam = sorte(0.005, 0.012); cor = COR.lilas; vel = 0.02;
    } else { // céu
      const u = sorte(-1, 1), R = sorte(16, 30); r = Math.sqrt(1 - u * u) * R; y = u * R; tam = sorte(0.02, 0.07); cor = Math.random() < 0.3 ? COR.areia : COR.branco; vel = 0;
    }
    const b = sorte(0.45, 1);
    g.orb.set([r, a, y, vel], i * 4); g.cor.set([cor[0] * b, cor[1] * b, cor[2] * b], i * 3); g.tam.set([tam, Math.random()], i * 2);
  }
  return g;
}

export function criarNebulosa({ trocarTema, alternarMusica }) {
  const raiz = no('section', 'neb'); raiz.setAttribute('aria-label', 'Galáxia do perfil');
  raiz.innerHTML = `
<canvas class="neb-tela"></canvas>
<div class="neb-orbitas" aria-hidden="true"></div>
<div class="neb-planetas"></div>
<div class="neb-topo">
  <button type="button" data-lista>Ver em lista</button>
  <button type="button" data-musica aria-pressed="false">Música</button>
  <button type="button" data-passeio aria-pressed="false">Passeio</button>
  <button type="button" data-tema-botao>Trocar tema</button>
</div>
<div class="neb-base">
  <form class="neb-terminal">
    <div class="neb-saida"></div>
    <label><span class="sql-p">felipe=#</span><input type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-label="Comando SQL" placeholder="select * from projetos;"></label>
  </form>
  <nav class="neb-nav" aria-label="Seções"></nav>
</div>
<aside class="neb-painel" tabindex="-1" aria-label="Detalhes" hidden>
  <div class="neb-painel-topo"><div class="neb-consulta"></div><button type="button" data-fechar aria-label="Fechar">✕</button></div>
  <div class="neb-corpo"></div>
  <div class="neb-guia" hidden><i></i><span></span><button type="button" data-pular>Próximo</button><button type="button" data-parar>Parar passeio</button></div>
</aside>`;
  document.body.append(raiz);
  const $ = (s) => raiz.querySelector(s);
  const tela = $('.neb-tela'), painel = $('.neb-painel'), corpo = $('.neb-corpo'), consulta = $('.neb-consulta'),
    saida = $('.neb-saida'), entrada = $('.neb-terminal input'), bPasseio = $('[data-passeio]'), guia = $('.neb-guia');

  const motor = criarMotor(tela);
  if (!motor) { raiz.remove(); return null; }

  const planetas = lerPlanetas();
  const globo = { nome: 'Felipe Caetano', globo: true, ligados: new Set(planetas), pos: [0, 0, 0], sol: true };
  const cheio = Math.min(innerWidth, innerHeight) > 600;
  const N = cheio ? 30000 : 12000;
  const graos = gerarGraos(N);
  Object.assign(graos, (({ ini, cor }) => ({ ini, iniCor: cor }))(espalhar(N)));
  motor.graos(graos);

  /* ---------- Etiquetas ---------- */
  const criarEtiqueta = (p, titulo, info) => {
    const b = no('button', 'neb-etq' + (p.sol ? ' sol' : '')); b.type = 'button';
    b.append(no('b', '', titulo)); if (info) b.append(no('small', '', info));
    b.addEventListener('click', () => abrir(p));
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) foco = p; });
    b.addEventListener('blur', () => { if (foco === p) foco = null; });
    $('.neb-planetas').append(b); p.etq = b; p.vis = 0;
  };
  criarEtiqueta(globo, globo.nome, PERFIL.resumo);
  globo.etq.classList.add('neb-nome');
  planetas.forEach((p) => criarEtiqueta(p, p.nome, p.orbita === 'experiencias' ? p.titulo : p.info));
  const bCeu = no('button', '', 'Objetivos'); bCeu.type = 'button'; bCeu.append(no('small', '', OBJETIVOS.length)); bCeu.addEventListener('click', () => (noCeu && painel.hidden ? voltarCeu() : verCeu()));
  const ceu = criarConstelacao({ calmo, cores: COR, etiquetas: $('.neb-planetas'), aoClicar: (e) => abrirObjetivo(e) });
  ORBITAS.forEach((o) => {
    if (o.id === 'contato') $('.neb-nav').append(bCeu);
    o.etq = no('span', '', o.id); $('.neb-orbitas').append(o.etq);
    const b = no('button', '', o.nome); b.type = 'button'; b.append(no('small', '', o.itens.length));
    b.addEventListener('click', () => verOrbita(o)); $('.neb-nav').append(b); o.botao = b;
  });

  /* ---------- Estado ---------- */
  let W = 1, H = 1, dpr = 1, asp = 1, base = 8, inclBase = 0.5, fracao = 1, lento = 0, quadros = 0;
  let t = 0, giroT = 0, ritmo = 1, rodando = false, ultimo = 0, quadro = 0;
  let intro = 0, introAlvo = 0, introFim = null, introDur = 1;
  let foco = null, perto = null, aberto = null, ativo = null, ativoRaios = [], cresce = 0, orbita = null;
  let passeio = null, idle = 0;
  let noCeu = false, objetivo = null, estrelaPerto = null; // constelação aberta, objetivo no painel, estrela sob o mouse
  const cam = { yaw: 0.5, inc: 0.5, dist: 9, x: 0, y: 0, z: 0, dx: 0, dy: 0 }, alvo = { ...cam };
  const mouse = { x: -9, y: -9, nx: 0, ny: 0, forca: 0, on: false, sx: 0, sy: 0 };
  const ondas = new Float32Array(16).fill(-99); let nOnda = 0;
  const nova = { x: 0, y: 0, l: 0, prox: 6 };
  let cometas = [], proxCometa = 2.5;
  const faiscas = [];
  const vp = new Float32Array(16), id4 = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const giro = new Float32Array(9), olho = new Float32Array(3);
  const dFixas = new Float32Array(8 * 9000), dAtivas = new Float32Array(8 * 9000), dPontos = new Float32Array(8 * 64), dFaiscas = new Float32Array(8 * 1600);

  const largo = () => W > 860;
  // Lugar da constelação no espaço: atrás da galáxia, no ponto que a vista inicial enxerga no alto.
  const YAW = 0.5, INC_CEU = 0.16; let yawCeu = YAW;
  const maisPerto = (a) => a + Math.round((cam.yaw - a) / TAU) * TAU; // mesma direção, sem dar a volta inteira
  function prenderCeu() {
    const cp = Math.cos(inclBase), sp = Math.sin(inclBase), cy = Math.cos(YAW), sy = Math.sin(YAW), fundo = base + 15;
    const b = [cp * sy, sp, cp * cy], r = [cy, 0, -sy], u = [b[1] * r[2] - b[2] * r[1], b[2] * r[0] - b[0] * r[2], b[0] * r[1] - b[1] * r[0]];
    const tam = largo() ? lim(H * 0.115, 76, 104) : 58, nx = largo() ? -0.4 : 1 - 2 * (tam + 16) / W, ny = largo() ? 0.71 : 1 - 2 * (68 + tam * 0.62) / H;
    const C = [0, 1, 2].map((i) => b[i] * base + (r[i] * nx * TAN * asp + u[i] * ny * TAN - b[i]) * fundo);
    ceu.ancorar({ C, r, u, S: tam * fundo * 2 * TAN / H, fundo }); yawCeu = Math.atan2(-C[0], -C[2]);
  }
  function medir() {
    W = innerWidth; H = innerHeight; asp = W / H;
    dpr = Math.min(devicePixelRatio || 1, cheio ? 1.75 : 2) * (fracao < 1 ? 0.75 : 1);
    motor.tamanho(Math.round(W * dpr), Math.round(H * dpr));
    base = lim(5.1 / (TAN * asp), 7.4, 13.5); inclBase = asp < 0.8 ? 0.95 : 0.46;
    prenderCeu();
  }
  const centralizar = () => { alvo.x = alvo.y = alvo.z = 0; alvo.dist = base; alvo.inc = inclBase; alvo.dx = 0; alvo.dy = 0; orbita = null; noCeu = false; ceu.tornarFocavel(false); marcarNav(); };
  const marcarNav = () => { ORBITAS.forEach((o) => o.botao.setAttribute('aria-pressed', o === orbita)); bCeu.setAttribute('aria-pressed', noCeu); };

  /* ---------- Ações ---------- */
  const falar = (sql, resp) => digitar(saida, sql, resp);

  /* ---------- Constelação dos objetivos ---------- */
  // A câmera "olha para cima": a galáxia desce para o horizonte e o céu fica livre.
  function olharCeu() {
    orbita = null; noCeu = true; ceu.tornarFocavel(true); marcarNav();
    alvo.x = alvo.y = alvo.z = 0; alvo.dist = base * 1.12; alvo.inc = INC_CEU; alvo.yaw = maisPerto(yawCeu); alvo.dx = 0; alvo.dy = largo() ? -0.74 : -0.9;
  }
  function verCeu() {
    parar(); fechar(); olharCeu(); foco = null; falar('select nome, areas from objetivos;', linhas(OBJETIVOS.length));
  }
  function voltarCeu() { centralizar(); alvo.yaw = maisPerto(YAW); falar('select * from galaxia;', linhas(planetas.length)); }
  const deixarCeu = () => { if (noCeu) { noCeu = false; objetivo = null; if (painel.hidden) centralizar(); } };
  const sqlObjetivo = (o) => `select * from objetivos\nwhere nome = '${o.nome}';`;

  // e pode ser um objetivo ou uma área; a área abre o objetivo dela, já destacada.
  function abrirObjetivo(e, noPasseio) {
    const o = ceu.dono(e), i = ceu.grandes.indexOf(o), n = ceu.grandes.length;
    if (!noPasseio) parar(); aberto = null; perto = null; foco = null; objetivo = o; corpo.textContent = '';
    digitar(consulta, sqlObjetivo(o), linhas(1));
    corpo.append(no('h2', '', o.titulo), no('p', 'neb-info', `${o.info} · objetivo de carreira`), no('h3', '', 'Áreas ligadas'));
    const ul = no('ul', 'neb-areas');
    o.areas.forEach((nome) => { const li = no('li', nome === e.nome ? 'escolhida' : ''); li.append(no('b', '', nome), no('span', '', AREAS[nome].texto)); ul.append(li); });
    corpo.append(ul);
    const tem = o.tem.map((nome) => planetas.find((p) => p.nome === nome)).filter(Boolean);
    if (tem.length) { corpo.append(no('h3', '', 'O que já tenho nessa direção')); const d = no('div', 'neb-links'); tem.forEach((p) => d.append(chip(p))); corpo.append(d); }
    const nav = no('div', 'neb-vizinhos');
    [['← ', ceu.grandes[(i + n - 1) % n]], ['', ceu.grandes[(i + 1) % n], ' →']].forEach(([a, q, b = '']) => {
      const bt = no('button', '', a + q.nome + b); bt.type = 'button'; bt.onclick = () => abrirObjetivo(q); nav.append(bt);
    });
    corpo.append(nav); mostrarPainel(null); olharCeu(); if (largo()) alvo.dx = -0.36;
    if (e.n && ceu.abertura > 0.5) lancarOnda(e.n[0], e.n[1], true);
  }

  function abrir(p, noPasseio) {
    noCeu = false; objetivo = null; ceu.tornarFocavel(false);
    if (!noPasseio) parar(); aberto = p; perto = null; foco = null; orbita = null; marcarNav();
    corpo.textContent = '';
    if (p.globo) {
      digitar(consulta, "select * from perfil\nwhere usuario = 'caetano0062' \\gx", linhas(1));
      const topo = no('div', 'neb-perfil'), foto = no('img', 'foto'); foto.src = PERFIL.foto; foto.alt = `Foto de ${PERFIL.nome}`;
      topo.append(foto, no('h2', '', PERFIL.nome));
      const dl = no('dl', 'neb-ficha'); lerFicha().forEach(([k, v]) => dl.append(no('dt', '', k), no('dd', '', v)));
      corpo.append(topo, no('p', '', PERFIL.bio), dl);
      const ct = no('p', 'neb-links'); planetas.filter((q) => q.orbita === 'contato').forEach((q) => ct.append(chip(q))); corpo.append(ct);
    } else {
      digitar(consulta, sqlDe(p), linhas(1));
      corpo.append(no('h2', '', p.titulo)); if (p.info) corpo.append(no('p', 'neb-info', p.info));
      corpo.append(...p.corpo());
      if (p.ligados.size) {
        corpo.append(no('h3', '', 'Ligado a')); const d = no('div', 'neb-links');
        [...p.ligados].forEach((q) => d.append(chip(q))); corpo.append(d);
      }
      const o = ORBITAS.find((q) => q.id === p.orbita), i = o.itens.indexOf(p), n = o.itens.length;
      const nav = no('div', 'neb-vizinhos');
      [n > 2 && ['← ', o.itens[(i + n - 1) % n]], n > 1 && ['', o.itens[(i + 1) % n], ' →']].filter(Boolean).forEach(([a, q, b = '']) => {
        const bt = no('button', '', a + q.nome + b); bt.type = 'button'; bt.onclick = () => abrir(q); nav.append(bt);
      });
      if (n > 1) corpo.append(nav);
    }
    mostrarPainel(p);
    explodir(p);
  }
  const chip = (q) => { const b = no('button', 'chip' + (q.sol ? ' sol' : ''), q.nome); b.type = 'button'; b.onclick = () => abrir(q); return b; };

  function mostrarPainel(p) {
    painel.hidden = false; corpo.scrollTop = 0; raiz.classList.add('com-painel');
    requestAnimationFrame(() => painel.classList.add('aberto')); if (!passeio) painel.focus({ preventScroll: true });
    alvo.dist = p ? (p.globo ? 5.2 : 4.3) : base; alvo.inc = p && !p.globo ? 0.34 : inclBase;
    if (largo()) { alvo.dx = -0.36; alvo.dy = 0; } else { alvo.dx = 0; alvo.dy = 0.5; }
  }

  function fechar() {
    if (painel.hidden) return false;
    const p = aberto || objetivo, eraCeu = noCeu && objetivo; aberto = null; objetivo = null; painel.classList.remove('aberto'); raiz.classList.remove('com-painel');
    const tinha = painel.contains(document.activeElement);
    painel.hidden = true; if (tinha && p) p.etq.focus({ preventScroll: true });
    foco = null;
    if (eraCeu) { olharCeu(); falar('select nome, areas from objetivos;', linhas(OBJETIVOS.length)); return true; }
    centralizar(); falar('select * from galaxia;', linhas(planetas.length)); return true;
  }

  // Página de leitura em tela inteira. A galáxia fica parada atrás enquanto ela está aberta.
  const lista = criarLista({ aoFechar: () => fecharLista() }); raiz.append(lista.tela);
  const inerte = (sim) => [...raiz.children].forEach((e) => { if (e !== lista.tela) e.inert = sim; });
  function abrirLista() { deixarCeu(); fechar(); parar(); inerte(true); lista.abrir(); }
  function fecharLista() { if (!lista.aberta) return false; lista.fechar(); inerte(false); $('[data-lista]').focus({ preventScroll: true }); return true; }

  function listar(sql, achados) {
    deixarCeu(); parar(); aberto = null; foco = null; corpo.textContent = '';
    digitar(consulta, sql, linhas(achados.length));
    ORBITAS.forEach((o) => {
      const itens = o.itens.filter((p) => achados.includes(p)); if (!itens.length) return;
      corpo.append(no('h3', '', o.nome)); const ul = no('ul', 'neb-lista');
      itens.forEach((p) => {
        const li = no('li'), b = no('button', p.sol ? 'sol' : ''); b.type = 'button'; b.append(no('b', '', p.nome), no('small', '', p.info));
        b.onclick = () => abrir(p); li.append(b); ul.append(li);
      });
      corpo.append(ul);
    });
    mostrarPainel(null);
  }

  function verOrbita(o) {
    deixarCeu(); parar(); fechar(); foco = null;
    if (orbita === o) { centralizar(); falar('select * from galaxia;', linhas(planetas.length)); return; }
    orbita = o; marcarNav(); alvo.x = alvo.y = alvo.z = 0;
    alvo.dist = lim(o.raio * (asp < 0.8 ? 5 : 2.05), 3.6, asp < 0.8 ? 17 : 9.5); alvo.inc = asp < 0.8 ? 1.05 : 0.66;
    const n = o.id === 'stack' ? 4 : o.itens.length;
    falar(o.sql, linhas(n));
  }

  function lancarOnda(nx, ny, forte) {
    if (calmo) return;
    ondas.set([nx, ny, t, 0], (nOnda++ % 4) * 4);
    for (let i = 0; i < (forte ? 90 : 46); i++) {
      const a = Math.random() * TAU, v = sorte(0.05, forte ? 0.75 : 0.45);
      faisca(nx, ny, Math.cos(a) * v / asp, Math.sin(a) * v, sorte(0.6, 1.7), sorte(2, 5), Math.random() < 0.5 ? COR.areia : COR.lilas);
    }
  }
  const faisca = (x, y, vx, vy, vida, tam, cor) => { if (faiscas.length < 1100) faiscas.push({ x, y, vx, vy, vida, v0: vida, tam, cor }); };
  function explodir(p) { if (p.tela) lancarOnda(p.tela[0], p.tela[1], true); }

  function parar() { if (!passeio) return; passeio = null; bPasseio.setAttribute('aria-pressed', 'false'); bPasseio.textContent = 'Passeio'; guia.hidden = true; if (painel.hidden) { if (noCeu) voltarCeu(); else centralizar(); } }
  function passear() {
    if (passeio) { parar(); return; }
    deixarCeu(); fechar(); orbita = null; marcarNav();
    const da = (...nomes) => planetas.filter((p) => nomes.includes(p.nome) || nomes.includes(p.orbita));
    const roteiro = [globo, ...da('experiencias'), ...da('projetos'), ...da('PostgreSQL', 'AWS'), ...ceu.grandes, ...da('LinkedIn')];
    passeio = { roteiro, i: -1, falta: 0, dura: 1, p: null, lendo: true }; bPasseio.setAttribute('aria-pressed', 'true'); bPasseio.textContent = 'Parar passeio';
  }

  // Cada parada tem dois tempos: a câmera voa até o item e a janela dele abre sozinha.
  function recolher() { painel.classList.remove('aberto'); raiz.classList.remove('com-painel'); painel.hidden = true; aberto = null; objetivo = null; }
  function seguirPasseio() {
    const s = passeio, q = s.roteiro[s.i];
    if (!s.lendo) { // chegou: abre a janela e espera conforme o tamanho do texto
      s.lendo = true; if (q.areas) abrirObjetivo(q, true); else abrir(q, true);
      s.falta = s.dura = lim(4 + corpo.textContent.length / 55, 8, 15);
      guia.hidden = false; guia.querySelector('span').textContent = `Passeio · ${s.i + 1} de ${s.roteiro.length}`; return;
    }
    s.i = (s.i + 1) % s.roteiro.length; s.lendo = false;
    const novo = s.roteiro[s.i];
    if (novo.areas) { // de um objetivo para outro a janela só troca de conteúdo
      s.p = null; if (objetivo) { s.falta = 0; return; }
      recolher(); olharCeu(); falar('select nome, areas from objetivos;', linhas(OBJETIVOS.length)); s.falta = 3.2; return;
    }
    recolher(); noCeu = false; ceu.tornarFocavel(false); marcarNav(); s.p = novo; s.falta = 2.2; alvo.dx = alvo.dy = 0;
    alvo.dist = novo.globo ? 7.4 : sorte(3.4, 4.6); alvo.inc = sorte(0.22, 0.6); alvo.yaw += 0.55;
    falar(novo.globo ? "select * from perfil;" : sqlDe(novo), linhas(1));
  }
  // Mexeu na janela, está lendo: ganha mais tempo.
  ['pointermove', 'pointerdown', 'wheel', 'touchmove'].forEach((n) => painel.addEventListener(n, (e) => {
    if (!passeio || !passeio.lendo || e.target.closest('.neb-guia')) return;
    passeio.falta = Math.max(passeio.falta, 8); passeio.dura = Math.max(passeio.dura, passeio.falta);
  }, { passive: true }));
  $('[data-pular]').onclick = () => { if (passeio) { passeio.lendo = true; passeio.falta = 0; } };
  $('[data-parar]').onclick = () => { fechar(); parar(); };

  /* ---------- Terminal ---------- */
  const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  function executar(txt) {
    const sql = txt.trim().replace(/;$/, ''), min = semAcento(sql).replace(/\s+/g, ' ');
    if (!sql) return;
    const mostra = sql + (sql.startsWith('\\') ? '' : ';');
    if (min === '\\dt' || min === '\\d') return falar(mostra, `perfil, ${ORBITAS.map((o) => o.id).join(', ')}, objetivos, galaxia`);
    if (min === '\\q') { trocarTema(); return; }
    const m = min.match(/^select .+? from ([a-z_]+)(?: where \w+ (=|like|ilike) '([^']*)')?(?: (?:order|group) by .+| limit \d+)?$/);
    if (!m) {
      const erro = min.startsWith('select') ? 'confira o comando' : `syntax error at or near "${sql.split(/\s/)[0].slice(0, 30)}"`;
      return falar(mostra.slice(0, 160), `ERROR: ${erro}. Tente \\dt`);
    }
    const [, tab, op, val] = m, o = ORBITAS.find((q) => q.id === tab);
    if (tab === 'perfil') return abrir(globo);
    if (tab === 'objetivos') {
      const v = (val || '').replace(/%/g, ''), bons = val === undefined ? ceu.grandes : ceu.grandes.filter((q) => (op === '=' ? semAcento(q.nome) === v : semAcento(q.nome).includes(v)));
      if (bons.length === 1) abrirObjetivo(bons[0]); else if (bons.length) verCeu();
      return falar(mostra, linhas(bons.length));
    }
    if (!o && tab !== 'galaxia') return falar(mostra, `ERROR: relation "${tab}" does not exist. Tente \\dt`);
    if (val === undefined) { if (o) { if (orbita === o) orbita = null; verOrbita(o); } else { fechar(); centralizar(); falar(mostra, linhas(planetas.length)); } return; }
    const v = val.replace(/%/g, ''), achados = (o ? o.itens : planetas).filter((p) => { const n = semAcento(p.nome); return op === '=' ? n === v : n.includes(v); });
    if (achados.length > 1) listar(mostra, achados); else if (achados.length) abrir(achados[0]);
    falar(mostra, linhas(achados.length));
  }
  $('.neb-terminal').addEventListener('submit', (e) => { e.preventDefault(); executar(entrada.value); entrada.value = ''; if (!cheio) entrada.blur(); });

  /* ---------- Mouse, toque e teclado ---------- */
  const dedos = new Map(); let arrasto = 0, pinca = 0, ultClique = 0, cliqueVazio = false;
  const ndc = (e) => [e.clientX / W * 2 - 1, 1 - e.clientY / H * 2];
  function achar(x, y, raio) {
    let m = null, melhor = raio;
    [globo, ...planetas].forEach((p) => { if (!p.tela || p.tela[2] <= 0) return;
      const d = Math.hypot(p.px - x, p.py - y) - (p.globo ? p.raioTela || 0 : 0); if (d < melhor) { melhor = d; m = p; }
      const c = p.caixa; if (c && melhor > 0 && x > c[0] - 4 && x < c[0] + c[2] + 4 && y > c[1] - 4 && y < c[1] + c[3] + 4) { melhor = 0; m = p; } }); // o nome escrito também é clicável
    return m;
  }
  tela.addEventListener('pointerdown', (e) => {
    tela.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 1) arrasto = 0; pinca = 0; idle = 0;
    mouse.on = true; foco = null; [mouse.nx, mouse.ny] = ndc(e);
    if (document.activeElement === entrada) entrada.blur();
  });
  tela.addEventListener('pointermove', (e) => {
    const [nx, ny] = ndc(e), ant = dedos.get(e.pointerId); idle = 0;
    if (!calmo && e.pointerType === 'mouse' && !ant) {
      const v = Math.hypot(e.movementX, e.movementY);
      if (v > 3 && Math.random() < 0.5) faisca(nx, ny, sorte(-0.04, 0.04), sorte(-0.05, 0.03), sorte(0.4, 1), sorte(1.5, 3.2), COR.lilas);
    }
    mouse.nx = nx; mouse.ny = ny; mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true;
    if (!ant) return;
    const dx = e.clientX - ant[0], dy = e.clientY - ant[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (dedos.size === 1) {
      arrasto += Math.abs(dx) + Math.abs(dy); if (arrasto < 6) return; parar();
      alvo.yaw -= dx * 0.0055; alvo.inc = lim(alvo.inc + dy * 0.0045, -0.25, 1.45); raiz.classList.add('arrastando');
    } else {
      arrasto = 99; const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinca) aproximar(pinca / d); pinca = d;
    }
  });
  const soltar = (e) => {
    if (!dedos.delete(e.pointerId)) return; raiz.classList.remove('arrastando'); pinca = 0;
    if (e.pointerType !== 'mouse') { mouse.on = false; mouse.x = mouse.y = -999; }
    if (arrasto >= 6 || e.type === 'pointercancel' || dedos.size) return;
    const agora = performance.now(), estrela = ceu.achar(e.clientX, e.clientY, e.pointerType === 'mouse' ? 24 : 34, noCeu), p = noCeu ? null : achar(e.clientX, e.clientY, e.pointerType === 'mouse' ? 22 : 34);
    if (estrela && !p && (noCeu || painel.hidden)) { if (noCeu) abrirObjetivo(estrela); else { lancarOnda(...ndc(e), true); verCeu(); } cliqueVazio = false; ultClique = agora; return; }
    if (p) { abrir(p); cliqueVazio = false; ultClique = agora; return; }
    const [nx, ny] = ndc(e), duplo = cliqueVazio && agora - ultClique < 350;
    lancarOnda(nx, ny, duplo); let havia = fechar() || !!passeio; parar(); if (!havia && noCeu) { voltarCeu(); havia = true; }
    if (duplo) { centralizar(); alvo.yaw = maisPerto(YAW); }
    cliqueVazio = !havia || duplo; ultClique = agora;
  };
  tela.addEventListener('pointerup', soltar); tela.addEventListener('pointercancel', soltar);
  tela.addEventListener('pointerleave', () => { mouse.on = false; mouse.x = mouse.y = -999; });
  const aproximar = (k) => { parar(); idle = 0; alvo.dist = lim(alvo.dist * k, 1.5, 18); };
  tela.addEventListener('wheel', (e) => { e.preventDefault(); aproximar(Math.exp(lim(e.deltaY * (e.deltaMode ? 30 : 1), -160, 160) * 0.0013)); }, { passive: false });
  $('[data-fechar]').onclick = () => { fechar(); parar(); }; $('[data-lista]').onclick = abrirLista; bPasseio.onclick = passear;
  $('[data-musica]').onclick = alternarMusica;
  $('[data-musica]').setAttribute('aria-pressed', String(!!document.querySelector('.musica.aberta')));
  $('[data-tema-botao]').onclick = () => trocarTema();
  const teclado = (e) => {
    if (lista.aberta) { if (e.key === 'Escape') fecharLista(); return; }
    if (e.key === 'Escape') { if (fechar()) parar(); else { if (passeio) { parar(); falar('select * from galaxia;', linhas(planetas.length)); } else if (noCeu) voltarCeu(); else centralizar(); } return; }
    if (e.target.matches('input') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'a' || e.key === 'A') passear();
    if (e.key === '/') { e.preventDefault(); entrada.focus(); }
  };

  /* ---------- Quadro a quadro ---------- */
  function camera() {
    const yaw = cam.yaw + mouse.sx * 0.07, inc = lim(cam.inc - mouse.sy * 0.045, -0.3, 1.5);
    const cp = Math.cos(inc), sp = Math.sin(inc), cy = Math.cos(yaw), sy = Math.sin(yaw);
    const b = [cp * sy, sp, cp * cy], r = [cy, 0, -sy], u = [b[1] * r[2] - b[2] * r[1], b[2] * r[0] - b[0] * r[2], b[0] * r[1] - b[1] * r[0]];
    olho[0] = cam.x + b[0] * cam.dist; olho[1] = cam.y + b[1] * cam.dist; olho[2] = cam.z + b[2] * cam.dist;
    giro.set([...r, ...u, ...b]);
    const fx = 1 / (TAN * asp), fy = 1 / TAN, z = (v) => -(v[0] * olho[0] + v[1] * olho[1] + v[2] * olho[2]);
    const V = [r, u, b], T = [z(r), z(u), z(b)];
    for (let c = 0; c < 4; c++) {
      const q = c < 3 ? [V[0][c], V[1][c], V[2][c]] : T;
      vp[c * 4] = q[0] * fx - q[2] * cam.dx; vp[c * 4 + 1] = q[1] * fy - q[2] * cam.dy;
      vp[c * 4 + 2] = -q[2] * 1.002 - (c === 3 ? 0.1 : 0); vp[c * 4 + 3] = -q[2];
    }
  }
  const projetar = (p) => {
    const w = vp[3] * p[0] + vp[7] * p[1] + vp[11] * p[2] + vp[15]; if (w < 0.1) return [9, 9, -1];
    return [(vp[0] * p[0] + vp[4] * p[1] + vp[8] * p[2] + vp[12]) / w, (vp[1] * p[0] + vp[5] * p[1] + vp[9] * p[2] + vp[13]) / w, w];
  };
  let nLinha = 0, dLinha = dFixas;
  const ponto = (x, y, z, u, c, a) => { if (nLinha * 8 >= dLinha.length) return; dLinha.set([x, y, z, u, c[0], c[1], c[2], a], nLinha++ * 8); };
  function curva(A, B, cor, alfa, pulso, seg = 16, arco = 0.14) {
    const L = Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]) * arco; let ant = null;
    for (let i = 0; i <= seg; i++) {
      const u = i / seg, h = 4 * u * (1 - u) * L, q = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u + h, A[2] + (B[2] - A[2]) * u];
      if (ant) { ponto(...ant, pulso ? (i - 1) / seg : -1, cor, alfa); ponto(...q, pulso ? u : -1, cor, alfa); } ant = q;
    }
  }

  function desenhar(agora) {
    if (!rodando) return; quadro = requestAnimationFrame(desenhar);
    if (lista.aberta && lista.tela.classList.contains('visivel') && introAlvo) { ultimo = agora; return; }
    const real = agora - ultimo, dt = lim(real / 1000, 0, 0.05); ultimo = agora; t += dt; idle += dt;
    // Se o computador não acompanhar, reduz grãos e resolução uma vez.
    if (intro === 1 && real < 400 && ++quadros > 30) { lento += real; if (quadros === 120) { if (lento / 90 > 27 && fracao === 1) { fracao = 0.5; medir(); } quadros = 0; lento = 0; } }

    if (intro !== introAlvo) {
      const passoIntro = lim(real / 1000, 0, 0.3) / introDur;
      intro = introAlvo > intro ? Math.min(introAlvo, intro + passoIntro) : Math.max(introAlvo, intro - passoIntro);
      if (intro === introAlvo && introFim) { const f = introFim; introFim = null; f(); if (!rodando) return; }
    }

    const quer = foco || perto || (passeio && passeio.p) || aberto;
    ritmo += ((calmo ? 0 : aberto || objetivo ? 0.04 : quer || dedos.size ? 0.12 : 1) - ritmo) * Math.min(1, dt * 4);
    giroT += dt * ritmo;
    // Sozinha, a câmera vai e volta devagar em vez de dar a volta: assim a constelação não some de quem só olha.
    if (!calmo && !aberto && !noCeu && !dedos.size) alvo.yaw += dt * (passeio ? 0.05 : 0.018 * Math.min(1, asp / 1.8) * Math.cos(t * 0.07)) * (quer ? 0.3 : 1);

    planetas.forEach((p) => { const a = p.ang + giroT * p.vel; p.pos = [Math.cos(a) * p.raio, p.alt + (calmo ? 0 : Math.sin(t * 0.8 + p.ang * 3) * 0.025), Math.sin(a) * p.raio]; });
    if (passeio) {
      passeio.falta -= dt;
      if (passeio.falta <= 0) seguirPasseio();
      if (!guia.hidden) guia.firstElementChild.style.transform = `scaleX(${lim(1 - passeio.falta / passeio.dura, 0, 1).toFixed(3)})`;
    }
    const seguir = aberto || (passeio && passeio.p);
    if (seguir) [alvo.x, alvo.y, alvo.z] = seguir.pos;
    const k = 1 - Math.exp(-dt * (passeio ? 1.5 : 4.2));
    for (const c in cam) cam[c] += (alvo[c] - cam[c]) * (calmo ? 1 : k);
    const km = 1 - Math.exp(-dt * 5);
    mouse.forca += ((mouse.on && !calmo ? 1 : 0) - mouse.forca) * km;
    if (mouse.on && !calmo) { mouse.sx += (mouse.nx - mouse.sx) * km; mouse.sy += (mouse.ny - mouse.sy) * km; }
    camera();

    [globo, ...planetas].forEach((p) => { p.tela = projetar(p.pos); p.px = (p.tela[0] + 1) * W / 2; p.py = (1 - p.tela[1]) * H / 2; });
    const escala = H / (2 * TAN); globo.raioTela = 0.42 * escala / Math.max(0.3, globo.tela[2]);
    perto = dedos.size || introAlvo === 0 || noCeu ? null : achar(mouse.x, mouse.y, 24);
    estrelaPerto = dedos.size || introAlvo === 0 || perto || (!noCeu && !painel.hidden) ? null : ceu.achar(mouse.x, mouse.y, 26, noCeu);
    tela.style.cursor = dedos.size ? 'grabbing' : perto || estrelaPerto ? 'pointer' : 'grab';
    if (quer !== ativo) {
      ativo = quer; cresce = calmo ? 1 : 0;
      ativoRaios = ativo ? Array.from({ length: ativo.sol ? 95 : 22 }, () => graos.raios[(Math.random() * graos.raios.length) | 0]) : [];
    }
    cresce = Math.min(1, cresce + dt * 2.6);

    // Nebulosa
    nova.prox -= dt; nova.l *= Math.exp(-dt * 1.1);
    if (nova.prox < 0 && !calmo) {
      nova.prox = sorte(9, 16); nova.l = 1.5; nova.x = sorte(-0.8, 0.8); nova.y = sorte(0, 0.8);
      for (let i = 0; i < 70; i++) { const a = i / 70 * TAU, v = sorte(0.1, 0.16); faisca(nova.x, nova.y, Math.cos(a) * v / asp, Math.sin(a) * v, sorte(1.2, 2.4), sorte(1.5, 3), COR.sol); }
    }
    const alfa = lim(intro * 1.6, 0, 1), m2 = [mouse.nx, mouse.ny];
    motor.nuvem({ t, asp, tanF: TAN, zoom: lim(base / cam.dist, 0.55, 2.6), forca: mouse.forca, desvio: [cam.dx, cam.dy],
      centro: globo.tela[2] > 0 ? [lim(globo.tela[0], -1.2, 1.2), lim(globo.tela[1], -1, 1)] : [0, 0], mouse: m2, giro, olho, ondas, nova: [nova.x, nova.y, nova.l], alfa });
    motor.poeira({ vp, t, spin: giroT, asp, px: escala * dpr * Math.max(1, base / 7.6), intro, forca: mouse.forca, dpr, mouse: m2, ondas, fracao });

    const chega = lim(intro * 2.6 - 1.6, 0, 1), surge = chega * (1 - 0.72 * ceu.abertura);
    if (surge > 0) {
      // Órbitas, globo e ligações em repouso
      dLinha = dFixas; nLinha = 0;
      ORBITAS.forEach((o) => { const a = (o === orbita ? 0.42 : 0.085) * surge; let ant = null;
        for (let i = 0; i <= 96; i++) { const g = i / 96 * TAU, q = [Math.cos(g) * o.raio, 0, Math.sin(g) * o.raio]; if (ant) { ponto(...ant, -1, COR.lilas, a); ponto(...q, -1, COR.lilas, a); } ant = q; } });
      const rg = 0.4 * (1 + (calmo ? 0 : Math.sin(t * 1.4) * 0.018)), gy = t * (calmo ? 0 : 0.22), ga = (ativo === globo ? 0.62 : 0.3) * surge;
      const esf = (la, lo) => { const c = Math.cos(la) * rg, y = Math.sin(la) * rg, x = Math.cos(lo + gy) * c, z = Math.sin(lo + gy) * c; return [x + y * 0.3, y * 0.95 - x * 0.3, z]; };
      for (let i = 0; i < 14; i++) for (let j = 0; j < 20; j++) { const lo = i / 14 * TAU, a = (j / 20 - 0.5) * Math.PI, b = ((j + 1) / 20 - 0.5) * Math.PI; ponto(...esf(a, lo), -1, COR.areia, ga); ponto(...esf(b, lo), -1, COR.areia, ga); }
      for (let i = 1; i < 8; i++) for (let j = 0; j < 32; j++) { const la = (i / 8 - 0.5) * Math.PI; ponto(...esf(la, j / 32 * TAU), -1, COR.areia, ga); ponto(...esf(la, (j + 1) / 32 * TAU), -1, COR.areia, ga); }
      planetas.forEach((p, i) => p.ligados.forEach((q) => { if (planetas.indexOf(q) > i) curva(p.pos, q.pos, COR.lilas, 0.075 * surge, false, 10); }));
      motor.linhas(dFixas, nLinha, vp, t, 1);
      if (ativo) {
        dLinha = dAtivas; nLinha = 0; const cor = ativo.sol ? COR.areia : COR.lilas;
        ativoRaios.forEach(([r, a, y, v]) => { const g = a + giroT * v; ponto(...ativo.pos, 0, cor, 0.17); ponto(Math.cos(g) * r, y, Math.sin(g) * r, 1, cor, 0.17); });
        ativo.ligados.forEach((q) => curva(ativo.pos, q.pos, q.sol || ativo.sol ? COR.sol : COR.branco, ativo.globo ? 0.3 : 0.75, true, 18));
        motor.linhas(dAtivas, nLinha, vp, calmo ? 0 : t, cresce);
      }
      let n = 0;
      planetas.forEach((p) => {
        if (p.tela[2] < 0.2) return;
        const eu = p === ativo, lig = ativo && ativo !== globo && ativo.ligados.has(p), orb = orbita && orbita.id === p.orbita;
        p.brilho = (p.brilho || 1) + ((eu ? 1.7 : lig || orb ? 1.35 : ativo && !ativo.globo || orbita ? 0.6 : 1) - (p.brilho || 1)) * km;
        const c = p.sol ? COR.sol : COR.lilas, s = lim((p.sol ? 0.4 : 0.23) * escala * dpr / p.tela[2] * p.brilho * (calmo ? 1 : 1 + Math.sin(t * 2 + p.ang * 5) * 0.08), (p.sol ? 26 : 16) * dpr, 130 * dpr);
        dPontos.set([...p.pos, s, ...c, Math.min(1.5, p.brilho) * surge], n++ * 8);
      });
      motor.pontos(dPontos, n, vp, true);
    }

    // Constelação: ocupa o céu livre entre os botões, o painel e o horizonte
    if (chega > 0) {
      const pn = !painel.hidden, dir = largo() && pn ? W - painel.offsetWidth - 24 : W;
      const player = document.querySelector('.musica.aberta'), topoCel = player && !largo() ? player.getBoundingClientRect().bottom + 6 : 64;
      const area = largo() ? [24, 62, dir - 24, H * (pn ? 0.84 : 0.76)] : [10, topoCel, W - 10, pn ? H * 0.4 - 6 : H - $('.neb-base').offsetHeight - 26];
      // Aberta, ela continua presa ao céu: arrastar ou mexer o mouse desloca as estrelas junto com a nebulosa.
      const giroCeu = lim(cam.yaw - maisPerto(yawCeu) + mouse.sx * 0.07, -1.2, 1.2), altCeu = lim(cam.inc - mouse.sy * 0.045 - INC_CEU, -1.2, 1.2);
      ceu.desenhar({ motor, id4, projetar, W, H, dpr, t, dt, noCeu, area, desvio: [Math.tan(giroCeu) * escala, -Math.tan(altCeu) * escala], emPe: !largo() && !pn, perto: estrelaPerto, escolhida: objetivo, surge: chega * (pn && !noCeu && !largo() ? 0.35 : 1) });
    }

    // Faíscas e estrelas cadentes
    proxCometa -= dt;
    if (proxCometa < 0 && !calmo) { proxCometa = sorte(1.8, 5); const s = Math.random() < 0.5 ? 1 : -1; cometas.push({ x: -s * sorte(0.2, 1.1), y: sorte(0.35, 1.05), vx: s * sorte(0.7, 1.25), vy: -sorte(0.25, 0.6), v: 1.3 }); }
    let nf = 0;
    cometas = cometas.filter((c) => { c.v -= dt; c.x += c.vx * dt; c.y += c.vy * dt; const f = Math.min(1, c.v, (1.3 - c.v) * 5);
      for (let i = 0; i < 34; i++) { const u = i / 34; dFaiscas.set([c.x - c.vx * u * 0.24, c.y - c.vy * u * 0.24, 0, (4.4 * (1 - u) + 0.8) * dpr, ...COR.branco, f * (1 - u) * (1 - u) * 0.8 * alfa], nf++ * 8); } return c.v > 0; });
    for (let i = faiscas.length - 1; i >= 0; i--) {
      const f = faiscas[i]; f.vida -= dt; if (f.vida <= 0) { faiscas[i] = faiscas[faiscas.length - 1]; faiscas.pop(); continue; }
      const q = Math.exp(-dt * 1.6); f.vx *= q; f.vy *= q; f.x += f.vx * dt; f.y += f.vy * dt;
      if (nf < 1590) dFaiscas.set([f.x, f.y, 0, f.tam * dpr, ...f.cor, f.vida / f.v0 * alfa], nf++ * 8);
    }
    motor.pontos(dFaiscas, nf, id4, false);
    etiquetas(chega, km);
  }

  const larg = new Map();
  function etiquetas(surge, km) {
    const caixas = painel.hidden ? [$('.neb-terminal'), $('.neb-nav'), $('.neb-topo')].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }) : [];
    const livre = largo() && !painel.hidden ? W - painel.offsetWidth - 20 : W, baixo = !largo() && !painel.hidden ? H * 0.4 : H;
    const v0 = 1 - lim(ceu.abertura * 1.6, 0, 1); // os nomes da galáxia saem quando o céu abre
    if (ceu.abertura > 0.02) ceu.nomear(caixas, surge, km, [6, largo() ? 56 : 62, livre - 6, !largo() && !painel.hidden ? H * 0.4 : H - 60]); else if (ceu.caixaBase) { const b = ceu.caixaBase; caixas.push([b[0], b[1], b[2] - b[0], b[3] - b[1]]); ceu.nomear([], 0, 1, [0, 0, 0, 0]); }
    const nota = (p) => p === ativo ? 5 : p === globo ? 4 : ativo && !ativo.globo && ativo.ligados.has(p) ? 3 : orbita && orbita.id === p.orbita ? 2.5 : p.sol ? 2 : 1 - Math.hypot(p.px - mouse.x, p.py - mouse.y) / 150;
    [globo, ...planetas].map((p) => [nota(p), p]).sort((a, b) => b[0] - a[0]).forEach(([v, p]) => {
      const e = p.etq, eu = p === ativo && !p.globo && p !== aberto; if (e.classList.contains('cheia') !== eu) { e.classList.toggle('cheia', eu); larg.delete(p); }
      if (!larg.has(p) || !larg.get(p)[0]) larg.set(p, [e.offsetWidth, e.offsetHeight]);
      const [w, h] = larg.get(p); let x, y;
      if (p.globo) { x = p.px - w / 2; y = p.py + p.raioTela + 8; } else { x = p.px + 14; y = p.py - (eu ? 14 : h / 2); if (x + w > livre - 8) x = p.px - w - 14; }
      let ok = v > 0 && p.tela[2] > 0.2 && p.px > 0 && p.px < livre && p.py > 56 && p.py < baixo;
      if (ok && v < 5) {
        const bate = () => caixas.some((c) => x < c[0] + c[2] && x + w > c[0] && y < c[1] + c[3] && y + h > c[1]);
        ok = !bate(); if (!ok && !p.globo) { x = p.px - w - 14; ok = x > 4 && !bate(); } // tenta do outro lado
      }
      if (ok) caixas.push([x, y, w, h]);
      p.caixa = ok ? [x, y, w, h] : null;
      p.vis += ((ok ? 1 : 0) - p.vis) * Math.min(1, km * 2.4); const o = p.vis * surge * v0;
      e.style.opacity = o < 0.02 ? 0 : o.toFixed(2); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    });
    ORBITAS.forEach((o, i) => {
      const a = Math.PI / 2 - cam.yaw + 0.62 + i * 0.05, [x, y, w] = projetar([Math.cos(a) * o.raio, 0, Math.sin(a) * o.raio]);
      const px = (x + 1) * W / 2, py = (1 - y) * H / 2;
      const ok = w > 0.2 && px > 4 && px < livre - 60 && py < baixo && !caixas.some((c) => px < c[0] + c[2] + 6 && px + 90 > c[0] && py - 8 < c[1] + c[3] && py + 12 > c[1]);
      o.v = (o.v || 0) + ((ok ? (o === orbita ? 1 : 0.75) : 0) - (o.v || 0)) * km;
      o.etq.style.opacity = (o.v * surge * v0).toFixed(2); o.etq.style.transform = `translate(${px.toFixed(1)}px,${(py - 8).toFixed(1)}px)`;
    });
  }

  /* ---------- Entrar e sair ---------- */
  const aoMedir = () => { medir(); larg.clear(); ceu.refazer(); if (noCeu) { const dx = alvo.dx; olharCeu(); alvo.dx = largo() ? dx : 0; } else if (!aberto && !orbita) alvo.dist = base; };
  tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); rodando = false; cancelAnimationFrame(quadro); trocarTema(true); });
  document.fonts?.ready.then(() => { larg.clear(); ceu.refazer(); });

  return {
    entrar(comPagina) {
      raiz.hidden = false; medir(); larg.clear();
      if (comPagina && !calmo) { const c = capturar(N); motor.inicio(c.ini, c.cor); }
      centralizar(); Object.assign(cam, alvo); if (!calmo) { cam.dist = base * 1.35; cam.yaw = alvo.yaw - 0.7; }
      intro = calmo ? 1 : 0; introAlvo = 1; introDur = comPagina ? 3.2 : 2.2; introFim = null;
      rodando = true; ultimo = performance.now(); quadro = requestAnimationFrame(desenhar);
      addEventListener('resize', aoMedir); addEventListener('keydown', teclado);
      raiz.classList.add('viva'); setTimeout(() => falar('select * from galaxia;', linhas(planetas.length)), calmo ? 0 : 1600);
    },
    sair() {
      fecharLista(); deixarCeu(); parar(); fechar(); raiz.classList.remove('viva');
      return new Promise((ok) => {
        const fim = () => { rodando = false; cancelAnimationFrame(quadro); raiz.hidden = true; removeEventListener('resize', aoMedir); removeEventListener('keydown', teclado); introFim = null; clearTimeout(rede); ok(); };
        const rede = setTimeout(fim, calmo ? 0 : 2200); // garante a saída mesmo com a aba parada
        if (!calmo && rodando) { const c = capturar(N); motor.inicio(c.ini, c.cor); introAlvo = 0; introDur = 1.5; introFim = fim; }
      });
    },
  };
}
