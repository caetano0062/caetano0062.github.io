// Player oficial do Spotify com uma lista de músicas. Ele é preparado escondido
// logo depois que o site abre, para o clique em "Música" só precisar dar o play.
// A primeira da lista é a principal. O código vem do link: open.spotify.com/track/CÓDIGO
const MUSICAS = [
  { nome: 'EA', artista: 'Young Nudy, 21 Savage', id: '68MTDH8Kk4jBEV1ah0n89s' },
  { nome: 'Location', artista: 'Playboi Carti', id: '3yk7PJnryiJ8mAPqsrujzf' },
  { nome: 'Redemption', artista: 'Kidwild, Nemzzz', id: '4YnC3EgoRzP14QXVDBuTfF' },
  { nome: 'Magnolia', artista: 'Playboi Carti', id: '1e1JKLEDKP7hEQzJfNAgPl' },
  { nome: 'prove them wrong', artista: 'klmhonos', id: '2AHoPi96nerLrEyPiI6QHu' },
  { nome: 'Over', artista: 'Playboi Carti', id: '08dz3ygXyFur6bL7Au8u8J' },
];
const uri = (i) => `spotify:track:${MUSICAS[i].id}`;

let caixa = null;
let controle = null;
let pronto = false;
let aberta = false;
let comecou = false;
let atual = 0;
let ultima = 0; // última posição ouvida, para perceber o fim da faixa

const tocar = () => { if (comecou) controle.resume(); else controle.play(); comecou = true; };

function mostrar(sim) {
  aberta = sim;
  caixa.classList.toggle('aberta', sim);
  caixa.inert = !sim;
  document.querySelectorAll('[data-musica]').forEach((b) => b.setAttribute('aria-pressed', String(sim)));
}

function pintar() {
  caixa.querySelector('[data-lista-musicas]').textContent = `${atual + 1} de ${MUSICAS.length} · lista`;
  caixa.querySelectorAll('li button').forEach((b, i) => b.setAttribute('aria-current', String(i === atual)));
}

function trocar(i) {
  atual = (i + MUSICAS.length) % MUSICAS.length;
  pintar();
  if (!controle) return;
  pronto = false; comecou = false; ultima = 0;
  controle.loadUri(uri(atual)); // o evento "ready" dá o play
}

function aoTocar({ data }) {
  if (!pronto || !comecou || !data.duration) return;
  const acabou = ultima > data.duration - 1500 && (data.position >= data.duration - 100 || (data.isPaused && data.position < 100));
  ultima = data.position;
  if (acabou) trocar(atual + 1);
}

export function prepararMusica() {
  if (caixa) return;
  caixa = document.createElement('section');
  caixa.className = 'musica';
  caixa.setAttribute('aria-label', 'Música');
  caixa.innerHTML = `
<div class="musica-topo"><div><p>Carregando a música…</p></div><button type="button" data-fechar-musica aria-label="Fechar música">✕</button></div>
<div class="musica-pe">
  <button type="button" data-anterior aria-label="Música anterior"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2h2v12H2zM14 2v12L5 8z"/></svg></button>
  <button type="button" data-lista-musicas aria-expanded="false"></button>
  <button type="button" data-proxima>Próxima <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M12 2h2v12h-2zM2 2l9 6-9 6z"/></svg></button>
</div>
<ol hidden></ol>`;
  const $ = (s) => caixa.querySelector(s);
  const lista = $('ol');
  MUSICAS.forEach((m, i) => {
    const li = document.createElement('li'), b = document.createElement('button'), artista = document.createElement('small');
    b.type = 'button'; b.textContent = m.nome; artista.textContent = m.artista; b.append(artista);
    b.addEventListener('click', () => { if (i !== atual) trocar(i); });
    li.append(b); lista.append(li);
  });
  $('[data-fechar-musica]').addEventListener('click', alternarMusica);
  $('[data-anterior]').addEventListener('click', () => trocar(atual - 1));
  $('[data-proxima]').addEventListener('click', () => trocar(atual + 1));
  $('[data-lista-musicas]').addEventListener('click', (e) => {
    lista.hidden = !lista.hidden; e.currentTarget.setAttribute('aria-expanded', String(!lista.hidden));
  });
  caixa.inert = true;
  document.body.append(caixa);
  pintar();

  window.onSpotifyIframeApiReady = (api) => {
    const alvo = $('.musica-topo p');
    api.createController(alvo, { uri: uri(atual), width: '100%', height: 80, theme: 'dark' }, (c) => {
      controle = c;
      c.addListener('ready', () => { pronto = true; if (aberta && !comecou) tocar(); });
      c.addListener('playback_update', aoTocar);
    });
  };
  const s = document.createElement('script');
  s.src = 'https://open.spotify.com/embed/iframe-api/v1';
  s.onerror = () => { $('.musica-topo p').textContent = 'O Spotify não abriu aqui.'; };
  document.head.append(s);
}

export function alternarMusica() {
  prepararMusica();
  mostrar(!aberta);
  if (!pronto) return;
  if (aberta) tocar(); else controle.pause();
}
