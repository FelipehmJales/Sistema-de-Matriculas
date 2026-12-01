import { authService } from '../services/AuthService.js';
import { isDemoMode, hasValidSupabaseCredentials } from '../config/supabaseClient.js';
import { resetDemoDB } from '../services/DemoDataStore.js';
import { showToast } from '../utils/uiHelpers.js';

document.addEventListener('DOMContentLoaded', async () => {
  // Se já estiver logado, redireciona para o painel do perfil
  const atual = await authService.getUsuarioAtual();
  if (atual) {
    authService.redirecionarPorPerfil(atual.perfil, false);
    return;
  }

  const modeBadge = document.getElementById('env-mode-badge');
  const demoBox = document.getElementById('demo-credentials-box');
  if (isDemoMode()) {
    modeBadge.className = 'badge bg-warning text-dark demo-pill';
    modeBadge.innerHTML = '<i class="bi bi-hdd-stack me-1"></i>Modo Demonstração Local (Supabase não configurado)';
    demoBox.classList.remove('d-none');
  } else {
    modeBadge.className = 'badge bg-success demo-pill';
    modeBadge.innerHTML = '<i class="bi bi-cloud-check me-1"></i>Conectado ao Supabase Auth & PostgreSQL';
    demoBox.classList.add('d-none');
  }

  // Botões de preenchimento rápido (Demo)
  document.querySelectorAll('[data-demo-email]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('login-email').value = btn.dataset.demoEmail;
      document.getElementById('login-password').value = '123456';
      showToast(`Credenciais de ${btn.dataset.demoRole} preenchidas.`, 'info');
    });
  });

  // Resetar dados Demo
  const btnReset = document.getElementById('btn-reset-demo');
  if (btnReset) {
    btnReset.addEventListener('click', () => {
      resetDemoDB();
      showToast('Base de demonstração restaurada com sucesso!', 'info');
    });
  }

  // Formulário de Login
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

  // Formulário de Cadastro (Supabase Auth signUp / Demo)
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

      if (isDemoMode()) {
        showToast('Conta criada com sucesso! Redirecionando...', 'success');
        setTimeout(() => authService.redirecionarPorPerfil(perfil, false), 500);
      } else {
        showToast('Conta criada no Supabase Auth! Verifique seu e-mail (se a confirmação estiver ativa) ou faça login.', 'success');
        document.getElementById('tab-login-btn').click();
      }
      formRegister.reset();
    } catch (err) {
      showToast(err.message, 'danger');
    } finally {
      btn.disabled = false;
    }
  });
});
