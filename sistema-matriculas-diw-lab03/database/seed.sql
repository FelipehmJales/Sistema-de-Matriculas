-- ============================================================================
-- SEED INICIAL - SISTEMA DE MATRÍCULAS UNIVERSITÁRIAS (PUC MINAS)
-- Execute após rodar database/schema.sql no SQL Editor do Supabase
-- ============================================================================

-- 1. Cursos
INSERT INTO public.cursos (codigo, nome, total_creditos) VALUES
  ('CC-PUC', 'Ciência da Computação', 240),
  ('ES-PUC', 'Engenharia de Software', 240),
  ('SI-PUC', 'Sistemas de Informação', 200)
ON CONFLICT (codigo) DO NOTHING;

-- 2. Semestre Letivo Atual (Período de Matrículas Aberto)
INSERT INTO public.semestres (codigo, data_inicio_matricula, data_fim_matricula, matricula_aberta, consolidado) VALUES
  ('2026/2', CURRENT_DATE - INTERVAL '5 days', CURRENT_DATE + INTERVAL '25 days', TRUE, FALSE)
ON CONFLICT (codigo) DO NOTHING;

-- 3. Disciplinas iniciais (vincule professores depois de criar contas no Supabase Auth)
INSERT INTO public.disciplinas (codigo, nome, creditos, valor, tipo_padrao, curso_id, semestre_id, min_alunos, max_alunos, status)
SELECT
  v.codigo,
  v.nome,
  v.creditos,
  v.valor,
  v.tipo_padrao,
  c.id,
  s.id,
  3,
  60,
  'ABERTA'
FROM (VALUES
  ('DIW-202', 'Desenvolvimento de Interfaces Web', 4, 420.00, 'OBRIGATORIA'),
  ('AED-201', 'Algoritmos e Estruturas de Dados II', 4, 450.00, 'OBRIGATORIA'),
  ('BD-203',  'Banco de Dados Relacionais', 4, 430.00, 'OBRIGATORIA'),
  ('ARQ-204', 'Arquitetura de Computadores II', 4, 410.00, 'OBRIGATORIA'),
  ('ES-205',  'Engenharia de Software I', 4, 400.00, 'OBRIGATORIA'),
  ('IA-301',  'Tópicos em Inteligência Artificial', 2, 260.00, 'OPTATIVA'),
  ('SEG-302', 'Segurança da Informação e Criptografia', 2, 270.00, 'OPTATIVA'),
  ('UX-303',  'Design de Experiência do Usuário (UX/UI)', 2, 250.00, 'OPTATIVA')
) AS v(codigo, nome, creditos, valor, tipo_padrao)
CROSS JOIN (SELECT id FROM public.cursos WHERE codigo = 'CC-PUC' LIMIT 1) c
CROSS JOIN (SELECT id FROM public.semestres WHERE codigo = '2026/2' LIMIT 1) s
ON CONFLICT (codigo, semestre_id) DO NOTHING;
