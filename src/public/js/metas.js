// Conclusão de meta sem sair da página: se não puder concluir, a borda pisca em vermelho.
import { mensagemDeErro, mostrarToast } from './notificacoes.js';

const formularios = document.querySelectorAll('form[action^="/metas/"][action$="/concluir"]');

formularios.forEach((form) => {
  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();

    const bloco = form.closest('[data-meta-bloco]');
    const card = bloco?.querySelector('article');
    const botao = form.querySelector('button[type="submit"], [type="submit"]');
    const token =
      form.querySelector('input[name="_csrf"]')?.value ?? document.body?.dataset.csrfToken ?? '';

    if (botao) botao.disabled = true;

    try {
      const resposta = await fetch(form.action, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'X-CSRF-Token': token,
        },
        silenciarNotificacao: true,
      });

      if (resposta.ok) {
        window.location.reload();
        return;
      }

      if (resposta.status >= 400 && resposta.status < 500) {
        if (card) {
          card.classList.remove('meta-erro-borda');
          // Reinicia a animação quando a pessoa clica de novo.
          void card.offsetWidth;
          card.classList.add('meta-erro-borda');
        }
        return;
      }

      let dados = null;
      try {
        dados = await resposta.clone().json();
      } catch {
        // Sem corpo JSON: cai na mensagem padrão.
      }
      mostrarToast(mensagemDeErro(dados, resposta.status), 'erro');
    } catch {
      mostrarToast('Não foi possível falar com o Beever. Confira sua conexão e tente de novo.', 'erro');
    } finally {
      if (botao) botao.disabled = false;
    }
  });
});
