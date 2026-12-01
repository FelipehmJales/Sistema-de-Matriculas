# Sistema de Matrículas Universitárias — DIW (Laboratório 03)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Bootstrap 5](https://img.shields.io/badge/Bootstrap-5.3-7952B3?style=for-the-badge&logo=bootstrap&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL%20%2B%20Auth-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)

> Projeto desenvolvido para o **Laboratório 03 (15 pontos)** da disciplina **Desenvolvimento de Interfaces Web (DIW)** na **PUC Minas**.

---

## Informações do Projeto

* **Aluno:** [Felipe Henrique Moreira Jales](https://github.com/FelipehmJales)
* **Curso:** Ciência da Computação — PUC Minas
* **Disciplina:** Desenvolvimento de Interfaces Web (DIW)
* **Professor:** João Paulo Carneiro Aramuni
* **Tema:** Sistema de Matrículas para Universidade

---

## Descrição do Sistema

O **Sistema de Matrículas Universitárias** informatiza o processo de gestão curricular e inscrição semestral de alunos de uma universidade, atendendo integralmente às regras de negócio especificadas pelo Product Owner:

* **Secretaria Acadêmica:** gera o currículo de cada semestre, controla a abertura e o encerramento dos períodos de matrícula e mantém os cadastros de cursos (nome, créditos e disciplinas), disciplinas, professores e alunos.
* **Regras de Matrícula do Aluno:** durante o período aberto, o aluno pode se matricular em até **4 disciplinas obrigatórias (1ª opção)** e até **2 disciplinas optativas (alternativas)**, além de poder cancelar matrículas realizadas anteriormente.
* **Quórum Mínimo e Limite Máximo por Disciplina:** uma disciplina aceita no máximo **60 alunos** (encerrando automaticamente as inscrições ao atingir o limite) e só se torna **ativa** para o semestre seguinte se encerrar o período de matrículas com, pelo menos, **3 alunos inscritos** (caso contrário, é **cancelada**).
* **Integração com o Sistema de Cobranças:** sempre que o aluno realiza ou altera sua matrícula em um semestre, o Sistema de Cobranças é notificado automaticamente com protocolo e cálculo detalhado das disciplinas.
* **Portal do Professor:** permite ao docente consultar todas as disciplinas que ministra e visualizar os alunos matriculados em cada turma (com indicador de quórum mínimo e exportação em CSV).
* **Autenticação Segura:** todos os usuários (Secretaria, Professor e Aluno) acessam o sistema mediante validação de e-mail e senha via **Supabase Auth**, com políticas de segurança **Row Level Security (RLS)** no PostgreSQL.

---

## Tecnologias Utilizadas

* **Estrutura e Lógica:** HTML5, CSS3 e JavaScript (ES6 Modules com orientação a objetos alinhada ao Diagrama de Classes)
* **Interface:** Bootstrap 5.3 + Bootstrap Icons
* **Banco de Dados e Autenticação:** Supabase (PostgreSQL + Triggers + RPC + RLS + Supabase Auth) via biblioteca `supabase-js` v2
* **Modelagem UML:** PlantUML (`.puml`), Mermaid e diagramas exportados em PNG (v1 e v2)

---

## Modelo de Análise

### 1. Histórias de Usuário

O detalhamento completo com critérios de aceitação está disponível em [`docs/historias-de-usuario.md`](docs/historias-de-usuario.md).

| ID | Ator | História de Usuário |
| :--- | :--- | :--- |
| **HU01** | Usuário (Todos) | Como **usuário**, quero realizar login com e-mail e senha via Supabase Auth para acessar o painel correspondente ao meu perfil com segurança. |
| **HU02** | Secretaria | Como **Secretaria**, quero gerar o currículo do semestre e controlar o período de matrículas (datas e status) para definir quando os alunos podem se inscrever ou cancelar. |
| **HU03** | Secretaria | Como **Secretaria**, quero cadastrar e manter cursos, disciplinas, professores e alunos para organizar a oferta acadêmica. |
| **HU04** | Secretaria | Como **Secretaria**, quero encerrar o período de matrículas ativando disciplinas com &ge; 3 alunos e cancelando as com &lt; 3 alunos para consolidar as turmas do semestre seguinte. |
| **HU05** | Aluno | Como **Aluno**, quero me matricular em até 4 disciplinas obrigatórias (1ª opção) e até 2 optativas (alternativas) respeitando o limite de 60 vagas por turma. |
| **HU06** | Aluno | Como **Aluno**, quero cancelar matrículas feitas anteriormente enquanto o período estiver aberto para ajustar minha grade. |
| **HU07** | Aluno / Financeiro | Como **Aluno**, quero que o Sistema de Cobranças seja notificado automaticamente após minha inscrição ou cancelamento para acompanhar o valor devido no semestre. |
| **HU08** | Professor | Como **Professor**, quero visualizar minhas disciplinas e os alunos matriculados em cada uma delas (com exportação CSV) para acompanhar minhas turmas. |

---

### 2. Diagrama de Casos de Uso

#### Versão 1.0 (Análise Inicial)
* Fonte PlantUML: [`docs/diagramas/v1/casos-de-uso-v1.puml`](docs/diagramas/v1/casos-de-uso-v1.puml)

![Diagrama de Casos de Uso v1](docs/diagramas/v1/casos-de-uso-v1.png)

#### Versão 2.0 (Revisado após Implementação)
* Fonte PlantUML: [`docs/diagramas/v2/casos-de-uso-v2.puml`](docs/diagramas/v2/casos-de-uso-v2.puml)

![Diagrama de Casos de Uso v2](docs/diagramas/v2/casos-de-uso-v2.png)

---

## Projeto Estrutural

### 1. Diagrama de Classes

#### Versão 1.0 (Modelo Inicial)
* Fonte PlantUML: [`docs/diagramas/v1/diagrama-de-classes-v1.puml`](docs/diagramas/v1/diagrama-de-classes-v1.puml)

![Diagrama de Classes v1](docs/diagramas/v1/diagrama-de-classes-v1.png)

#### Versão 2.0 (Alinhado ao Código ES6 e Supabase)
* Fonte PlantUML: [`docs/diagramas/v2/diagrama-de-classes-v2.puml`](docs/diagramas/v2/diagrama-de-classes-v2.puml)

![Diagrama de Classes v2](docs/diagramas/v2/diagrama-de-classes-v2.png)

```mermaid
classDiagram
    class Usuario {
        +UUID id
        +string nome
        +string email
        +string perfil
        +boolean ativo
        +validarPermissao(perfil) boolean
    }
    class Secretaria {
        +string registroFuncional
        +string setor
        +gerarCurriculoSemestral(semestre)
        +avaliarConsolidacaoDisciplinas(disciplinas)
    }
    class Aluno {
        +string numeroMatricula
        +UUID cursoId
        +contarPorTipo(matriculas) object
        +podeMatricular(matriculas, tipo) object
    }
    class Professor {
        +string registroDocente
        +string titulacao
        +string departamento
        +listarMinhasDisciplinas(disciplinas)
        +consultarAlunos(disciplinaId, matriculas)
    }
    class Curso {
        +UUID id
        +string codigo
        +string nome
        +number totalCreditos
        +calcularCreditosOfertados() number
    }
    class Semestre {
        +UUID id
        +string codigo
        +Date dataInicioMatricula
        +Date dataFimMatricula
        +boolean matriculaAberta
        +boolean consolidado
        +estaNoPeriodoDeMatricula() boolean
    }
    class Disciplina {
        +UUID id
        +string codigo
        +string nome
        +number creditos
        +number valor
        +number minAlunos
        +number maxAlunos
        +number totalInscritos
        +string status
        +temVagasDisponiveis() boolean
        +atingiuQuorumMinimo() boolean
        +avaliarStatusPosPeriodo() string
    }
    class Matricula {
        +UUID id
        +UUID alunoId
        +UUID disciplinaId
        +UUID semestreId
        +string tipo
        +string status
        +estaAtiva() boolean
        +cancelar() void
    }
    class Cobranca {
        +UUID id
        +UUID alunoId
        +UUID semestreId
        +number valorTotal
        +number qtdDisciplinas
        +string protocoloNotificacao
        +recalcular(disciplinas) number
    }

    Usuario <|-- Secretaria
    Usuario <|-- Aluno
    Usuario <|-- Professor
    Curso "1" -- "1..*" Disciplina
    Semestre "1" -- "*" Disciplina
    Professor "1" -- "*" Disciplina
    Disciplina "1" -- "0..60" Matricula
    Aluno "1" -- "0..6" Matricula
    Aluno "1" -- "*" Cobranca
```

---

### 2. Arquitetura do Sistema

* Fonte PlantUML: [`docs/diagramas/v2/arquitetura-sistema-v2.puml`](docs/diagramas/v2/arquitetura-sistema-v2.puml)

![Arquitetura do Sistema](docs/diagramas/v2/arquitetura-sistema-v2.png)

---

### 3. Evolução dos Modelos e Alinhamento com o Código

Consulte o comparativo detalhado entre os modelos iniciais (`v1`), os modelos revisados (`v2`) e o código final em [`docs/comparativo-modelos-vs-codigo.md`](docs/comparativo-modelos-vs-codigo.md).

---

## Estrutura de Pastas do Repositório

```text
.
├── index.html                           # Tela de Login e Criação de Conta (Supabase Auth)
├── pages/
│   ├── secretaria.html                  # Painel da Secretaria (Currículo, CRUD, Encerramento)
│   ├── aluno.html                       # Portal do Aluno (Matrículas, Cancelamentos, Cobranças)
│   └── professor.html                   # Portal do Professor (Turmas e Alunos Matriculados)
├── assets/
│   └── css/
│       └── styles.css                   # Estilização customizada sobre Bootstrap 5
├── js/
│   ├── config/
│   │   ├── supabaseClient.js            # Instância do supabase-js v2 e detecção de ambiente
│   │   └── supabaseConfig.example.js    # Modelo de credenciais do Supabase
│   ├── models/                          # Classes ES6 alinhadas 1:1 com o Diagrama de Classes v2
│   │   ├── Usuario.js
│   │   ├── Secretaria.js
│   │   ├── Professor.js
│   │   ├── Aluno.js
│   │   ├── Curso.js
│   │   ├── Semestre.js
│   │   ├── Disciplina.js
│   │   ├── Matricula.js
│   │   └── Cobranca.js
│   ├── services/                        # Regras de negócio, Auth, Banco e Cobranças
│   │   ├── AuthService.js
│   │   ├── DatabaseService.js
│   │   ├── MatriculaService.js
│   │   ├── CobrancaService.js
│   │   └── DemoDataStore.js             # Fallback local opcional para testes imediatos
│   ├── controllers/                     # Controladores de interface por página
│   │   ├── loginController.js
│   │   ├── secretariaController.js
│   │   ├── alunoController.js
│   │   └── professorController.js
│   └── utils/
│       └── uiHelpers.js                 # Formatação, badges, toasts e exportação CSV
├── database/
│   ├── schema.sql                       # Tabelas, Triggers, RPC e RLS para Supabase PostgreSQL
│   └── seed.sql                         # Carga inicial de cursos, semestre e disciplinas
└── docs/
    ├── historias-de-usuario.md
    ├── comparativo-modelos-vs-codigo.md
    └── diagramas/
        ├── v1/                          # Versão inicial dos diagramas UML (.puml e .png)
        └── v2/                          # Versão revisada dos diagramas UML (.puml e .png)
```

---

## Como Configurar e Executar

### Opção 1: Execução Completa com Supabase (Produção / Apresentação)

1. Crie uma conta/projeto gratuito em [supabase.com](https://supabase.com).
2. No painel do Supabase, acesse **SQL Editor** e execute na ordem:
   * Todo o conteúdo de `database/schema.sql` (cria tabelas, triggers das regras de negócio, função RPC de encerramento e políticas RLS).
   * Todo o conteúdo de `database/seed.sql` (popula cursos, semestre atual e 8 disciplinas de Ciência da Computação).
3. Em **Authentication → Providers → Email**, se desejar testar rapidamente sem precisar confirmar e-mail, desmarque *Confirm email*.
4. Copie a **Project URL** e a **anon public key** em **Project Settings → API**.
5. Abra o arquivo `js/config/supabaseClient.js` e substitua `SUPABASE_URL` e `SUPABASE_ANON_KEY`.
6. Execute o projeto usando um servidor local (ex.: extensão **Live Server** no VS Code ou `npx serve .`) — módulos ES6 requerem HTTP/HTTPS.
7. Na tela inicial, crie contas para os perfis **Secretaria**, **Professor** e **Aluno** na aba **Criar Conta** e faça login normalmente.

### Opção 2: Modo Demonstração Local (Sem Configurar Chaves)

Caso abra o projeto diretamente (via Live Server ou GitHub Pages) antes de preencher as credenciais do Supabase, o sistema ativa automaticamente o **Modo Demonstração Local** com dados acadêmicos pré-carregados da PUC Minas:

| Perfil | E-mail | Senha |
| :--- | :--- | :--- |
| **Secretaria** | `secretaria@pucminas.br` | `123456` |
| **Aluno (Felipe)** | `aluno@pucminas.br` | `123456` |
| **Professor** | `professor@pucminas.br` | `123456` |

> **Dica para teste da regra de 3 alunos:** no modo demonstração, algumas disciplinas começam com 3 ou 4 alunos (ex.: `DIW-202`, `AED-201`) e outras com menos de 3 alunos (ex.: `BD-203`, `ARQ-204`, `UX-303`). Ao clicar em **Encerrar Período & Consolidar Turmas** no painel da Secretaria, observe as primeiras ficarem **ATIVAS** e as demais serem **CANCELADAS** automaticamente.

---

## Referências

* [Documentação Oficial Bootstrap 5](https://getbootstrap.com/docs/5.3/)
* [Documentação Oficial Supabase](https://supabase.com/docs)
* [Biblioteca supabase-js](https://supabase.com/docs/reference/javascript/introduction)
* [Supabase Auth](https://supabase.com/docs/guides/auth)
