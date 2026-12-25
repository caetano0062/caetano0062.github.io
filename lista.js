// "Ver em lista": a galáxia inteira como página de leitura, para quem prefere rolar
// a tela em vez de explorar. Usa os mesmos dados; não há texto repetido aqui.
import { ORBITAS, PERFIL, lerFicha, link } from './nebulosa-dados.js';
import { OBJETIVOS, AREAS } from './constelacao.js';

const no = (tag, classe, ...filhos) => {
  const e = document.createElement(tag); if (classe) e.className = classe; e.append(...filhos); return e;
};
const GRUPOS = { backend: 'Backend', banco: 'Banco de dados', cloud: 'Cloud', 'erp/wms': 'ERP e WMS' };
const COMANDOS = {
  ficha: "select * from perfil where usuario = 'caetano0062';", objetivos: 'select nome, areas from objetivos;',
  experiencias: 'select * from experiencias order by inicio desc;', projetos: 'select * from projetos;', stack: 'select * from stack order by categoria;',
  cursos: 'select curso, emissor, credencial from cursos;', contato: 'select * from contato where ativo = true;',
};

export function criarLista({ aoFechar }) {
  const itens = (id) => ORBITAS.find((o) => o.id === id).itens;
  const tela = no('section', 'leitura'); tela.hidden = true;
  tela.setAttribute('role', 'dialog'); tela.setAttribute('aria-modal', 'true'); tela.setAttribute('aria-label', 'Perfil em lista');

  /* ---------- Barra fixa: índice e volta ---------- */
  const indice = no('nav', 'leitura-indice'); indice.setAttribute('aria-label', 'Seções da lista');
  const voltar = no('button', 'leitura-voltar', 'Voltar', no('span', '', ' para a galáxia')); voltar.type = 'button'; voltar.addEventListener('click', () => aoFechar());
  const barra = no('div', 'leitura-barra', no('div', '', indice, voltar));

  /* ---------- Topo ---------- */
  const foto = no('img'); foto.src = PERFIL.foto; foto.alt = `Foto de ${PERFIL.nome}`;
  const nome = no('h1', '', PERFIL.nome); nome.tabIndex = -1;
  const atalhos = no('p', 'leitura-atalhos', ...itens('contato').slice(0, 2).map((c) => link(c.nome, c.url)), link('GitHub', 'https://github.com/caetano0062'));
  const topo = no('header', 'leitura-topo', foto, no('div', '', nome, no('p', 'leitura-cargo', PERFIL.resumo), no('p', '', PERFIL.bio), atalhos));

  /* ---------- Seções ---------- */
  const secoes = [];
  const secao = (id, titulo, total, ...filhos) => {
    const h = no('h2', '', titulo); h.id = `lista-${id}`; h.tabIndex = -1;
    const s = no('section', 'leitura-secao', no('div', 'leitura-faixa', h, no('span', '', total)), no('code', '', COMANDOS[id]), ...filhos);
    s.setAttribute('aria-labelledby', h.id); secoes.push({ id, titulo, s, h }); return s;
  };

  const ficha = no('dl', 'leitura-ficha', ...lerFicha().flatMap(([k, v]) => [no('dt', '', k), no('dd', '', v)]));

  const objetivos = no('div', 'leitura-objetivos', ...OBJETIVOS.map((o) => no('div', '', no('h3', '', o.titulo), no('p', 'leitura-info', o.info),
    no('ul', '', ...o.areas.map((a) => no('li', '', no('b', '', a), ` ${AREAS[a].texto}`))))));

  // Tudo já vem aberto: quem está aqui quer ler, não caçar botão. Dá para recolher.
  const cargos = no('div', '', ...itens('experiencias').map((p) => {
    const [empresa, periodo] = [p.info.slice(0, p.info.lastIndexOf(', ')), p.info.slice(p.info.lastIndexOf(', ') + 2)];
    const d = no('details', 'leitura-cargo-aba', no('summary', '', no('h3', '', p.titulo), no('span', '', empresa), no('time', '', periodo)), no('div', 'leitura-texto', ...p.corpo()));
    d.open = true; return d;
  }));
  const todas = no('button', 'leitura-recolher', 'Recolher todas'); todas.type = 'button';
  const abas = [...cargos.children], rotular = () => { todas.textContent = abas.some((d) => d.open) ? 'Recolher todas' : 'Abrir todas'; };
  todas.addEventListener('click', () => { const abrir = !abas.some((d) => d.open); abas.forEach((d) => { d.open = abrir; }); rotular(); });
  abas.forEach((d) => d.addEventListener('toggle', rotular));

  const projetos = no('div', 'leitura-projetos', ...itens('projetos').map((p) => no('article', '', no('h3', '', p.nome), ...p.corpo().slice(0, 1), no('p', 'leitura-info', p.info), no('p', '', ...(p.site ? [link('Abrir o projeto', p.site), ' · '] : []), p.url ? link('Ver código no GitHub', p.url) : 'Código em repositório privado'))));

  const stack = no('dl', 'leitura-stack', ...Object.entries(GRUPOS).flatMap(([g, rotulo]) => {
    const nomes = itens('stack').filter((p) => p.info === g).map((p) => no('li', '', p.nome));
    return nomes.length ? [no('dt', '', rotulo), no('dd', '', no('ul', '', ...nomes))] : [];
  }));

  const cursos = no('table', 'leitura-cursos', no('thead', '', no('tr', '', ...['Curso', 'Emissor', 'Credencial'].map((t) => { const th = no('th', '', t); th.scope = 'col'; return th; }))),
    no('tbody', '', ...itens('cursos').map((p) => {
      const credencial = p.corpo()[0]?.querySelector('a');
      return no('tr', '', no('td', '', p.titulo), no('td', '', p.info), no('td', '', credencial || no('span', 'leitura-vazio', '—')));
    })));

  const contato = no('ul', 'leitura-contato', ...itens('contato').map((c) => { const a = link('', c.url); a.append(no('b', '', c.nome), no('span', '', c.info)); return no('li', '', a); }));

  const conteudo = no('div', 'leitura-conteudo', topo,
    secao('ficha', 'Ficha técnica', '1 registro', ficha),
    secao('experiencias', 'Experiência', `${itens('experiencias').length} registros`, todas, cargos),
    secao('projetos', 'Projetos', `${itens('projetos').length} registros`, projetos),
    secao('stack', 'Stack', `${itens('stack').length} registros`, stack),
    secao('cursos', 'Cursos', `${itens('cursos').length} registros`, cursos),
    secao('objetivos', 'Objetivos de carreira', `${OBJETIVOS.length} registros`, objetivos),
    secao('contato', 'Contato', `${itens('contato').length} registros`, contato));
  tela.append(barra, conteudo);

  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  secoes.forEach((x) => {
    x.b = no('button', '', x.titulo.split(' ')[0]); x.b.type = 'button'; indice.append(x.b);
    x.b.addEventListener('click', () => { x.s.scrollIntoView({ behavior: calmo ? 'auto' : 'smooth', block: 'start' }); x.h.focus({ preventScroll: true }); });
  });
  // Marca no índice a seção que está sendo lida.
  let atual = null;
  const marcar = () => {
    const fim = tela.scrollTop + tela.clientHeight >= tela.scrollHeight - 4;
    const x = fim ? secoes.at(-1) : secoes.filter((q) => q.s.getBoundingClientRect().top < 140).at(-1) || null;
    if (x === atual) return; atual = x;
    secoes.forEach((q) => { if (q === x) q.b.setAttribute('aria-current', 'true'); else q.b.removeAttribute('aria-current'); });
    if (x) indice.scrollTo({ left: x.b.offsetLeft - indice.offsetLeft - indice.clientWidth / 2 + x.b.offsetWidth / 2, behavior: calmo ? 'auto' : 'smooth' });
  };
  tela.addEventListener('scroll', marcar, { passive: true });

  return {
    tela,
    get aberta() { return !tela.hidden; },
    abrir() { tela.hidden = false; tela.scrollTop = 0; document.documentElement.classList.add('lendo'); requestAnimationFrame(() => tela.classList.add('visivel')); nome.focus({ preventScroll: true }); marcar(); },
    fechar() { tela.hidden = true; tela.classList.remove('visivel'); document.documentElement.classList.remove('lendo'); },
  };
}
