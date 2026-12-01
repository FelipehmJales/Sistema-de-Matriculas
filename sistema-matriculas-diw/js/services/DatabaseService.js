import {
  supabase,
  assertSupabaseConfigured,
  createEphemeralSupabaseClient,
} from '../config/supabaseClient.js';

export class DatabaseService {
  // ---------------- CURSOS ----------------
  async listarCursos() {
    assertSupabaseConfigured();
    const { data, error } = await supabase.from('cursos').select('*').order('nome');
    if (error) throw new Error(error.message);
    return data;
  }

  async salvarCurso(curso) {
    assertSupabaseConfigured();
    const payload = {
      codigo: curso.codigo,
      nome: curso.nome,
      total_creditos: Number(curso.total_creditos),
    };
    const query = curso.id
      ? supabase.from('cursos').update(payload).eq('id', curso.id).select().single()
      : supabase.from('cursos').insert(payload).select().single();
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return data;
  }

  async excluirCurso(id) {
    assertSupabaseConfigured();
    const { error } = await supabase.from('cursos').delete().eq('id', id);
    if (error) throw new Error(error.message);
  }

  // ---------------- SEMESTRES ----------------
  async listarSemestres() {
    assertSupabaseConfigured();
    const { data, error } = await supabase
      .from('semestres')
      .select('*')
      .order('criado_em', { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  }

  async salvarSemestre(semestre) {
    assertSupabaseConfigured();
    const payload = {
      codigo: semestre.codigo,
      data_inicio_matricula: semestre.data_inicio_matricula,
      data_fim_matricula: semestre.data_fim_matricula,
      matricula_aberta: Boolean(semestre.matricula_aberta),
    };
    const query = semestre.id
      ? supabase.from('semestres').update(payload).eq('id', semestre.id).select().single()
      : supabase.from('semestres').insert(payload).select().single();
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return data;
  }

  // ---------------- DISCIPLINAS ----------------
  async listarDisciplinas(semestreId = null) {
    assertSupabaseConfigured();
    let q = supabase
      .from('disciplinas')
      .select(
        '*, curso:cursos(id, codigo, nome), professor:usuarios!disciplinas_professor_id_fkey(id, nome, email, departamento), semestre:semestres(id, codigo, matricula_aberta, consolidado)'
      )
      .order('codigo');
    if (semestreId) q = q.eq('semestre_id', semestreId);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data;
  }

  async salvarDisciplina(disc) {
    assertSupabaseConfigured();
    const payload = {
      codigo: disc.codigo,
      nome: disc.nome,
      creditos: Number(disc.creditos),
      valor: Number(disc.valor),
      tipo_padrao: disc.tipo_padrao,
      curso_id: disc.curso_id,
      semestre_id: disc.semestre_id,
      professor_id: disc.professor_id || null,
      min_alunos: 3,
      max_alunos: Number(disc.max_alunos || 60),
    };
    const query = disc.id
      ? supabase.from('disciplinas').update(payload).eq('id', disc.id).select().single()
      : supabase.from('disciplinas').insert(payload).select().single();
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return data;
  }

  async excluirDisciplina(id) {
    assertSupabaseConfigured();
    const { error } = await supabase.from('disciplinas').delete().eq('id', id);
    if (error) throw new Error(error.message);
  }

  // ---------------- USUÁRIOS (PROFESSORES / ALUNOS) ----------------
  async listarUsuarios(perfil = null) {
    assertSupabaseConfigured();
    let q = supabase
      .from('usuarios')
      .select('*, curso:cursos(id, nome, codigo)')
      .order('nome');
    if (perfil) q = q.eq('perfil', perfil);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data;
  }

  async criarUsuarioAdmin(dados) {
    assertSupabaseConfigured();
    const tempClient = createEphemeralSupabaseClient();
    const cleanEmail = dados.email.trim().toLowerCase();

    const { data, error } = await tempClient.auth.signUp({
      email: cleanEmail,
      password: dados.senha,
      options: {
        data: {
          nome: dados.nome.trim(),
          perfil: dados.perfil,
          numero_matricula:
            dados.perfil === 'ALUNO'
              ? dados.numero_matricula || `2026${Math.floor(1000 + Math.random() * 9000)}`
              : null,
          departamento: dados.perfil === 'PROFESSOR' ? dados.departamento || 'ICEI - Computação' : null,
          titulacao: dados.perfil === 'PROFESSOR' ? dados.titulacao || 'Mestre' : null,
        },
      },
    });

    if (error) throw new Error(error.message);

    if (data.user && dados.perfil === 'ALUNO' && dados.curso_id) {
      await supabase
        .from('usuarios')
        .update({ curso_id: dados.curso_id })
        .eq('id', data.user.id);
    }

    return data.user;
  }

  // ---------------- MATRÍCULAS ----------------
  async listarMatriculas({
    alunoId = null,
    disciplinaId = null,
    semestreId = null,
    apenasConfirmadas = false,
  } = {}) {
    assertSupabaseConfigured();
    let q = supabase
      .from('matriculas')
      .select(
        '*, aluno:usuarios!matriculas_aluno_id_fkey(id, nome, email, numero_matricula), disciplina:disciplinas(id, codigo, nome, creditos, valor, status, professor_id), semestre:semestres(id, codigo)'
      )
      .order('data_matricula', { ascending: false });

    if (alunoId) q = q.eq('aluno_id', alunoId);
    if (disciplinaId) q = q.eq('disciplina_id', disciplinaId);
    if (semestreId) q = q.eq('semestre_id', semestreId);
    if (apenasConfirmadas) q = q.eq('status', 'CONFIRMADA');

    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data;
  }

  // ---------------- COBRANÇAS ----------------
  async listarCobrancas(alunoId = null) {
    assertSupabaseConfigured();
    let q = supabase
      .from('cobrancas')
      .select(
        '*, aluno:usuarios!cobrancas_aluno_id_fkey(id, nome, email, numero_matricula), semestre:semestres(id, codigo)'
      )
      .order('notificado_em', { ascending: false });
    if (alunoId) q = q.eq('aluno_id', alunoId);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data;
  }
}

export const dbService = new DatabaseService();
