/**
 * Galeria pública: lightbox com navegação e transição lateral.
 * Suporta imagens e vídeos, sem dependências externas.
 */
(() => {
  const lightbox = document.getElementById('galeria-lightbox');
  const lightboxImagem = document.getElementById('galeria-lightbox-imagem');
  const lightboxVideo = document.getElementById('galeria-lightbox-video');
  const lightboxLegenda = document.getElementById('galeria-lightbox-legenda');
  const lightboxLegendaWrap = document.getElementById('galeria-lightbox-legenda-wrap');
  const botaoFechar = document.getElementById('galeria-lightbox-fechar');
  const botaoAnterior = document.getElementById('galeria-lightbox-anterior');
  const botaoProxima = document.getElementById('galeria-lightbox-proxima');
  const gatilhos = Array.from(document.querySelectorAll('.galeria-abrir'));

  let ultimoGatilho = null;
  let indiceAtual = 0;
  let animando = false;

  function atualizarNavegacao() {
    const varios = gatilhos.length > 1;
    botaoAnterior?.classList.toggle('hidden', !varios);
    botaoProxima?.classList.toggle('hidden', !varios);
  }

  function midiaAtual() {
    if (lightboxVideo && !lightboxVideo.classList.contains('hidden')) return lightboxVideo;
    return lightboxImagem;
  }

  function limparVideo() {
    if (!lightboxVideo) return;
    lightboxVideo.onloadeddata = null;
    lightboxVideo.pause();
    lightboxVideo.removeAttribute('src');
    lightboxVideo.load();
    lightboxVideo.classList.add('hidden');
    lightboxVideo.style.transform = '';
    lightboxVideo.style.opacity = '';
  }

  function limparImagem() {
    if (!lightboxImagem) return;
    lightboxImagem.onload = null;
    lightboxImagem.src = '';
    lightboxImagem.classList.add('hidden');
    lightboxImagem.style.transform = '';
    lightboxImagem.style.opacity = '';
  }

  function carregarMidia({ el, tipo, src, alt }, pronto) {
    if (!el) return;
    let feito = false;
    const concluir = () => {
      if (feito) return;
      feito = true;
      pronto();
    };
    if (tipo === 'video') {
      el.onloadeddata = concluir;
      el.src = src;
      el.load();
      if (el.readyState >= 2) concluir();
      return;
    }
    el.onload = concluir;
    el.alt = alt;
    el.src = src;
    if (el.complete && el.naturalWidth > 0) concluir();
  }

  function semTransicao(el, fn) {
    const anterior = el.style.transition;
    el.style.transition = 'none';
    fn();
    void el.offsetWidth; // eslint-disable-line no-unused-expressions
    el.style.transition = anterior;
  }

  function navegarPara(indice, direcao = 0) {
    if (!gatilhos.length || animando) return;
    const total = gatilhos.length;
    indiceAtual = (indice + total) % total;
    const gatilho = gatilhos[indiceAtual];
    const tipo = gatilho.dataset.tipo || 'imagem';
    const src = gatilho.dataset.src || gatilho.dataset.imagem || '';
    const legenda = gatilho.dataset.legenda || '';
    const alt = gatilho.dataset.alt || 'Arte da galeria do Beever';

    const antiga = midiaAtual();
    const proxima = tipo === 'video' ? lightboxVideo : lightboxImagem;
    if (!proxima) return;

    if (lightboxLegenda) lightboxLegenda.textContent = legenda;
    if (lightboxLegendaWrap) lightboxLegendaWrap.classList.toggle('hidden', !legenda);

    const saidaX = direcao > 0 ? '-48px' : '48px';
    const entradaX = direcao > 0 ? '48px' : '-48px';

    const mostrarProxima = () => {
      if (antiga && antiga !== proxima) {
        antiga.classList.add('hidden');
        antiga.style.transform = '';
        antiga.style.opacity = '';
        if (antiga === lightboxVideo) limparVideo(); else limparImagem();
      }
      if (proxima === lightboxVideo) limparImagem(); else limparVideo();
      proxima.classList.remove('hidden');

      semTransicao(proxima, () => {
        proxima.style.opacity = '0';
        proxima.style.transform = direcao ? `translateX(${entradaX})` : 'translateX(0)';
      });

      const revelar = () => {
        proxima.style.opacity = '1';
        proxima.style.transform = 'translateX(0)';
        if (direcao) {
          let concluido = false;
          const fim = () => {
            if (concluido) return;
            concluido = true;
            animando = false;
          };
          proxima.addEventListener('transitionend', fim, { once: true });
          setTimeout(fim, 350);
        }
      };

      carregarMidia({ el: proxima, tipo, src, alt }, revelar);
    };

    if (!direcao || !antiga || antiga.classList.contains('hidden')) {
      mostrarProxima();
      return;
    }

    animando = true;
    let saiu = false;
    antiga.style.opacity = '0';
    antiga.style.transform = `translateX(${saidaX})`;
    const aposSaida = () => {
      if (saiu) return;
      saiu = true;
      mostrarProxima();
    };
    antiga.addEventListener('transitionend', aposSaida, { once: true });
    setTimeout(aposSaida, 320);
  }

  function abrirLightbox(gatilho) {
    if (!lightbox) return;
    ultimoGatilho = gatilho;
    indiceAtual = Math.max(0, gatilhos.indexOf(gatilho));
    atualizarNavegacao();
    animando = false;
    limparImagem();
    limparVideo();
    navegarPara(indiceAtual, 0);

    lightbox.classList.remove('hidden');
    lightbox.classList.add('flex');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    botaoFechar?.focus();
  }

  function fecharLightbox() {
    if (!lightbox || lightbox.classList.contains('hidden')) return;
    lightbox.classList.add('hidden');
    lightbox.classList.remove('flex');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    limparImagem();
    limparVideo();
    animando = false;
    if (ultimoGatilho) ultimoGatilho.focus();
  }

  function navegar(delta) {
    if (lightbox?.classList.contains('hidden')) return;
    navegarPara(indiceAtual + delta, delta);
  }

  gatilhos.forEach((gatilho) => {
    gatilho.addEventListener('click', () => abrirLightbox(gatilho));
  });

  botaoFechar?.addEventListener('click', fecharLightbox);
  botaoAnterior?.addEventListener('click', () => navegar(-1));
  botaoProxima?.addEventListener('click', () => navegar(1));

  lightbox?.addEventListener('click', (event) => {
    if (event.target === lightbox) fecharLightbox();
  });

  document.addEventListener('keydown', (event) => {
    if (lightbox?.classList.contains('hidden')) return;
    if (event.key === 'Escape') fecharLightbox();
    if (event.key === 'ArrowLeft') navegar(-1);
    if (event.key === 'ArrowRight') navegar(1);
  });
})();
