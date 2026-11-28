// Ordene a Prioridade (RF-JOG-06). JS puro na página, como os outros jogos.
//
// A lista chega embaralhada do servidor e o jogador a arruma com as setas de
// subir e descer. Quem confere é o servidor, que conta os pares fora de ordem
// (RN-007) — daqui sai só a lista de ids na ordem escolhida.
import { abrirPartida, concluirPartida, mostrarErro, mostrarProgresso, salvarProgresso } from './partida.js';
import { elementoIcone } from './icones.js';

const enunciado = document.getElementById('ordene-enunciado');
const lista = document.getElementById('ordene-itens');
const botaoConfirmar = document.getElementById('ordene-confirmar');
const aviso = document.getElementById('ordene-aviso');

const CLASSES_DA_SETA =
  'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-pilula border-2 border-linha bg-white text-tinta transition hover:border-ambar focus-visible:outline-[3px] focus-visible:outline-tinta focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-40';

let itens = [];
let token = null;

function anunciar(mensagem) {
  aviso.textContent = mensagem;
}

function mover(posicao, destino) {
  if (destino < 0 || destino >= itens.length) return;

  [itens[posicao], itens[destino]] = [itens[destino], itens[posicao]];
  desenhar(true);
  salvarProgresso(itens.map((item) => item.id));
  anunciar(`${itens[destino].texto} agora está na posição ${destino + 1} de ${itens.length}.`);

  // Desenhar troca os botões por outros novos; o foco volta para a seta que o
  // jogador acabou de usar, senão o teclado cai fora da lista a cada troca.
  const direcao = destino < posicao ? 'subir' : 'descer';
  document.querySelector(`[data-${direcao}="${destino}"]`)?.focus();
}

function criarSeta(posicao, direcao) {
  const botao = document.createElement('button');
  const paraCima = direcao === 'subir';

  botao.type = 'button';
  botao.append(elementoIcone(paraCima ? 'setaAcima' : 'setaAbaixo', 'h-5 w-5'));
  botao.className = CLASSES_DA_SETA;
  botao.dataset[direcao] = String(posicao);
  botao.setAttribute('aria-label', `${paraCima ? 'Subir' : 'Descer'} ${itens[posicao].texto}`);
  botao.disabled = paraCima ? posicao === 0 : posicao === itens.length - 1;
  botao.addEventListener('click', () => mover(posicao, paraCima ? posicao - 1 : posicao + 1));
  return botao;
}

function prefereMenosMovimento() {
  return (
    document.body?.classList?.contains('a11y-movimento-reduzido') ||
    document.documentElement?.classList?.contains('a11y-movimento-reduzido') ||
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  );
}

function criarLinha(item, posicao) {
  const linha = document.createElement('li');
  const numero = document.createElement('span');
  const texto = document.createElement('span');
  const setas = document.createElement('div');

  linha.className = 'flex items-center gap-3 rounded-favo border-2 border-linha bg-white p-3';
  linha.dataset.itemId = String(item.id);
  numero.className = 'font-display text-xl text-tinta-suave tabular-nums';
  numero.textContent = `${posicao + 1}º`;
  texto.className = 'flex-1 font-medium text-tinta';
  texto.textContent = item.texto;
  setas.className = 'flex shrink-0 gap-2';
  setas.append(criarSeta(posicao, 'subir'), criarSeta(posicao, 'descer'));

  linha.append(numero, texto, setas);
  return linha;
}

function desenhar(animar = false) {
  const primeiras = new Map();
  if (animar && !prefereMenosMovimento()) {
    lista.querySelectorAll('[data-item-id]').forEach((el) => {
      primeiras.set(el.dataset.itemId, el.getBoundingClientRect());
    });
  }

  lista.replaceChildren(...itens.map((item, posicao) => criarLinha(item, posicao)));

  if (!primeiras.size) return;

  lista.querySelectorAll('[data-item-id]').forEach((el) => {
    const antes = primeiras.get(el.dataset.itemId);
    if (!antes) return;
    const depois = el.getBoundingClientRect();
    const deltaY = antes.top - depois.top;
    if (Math.abs(deltaY) < 1) return;

    el.style.transition = 'none';
    el.style.transform = `translateY(${deltaY}px)`;
    el.style.zIndex = deltaY !== 0 ? '1' : '';
    // força reflow
    void el.offsetWidth; // eslint-disable-line no-unused-expressions
    el.style.transition = 'transform 220ms ease';
    el.style.transform = '';

    const limpar = () => {
      el.style.transition = '';
      el.style.transform = '';
      el.style.zIndex = '';
    };
    el.addEventListener('transitionend', limpar, { once: true });
    setTimeout(limpar, 260);
  });
}

botaoConfirmar.addEventListener('click', async () => {
  botaoConfirmar.disabled = true;
  botaoConfirmar.textContent = 'Enviando…';

  try {
    await concluirPartida(token, itens.map((item) => item.id));
  } catch (erro) {
    mostrarErro(erro.message);
  }
});

async function comecar() {
  try {
    const partida = await abrirPartida();

    token = partida.token;
    itens = partida.conteudo.itens;
    // Quem voltou encontra a lista na ordem em que a deixou (RF-JOG-07). O
    // servidor reembaralha a cada abertura, então a ordem salva manda.
    const ordemSalva = partida.estado?.respostas;
    if (Array.isArray(ordemSalva) && ordemSalva.length === itens.length) {
      itens = ordemSalva.map((id) => itens.find((item) => item.id === id)).filter(Boolean);
      if (itens.length !== ordemSalva.length) itens = partida.conteudo.itens;
    }
    enunciado.textContent = partida.conteudo.enunciado;

    desenhar();
    // A lista já nasce inteira: o progresso aqui é a ordem estar decidida, e
    // não itens respondidos um a um.
    mostrarProgresso(`${itens.length} itens para ordenar`, 0, itens.length);
    enunciado.focus?.();
  } catch (erro) {
    mostrarErro(erro.message);
  }
}

comecar();
