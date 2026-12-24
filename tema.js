// Dois temas: "nebulosa" é o padrão e abre em toda visita nova; "classico" é a
// página do perfil do GitHub. A escolha vale enquanto a aba estiver aberta.
import { alternarMusica, prepararMusica } from './musica.js';

const raiz = document.documentElement;
const pagina = document.querySelector('.pagina');
const botao = document.getElementById('trocar-tema');
const rotulo = document.getElementById('rotulo-tema');
let galaxia = null;
let trocando = false;

const guardar = (tema) => { try { sessionStorage.setItem('tema', tema); } catch { /* navegador sem armazenamento */ } };
const mostrarPagina = () => { raiz.dataset.tema = 'classico'; pagina.inert = false; };

async function abrirNebulosa(comPagina) {
  rotulo.textContent = 'Abrindo…';
  try {
    const { criarNebulosa } = await import('./nebulosa.js');
    galaxia ??= criarNebulosa({ trocarTema, alternarMusica });
    if (!galaxia) throw new Error('sem WebGL');
    galaxia.entrar(comPagina);
    raiz.dataset.tema = 'nebulosa';
    pagina.inert = true;
    guardar('nebulosa');
    rotulo.textContent = 'Trocar tema';
  } catch (erro) {
    console.error(erro);
    mostrarPagina();
    rotulo.textContent = 'A nebulosa não abriu aqui';
  }
}

async function trocarTema(semAnimar) {
  if (trocando) return;
  trocando = true;
  if (raiz.dataset.tema === 'nebulosa') {
    guardar('classico');
    const saiu = galaxia.sair();
    if (semAnimar !== true) await saiu;
    mostrarPagina();
    botao.focus({ preventScroll: true });
  } else {
    await abrirNebulosa(true);
  }
  trocando = false;
}

botao.addEventListener('click', () => trocarTema());
document.querySelector('.botoes [data-musica]').addEventListener('click', alternarMusica);
if (raiz.dataset.tema === 'nebulosa') abrirNebulosa(false);
else mostrarPagina();

// Espera a abertura da galáxia terminar para não disputar o computador com ela.
setTimeout(prepararMusica, 2500);

