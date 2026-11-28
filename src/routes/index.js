import { Router } from 'express';
import { body, param, query } from 'express-validator';

import * as healthController from '../controllers/healthController.js';
import * as homeController from '../controllers/homeController.js';
import * as paginaController from '../controllers/paginaController.js';
import * as settingsController from '../controllers/settingsController.js';
import { requireLogin, requireOnboarding, requireOnboardingPendente } from '../middlewares/requireOnboarding.js';
import { somentePagina } from '../middlewares/somentePagina.js';
import { validate, validateEnderecoDePagina } from '../middlewares/validate.js';
import { exigirApelidoPublico } from '../services/apelidoPublico.js';
import adminRouter from './admin.js';
import cofreRouter from './cofre.js';
import lojaRouter from './loja.js';
import metasRouter from './metas.js';
import partidasRouter from './partidas.js';
import perfilRouter from './perfil.js';
import sessaoRouter from './sessao.js';
import tarefasRouter from './tarefas.js';
import usersRouter from './users.js';

/** Router raiz: cada domínio tem seu próprio arquivo, montado aqui. */
const router = Router();

// O perfil infantil pede o mínimo para a tela de seleção existir: apelido (a
// persona pública), data de nascimento (a faixa etária) e o consentimento do
// responsável, registrado junto com a criação. Avatar, fuso e rotina ficam para
// o onboarding, aberto em seguida. O apelido usa a regra da liga, é o mesmo campo.
// A lista fechada evita o velho `Boolean('false') === true`: só estes valores
// contam como autorização.
const VALORES_CONSENTIMENTO = [true, 'true', 'on', '1', false, 'false', 'off', '0'];
const regrasNovoPerfil = [
  body('apelido')
    .trim()
    .notEmpty()
    .withMessage('Informe como este perfil quer ser chamado')
    .custom(exigirApelidoPublico),
  body('data_nasc').isISO8601().withMessage('Data de nascimento inválida'),
  body('consentimento_responsavel')
    .isIn(VALORES_CONSENTIMENTO)
    .withMessage('Confirme que você é o responsável por esta criança'),
];

// A conta tem um e-mail só. Normalizar aqui evita que `Ana@...` e `ana@...`
// virem duas contas quando o banco compara a coluna UNIQUE.
const regrasEmailDaConta = [
  body('email')
    .trim()
    .toLowerCase()
    .isLength({ max: 190 })
    .withMessage('E-mail muito longo')
    .isEmail()
    .withMessage('E-mail inválido'),
];

const regrasSenhaDaConta = [
  body('senha').isLength({ min: 8 }).withMessage('A senha precisa ter ao menos 8 caracteres'),
  body('confirmarSenha').custom((valor, { req }) => {
    if (valor !== req.body.senha) throw new Error('As duas senhas precisam ser iguais');
    return true;
  }),
];

const regrasVerificarSenhaConta = [
  body('senha').isString().notEmpty().withMessage('Digite a senha da conta.'),
];

// RN-050: os dois interruptores aceitos pelo formulário e pelo JSON do painel de
// acessibilidade. A ausência é permitida para quem mexe só numa das duas.
const valorDeInterruptor = (valor) => [true, false, 'true', 'false', 'on', 'off', '1', '0'].includes(valor);
const regrasPreferenciasDaConta = [
  body('animacao_reduzida').optional().custom(valorDeInterruptor),
  body('som_ativo').optional().custom(valorDeInterruptor),
];

router.get('/', homeController.mostrar);
router.get('/health', healthController.mostrar);

/**
 * Páginas EJS. Login e cadastro em si (POST) moram em `sessao.js` e `users.js`;
 * aqui é só a tela (GET).
 *
 * **A ordem destas declarações importa.** Uma rota de página e um router de
 * domínio montados no mesmo caminho se escondem em silêncio: `GET /metas`
 * declarado aqui e `router.use('/metas', ...)` logo abaixo respondem ao mesmo
 * path, e quem chega primeiro ganha. Já foi bug real com `/loja`, que estava
 * montado duas vezes e só funcionava por acidente de ordenação.
 *
 * A regra passa a ser explícita: a página vem primeiro e, quando o cliente
 * pede JSON, o `somentePagina` passa a vez para o router de domínio. Assim o
 * mesmo caminho serve navegador e API sem que um esconda o outro.
 */
router.get('/privacidade', paginaController.privacidade);
router.get('/galeria', paginaController.galeria);
router.get('/login', paginaController.login);
router.get('/cadastro', paginaController.cadastro);
router.get('/cadastro/google', paginaController.completarCadastroGoogle);
router.get('/recuperar-senha', paginaController.recuperarSenha);
router.get(
  '/redefinir-senha',
  [query('token').optional().isString()],
  validateEnderecoDePagina,
  paginaController.redefinirSenha,
);
router.get('/onboarding', requireOnboardingPendente, paginaController.onboarding);
// A seleção exige login, mas não onboarding concluído: é daqui que se troca de
// perfil quando o atual ainda está em configuração.
router.get('/perfis', requireLogin, paginaController.perfis);
router.post('/perfis', requireLogin, regrasNovoPerfil, validate, paginaController.criarPerfil);
router.post(
  '/perfis/:id/selecionar',
  requireLogin,
  param('id').isInt({ min: 1 }),
  validateEnderecoDePagina,
  paginaController.escolherPerfil,
);
router.get('/painel', requireOnboarding, paginaController.painel);
router.get('/painel/configuracoes', requireOnboarding, settingsController.mostrar);
router.post(
  '/painel/configuracoes/verificar-senha',
  requireOnboarding,
  regrasVerificarSenhaConta,
  validate,
  settingsController.verificarSenhaConta,
);
router.post(
  '/painel/configuracoes/preferencias',
  requireOnboarding,
  regrasPreferenciasDaConta,
  validate,
  settingsController.alterarPreferencias,
);
router.post(
  '/painel/configuracoes/email',
  requireOnboarding,
  regrasEmailDaConta,
  validate,
  settingsController.alterarEmail,
);
router.post(
  '/painel/configuracoes/senha',
  requireOnboarding,
  regrasSenhaDaConta,
  validate,
  settingsController.alterarSenha,
);
// A exclusão só acontece com a senha da conta, confirmada no servidor tanto
// para o diálogo (JSON) quanto para um formulário sem JavaScript. Vale também
// na tela de perfis, onde o onboarding pode estar pendente — por isso exige
// só login, e não onboarding concluído.
router.post(
  '/painel/configuracoes/conta',
  requireLogin,
  regrasVerificarSenhaConta,
  validate,
  settingsController.excluirConta,
);
router.get('/painel/perfil', requireOnboarding, paginaController.painelPerfil);
router.get('/painel/loja', requireOnboarding, paginaController.painelLoja);
router.get('/painel/inventario', requireOnboarding, paginaController.painelInventario);
// A projeção do cofre entra por query também dentro do painel: mesma validação
// da página inteira, para `?porSemana=abc` não virar uma projeção de NaN.
router.get(
  '/painel/cofre',
  requireOnboarding,
  query('porSemana').optional({ values: 'falsy' }).isInt({ min: 0, max: 1000000 }),
  validate,
  paginaController.painelCofre,
);
router.get('/painel/conquistas', requireOnboarding, paginaController.painelConquistas);
router.get('/painel/metas', requireOnboarding, paginaController.painelMetas);
router.get('/painel/liga', requireOnboarding, paginaController.painelLiga);
router.get('/painel/trilha', requireOnboarding, paginaController.painelTrilha);
router.get(
  '/painel/trilha/:id',
  requireOnboarding,
  param('id').isInt({ min: 1 }),
  validateEnderecoDePagina,
  paginaController.painelFavo,
);
router.get(
  '/painel/loja/itens/:idItem/confirmar',
  requireOnboarding,
  param('idItem').isInt({ min: 1 }),
  validateEnderecoDePagina,
  paginaController.painelConfirmarCompra,
);
router.get('/loja', somentePagina, requireOnboarding, paginaController.loja);
router.get(
  '/loja/itens/:idItem/confirmar',
  requireOnboarding,
  param('idItem').isInt({ min: 1 }),
  validateEnderecoDePagina,
  paginaController.confirmarCompra,
);
router.get('/inventario', requireOnboarding, paginaController.inventario);
// A projeção do cofre entra por query, e a página valida o mesmo que a rota
// JSON já validava: sem isso, `?porSemana=abc` desenhava a projeção inteira
// como NaN, e um número absurdo passava direto.
router.get(
  '/cofre',
  somentePagina,
  requireOnboarding,
  query('porSemana').optional({ values: 'falsy' }).isInt({ min: 0, max: 1000000 }),
  validate,
  paginaController.cofre,
);
router.get('/metas', somentePagina, requireOnboarding, paginaController.metas);
router.get('/conquistas', requireOnboarding, paginaController.conquistas);
router.get('/liga', requireOnboarding, paginaController.liga);
router.get('/perfil', somentePagina, requireOnboarding, paginaController.perfil);
router.get('/trilha', requireOnboarding, paginaController.trilha);
router.post('/trilha/desbloquear-faixa', requireOnboarding, paginaController.desbloquearFaixaTrilha);
router.get(
  '/trilha/:id',
  requireOnboarding,
  param('id').isInt({ min: 1 }),
  validateEnderecoDePagina,
  paginaController.favo,
);
router.get(
  '/trilha/:idFavo/celula/:idCelula',
  requireOnboarding,
  param('idFavo').isInt({ min: 1 }),
  param('idCelula').isInt({ min: 1 }),
  validateEnderecoDePagina,
  paginaController.celula,
);
router.get('/manutencao', paginaController.manutencao);

router.use('/admin', adminRouter);
router.use('/users', usersRouter);
router.use('/perfil', perfilRouter);
router.use('/sessao', sessaoRouter);
router.use('/loja', lojaRouter);
router.use('/cofre', cofreRouter);
router.use('/metas', metasRouter);
router.use('/partidas', partidasRouter);
router.use('/tarefas', tarefasRouter);

export default router;
