-- Faixa de acesso à trilha desbloqueada pelo jogador, sem alterar a data de nascimento.
-- Quando preenchida, a trilha considera o máximo entre a faixa natural e esta faixa.
ALTER TABLE profiles
  ADD COLUMN trail_access_age_band_id BIGINT UNSIGNED NULL DEFAULT NULL AFTER age_band_id,
  ADD CONSTRAINT fk_profiles_trail_access_age_band
    FOREIGN KEY (trail_access_age_band_id) REFERENCES age_bands (id) ON DELETE SET NULL;
