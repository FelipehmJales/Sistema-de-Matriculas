import { supabase, isDemoMode } from '../config/supabaseClient.js';
import { loadDemoDB, saveDemoDB, generateId } from './DemoDataStore.js';

export class DatabaseService {
  // ---------------- CURSOS ----------------
  async listarCursos() {
    if (isDemoMode()) return [...loadDemoDB().cursos];
    const { data, error } = await supabase.from('cursos').select('*').order('nome');
    if (error) throw new Error(error.message);
    return data;
  }

  async salvarCurso(curso) {
    if (isDemoMode()) {
      const db = loadDemoDB();
      if (curso.id) {
        const idx = db.cursos.findIndex((c) => c.id === curso.id);
        if (idx >= 0) db.cursos[idx] = { ...db.cursos[idx], ...curso };
      } else {
        db.cursos.push({ ...curso, id: generateId('curso') });
      }
      saveDemoDB(db);
      return curso;
    }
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
    if (isDemoMode()) {
      const db = loadDemoDB();
      db.cursos = db.cursos.filter((c) => c.id !== id);
      saveDemoDB(db);
      return;
    }
    const { error } = await supabase.from('cursos').delete().eq('id', id);
    if (error) throw new Error(error.message);
  }

  // ---------------- SEMESTRES ----------------
  async listarSemestres() {
    if (isDemoMode()) return [...loadDemoDB().semestres];
    const { data, error } = await supabase.from('semestres').select('*').order('criado_em', { ascending: false });
    if (error) throw new Error(error.message);
    return data;
  }

  async salvarSemestre(semestre) {
    if (isDemoMode()) {
      const db = loadDemoDB();
      if (semestre.id) {
        const idx = db.semestres.findIndex((s) => s.id === semestre.id);
        if (idx >= 0) db.semestres[idx] = { ...db.semestres[idx], ...semestre };
      } else {
        db.semestres.unshift({ ...semestre, id: generateId('sem'), consolidado: false });
      }
      saveDemoDB(db);
      return semestre;
    }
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
    if (isDemoMode()) {
      const db = loadDemoDB();
      let list = db.disciplinas;
      if (semestreId) list = list.filter((d) => d.semestre_id === semestreId);
      return list.map((d) => ({
        ...d,
        curso: db.cursos.find((c) => c.id === d.curso_id) || null,
        professor: db.usuarios.find((u) => u.id === d.professor_id) || null,
        semestre: db.semestres.find((s) => s.id === d.semestre_id) || null,
      }));
    }
    let q = supabase
      .from('disciplinas')
      .select('*, curso:cursos(id, codigo, nome), professor:usuarios!disciplinas_professor_id_fkey(id, nome, email, departamento), semestre:semestres(id, codigo, matricula_aberta, consolidado)')
      .order('codigo');
    if (semestreId) q = q.eq('semestre_id', semestreId);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data;
  }

  async salvarDisciplina(disc) {
    if (isDemoMode()) {
      const db = loadDemoDB();
      if (disc.id) {
        const idx = db.disciplinas.findIndex((d) => d.id === disc.id);
        if (idx >= 0) db.disciplinas[idx] = { ...db.disciplinas[idx], ...disc };
      } else {
        db.disciplinas.push({
          ...disc,
          id: generateId('disc'),
          min_alunos: 3,
          max_alunos: Number(disc.max_alunos || 60),
          total_inscritos: 0,
          status: 'ABERTA',
        });
      }
      saveDemoDB(db);
      return disc;
    }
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
    if (isDemoMode()) {
      const db = loadDemoDB();
      db.disciplinas = db.disciplinas.filter((d) => d.id !== id);
      db.matriculas = db.matriculas.filter((m) => m.disciplina_id !== id);
      saveDemoDB(db);
      return;
    }
    const { error } = await supabase.from('disciplinas').delete().eq('id', id);
    if (error) throw new Error(error.message);
  }

  // ---------------- USUÁRIOS (PROFESSORES / ALUNOS) ----------------
  async listarUsuarios(perfil = null) {
    if (isDemoMode()) {
      const db = loadDemoDB();
      let list = db.usuarios;
      if (perfil) list = list.filter((u) => u.perfil === perfil);
      return list.map((u) => ({
        ...u,
        curso: db.cursos.find((c) => c.id === u.curso_id) || null,
      }));
    }
    let q = supabase.from('usuarios').select('*, curso:cursos(id, nome, codigo)').order('nome');
    if (perfil) q = q.eq('perfil', perfil);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data;
  }

  async criarUsuarioAdmin(dados) {
    if (isDemoMode()) {
      const db = loadDemoDB();
      if (db.usuarios.some((u) => u.email.toLowerCase() === dados.email.toLowerCase())) {
        throw new Error('Já existe um usuário com este e-mail.');
      }
      const novo = {
        id: generateId('usr'),
        nome: dados.nome,
        email: dados.email.toLowerCase(),
        senha_demo: dados.senha || '123456',
        perfil: dados.perfil,
        numero_matricula: dados.perfil === 'ALUNO' ? dados.numero_matricula || `2026${Math.floor(1000 + Math.random() * 9000)}` : null,
        registro_docente: dados.perfil === 'PROFESSOR' ? dados.registro_docente || `DOC-${Math.floor(100 + Math.random() * 900)}` : null,
        departamento: dados.departamento || null,
        titulacao: dados.titulacao || null,
        curso_id: dados.curso_id || null,
        ativo: true,
      };
      db.usuarios.push(novo);
      saveDemoDB(db);
      return novo;
    }
    // No Supabase, usuários devem criar conta via Supabase Auth (signUp) ou Edge Function com service_role.
    // Aqui permitimos atualizar dados complementares de um usuário já autenticado/criado.
    if (dados.id) {
      const { data, error } = await supabase
        .from('usuarios')
        .update({
          nome: dados.nome,
          numero_matricula: dados.numero_matricula || null,
          departamento: dados.departamento || null,
          titulacao: dados.titulacao || null,
          curso_id: dados.curso_id || null,
        })
        .eq('id', dados.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data;
    }
    throw new Error('No modo Supabase, novos usuários devem se cadastrar pela tela inicial (Supabase Auth) para receberem senha segura.');
  }

  // ---------------- MATRÍCULAS ----------------
  async listarMatriculas({ alunoId = null, disciplinaId = null, semestreId = null, apenasConfirmadas = false } = {}) {
    if (isDemoMode()) {
      const db = loadDemoDB();
      let list = db.matriculas;
      if (alunoId) list = list.filter((m) => m.aluno_id === alunoId);
      if (disciplinaId) list = list.filter((m) => m.disciplina_id === disciplinaId);
      if (semestreId) list = list.filter((m) => m.semestre_id === semestreId);
      if (apenasConfirmadas) list = list.filter((m) => m.status === 'CONFIRMADA');
      return list.map((m) => ({
        ...m,
        aluno: db.usuarios.find((u) => u.id === m.aluno_id) || null,
        disciplina: db.disciplinas.find((d) => d.id === m.disciplina_id) || null,
        semestre: db.semestres.find((s) => s.id === m.semestre_id) || null,
      }));
    }

    let q = supabase
      .from('matriculas')
      .select('*, aluno:usuarios!matriculas_aluno_id_fkey(id, nome, email, numero_matricula), disciplina:disciplinas(id, codigo, nome, creditos, valor, status, professor_id), semestre:semestres(id, codigo)')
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
    if (isDemoMode()) {
      const db = loadDemoDB();
      let list = db.cobrancas;
      if (alunoId) list = list.filter((c) => c.aluno_id === alunoId);
      return list.map((c) => ({
        ...c,
        aluno: db.usuarios.find((u) => u.id === c.aluno_id) || null,
        semestre: db.semestres.find((s) => s.id === c.semestre_id) || null,
      }));
    }
    let q = supabase
      .from('cobrancas')
      .select('*, aluno:usuarios!cobrancas_aluno_id_fkey(id, nome, email, numero_matricula), semestre:semestres(id, codigo)')
      .order('notificado_em', { ascending: false });
    if (alunoId) q = q.eq('aluno_id', alunoId);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data;
  }
}

export const dbService = new DatabaseService();
