// Duas portas para o mesmo conteúdo: a galáxia (casa do site) e o currículo, uma página simples de ler.
// Sem WebGL ou sem JavaScript, o currículo aparece sozinho.
import { alternarMusica, prepararMusica } from './musica.js';

const raiz = document.documentElement, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pagina = $('.pagina'), botoes = $$('[data-explorar]'), naGalaxia = () => raiz.classList.contains('explorando');
let galaxia = null, volta = 0;

/* ---------- paletas ---------- */
const CORES = { nebulosa: ['Nebulosa', '#7361b3', '#e9c79a'], aurora: ['Aurora', '#1f8f74', '#8a6bd0'], crepusculo: ['Crepúsculo', '#334352', '#a3cbd9'] };
function seletor() {
  const g = document.createElement('div'); g.className = 'cores'; g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'Paleta de cores');
  Object.entries(CORES).forEach(([id, [nome, a, b]]) => {
    const bt = document.createElement('button'); bt.type = 'button'; bt.dataset.cor = id; bt.title = nome; bt.setAttribute('aria-label', nome);
    bt.style.setProperty('--a', a); bt.style.setProperty('--b', b); bt.addEventListener('click', () => trocarCores(id)); g.append(bt);
  });
  return g;
}
function trocarCores(id, semOnda) {
  raiz.dataset.cores = id; try { localStorage.setItem('cores', id); } catch { /* navegador sem armazenamento */ }
  $$('[data-cor]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.cor === id)));
  galaxia?.cores(id, semOnda);
}
const coresAtuais = () => (CORES[raiz.dataset.cores] ? raiz.dataset.cores : 'nebulosa');
$('.barra').append(seletor()); trocarCores(coresAtuais());

/* ---------- currículo ---------- */
const irPara = (id) => document.getElementById(id)?.scrollIntoView({ behavior: calmo ? 'auto' : 'smooth' });
// Marca no menu a seção que está sendo lida.
const abas = $$('.barra nav a'), visiveis = new Set();
const olho = new IntersectionObserver((l) => {
  l.forEach((x) => (x.isIntersecting ? visiveis.add(x.target.id) : visiveis.delete(x.target.id)));
  abas.forEach((a) => { if (visiveis.has(a.hash.slice(1))) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
}, { rootMargin: '-35% 0px -60% 0px' });
$$('.cap').forEach((c) => olho.observe(c));
$$('.tec').forEach((b) => b.addEventListener('click', () => galaxia?.abrir(b.textContent)));

// PDF: sai só o que está aberto na tela, para caber em poucas páginas (regras em @media print).
$$('[data-imprimir]').forEach((b) => b.addEventListener('click', () => print()));

/* ---------- galáxia ---------- */
const abrirCurriculo = () => { raiz.classList.remove('explorando', 'abrindo'); pagina.inert = false; };
if (naGalaxia()) pagina.inert = true;
async function abrirGalaxia() {
  try {
    const [{ criarNebulosa }] = await Promise.all([import('./nebulosa.js'), document.fonts.load('600 40px "Neb Titulo"').then(() => document.fonts.ready)]);
    galaxia = criarNebulosa({
      alternarMusica, aoTrocarCores: trocarCores,
      aoExplorar() { volta = scrollY; raiz.classList.add('explorando'); pagina.inert = true; if (location.hash) history.pushState(null, '', location.pathname); },
      aoVoltar(id) {
        if (!location.hash) history.pushState(null, '', '#curriculo');
        abrirCurriculo(); scrollTo({ top: volta, behavior: 'instant' });
        if (id) irPara(id); else $('.ir-galaxia').focus({ preventScroll: true });
      },
      aoPerder() { galaxia = null; botoes.forEach((b) => { b.hidden = true; }); abrirCurriculo(); },
    });
    if (!galaxia) { abrirCurriculo(); return; }
    $('.neb-topo').prepend(seletor()); trocarCores(coresAtuais(), true);
    // O Spotify só é chamado quando há intenção de ouvir.
    ['pointerenter', 'focus'].forEach((n) => $('[data-musica]').addEventListener(n, prepararMusica, { once: true }));
    galaxia.entrar(naGalaxia());
    botoes.forEach((b) => { b.hidden = false; b.addEventListener('click', () => galaxia?.explorar()); });
    $('.usado').hidden = false;
    // O botão "voltar" do navegador alterna entre o currículo e a galáxia.
    addEventListener('popstate', () => { if (!galaxia) return; if (location.hash && naGalaxia()) galaxia.lerPagina(); else if (!location.hash && !naGalaxia()) galaxia.explorar(); });
  } catch (erro) { console.error(erro); galaxia = null; $('.neb')?.remove(); abrirCurriculo(); }
}
abrirGalaxia();
setTimeout(() => raiz.classList.remove('abrindo'), 5200);
