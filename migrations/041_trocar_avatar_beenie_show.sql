-- 041 — Remove a referência a `beenie-show` dos perfis antigos.
--
-- A migration 027 deixou de inserir `beenie-show`, mas ela não é reaplicada em
-- banco já migrado. O perfil 11 ainda apontava para esse avatar, que também
-- ficou inativo na 030. Aqui a troca passa a ser uma migration de verdade,
-- para valer também em quem restaura um banco antigo. Num banco novo a 027
-- nunca cria `beenie-show`, então este UPDATE não afeta nenhuma linha.

UPDATE profiles
SET avatar_id = (SELECT id FROM avatars WHERE slug = 'beenie-normal')
WHERE avatar_id = (SELECT id FROM avatars WHERE slug = 'beenie-show');
