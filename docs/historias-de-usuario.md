# Histórias de Usuário — Sistema de Matrículas Universitárias

> **Projeto:** DIW — Laboratório 03 (Sistema de Matrículas)  
> **Instituição:** PUC Minas — Ciência da Computação  
> **Aluno:** Felipe Henrique Moreira Jales ([@FelipehmJales](https://github.com/FelipehmJales))  
> **Professor:** João Paulo Carneiro Aramuni

---

## Módulo de Autenticação e Controle de Acesso

### HU01 — Autenticação de Usuários
- **Como** usuário do sistema (Secretaria, Professor ou Aluno),
- **Quero** autenticar-me com e-mail e senha via Supabase Auth,
- **Para** acessar de forma segura apenas as funcionalidades permitidas ao meu perfil.
- **Critérios de Aceitação:**
  - Validar e-mail e senha no Supabase Auth.
  - Redirecionar automaticamente para o painel correspondente (`secretaria.html`, `professor.html` ou `aluno.html`).
  - Bloquear acesso direto a páginas de outros perfis.

---

## Módulo da Secretaria Acadêmica

### HU02 — Geração do Currículo Semestral e Período de Matrículas
- **Como** Secretaria da Universidade,
- **Quero** gerar o currículo de cada semestre definindo o período de matrículas (data de início e fim),
- **Para** controlar quando os alunos podem realizar ou cancelar inscrições em disciplinas.
- **Critérios de Aceitação:**
  - Permitir criar semestres (ex.: `2026/2`) com janela de datas.
  - Permitir abrir, fechar e encerrar o período de matrículas.

### HU03 — Manutenção de Cursos, Disciplinas, Professores e Alunos
- **Como** Secretaria da Universidade,
- **Quero** cadastrar, consultar e gerenciar cursos (nome e créditos), disciplinas (créditos, valor, professor, limite de 60 vagas), professores e alunos,
- **Para** manter a base acadêmica sempre atualizada para a oferta semestral.
- **Critérios de Aceitação:**
  - Cada curso possui nome, número de créditos e disciplinas associadas.
  - Cada disciplina pertence a um curso e a um semestre, com limite máximo padrão de 60 alunos.

### HU04 — Consolidação de Disciplinas ao Final do Período de Matrículas
- **Como** Secretaria da Universidade,
- **Quero** encerrar o período de matrículas aplicando automaticamente a regra de quórum mínimo,
- **Para** ativar apenas as disciplinas viáveis para o semestre seguinte e cancelar as que não atingiram o mínimo de inscritos.
- **Critérios de Aceitação:**
  - Disciplinas com **3 ou mais alunos** recebem o status `ATIVA`.
  - Disciplinas com **menos de 3 alunos** recebem o status `CANCELADA`.
  - Exibir resumo quantitativo de disciplinas ativas e canceladas após o encerramento.

---

## Módulo do Aluno

### HU05 — Realização de Matrícula em Disciplinas
- **Como** Aluno,
- **Quero** me matricular em disciplinas ofertadas durante o período de matrículas, escolhendo até 4 obrigatórias (1ª opção) e até 2 optativas (alternativas),
- **Para** compor minha grade curricular do semestre seguinte.
- **Critérios de Aceitação:**
  - Permitir no máximo **4 disciplinas** como `OBRIGATORIA` (1ª opção).
  - Permitir no máximo **2 disciplinas** como `OPTATIVA` (alternativa).
  - Impedir matrícula duplicada na mesma disciplina.
  - Encerrar automaticamente as inscrições da disciplina quando atingir **60 alunos matriculados** (`LOTADA`).
  - Bloquear matrículas fora do período aberto pela Secretaria.

### HU06 — Cancelamento de Matrícula
- **Como** Aluno,
- **Quero** cancelar matrículas realizadas anteriormente enquanto o período de matrículas estiver aberto,
- **Para** ajustar minha grade curricular antes do encerramento do prazo.
- **Critérios de Aceitação:**
  - Liberar imediatamente a vaga na disciplina (reabrindo-a caso estivesse lotada em 60/60).
  - Impedir cancelamentos após o encerramento do período pela Secretaria.

### HU07 — Notificação Automática ao Sistema de Cobranças
- **Como** Aluno (e Departamento Financeiro),
- **Quero** que o Sistema de Cobranças seja notificado automaticamente sempre que eu concluir ou alterar minhas matrículas do semestre,
- **Para** visualizar de forma transparente o protocolo e o valor a ser cobrado pelas disciplinas escolhidas.
- **Critérios de Aceitação:**
  - Gerar/atualizar registro na tabela `cobrancas` com protocolo único, data/hora, quantidade de disciplinas e detalhamento de valores.
  - Exibir as cobranças tanto no Portal do Aluno quanto no Painel da Secretaria.

---

## Módulo do Professor

### HU08 — Consulta de Alunos Matriculados por Disciplina
- **Como** Professor,
- **Quero** visualizar minhas disciplinas e listar todos os alunos matriculados em cada uma delas,
- **Para** acompanhar a formação das turmas, o quórum mínimo (3 alunos) e planejar as aulas.
- **Critérios de Aceitação:**
  - Exibir apenas as disciplinas vinculadas ao professor autenticado.
  - Listar RA, nome, e-mail, modalidade (obrigatória/optativa) e data de matrícula de cada aluno.
  - Indicar visualmente se a turma já atingiu o mínimo de 3 alunos.
  - Permitir busca rápida, impressão e exportação da lista de chamada em CSV.
