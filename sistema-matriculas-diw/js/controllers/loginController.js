import { authService } from '../services/AuthService.js';
import { hasValidSupabaseCredentials } from '../config/supabaseClient.js';
import { showToast } from '../utils/uiHelpers.js';

document.addEventListener('DOMContentLoaded', async () => {
  const configAlert = document.getElementById('supabase-config-alert');
  if (!hasValidSupabaseCredentials()) {
    configAlert.classList.remove('d-none');
  } else {
    const atual = await authService.getUsuarioAtual();
    if (atual) {
      authService.redirecionarPorPerfil(atual.perfil, false);
      return;
    }
  }

  // Formulário de Login (Supabase Auth)
  const formLogin = document.getElementById('form-login');
  formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = formLogin.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const email = document.getElementById('login-email').value;
      const password = document.getElementById('login-password').value;
      const usuario = await authService.signIn(email, password);
      showToast(`Bem-vindo(a), ${usuario.nome}!`, 'success');
      setTimeout(() => authService.redirecionarPorPerfil(usuario.perfil, false), 450);
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      btn.disabled = false;
    }
  });

  // Mostrar/ocultar campos extras no cadastro
  const regPerfil = document.getElementById('reg-perfil');
  const regExtraAluno = document.getElementById('reg-extra-aluno');
  const regExtraProf = document.getElementById('reg-extra-prof');
  regPerfil.addEventListener('change', () => {
    regExtraAluno.classList.toggle('d-none', regPerfil.value !== 'ALUNO');
    regExtraProf.classList.toggle('d-none', regPerfil.value !== 'PROFESSOR');
  });

  // Formulário de Cadastro (Supabase Auth signUp)
  const formRegister = document.getElementById('form-register');
  formRegister.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = formRegister.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const nome = document.getElementById('reg-nome').value;
      const email = document.getElementById('reg-email').value;
      const password = document.getElementById('reg-password').value;
      const perfil = document.getElementById('reg-perfil').value;
      const numeroMatricula = document.getElementById('reg-matricula').value;
      const departamento = document.getElementById('reg-departamento').value;

      await authService.signUp({ nome, email, password, perfil, numeroMatricula, departamento });

      showToast(
        'Conta criada no Supabase Auth! Faça login com seu e-mail e senha (ou confirme seu e-mail caso a verificação esteja ativa).',
        'success'
      );
      document.getElementById('tab-login-btn').click();
      formRegister.reset();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      btn.disabled = false;
    }
  });
});
