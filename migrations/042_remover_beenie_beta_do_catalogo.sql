-- 042 — Catálogo de avatares do perfil reduzido de cinco para quatro imagens.
--
-- O Beenie Beta sai do seletor. A linha fica inativa, em vez de ser apagada,
-- para não quebrar a FK de um perfil que ainda a referencie em outro ambiente.
-- A arte `perfil_beenie_beta.webp` sai do repositório nesta mesma mudança.
--
-- REVERSÃO: UPDATE avatars SET is_active = 1 WHERE slug = 'beenie-beta';
--   (e restaurar a imagem no git)

UPDATE avatars
   SET is_active = 0
 WHERE slug = 'beenie-beta';
