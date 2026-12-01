import { supabase, isDemoMode, setDemoMode, hasValidSupabaseCredentials } from '../config/supabaseClient.js';
import { loadDemoDB, saveDemoDB, getDemoSession, setDemoSession, generateId } from './DemoDataStore.js';

export class AuthService {
  async signIn(email, password) {
    const cleanEmail = email.trim().toLowerCase();

    if (isDemoMode()) {
      const db = loadDemoDB();
      const user = db.usuarios.find(
        (u) => u.email.toLowerCase() === cleanEmail && (u.senha_demo === password || password === '123456')
      );
      if (!user) {
        throw new Error('E-mail ou senha inválidos (no Modo Demo, use a senha padrão 123456).');
      }
      setDemoSession(user);
      return user;
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (error) throw new Error(error.message);

    const perfil = await this.getUsuarioAtual();
    if (!perfil) {
      throw new Error('Perfil de usuário não encontrado na tabela public.usuarios.');
    }
    return perfil;
  }

  async signUp({ nome, email, password, perfil = 'ALUNO', numeroMatricula = '', departamento = '', cursoId = null }) {
    const cleanEmail = email.trim().toLowerCase();

    if (isDemoMode()) {
      const db = loadDemoDB();
      if (db.usuarios.some((u) => u.email.toLowerCase() === cleanEmail)) {
        throw new Error('Já existe um usuário cadastrado com este e-mail.');
      }
      const novo = {
        id: generateId('usr'),
        nome: nome.trim(),
        email: cleanEmail,
        senha_demo: password,
        perfil,
        numero_matricula: perfil === 'ALUNO' ? numeroMatricula || `2026${Math.floor(1000 + Math.random() * 9000)}` : null,
        registro_docente: perfil === 'PROFESSOR' ? `DOC-${Math.floor(100 + Math.random() * 900)}` : null,
        registro_funcional: perfil === 'SECRETARIA' ? `SEC-${Math.floor(100 + Math.random() * 900)}` : null,
        departamento: perfil === 'PROFESSOR' ? departamento || 'ICEI - Computação' : null,
        curso_id: perfil === 'ALUNO' ? cursoId || db.cursos[0]?.id || null : null,
        ativo: true,
        criado_em: new Date().toISOString(),
      };
      db.usuarios.push(novo);
      saveDemoDB(db);
      setDemoSession(novo);
      return novo;
    }

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          nome: nome.trim(),
          perfil,
          numero_matricula: numeroMatricula || null,
          departamento: departamento || null,
        },
      },
    });
    if (error) throw new Error(error.message);

    if (data.user && cursoId && perfil === 'ALUNO') {
      await supabase.from('usuarios').update({ curso_id: cursoId }).eq('id', data.user.id);
    }

    return data.user;
  }

  async signOut() {
    if (isDemoMode()) {
      setDemoSession(null);
      return;
    }
    await supabase.auth.signOut();
  }

  async getUsuarioAtual() {
    if (isDemoMode()) {
      const session = getDemoSession();
      if (!session) return null;
      const db = loadDemoDB();
      return db.usuarios.find((u) => u.id === session.id) || session;
    }

    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return null;

    const { data, error } = await supabase
      .from('usuarios')
      .select('*')
      .eq('id', session.user.id)
      .single();

    if (error) return null;
    return data;
  }

  async exigirAutenticacao(perfilEsperado) {
    const usuario = await this.getUsuarioAtual();
    if (!usuario) {
      window.location.href = '../index.html';
      return null;
    }
    if (perfilEsperado && usuario.perfil !== perfilEsperado) {
      this.redirecionarPorPerfil(usuario.perfil, true);
      return null;
    }
    return usuario;
  }

  redirecionarPorPerfil(perfil, fromPagesDir = false) {
    const prefix = fromPagesDir ? '' : 'pages/';
    const routes = {
      SECRETARIA: `${prefix}secretaria.html`,
      ALUNO: `${prefix}aluno.html`,
      PROFESSOR: `${prefix}professor.html`,
    };
    window.location.href = routes[perfil] || (fromPagesDir ? '../index.html' : 'index.html');
  }

  ativarModoDemo() {
    setDemoMode(true);
  }

  ativarModoSupabase() {
    if (!hasValidSupabaseCredentials()) {
      throw new Error('Configure SUPABASE_URL e SUPABASE_ANON_KEY em js/config/supabaseClient.js primeiro.');
    }
    setDemoMode(false);
  }
}

export const authService = new AuthService();
