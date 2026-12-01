import { supabase, assertSupabaseConfigured, hasValidSupabaseCredentials } from '../config/supabaseClient.js';

export class AuthService {
  async signIn(email, password) {
    assertSupabaseConfigured();
    const cleanEmail = email.trim().toLowerCase();

    const { error } = await supabase.auth.signInWithPassword({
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
    assertSupabaseConfigured();
    const cleanEmail = email.trim().toLowerCase();

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          nome: nome.trim(),
          perfil,
          numero_matricula:
            perfil === 'ALUNO'
              ? numeroMatricula || `2026${Math.floor(1000 + Math.random() * 9000)}`
              : null,
          departamento: perfil === 'PROFESSOR' ? departamento || 'ICEI - Computação' : null,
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
    if (!hasValidSupabaseCredentials() || !supabase) return;
    await supabase.auth.signOut();
  }

  async getUsuarioAtual() {
    if (!hasValidSupabaseCredentials() || !supabase) return null;

    const {
      data: { session },
    } = await supabase.auth.getSession();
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
}

export const authService = new AuthService();
