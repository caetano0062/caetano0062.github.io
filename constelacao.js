// Constelação dos objetivos de carreira. Tem um lugar fixo no espaço, atrás da galáxia:
// gira e some de vista com o resto do céu. Cresce quando a pessoa olha para ela: 4 estrelas grandes e, nos galhos, as áreas ligadas.
// x e y são a posição no desenho (x para a direita, y para cima). `tem` são itens
// que já existem na galáxia; o nome precisa ser igual ao do planeta.
export const OBJETIVOS = [
  { nome: 'Software Engineer', titulo: 'Software Engineer', info: 'Engenharia de Software', x: -0.62, y: -0.2,
    tem: ['NodeAPI', 'CinemaAPI', 'TypeScript', 'NestJS', 'PostgreSQL'],
    areas: ['Backend', 'APIs e integrações', 'Arquitetura', 'Testes'] },
  { nome: 'AWS Cloud Architect', titulo: 'AWS Cloud Architect', info: 'Arquitetura de nuvem', x: -0.08, y: 0.03,
    tem: ['AWS', 'EC2', 'AWS Cloud Practitioner Essentials', 'AWS Cloud Fundamentals'],
    areas: ['Serverless', 'Infra como código', 'Segurança', 'MLOps'] },
  { nome: 'AI Engineer', titulo: 'AI Engineer', info: 'Engenharia de IA', x: 0.46, y: 0.26,
    tem: ['Mente em Galáxia', 'Jornada Tech AWS', 'Amazon Bedrock', 'AWS GenAI Fundamentals', 'A era dos Agentes de IA'],
    areas: ['IA generativa', 'RAG', 'Agentes de IA', 'Deep learning'] },
  { nome: 'Machine Learning', titulo: 'Machine Learning', info: 'Aprendizado de máquina', x: 0.7, y: -0.3,
    tem: ['Mente em Galáxia', 'Fundamentals of Machine Learning and Artificial Intelligence', 'AWS AI Fundamentals', 'SQL'],
    areas: ['Deep learning', 'Estatística', 'Engenharia de dados', 'MLOps'] },
];

// Áreas que aparecem em dois objetivos são a mesma estrela, ligada às duas.
export const AREAS = {
  Backend: { x: -1, y: -0.02, texto: 'serviços, regras de negócio e banco de dados' },
  'APIs e integrações': { x: -0.7, y: 0.26, texto: 'sistemas diferentes trocando dados' },
  Arquitetura: { x: -0.4, y: -0.56, texto: 'como dividir e organizar um sistema' },
  Testes: { x: -0.92, y: -0.54, texto: 'garantir que cada mudança continua funcionando' },
  Serverless: { x: -0.3, y: 0.44, texto: 'rodar código sem cuidar de servidor' },
  'Infra como código': { x: -0.06, y: -0.42, texto: 'criar o ambiente a partir de arquivos versionados' },
  Segurança: { x: 0.08, y: 0.5, texto: 'acessos, redes e proteção dos dados' },
  MLOps: { x: 0.3, y: -0.24, texto: 'levar modelos para produção e acompanhar' },
  'IA generativa': { x: 0.36, y: 0.62, texto: 'modelos que criam texto, imagem e código' },
  RAG: { x: 0.72, y: 0.58, texto: 'respostas baseadas nos documentos da empresa' },
  'Agentes de IA': { x: 0.96, y: 0.32, texto: 'IA que usa ferramentas e executa tarefas' },
  'Deep learning': { x: 0.98, y: 0, texto: 'redes neurais em várias camadas' },
  Estatística: { x: 1.02, y: -0.44, texto: 'medir, comparar e confiar no resultado' },
  'Engenharia de dados': { x: 0.52, y: -0.62, texto: 'coletar, limpar e entregar os dados' },
};
const LINHA = [[0, 1], [1, 2], [2, 3]]; // o traço principal da constelação

const lim = (x, a, b) => Math.min(b, Math.max(a, x));
const suave = (x) => { const k = lim(x, 0, 1); return k * k * (3 - 2 * k); };

export function criarConstelacao({ calmo, cores, etiquetas, aoClicar }) {
  const criar = (nome, dados, principal) => {
    const b = document.createElement('button'), forte = document.createElement('b');
    b.type = 'button'; b.className = `neb-etq neb-obj${principal ? ' principal' : ''}`; b.tabIndex = -1;
    forte.textContent = nome; b.append(forte); etiquetas.append(b);
    return { ...dados, nome, principal, etq: b, vis: 0, brilho: 1, px: -999, py: -999, fase: Math.random() * 6.28 };
  };
  const areas = new Map(Object.entries(AREAS).map(([nome, a]) => [nome, criar(nome, a, false)]));
  const grandes = OBJETIVOS.map((o) => criar(o.nome, o, true));
  grandes.forEach((o) => { o.galhos = o.areas.map((n) => areas.get(n)); o.galhos.forEach((a) => { (a.donos ??= []).push(o); }); });
  const todas = [...grandes, ...areas.values()];
  let foco = null;
  todas.forEach((e) => {
    e.etq.addEventListener('click', () => aoClicar(e));
    e.etq.addEventListener('focus', () => { if (e.etq.matches(':focus-visible')) foco = e; });
    e.etq.addEventListener('blur', () => { if (foco === e) foco = null; });
  });
  const titulo = document.createElement('span'); titulo.className = 'neb-ceu'; titulo.textContent = 'objetivos'; etiquetas.append(titulo);

  let longe = 1, visivel = 0; // distância na vista inicial; 1 quando está na frente da câmera
  const lugar = { x: 0, y: 0, s: 0 }; // centro e escala da vista aberta, em pixels
  let aberta = 0, traco = 0, ativo = null, pulso = 0, primeira = true, base = null;
  const dLinhas = new Float32Array(8 * 1200), dPontos = new Float32Array(8 * 40);

  return {
    grandes,
    get abertura() { return aberta; },
    dono: (e) => (e.principal ? e : ativo && ativo.galhos.includes(e) ? ativo : e.donos[0]),
    tornarFocavel(sim) { todas.forEach((e) => { e.etq.tabIndex = sim ? 0 : -1; }); },
    // Prende cada estrela no espaço: centro, direção para a direita, para cima e tamanho.
    ancorar({ C, r, u, S, fundo }) {
      longe = fundo; todas.forEach((e) => { e.mundo = [0, 1, 2].map((i) => C[i] + (r[i] * e.x + u[i] * e.y) * S); });
    },
    refazer() { primeira = true; todas.forEach((e) => { e.larg = 0; }); },

    // Estrela debaixo do ponto. Com a constelação pequena, qualquer parte dela vale.
    achar(x, y, raio, noCeu) {
      if (!noCeu) return base && visivel > 0.5 && x > base[0] && x < base[2] && y > base[1] && y < base[3] ? grandes[0] : null;
      let m = null, melhor = raio;
      todas.forEach((e) => {
        const d = Math.hypot(e.px - x, e.py - y) - (e.principal ? 12 : 0); if (d < melhor) { melhor = d; m = e; }
        const c = e.caixa; if (c && melhor > 0 && x > c[0] - 4 && x < c[0] + c[2] + 4 && y > c[1] - 4 && y < c[1] + c[3] + 4) { melhor = 0; m = e; }
      });
      return m;
    },

    // q: motor, id4, projetar, W, H, dpr, t, dt, noCeu, area [x0,y0,x1,y1], desvio [px,py], emPe, perto, escolhida, surge
    desenhar(q) {
      const { W, H, dpr, t, dt } = q, k = calmo ? 1 : 1 - Math.exp(-dt * 3.2);
      aberta += ((q.noCeu ? 1 : 0) - aberta) * k; if (Math.abs((q.noCeu ? 1 : 0) - aberta) < 0.002) aberta = q.noCeu ? 1 : 0;
      traco = q.noCeu ? Math.min(1, calmo ? 1 : traco + dt * 0.62) : 0;

      // Onde ela fica aberta (dentro da área livre) e onde descansa (pequena, no alto).
      const [x0, y0, x1, y1] = q.area, emPe = q.emPe, lx = emPe ? 1.62 : 2.42, ly = emPe ? 2.3 : 1.5;
      const alvo = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, s: Math.min((x1 - x0) / lx, (y1 - y0) / ly) };
      const kl = primeira || calmo ? 1 : 1 - Math.exp(-dt * 4.2); primeira = false;
      for (const c in lugar) lugar[c] += (alvo[c] - lugar[c]) * kl;
      const a = suave(aberta), cx = lugar.x + q.desvio[0], cy = lugar.y + q.desvio[1], s = lugar.s;
      // Onde cada estrela está no céu agora, vista pela câmera.
      todas.forEach((e) => { e.v = q.projetar(e.mundo); });
      const naFrente = todas.every((e) => e.v[2] > 1), dist = naFrente ? longe / grandes[1].v[2] : 1;
      visivel += ((naFrente ? 1 : 0) - visivel) * Math.min(1, dt * 6); if (!naFrente && !a) visivel = 0;
      const ceu = naFrente ? visivel : 0;

      const vivo = foco || q.perto || q.escolhida, dono = q.noCeu && vivo ? this.dono(vivo) : null;
      if (dono !== ativo) { ativo = dono; pulso = calmo ? 1 : 0; }
      pulso = Math.min(1, pulso + dt * 2.4);
      const aceso = !q.noCeu && q.perto ? 1 : 0;

      todas.forEach((e, i) => {
        // Em pé (celular), o desenho gira para caber: a linha principal desce pela tela.
        const x = emPe ? e.y * 1.18 : e.x, y = emPe ? -e.x : e.y, m = calmo ? 0 : 2.2;
        const ax = cx + x * s + m * Math.sin(t * 0.35 + e.fase), ay = cy - y * s + m * Math.cos(t * 0.29 + e.fase * 1.7);
        const lx0 = naFrente ? (e.v[0] + 1) * W / 2 : ax, ly0 = naFrente ? (1 - e.v[1]) * H / 2 : ay;
        e.px = lx0 + (ax - lx0) * a; e.py = ly0 + (ay - ly0) * a;
        e.n = [e.px / W * 2 - 1, 1 - e.py / H * 2, 0];
        // As grandes nascem uma depois da outra; os galhos saem delas.
        e.nasce = e.principal ? suave((traco - i * 0.13) * 4) : suave((traco - 0.13 * grandes.indexOf(e.donos[0]) - 0.24) * 4);
        const perto = e === vivo, meu = ativo && (e === ativo || ativo.galhos.includes(e));
        e.brilho += ((perto ? 1.5 : meu ? 1.25 : ativo ? 0.55 : 1) - e.brilho) * Math.min(1, dt * 6);
      });

      // Traços
      let n = 0;
      const ponto = (p, u, c, alfa) => { if (n * 8 < dLinhas.length) dLinhas.set([p[0], p[1], 0, u, c[0], c[1], c[2], alfa], n++ * 8); };
      const risco = (A, B, ate, cor, alfa, comPulso) => {
        if (ate <= 0) return; const seg = comPulso ? 14 : 1; let ant = A.n;
        for (let i = 1; i <= seg; i++) {
          const u = i / seg * ate, p = [A.n[0] + (B.n[0] - A.n[0]) * u, A.n[1] + (B.n[1] - A.n[1]) * u];
          ponto(ant, comPulso ? (i - 1) / seg : -1, cor, alfa); ponto(p, comPulso ? i / seg : -1, cor, alfa); ant = p;
        }
      };
      const apaga = ativo ? 0.5 : 1;
      LINHA.forEach(([i, j]) => risco(grandes[i], grandes[j], 1 - a + a * grandes[j].nasce, cores.areia, ((0.3 + aceso * 0.35) * (1 - a) * ceu + 0.62 * a * apaga) * q.surge, false));
      grandes.forEach((o) => o.galhos.forEach((g) => {
        const lig = o === ativo;
        risco(o, g, 1 - a + a * g.nasce, cores.lilas, ((0.13 + aceso * 0.2) * (1 - a) * ceu + (lig ? 0.2 : 0.34 * apaga) * a) * q.surge, false);
        if (lig) risco(o, g, pulso, cores.areia, 0.5 * a * q.surge, true);
      }));
      q.motor.linhas(dLinhas, n, q.id4, calmo ? 0 : t, 1);

      // Estrelas
      n = 0;
      todas.forEach((e) => {
        const pisca = calmo ? 1 : 1 + Math.sin(t * (e.principal ? 1.1 : 1.9) + e.fase) * 0.09, tela = lim(s / 330, 0.62, 1.15);
        const fechada = (e.principal ? 27 : 9) * lim(dist, 0.6, 1.8), tamAberta = (e.principal ? 118 : 36) * tela, nasce = 1 - a + a * e.nasce;
        const tam = (fechada + (tamAberta - fechada) * a) * pisca * (0.8 + e.brilho * 0.2) * (0.4 + 0.6 * nasce);
        const alfa = ((1 + aceso * 0.5) * (1 - a) * ceu + e.brilho * a) * nasce * q.surge;
        dPontos.set([e.n[0], e.n[1], 0, tam * dpr, ...(e.principal ? cores.areia : cores.lilas), Math.min(1.5, alfa)], n++ * 8);
      });
      q.motor.pontos(dPontos, n, q.id4, true);

      // Nome pequeno enquanto ela descansa no céu
      const xs = todas.map((e) => e.px), ys = todas.map((e) => e.py);
      base = [Math.min(...xs) - 12, Math.min(...ys) - 12, Math.max(...xs) + 12, Math.max(...ys) + 22];
      titulo.style.opacity = ((1 - a) * ceu * q.surge * (0.75 + aceso * 0.25)).toFixed(2); titulo.classList.toggle('acesa', !!aceso);
      titulo.style.transform = `translate(${(grandes[0].px - 26).toFixed(1)}px,${(grandes[0].py + 14).toFixed(1)}px)`;
    },
    get caixaBase() { return visivel > 0.5 ? base : null; },

    // Nomes das estrelas, com a mesma regra das etiquetas da galáxia: só entra quem cabe.
    nomear(caixas, surge, km, limites) {
      const a = suave(aberta), vivo = foco || ativo;
      const nota = (e) => (e === ativo ? 5 : e.principal ? 4 : ativo && ativo.galhos.includes(e) ? 3 : 1);
      [...todas].sort((p, q) => nota(q) - nota(p)).forEach((e) => {
        if (!e.larg) { e.larg = e.etq.offsetWidth; e.alt = e.etq.offsetHeight; }
        const w = e.larg, h = e.alt, d = e.principal ? 20 : 9;
        const meio = lim(e.px - w / 2, limites[0] + 1, limites[2] - w - 1); // perto da borda, o nome desliza para dentro
        const lugares = [[meio, e.py + d], [meio, e.py - d - h], [e.px + d, e.py - h / 2], [e.px - w - d, e.py - h / 2]];
        // Nas áreas, o nome fica do lado oposto ao da linha que chega nela.
        const pai = e.principal ? null : e.donos.length > 1 && ativo ? ativo : e.donos[0], vx = pai ? e.px - pai.px : 0, vy = pai ? e.py - pai.py : 1;
        const ordem = !pai ? [0, 1, 2, 3] : Math.abs(vx) > Math.abs(vy) * 1.6 ? [vx > 0 ? 2 : 3, vy > 0 ? 0 : 1, vy > 0 ? 1 : 0, vx > 0 ? 3 : 2] : [vy > 0 ? 0 : 1, vx > 0 ? 2 : 3, vx > 0 ? 3 : 2, vy > 0 ? 1 : 0];
        const cabe = ([x, y]) => x > limites[0] && x + w < limites[2] && y > limites[1] && y + h < limites[3]
          && !caixas.some((c) => x < c[0] + c[2] && x + w > c[0] && y < c[1] + c[3] && y + h > c[1]);
        // Estrela que saiu da tela leva o nome junto.
        const naTela = e.px > limites[0] - 4 && e.px < limites[2] + 4 && e.py > limites[1] - 40 && e.py < limites[3] + 20;
        let i = -1;
        if (a > 0.5 && naTela && (nota(e) > 1 || !vivo || limites[2] - limites[0] > 700)) { const achado = ordem.find((k) => cabe(lugares[k])); i = achado === undefined ? -1 : achado; }
        if (i >= 0) { if (e.lugar !== i && e.vis > 0.3) e.vis *= 0.35; e.lugar = i; e.pos = lugares[i]; caixas.push([...e.pos, w, h]); e.caixa = [...e.pos, w, h]; } else e.caixa = null;
        const [x, y] = e.pos || [e.px, e.py];
        e.vis += ((i >= 0 ? 1 : 0) - e.vis) * Math.min(1, km * 2.4);
        const o = e.vis * e.nasce * a * surge * (ativo && nota(e) === 1 ? 0.4 : 1);
        e.etq.style.opacity = o < 0.02 ? 0 : o.toFixed(2); e.etq.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
        e.etq.classList.toggle('acesa', e === ativo || !!(ativo && ativo.galhos.includes(e)));
      });
    },
  };
}
