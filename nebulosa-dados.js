// Conteúdo da galáxia. Os textos longos são copiados da própria página, para
// existir um lugar só onde editar.
export const ORBITAS = [
  { id: 'experiencias', nome: 'Experiência', raio: 1.6, vel: 0.05,
    sql: 'select atuacao, empresa, periodo\nfrom experiencias order by inicio desc;' },
  { id: 'projetos', nome: 'Projetos', raio: 2.1, vel: 0.042,
    sql: 'select id, nome, stack from projetos\norder by id;' },
  { id: 'stack', nome: 'Stack', raio: 2.75, vel: 0.034,
    sql: "select categoria, string_agg(nome, ', ')\nfrom stack group by categoria\norder by min(ordem);" },
  { id: 'cursos', nome: 'Cursos', raio: 3.45, vel: 0.027,
    sql: 'select * from cursos;' },
  { id: 'contato', nome: 'Contato', raio: 4.2, vel: 0.021,
    sql: 'select canal, handle from contato\nwhere ativo = true;' },
];

export const PERFIL = {
  nome: 'Felipe Caetano Bastos',
  resumo: 'Engenheiro de Software · Dados · AWS',
  bio: 'Analista de Sistemas WMS | SQL, regras de negócio e integrações ERP/WMS | Interesses: AI Engineer, Business Analyst e Engenharia de Software',
  foto: 'foto.jpg',
};

const STACK = {
  backend: ['Node.js', 'TypeScript', 'Express', 'NestJS', 'TypeORM', 'Prisma'],
  banco: ['SQL', 'PostgreSQL'],
  cloud: ['AWS', 'Amazon Bedrock', 'EC2'],
  'erp/wms': ['Winthor', 'Sankhya'],
};

const PROJETOS = [
  { nome: 'NodeAPI', texto: 'API REST de usuários e produtos, com login por JWT, migrations e seeds.',
    stack: 'Node.js, Express 5, TypeScript, TypeORM, PostgreSQL, JWT, bcrypt',
    url: 'https://github.com/caetano0062/NodeAPI', liga: ['Node.js', 'Express', 'TypeScript', 'TypeORM', 'PostgreSQL'] },
  { nome: 'CinemaAPI', texto: 'API de cinema: filmes, salas, sessões, ingressos e pedidos, documentada com Swagger.',
    stack: 'Node.js, NestJS, TypeScript, Prisma, PostgreSQL',
    url: 'https://github.com/caetano0062/CinemaAPI', liga: ['Node.js', 'NestJS', 'TypeScript', 'Prisma', 'PostgreSQL'] },
  { nome: 'Mente em Galáxia', texto: 'O GPT-2 aberto por dentro. Um autoencoder esparso, escrito do zero, separou 4.095 conceitos do modelo e cada um virou uma estrela. Dá para buscar em SQL, ver o que acende em cada palavra e mexer no que ele escreve.',
    stack: 'Python, PyTorch, transformer, autoencoder esparso, WebGL', site: 'https://caetano0062.github.io/mente-em-galaxia/',
    url: 'https://github.com/caetano0062/mente-em-galaxia', liga: ['SQL', 'Jornada Tech AWS', 'Fundamentals of Machine Learning and Artificial Intelligence'] },
  // Sem url: o repositório é privado, então a ficha não mostra link de código.
  { nome: 'Juman Byte', texto: 'Jogo 3D de ação feito em grupo. Minha parte foi o combate: espada, vida, inimigos que perseguem o jogador, o chefão e a seta que aponta onde ele está.',
    stack: 'Unity 6, C#, NavMesh, Input System', liga: [] },
];

const CARGOS = [
  { nome: 'Kaizen Solutions', titulo: 'Analista de Sistemas e Dados WMS', info: 'Kaizen Solutions, nov 2025 até hoje', sol: true,
    liga: ['SQL', 'PostgreSQL', 'TypeScript', 'Winthor', 'Sankhya', 'Descomplicando WMS, Masterclass'] },
  { nome: 'Jornada Tech AWS', titulo: 'Trainee em IA generativa', info: 'Jornada Tech AWS, Santander Open Academy, mai a jul 2026', sol: true,
    liga: ['AWS', 'Amazon Bedrock', 'EC2', 'AWS Cloud Practitioner Essentials'] },
  { nome: 'Fortbras', titulo: 'Analista de TI', info: 'Fortbras, abr 2024 a nov 2025', liga: ['Winthor'] },
  { nome: 'Metacom', titulo: 'Cadista', info: 'Metacom Telecomunicações, ago 2021 a ago 2023', liga: [] },
];

const CONTATOS = [
  { nome: 'LinkedIn', info: 'Fale comigo por lá', url: 'https://www.linkedin.com/in/felipecaetanobastos/' },
  { nome: 'Instagram', info: '@caetano_basto', url: 'https://www.instagram.com/caetano_basto?jplx=NGJvcms5NmxwNDcz' },
  { nome: 'Over', info: 'Playboi Carti, no Spotify', url: 'https://open.spotify.com/track/08dz3ygXyFur6bL7Au8u8J' },
];

const el = (tag, texto) => { const e = document.createElement(tag); if (texto) e.textContent = texto; return e; };
export const link = (texto, url) => {
  const a = el('a', texto); a.href = url; a.target = '_blank'; a.rel = 'noopener'; return a;
};

export function lerPlanetas() {
  const detalhes = [...document.querySelectorAll('.conteudo details')];
  const lista = [];
  const criar = (orbita, p) => lista.push({ orbita, liga: [], info: '', titulo: p.nome, ...p });

  CARGOS.forEach((c, i) => criar('experiencias', { ...c, corpo: () =>
    [...detalhes[i].children].filter((e) => !e.matches('summary, br') && !e.querySelector('picture')).map((e) => e.cloneNode(true)) }));

  PROJETOS.forEach((p) => criar('projetos', { ...p, sol: true, info: p.stack, corpo: () => {
    const l = el('p'); if (p.site) l.append(link('Abrir o projeto', p.site), ' · '); l.append(p.url ? link('Abrir no GitHub', p.url) : 'Código em repositório privado'); return [el('p', p.texto), l];
  } }));

  Object.entries(STACK).forEach(([grupo, nomes]) => nomes.forEach((nome) =>
    criar('stack', { nome, info: grupo, corpo: () => [] })));

  const aws = /AWS|IA/;
  detalhes[4].querySelectorAll('tr:has(td)').forEach((tr) => {
    const [curso, emissor, credencial] = tr.children;
    const nome = curso.textContent;
    criar('cursos', { nome, info: emissor.textContent, liga: aws.test(nome) ? ['AWS'] : [], corpo: () => {
      const p = el('p'); p.append(link('Ver credencial', credencial.querySelector('a').href)); return [p];
    } });
  });
  detalhes[4].querySelectorAll('li').forEach((li) => {
    const [nome, ...resto] = li.textContent.split(/, (?=AWS|Alura|OneBitCode|em curso)/);
    // "PostgreSQL" também é um item da stack; o emissor no nome separa os dois.
    criar('cursos', { nome: nome === 'PostgreSQL' ? 'PostgreSQL, Alura' : nome, titulo: nome, info: resto.join(', '),
      liga: /PostgreSQL/.test(nome) ? ['PostgreSQL', 'SQL'] : /Machine/.test(nome) ? ['AWS'] : [], corpo: () => [] });
  });

  CONTATOS.forEach((c) => criar('contato', { ...c, corpo: () => {
    const p = el('p'); p.append(link(`Abrir ${c.nome}`, c.url)); return [p];
  } }));

  // Posição na órbita e ligações nos dois sentidos.
  const porNome = new Map(lista.map((p) => [p.nome, p]));
  lista.forEach((p) => { p.ligados = new Set(); });
  lista.forEach((p) => p.liga.forEach((n) => {
    const q = porNome.get(n); if (q) { p.ligados.add(q); q.ligados.add(p); }
  }));
  ORBITAS.forEach((o, k) => {
    const itens = lista.filter((p) => p.orbita === o.id);
    itens.forEach((p, i) => {
      p.raio = o.raio + Math.sin(i * 2.4) * 0.09;
      p.ang = (i / itens.length) * Math.PI * 2 + k * 1.1 + Math.sin(i * 5.1) * 0.12;
      p.alt = Math.sin(i * 3.7 + k) * 0.07;
      p.vel = o.vel;
    });
    o.itens = itens;
  });
  return lista;
}

// Ficha técnica, lida do texto alternativo da imagem da página.
export function lerFicha() {
  const alt = document.querySelector('img[src*="/ficha-"]').alt;
  return [...alt.matchAll(/(nome|atuacao|empresa|cidade|formacao|conclusao|destaque): (.*?)\.(?= \w+: |$)/g)].map((m) => [m[1], m[2]]);
}
