(() => {
  const secao = document.getElementById('promocao-faixa');
  if (!secao) return;

  const proximaFaixa = secao.dataset.proximaFaixa || '';
  const chaveDispensa = `beever:trilha:promocao-faixa:${proximaFaixa}:dispensada`;
  const card = document.getElementById('promocao-faixa-card');
  const banner = document.getElementById('promocao-faixa-banner');
  const btnDesbloquear = document.getElementById('btn-desbloquear-faixa');
  const btnDesbloquearBanner = document.getElementById('btn-desbloquear-faixa-banner');
  const btnAdiar = document.getElementById('btn-adiar-faixa');
  const erro = document.getElementById('promocao-faixa-erro');
  const csrfToken = document.body.dataset.csrfToken || '';

  const ehDialogo = card?.tagName === 'DIALOG';

  function mostrarBanner() {
    secao.classList.remove('border-ambar', 'shadow-md');
    secao.classList.add('border-linha');
    if (card) {
      if (ehDialogo) {
        if (card.open) card.close();
      } else {
        card.classList.add('hidden');
      }
    }
    if (banner) {
      banner.classList.remove('hidden');
      banner.classList.add('flex');
    }
  }

  function mostrarCard() {
    secao.classList.add('border-ambar', 'shadow-md');
    secao.classList.remove('border-linha');
    if (card) {
      if (ehDialogo) {
        if (!card.open) card.showModal();
      } else {
        card.classList.remove('hidden');
      }
    }
    if (banner) {
      banner.classList.add('hidden');
      banner.classList.remove('flex');
    }
  }

  if (localStorage.getItem(chaveDispensa) === '1') {
    mostrarBanner();
  } else {
    mostrarCard();
  }

  btnAdiar?.addEventListener('click', () => {
    localStorage.setItem(chaveDispensa, '1');
    mostrarBanner();
  });

  if (ehDialogo) {
    card.addEventListener('cancel', (e) => {
      e.preventDefault();
      localStorage.setItem(chaveDispensa, '1');
      mostrarBanner();
    });
  }

  async function desbloquear(botao) {
    if (!botao) return;
    botao.disabled = true;
    botao.setAttribute('aria-busy', 'true');
    if (erro) {
      erro.textContent = '';
      erro.classList.add('hidden');
    }

    try {
      const resposta = await fetch('/trilha/desbloquear-faixa', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfToken,
        },
        body: JSON.stringify({}),
      });

      const dados = await resposta.json().catch(() => ({}));
      if (!resposta.ok) {
        throw new Error(dados.erro || 'Não foi possível desbloquear a próxima faixa agora.');
      }

      localStorage.removeItem(chaveDispensa);
      window.location.reload();
    } catch (e) {
      if (erro) {
        erro.textContent = e.message || 'Não foi possível desbloquear a próxima faixa agora.';
        erro.classList.remove('hidden');
      }
      botao.disabled = false;
      botao.removeAttribute('aria-busy');
    }
  }

  btnDesbloquear?.addEventListener('click', () => desbloquear(btnDesbloquear));
  btnDesbloquearBanner?.addEventListener('click', () => desbloquear(btnDesbloquearBanner));
})();
