-- ============================================================================
-- SISTEMA DE MATRÍCULAS UNIVERSITÁRIAS - DIW LAB 03 (PUC MINAS)
-- Autor: Felipe Henrique Moreira Jales (FelipehmJales) | Ciência da Computação - PUC Minas
-- Banco de Dados: PostgreSQL (Supabase) + Supabase Auth + RLS
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. TABELA DE CURSOS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cursos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo VARCHAR(20) NOT NULL UNIQUE,
  nome VARCHAR(120) NOT NULL,
  total_creditos INTEGER NOT NULL CHECK (total_creditos > 0),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. TABELA DE USUÁRIOS (Perfis vinculados ao Supabase Auth)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.usuarios (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  perfil VARCHAR(20) NOT NULL CHECK (perfil IN ('SECRETARIA', 'PROFESSOR', 'ALUNO')),
  numero_matricula VARCHAR(30) UNIQUE,
  registro_docente VARCHAR(30) UNIQUE,
  registro_funcional VARCHAR(30) UNIQUE,
  departamento VARCHAR(100),
  titulacao VARCHAR(80),
  setor VARCHAR(80),
  curso_id UUID REFERENCES public.cursos(id) ON DELETE SET NULL,
  ativo BOOLEAN NOT NULL DEFAULT TRUE,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. TABELA DE SEMESTRES / CURRÍCULOS E PERÍODO DE MATRÍCULA
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.semestres (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo VARCHAR(20) NOT NULL UNIQUE, -- Ex: '2026/2'
  data_inicio_matricula DATE NOT NULL,
  data_fim_matricula DATE NOT NULL,
  matricula_aberta BOOLEAN NOT NULL DEFAULT TRUE,
  consolidado BOOLEAN NOT NULL DEFAULT FALSE,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (data_fim_matricula >= data_inicio_matricula)
);

-- ----------------------------------------------------------------------------
-- 4. TABELA DE DISCIPLINAS
-- Regras: min_alunos = 3 para ativação; max_alunos = 60 (encerra inscrições)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.disciplinas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  codigo VARCHAR(20) NOT NULL,
  nome VARCHAR(140) NOT NULL,
  creditos INTEGER NOT NULL CHECK (creditos > 0),
  valor NUMERIC(10,2) NOT NULL DEFAULT 320.00 CHECK (valor >= 0),
  tipo_padrao VARCHAR(20) NOT NULL DEFAULT 'OBRIGATORIA' CHECK (tipo_padrao IN ('OBRIGATORIA', 'OPTATIVA')),
  curso_id UUID NOT NULL REFERENCES public.cursos(id) ON DELETE CASCADE,
  semestre_id UUID NOT NULL REFERENCES public.semestres(id) ON DELETE CASCADE,
  professor_id UUID REFERENCES public.usuarios(id) ON DELETE SET NULL,
  min_alunos INTEGER NOT NULL DEFAULT 3 CHECK (min_alunos >= 1),
  max_alunos INTEGER NOT NULL DEFAULT 60 CHECK (max_alunos >= 3),
  total_inscritos INTEGER NOT NULL DEFAULT 0 CHECK (total_inscritos >= 0),
  status VARCHAR(20) NOT NULL DEFAULT 'ABERTA' CHECK (status IN ('ABERTA', 'LOTADA', 'ATIVA', 'CANCELADA')),
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (codigo, semestre_id)
);

-- ----------------------------------------------------------------------------
-- 5. TABELA DE MATRÍCULAS
-- Regras: até 4 OBRIGATORIA e até 2 OPTATIVA por aluno/semestre
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.matriculas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aluno_id UUID NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
  disciplina_id UUID NOT NULL REFERENCES public.disciplinas(id) ON DELETE CASCADE,
  semestre_id UUID NOT NULL REFERENCES public.semestres(id) ON DELETE CASCADE,
  tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('OBRIGATORIA', 'OPTATIVA')),
  status VARCHAR(20) NOT NULL DEFAULT 'CONFIRMADA' CHECK (status IN ('CONFIRMADA', 'CANCELADA')),
  data_matricula TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  data_cancelamento TIMESTAMPTZ
);

-- Impede matrícula ativa duplicada na mesma disciplina
CREATE UNIQUE INDEX IF NOT EXISTS idx_matricula_unica_ativa
  ON public.matriculas (aluno_id, disciplina_id)
  WHERE status = 'CONFIRMADA';

-- ----------------------------------------------------------------------------
-- 6. TABELA DE NOTIFICAÇÕES AO SISTEMA DE COBRANÇAS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cobrancas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aluno_id UUID NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE,
  semestre_id UUID NOT NULL REFERENCES public.semestres(id) ON DELETE CASCADE,
  valor_total NUMERIC(10,2) NOT NULL DEFAULT 0,
  qtd_disciplinas INTEGER NOT NULL DEFAULT 0,
  status VARCHAR(25) NOT NULL DEFAULT 'NOTIFICADA'
    CHECK (status IN ('NOTIFICADA', 'ATUALIZADA', 'PENDENTE', 'PAGA', 'ISENTA')),
  protocolo_notificacao VARCHAR(60) NOT NULL,
  detalhes JSONB NOT NULL DEFAULT '[]'::jsonb,
  notificado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (aluno_id, semestre_id)
);

-- ============================================================================
-- FUNÇÕES E TRIGGERS DE REGRAS DE NEGÓCIO
-- ============================================================================

-- A) Sincronizar perfil ao criar usuário no Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.usuarios (
    id, nome, email, perfil, numero_matricula, departamento, titulacao, setor
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nome', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'perfil', 'ALUNO'),
    NEW.raw_user_meta_data->>'numero_matricula',
    NEW.raw_user_meta_data->>'departamento',
    NEW.raw_user_meta_data->>'titulacao',
    NEW.raw_user_meta_data->>'setor'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- B) Validar regras antes de inserir matrícula:
--    1) Período de matrícula aberto
--    2) Limite máximo de 60 alunos na disciplina
--    3) Limite de 4 disciplinas obrigatórias e 2 optativas por semestre
CREATE OR REPLACE FUNCTION public.validar_nova_matricula()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_semestre RECORD;
  v_disciplina RECORD;
  v_qtd_tipo INTEGER;
BEGIN
  SELECT * INTO v_semestre FROM public.semestres WHERE id = NEW.semestre_id;
  IF NOT FOUND OR NOT v_semestre.matricula_aberta OR v_semestre.consolidado THEN
    RAISE EXCEPTION 'Período de matrículas encerrado para este semestre.';
  END IF;

  SELECT * INTO v_disciplina FROM public.disciplinas WHERE id = NEW.disciplina_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Disciplina não encontrada.';
  END IF;

  IF v_disciplina.status IN ('LOTADA', 'CANCELADA') OR v_disciplina.total_inscritos >= v_disciplina.max_alunos THEN
    RAISE EXCEPTION 'Inscrições encerradas: disciplina atingiu o limite máximo de % alunos.', v_disciplina.max_alunos;
  END IF;

  SELECT COUNT(*) INTO v_qtd_tipo
  FROM public.matriculas
  WHERE aluno_id = NEW.aluno_id
    AND semestre_id = NEW.semestre_id
    AND tipo = NEW.tipo
    AND status = 'CONFIRMADA';

  IF NEW.tipo = 'OBRIGATORIA' AND v_qtd_tipo >= 4 THEN
    RAISE EXCEPTION 'Limite atingido: o aluno pode se matricular em no máximo 4 disciplinas obrigatórias (1ª opção).';
  END IF;

  IF NEW.tipo = 'OPTATIVA' AND v_qtd_tipo >= 2 THEN
    RAISE EXCEPTION 'Limite atingido: o aluno pode se matricular em no máximo 2 disciplinas optativas (alternativas).';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_validar_nova_matricula ON public.matriculas;
CREATE TRIGGER trg_validar_nova_matricula
  BEFORE INSERT ON public.matriculas
  FOR EACH ROW EXECUTE FUNCTION public.validar_nova_matricula();

-- C) Atualizar total de inscritos, status LOTADA (60 alunos) e notificar Sistema de Cobranças
CREATE OR REPLACE FUNCTION public.atualizar_vagas_e_cobranca()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_disc_id UUID;
  v_aluno_id UUID;
  v_sem_id UUID;
  v_count INTEGER;
  v_max INTEGER;
  v_total_valor NUMERIC(10,2);
  v_qtd_disc INTEGER;
  v_detalhes JSONB;
  v_protocolo VARCHAR(60);
BEGIN
  v_disc_id := COALESCE(NEW.disciplina_id, OLD.disciplina_id);
  v_aluno_id := COALESCE(NEW.aluno_id, OLD.aluno_id);
  v_sem_id := COALESCE(NEW.semestre_id, OLD.semestre_id);

  -- Recontar inscritos confirmados na disciplina
  SELECT COUNT(*) INTO v_count
  FROM public.matriculas
  WHERE disciplina_id = v_disc_id AND status = 'CONFIRMADA';

  SELECT max_alunos INTO v_max FROM public.disciplinas WHERE id = v_disc_id;

  UPDATE public.disciplinas
  SET total_inscritos = v_count,
      status = CASE
        WHEN status IN ('ATIVA', 'CANCELADA') THEN status
        WHEN v_count >= v_max THEN 'LOTADA'
        ELSE 'ABERTA'
      END
  WHERE id = v_disc_id;

  -- Recalcular cobrança do aluno no semestre e notificar Sistema de Cobranças
  SELECT
    COALESCE(SUM(d.valor), 0),
    COUNT(m.id),
    COALESCE(jsonb_agg(jsonb_build_object(
      'codigo', d.codigo,
      'disciplina', d.nome,
      'tipo', m.tipo,
      'creditos', d.creditos,
      'valor', d.valor
    )), '[]'::jsonb)
  INTO v_total_valor, v_qtd_disc, v_detalhes
  FROM public.matriculas m
  JOIN public.disciplinas d ON d.id = m.disciplina_id
  WHERE m.aluno_id = v_aluno_id
    AND m.semestre_id = v_sem_id
    AND m.status = 'CONFIRMADA';

  v_protocolo := 'COB-' || to_char(NOW(), 'YYYYMMDDHH24MISS') || '-' || substr(md5(v_aluno_id::text), 1, 6);

  INSERT INTO public.cobrancas (
    aluno_id, semestre_id, valor_total, qtd_disciplinas, status, protocolo_notificacao, detalhes, notificado_em
  )
  VALUES (
    v_aluno_id,
    v_sem_id,
    v_total_valor,
    v_qtd_disc,
    CASE WHEN v_qtd_disc = 0 THEN 'ISENTA' ELSE 'NOTIFICADA' END,
    v_protocolo,
    v_detalhes,
    NOW()
  )
  ON CONFLICT (aluno_id, semestre_id) DO UPDATE SET
    valor_total = EXCLUDED.valor_total,
    qtd_disciplinas = EXCLUDED.qtd_disciplinas,
    status = CASE WHEN EXCLUDED.qtd_disciplinas = 0 THEN 'ISENTA' ELSE 'ATUALIZADA' END,
    protocolo_notificacao = EXCLUDED.protocolo_notificacao,
    detalhes = EXCLUDED.detalhes,
    notificado_em = NOW();

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_atualizar_vagas_e_cobranca ON public.matriculas;
CREATE TRIGGER trg_atualizar_vagas_e_cobranca
  AFTER INSERT OR UPDATE OR DELETE ON public.matriculas
  FOR EACH ROW EXECUTE FUNCTION public.atualizar_vagas_e_cobranca();

-- D) RPC: Encerrar Período de Matrículas (Regra >= 3 ativa, < 3 cancelada)
CREATE OR REPLACE FUNCTION public.encerrar_periodo_matricula(p_semestre_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ativas INTEGER;
  v_canceladas INTEGER;
BEGIN
  UPDATE public.semestres
  SET matricula_aberta = FALSE,
      consolidado = TRUE
  WHERE id = p_semestre_id;

  UPDATE public.disciplinas
  SET status = CASE
    WHEN total_inscritos >= min_alunos THEN 'ATIVA'
    ELSE 'CANCELADA'
  END
  WHERE semestre_id = p_semestre_id;

  SELECT COUNT(*) INTO v_ativas
  FROM public.disciplinas WHERE semestre_id = p_semestre_id AND status = 'ATIVA';

  SELECT COUNT(*) INTO v_canceladas
  FROM public.disciplinas WHERE semestre_id = p_semestre_id AND status = 'CANCELADA';

  RETURN jsonb_build_object(
    'semestre_id', p_semestre_id,
    'disciplinas_ativas', v_ativas,
    'disciplinas_canceladas', v_canceladas,
    'encerrado_em', NOW()
  );
END;
$$;


-- E) RPC: Reabrir Período de Matrículas (caso a Secretaria precise estender o prazo)
CREATE OR REPLACE FUNCTION public.reabrir_periodo_matricula(p_semestre_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.semestres
  SET matricula_aberta = TRUE,
      consolidado = FALSE
  WHERE id = p_semestre_id;

  UPDATE public.disciplinas
  SET status = CASE
    WHEN total_inscritos >= max_alunos THEN 'LOTADA'
    ELSE 'ABERTA'
  END
  WHERE semestre_id = p_semestre_id;

  RETURN jsonb_build_object(
    'semestre_id', p_semestre_id,
    'matricula_aberta', TRUE,
    'reaberto_em', NOW()
  );
END;
$$;

-- ============================================================================
-- POLÍTICAS DE SEGURANÇA (ROW LEVEL SECURITY - RLS)
-- ============================================================================
ALTER TABLE public.cursos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.semestres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disciplinas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matriculas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cobrancas ENABLE ROW LEVEL SECURITY;

-- Função auxiliar para consultar perfil do usuário logado
CREATE OR REPLACE FUNCTION public.meu_perfil()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT perfil FROM public.usuarios WHERE id = auth.uid();
$$;

-- Cursos, Semestres e Disciplinas: leitura para todos autenticados; escrita para SECRETARIA
CREATE POLICY "cursos_leitura_autenticados" ON public.cursos FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "cursos_escrita_secretaria" ON public.cursos FOR ALL TO authenticated USING (public.meu_perfil() = 'SECRETARIA');

CREATE POLICY "semestres_leitura_autenticados" ON public.semestres FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "semestres_escrita_secretaria" ON public.semestres FOR ALL TO authenticated USING (public.meu_perfil() = 'SECRETARIA');

CREATE POLICY "disciplinas_leitura_autenticados" ON public.disciplinas FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "disciplinas_escrita_secretaria" ON public.disciplinas FOR ALL TO authenticated USING (public.meu_perfil() = 'SECRETARIA');

-- Usuários: leitura para autenticados (necessário para exibir professor da disciplina e alunos da turma); escrita pela secretaria ou próprio perfil
CREATE POLICY "usuarios_leitura_autenticados" ON public.usuarios FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "usuarios_escrita_secretaria_ou_proprio" ON public.usuarios FOR ALL TO authenticated
  USING (id = auth.uid() OR public.meu_perfil() = 'SECRETARIA');

-- Matrículas: aluno gerencia as próprias; professor vê as das suas disciplinas; secretaria vê/gerencia todas
CREATE POLICY "matriculas_select" ON public.matriculas FOR SELECT TO authenticated
  USING (
    aluno_id = auth.uid()
    OR public.meu_perfil() = 'SECRETARIA'
    OR (
      public.meu_perfil() = 'PROFESSOR'
      AND EXISTS (
        SELECT 1 FROM public.disciplinas d
        WHERE d.id = matriculas.disciplina_id AND d.professor_id = auth.uid()
      )
    )
  );

CREATE POLICY "matriculas_insert_aluno_ou_sec" ON public.matriculas FOR INSERT TO authenticated
  WITH CHECK (aluno_id = auth.uid() OR public.meu_perfil() = 'SECRETARIA');

CREATE POLICY "matriculas_update_aluno_ou_sec" ON public.matriculas FOR UPDATE TO authenticated
  USING (aluno_id = auth.uid() OR public.meu_perfil() = 'SECRETARIA');

CREATE POLICY "matriculas_delete_sec" ON public.matriculas FOR DELETE TO authenticated
  USING (public.meu_perfil() = 'SECRETARIA');

-- Cobranças: aluno vê as próprias; secretaria vê todas
CREATE POLICY "cobrancas_select" ON public.cobrancas FOR SELECT TO authenticated
  USING (aluno_id = auth.uid() OR public.meu_perfil() = 'SECRETARIA');

CREATE POLICY "cobrancas_escrita_secretaria" ON public.cobrancas FOR ALL TO authenticated
  USING (public.meu_perfil() = 'SECRETARIA');
