/**
 * Armazenamento local (localStorage) utilizado APENAS no Modo Demonstração
 * (quando as credenciais do Supabase ainda não foram configuradas).
 * Mantém exatamente o mesmo esquema de tabelas do PostgreSQL (database/schema.sql).
 */
const STORAGE_KEY = 'sm_pucminas_demo_db_v1';
const SESSION_KEY = 'sm_pucminas_demo_session_v1';

function isoDaysOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function createInitialDemoData() {
  const cursoCC = 'curso-cc-001';
  const cursoES = 'curso-es-002';
  const semAtual = 'sem-2026-2';

  const secId = 'usr-sec-001';
  const prof1 = 'usr-prof-001';
  const prof2 = 'usr-prof-002';
  const alunoFelipe = 'usr-aluno-001';
  const alunoAna = 'usr-aluno-002';
  const alunoLucas = 'usr-aluno-003';
  const alunoMariana = 'usr-aluno-004';

  const d1 = 'disc-diw-202';
  const d2 = 'disc-aed-201';
  const d3 = 'disc-bd-203';
  const d4 = 'disc-arq-204';
  const d5 = 'disc-es-205';
  const d6 = 'disc-ia-301';
  const d7 = 'disc-seg-302';
  const d8 = 'disc-ux-303';

  return {
    cursos: [
      { id: cursoCC, codigo: 'CC-PUC', nome: 'Ciência da Computação', total_creditos: 240 },
      { id: cursoES, codigo: 'ES-PUC', nome: 'Engenharia de Software', total_creditos: 240 },
    ],
    semestres: [
      {
        id: semAtual,
        codigo: '2026/2',
        data_inicio_matricula: isoDaysOffset(-5),
        data_fim_matricula: isoDaysOffset(25),
        matricula_aberta: true,
        consolidado: false,
      },
    ],
    usuarios: [
      {
        id: secId,
        nome: 'Secretaria Acadêmica PUC Minas',
        email: 'secretaria@pucminas.br',
        senha_demo: '123456',
        perfil: 'SECRETARIA',
        registro_funcional: 'SEC-001',
        setor: 'Secretaria de Graduação',
        ativo: true,
      },
      {
        id: prof1,
        nome: 'Prof. João Paulo Carneiro Aramuni',
        email: 'professor@pucminas.br',
        senha_demo: '123456',
        perfil: 'PROFESSOR',
        registro_docente: 'DOC-101',
        titulacao: 'Mestre / Doutorando',
        departamento: 'ICEI - Computação',
        ativo: true,
      },
      {
        id: prof2,
        nome: 'Profa. Carla Mendes Ribeiro',
        email: 'carla.prof@pucminas.br',
        senha_demo: '123456',
        perfil: 'PROFESSOR',
        registro_docente: 'DOC-102',
        titulacao: 'Doutora',
        departamento: 'ICEI - Computação',
        ativo: true,
      },
      {
        id: alunoFelipe,
        nome: 'Felipe Jales (FelipehmJales)',
        email: 'aluno@pucminas.br',
        senha_demo: '123456',
        perfil: 'ALUNO',
        numero_matricula: '20261001',
        curso_id: cursoCC,
        ativo: true,
      },
      {
        id: alunoAna,
        nome: 'Ana Clara Oliveira',
        email: 'ana.clara@pucminas.br',
        senha_demo: '123456',
        perfil: 'ALUNO',
        numero_matricula: '20261002',
        curso_id: cursoCC,
        ativo: true,
      },
      {
        id: alunoLucas,
        nome: 'Lucas Gabriel Santos',
        email: 'lucas.santos@pucminas.br',
        senha_demo: '123456',
        perfil: 'ALUNO',
        numero_matricula: '20261003',
        curso_id: cursoCC,
        ativo: true,
      },
      {
        id: alunoMariana,
        nome: 'Mariana Costa Pereira',
        email: 'mariana.costa@pucminas.br',
        senha_demo: '123456',
        perfil: 'ALUNO',
        numero_matricula: '20261004',
        curso_id: cursoES,
        ativo: true,
      },
    ],
    disciplinas: [
      {
        id: d1,
        codigo: 'DIW-202',
        nome: 'Desenvolvimento de Interfaces Web',
        creditos: 4,
        valor: 420.0,
        tipo_padrao: 'OBRIGATORIA',
        curso_id: cursoCC,
        semestre_id: semAtual,
        professor_id: prof1,
        min_alunos: 3,
        max_alunos: 60,
        total_inscritos: 4,
        status: 'ABERTA',
      },
      {
        id: d2,
        codigo: 'AED-201',
        nome: 'Algoritmos e Estruturas de Dados II',
        creditos: 4,
        valor: 450.0,
        tipo_padrao: 'OBRIGATORIA',
        curso_id: cursoCC,
        semestre_id: semAtual,
        professor_id: prof2,
        min_alunos: 3,
        max_alunos: 60,
        total_inscritos: 3,
        status: 'ABERTA',
      },
      {
        id: d3,
        codigo: 'BD-203',
        nome: 'Banco de Dados Relacionais',
        creditos: 4,
        valor: 430.0,
        tipo_padrao: 'OBRIGATORIA',
        curso_id: cursoCC,
        semestre_id: semAtual,
        professor_id: prof2,
        min_alunos: 3,
        max_alunos: 60,
        total_inscritos: 2,
        status: 'ABERTA',
      },
      {
        id: d4,
        codigo: 'ARQ-204',
        nome: 'Arquitetura de Computadores II',
        creditos: 4,
        valor: 410.0,
        tipo_padrao: 'OBRIGATORIA',
        curso_id: cursoCC,
        semestre_id: semAtual,
        professor_id: prof1,
        min_alunos: 3,
        max_alunos: 60,
        total_inscritos: 1,
        status: 'ABERTA',
      },
      {
        id: d5,
        codigo: 'ES-205',
        nome: 'Engenharia de Software I',
        creditos: 4,
        valor: 400.0,
        tipo_padrao: 'OBRIGATORIA',
        curso_id: cursoES,
        semestre_id: semAtual,
        professor_id: prof1,
        min_alunos: 3,
        max_alunos: 60,
        total_inscritos: 3,
        status: 'ABERTA',
      },
      {
        id: d6,
        codigo: 'IA-301',
        nome: 'Tópicos em Inteligência Artificial',
        creditos: 2,
        valor: 260.0,
        tipo_padrao: 'OPTATIVA',
        curso_id: cursoCC,
        semestre_id: semAtual,
        professor_id: prof2,
        min_alunos: 3,
        max_alunos: 60,
        total_inscritos: 3,
        status: 'ABERTA',
      },
      {
        id: d7,
        codigo: 'SEG-302',
        nome: 'Segurança da Informação e Criptografia',
        creditos: 2,
        valor: 270.0,
        tipo_padrao: 'OPTATIVA',
        curso_id: cursoCC,
        semestre_id: semAtual,
        professor_id: prof1,
        min_alunos: 3,
        max_alunos: 60,
        total_inscritos: 1,
        status: 'ABERTA',
      },
      {
        id: d8,
        codigo: 'UX-303',
        nome: 'Design de Experiência do Usuário (UX/UI)',
        creditos: 2,
        valor: 250.0,
        tipo_padrao: 'OPTATIVA',
        curso_id: cursoCC,
        semestre_id: semAtual,
        professor_id: prof1,
        min_alunos: 3,
        max_alunos: 60,
        total_inscritos: 0,
        status: 'ABERTA',
      },
    ],
    matriculas: [
      // DIW-202 (4 alunos -> quórum atingido)
      { id: 'mat-01', aluno_id: alunoFelipe, disciplina_id: d1, semestre_id: semAtual, tipo: 'OBRIGATORIA', status: 'CONFIRMADA', data_matricula: new Date().toISOString() },
      { id: 'mat-02', aluno_id: alunoAna, disciplina_id: d1, semestre_id: semAtual, tipo: 'OBRIGATORIA', status: 'CONFIRMADA', data_matricula: new Date().toISOString() },
      { id: 'mat-03', aluno_id: alunoLucas, disciplina_id: d1, semestre_id: semAtual, tipo: 'OBRIGATORIA', status: 'CONFIRMADA', data_matricula: new Date().toISOString() },
      { id: 'mat-04', aluno_id: alunoMariana, disciplina_id: d1, semestre_id: semAtual, tipo: 'OBRIGATORIA', status: 'CONFIRMADA', data_matricula: new Date().toISOString() },
      // AED-201 (3 alunos)
      { id: 'mat-05', aluno_id: alunoFelipe, disciplina_id: d2, semestre_id: semAtual, tipo: 'OBRIGATORIA', status: 'CONFIRMADA', data_matricula: new Date().toISOString() },
      { id: 'mat-06', aluno_id: alunoAna, disciplina_id: d2, semestre_id: semAtual, tipo: 'OBRIGATORIA', status: 'CONFIRMADA', data_matricula: new Date().toISOString() },
      { id: 'mat-07', aluno_id: alunoLucas, disciplina_id: d2, semestre_id: semAtual, tipo: 'OBRIGATORIA', status: 'CONFIRMADA', data_matricula: new Date().toISOString() },
      // BD-203 (2 alunos -> abaixo do mínimo se fechar agora!)
      { id: 'mat-08', aluno_id: alunoAna, disciplina_id: d3, semestre_id: semAtual, tipo: 'OBRIGATORIA', status: 'CONFIRMADA', data_matricula: new Date().toISOString() },
      { id: 'mat-09', aluno_id: alunoLucas, disciplina_id: d3, semestre_id: semAtual, tipo: 'OBRIGATORIA', status: 'CONFIRMADA', data_matricula: new Date().toISOString() },
      // ARQ-204 (1 aluno)
      { id: 'mat-10', aluno_id: alunoMariana, disciplina_id: d4, semestre_id: semAtual, tipo: 'OBRIGATORIA', status: 'CONFIRMADA', data_matricula: new Date().toISOString() },
      // ES-205 (3 alunos)
      { id: 'mat-11', aluno_id: alunoAna, disciplina_id: d5, semestre_id: semAtual, tipo: 'OBRIGATORIA', status: 'CONFIRMADA', data_matricula: new Date().toISOString() },
      { id: 'mat-12', aluno_id: alunoLucas, disciplina_id: d5, semestre_id: semAtual, tipo: 'OBRIGATORIA', status: 'CONFIRMADA', data_matricula: new Date().toISOString() },
      { id: 'mat-13', aluno_id: alunoMariana, disciplina_id: d5, semestre_id: semAtual, tipo: 'OBRIGATORIA', status: 'CONFIRMADA', data_matricula: new Date().toISOString() },
      // IA-301 (3 alunos optativa)
      { id: 'mat-14', aluno_id: alunoFelipe, disciplina_id: d6, semestre_id: semAtual, tipo: 'OPTATIVA', status: 'CONFIRMADA', data_matricula: new Date().toISOString() },
      { id: 'mat-15', aluno_id: alunoAna, disciplina_id: d6, semestre_id: semAtual, tipo: 'OPTATIVA', status: 'CONFIRMADA', data_matricula: new Date().toISOString() },
      { id: 'mat-16', aluno_id: alunoMariana, disciplina_id: d6, semestre_id: semAtual, tipo: 'OPTATIVA', status: 'CONFIRMADA', data_matricula: new Date().toISOString() },
      // SEG-302 (1 aluno)
      { id: 'mat-17', aluno_id: alunoLucas, disciplina_id: d7, semestre_id: semAtual, tipo: 'OPTATIVA', status: 'CONFIRMADA', data_matricula: new Date().toISOString() },
    ],
    cobrancas: [
      {
        id: 'cob-001',
        aluno_id: alunoFelipe,
        semestre_id: semAtual,
        valor_total: 1130.0,
        qtd_disciplinas: 3,
        status: 'NOTIFICADA',
        protocolo_notificacao: 'COB-20261130-FEL01',
        detalhes: [
          { codigo: 'DIW-202', disciplina: 'Desenvolvimento de Interfaces Web', tipo: 'OBRIGATORIA', creditos: 4, valor: 420.0 },
          { codigo: 'AED-201', disciplina: 'Algoritmos e Estruturas de Dados II', tipo: 'OBRIGATORIA', creditos: 4, valor: 450.0 },
          { codigo: 'IA-301', disciplina: 'Tópicos em Inteligência Artificial', tipo: 'OPTATIVA', creditos: 2, valor: 260.0 },
        ],
        notificado_em: new Date().toISOString(),
      },
    ],
  };
}

export function loadDemoDB() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    const initial = createInitialDemoData();
    saveDemoDB(initial);
    return initial;
  }
  try {
    return JSON.parse(raw);
  } catch {
    const initial = createInitialDemoData();
    saveDemoDB(initial);
    return initial;
  }
}

export function saveDemoDB(db) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

export function resetDemoDB() {
  const initial = createInitialDemoData();
  saveDemoDB(initial);
  return initial;
}

export function getDemoSession() {
  const raw = localStorage.getItem(SESSION_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function setDemoSession(user) {
  if (!user) localStorage.removeItem(SESSION_KEY);
  else localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

export function generateId(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
