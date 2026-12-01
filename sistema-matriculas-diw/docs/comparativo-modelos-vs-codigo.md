# Comparativo de Evolução: Modelos Iniciais (v1) vs. Modelos Revisados (v2) e Código Final

Este documento sintetiza as modificações aplicadas entre a análise inicial (v1) e a implementação final (v2) com **HTML5, CSS3, Bootstrap 5, JavaScript ES Modules e Supabase**, servindo de apoio para a apresentação final do Laboratório 03 de DIW.

---

## 1. Evolução do Diagrama de Casos de Uso (v1 → v2)

| Aspecto | Versão 1 (Análise Inicial) | Versão 2 (Revisado após Implementação) | Justificativa Técnica |
| :--- | :--- | :--- | :--- |
| **Autenticação** | Caso de uso genérico `Autenticar Usuário` com senha armazenada na classe `Usuario`. | Integração explícita com o ator externo **`Supabase Auth`** (`UC01 - Autenticar / Criar Conta`). | A senha não deve trafegar nem ser armazenada em texto puro na tabela de domínio; o Supabase Auth gerencia hash, sessões e tokens JWT. |
| **Encerramento do Período** | Regra dos 3 alunos estava apenas descrita em texto, sem caso de uso próprio. | Adição do **`UC04 - Encerrar Período (Ativar >=3 / Cancelar <3)`** vinculado à Secretaria. | Tornou explícita a ação administrativa que dispara a função RPC `encerrar_periodo_matricula()` no PostgreSQL. |
| **Cobranças** | Apenas notificação unidirecional no momento da matrícula. | Inclusão de notificação também no cancelamento (`<<include>>` em UC05 e UC06) + **`UC08 - Consultar Cobranças`**. | Se o aluno cancela uma disciplina dentro do período, o Sistema de Cobranças precisa recalcular o valor semestral. |
| **Exportação Docente** | Apenas visualização em tela. | Adição do **`UC10 - Exportar Lista de Chamada (CSV)`** como `<<extend>>` de UC09. | Facilita o uso real pelo professor no início do semestre letivo. |

---

## 2. Evolução do Diagrama de Classes (v1 → v2) e Alinhamento com o Código

| Classe no Diagrama v2 | Arquivo no Código (`js/models/`) | Tabela no Supabase (`database/schema.sql`) | Mudança em relação à v1 |
| :--- | :--- | :--- | :--- |
| `Usuario` (base) | `js/models/Usuario.js` | `public.usuarios` (FK → `auth.users.id`) | Removido atributo `senha` (delegado ao Supabase Auth); alterado `id` de `int` para `UUID`; adicionado campo `perfil`. |
| `Secretaria` | `js/models/Secretaria.js` | `public.usuarios` (`perfil = 'SECRETARIA'`) | Adicionado método `avaliarConsolidacaoDisciplinas()`. |
| `Aluno` | `js/models/Aluno.js` | `public.usuarios` (`perfil = 'ALUNO'`) | Adicionados métodos `contarPorTipo()` e `podeMatricular()` garantindo o limite `4 obrigatórias + 2 optativas`. |
| `Professor` | `js/models/Professor.js` | `public.usuarios` (`perfil = 'PROFESSOR'`) | Adicionados `registroDocente` e `titulacao`, além de `listarMinhasDisciplinas()`. |
| `Curso` | `js/models/Curso.js` | `public.cursos` | Adicionado campo `codigo` único e método `calcularCreditosOfertados()`. |
| `Semestre` *(Nova)* | `js/models/Semestre.js` | `public.semestres` | Criada para materializar o **currículo semestral** e controlar `dataInicioMatricula`, `dataFimMatricula`, `matriculaAberta` e `consolidado`. |
| `Disciplina` | `js/models/Disciplina.js` | `public.disciplinas` | Substituído booleano `ativa` por máquina de estados `status` (`ABERTA`, `LOTADA`, `ATIVA`, `CANCELADA`) + `valor` para cobrança. |
| `Matricula` | `js/models/Matricula.js` | `public.matriculas` | Adicionados `semestreId`, `status` (`CONFIRMADA`/`CANCELADA`) e `dataCancelamento` para histórico auditável. |
| `Cobranca` *(Nova)* | `js/models/Cobranca.js` | `public.cobrancas` | Criada para registrar o protocolo de notificação ao Sistema de Cobranças, valor total e detalhamento em JSONB. |
| `MatriculaService` / `AuthService` | `js/services/*.js` | Triggers SQL + RPC + Supabase Auth | Camada de serviço introduzida para separar regras de negócio da interface Bootstrap (padrão MVC/Services). |

---

## 3. Garantia Dupla das Regras de Negócio (Frontend + PostgreSQL)

Todas as restrições críticas do enunciado foram implementadas **tanto nas classes/serviços JavaScript quanto no banco PostgreSQL via triggers e constraints**:
1. **Máximo 4 obrigatórias + 2 optativas:** validado em `Aluno.podeMatricular()` e na trigger `trg_validar_nova_matricula`.
2. **Máximo 60 alunos (encerramento automático):** validado em `Disciplina.temVagasDisponiveis()` e na trigger `trg_atualizar_vagas_e_cobranca` (muda status para `LOTADA`).
3. **Mínimo 3 alunos ao final do período:** validado em `Disciplina.avaliarStatusPosPeriodo()` e na RPC `encerrar_periodo_matricula`.
4. **Notificação ao Sistema de Cobranças:** executada por `CobrancaService` e pela trigger `trg_atualizar_vagas_e_cobranca`.
