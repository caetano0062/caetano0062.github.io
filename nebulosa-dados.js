// Lê o conteúdo da própria página e monta anéis, estrelas e ligações.
// Para mudar texto, projeto ou curso, edite só o index.html.
export const ORBITAS = [
  { id: 'experiencias', nome: 'Experiência', raio: 1.6, vel: 0.05 },
  { id: 'projetos', nome: 'Projetos', raio: 2.1, vel: 0.042 },
  { id: 'stack', nome: 'Stack', raio: 2.75, vel: 0.034 },
  { id: 'cursos', nome: 'Cursos', raio: 3.45, vel: 0.027 },
  { id: 'contato', nome: 'Contato', raio: 4.2, vel: 0.021 },
];
const $ = (s, e = document) => e.querySelector(s);

export const PERFIL = {
  nome: $('.retrato').alt.replace('Foto de ', ''), resumo: 'Engenheiro de Software · Dados · AWS',
  bio: $('.bio').textContent, foto: 'foto.jpg',
};

const el = (tag, texto) => { const e = document.createElement(tag); if (texto) e.textContent = texto; return e; };
export const link = (texto, url) => { const a = el('a', texto); a.href = url; a.target = '_blank'; a.rel = 'noopener'; return a; };

export function lerPlanetas() {
  const lista = [];
  ORBITAS.forEach((o, k) => {
    const secao = document.getElementById(o.id);
    o.sql = secao.dataset.sql; o.linhas = +secao.dataset.linhas;
    o.itens = [...secao.querySelectorAll('article[data-nome]')].map((e, i, todos) => {
      const d = e.dataset, corpo = $('[data-corpo]', e), url = $(':scope > a', e);
      const p = {
        e, orbita: o.id, nome: d.nome, info: d.info || '', sol: 'sol' in d, titulo: d.titulo || $('h3', e)?.textContent || d.nome,
        liga: (d.liga || '').split(';').filter(Boolean),
        corpo: () => {
          if (corpo) return [...corpo.cloneNode(true).children];
          if (!url) return [];
          const q = el('p'); q.append(link(`Abrir ${d.nome}`, url.href)); return [q];
        },
      };
      // Posição na órbita: leve irregularidade, para não parecer relógio.
      p.raio = o.raio + Math.sin(i * 2.4) * 0.09;
      // Os dois primeiros cargos nascem em lados opostos, fora da frente do nome.
      const vez = o.id === 'experiencias' ? [1.15, 3.15, 2.15, 0.15][i] ?? i : i;
      p.ang = (vez / todos.length) * Math.PI * 2 + k * 1.1 + Math.sin(i * 5.1) * 0.12;
      p.alt = Math.sin(i * 3.7 + k) * 0.07; p.vel = o.vel;
      lista.push(p); return p;
    });
  });
  // Ligações nos dois sentidos.
  const porNome = new Map(lista.map((p) => [p.nome, p]));
  lista.forEach((p) => { p.ligados = new Set(); });
  lista.forEach((p) => p.liga.forEach((n) => { const q = porNome.get(n); if (q) { p.ligados.add(q); q.ligados.add(p); } }));
  return lista;
}

export const lerFicha = () => [...document.querySelectorAll('.ficha dt')].map((dt) => [dt.dataset.campo, dt.nextElementSibling.textContent]);
