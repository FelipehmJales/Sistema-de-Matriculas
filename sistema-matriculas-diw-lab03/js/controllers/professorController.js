import { authService } from '../services/AuthService.js';
import { dbService } from '../services/DatabaseService.js';
import { isDemoMode } from '../config/supabaseClient.js';
import {
  badgeStatusDisciplina,
  badgeTipoMatricula,
  formatarDataHora,
  exportarCSV,
  showToast,
  escapeHtml,
} from '../utils/uiHelpers.js';

let state = {
  usuario: null,
  minhasDisciplinas: [],
  disciplinaSelecionada: null,
  alunosMatriculados: [],
  filtroAluno: '',
};

document.addEventListener('DOMContentLoaded', async () => {
  state.usuario = await authService.exigirAutenticacao('PROFESSOR');
  if (!state.usuario) return;

  document.getElementById('user-name-nav').textContent = state.usuario.nome;
  document.getElementById('user-depto-nav').textContent = state.usuario.departamento || 'ICEI - Computação';
  if (isDemoMode()) {
    document.getElementById('demo-indicator').classList.remove('d-none');
  }

  document.getElementById('btn-logout').addEventListener('click', async () => {
    await authService.signOut();
    window.location.href = '../index.html';
  });

  document.getElementById('busca-aluno-prof').addEventListener('input', (e) => {
    state.filtroAluno = e.target.value.toLowerCase();
    renderTabelaAlunos();
  });

  document.getElementById('btn-exportar-csv').addEventListener('click', () => {
    if (!state.disciplinaSelecionada) return;
    const rows = state.alunosMatriculados.map((m, idx) => [
      idx + 1,
      m.aluno?.numero_matricula || '—',
      m.aluno?.nome || '—',
      m.aluno?.email || '—',
      m.tipo,
      formatarDataHora(m.data_matricula),
    ]);
    exportarCSV(
      `alunos_${state.disciplinaSelecionada.codigo}.csv`,
      ['#', 'RA / Matrícula', 'Nome do Aluno', 'E-mail', 'Tipo', 'Data da Matrícula'],
      rows
    );
    showToast('Lista de chamada exportada em CSV!', 'success');
  });

  document.getElementById('btn-imprimir-lista').addEventListener('click', () => window.print());

  await carregarDisciplinas();
});

async function carregarDisciplinas() {
  try {
    const todas = await dbService.listarDisciplinas();
    state.minhasDisciplinas = todas.filter((d) => d.professor_id === state.usuario.id);

    document.getElementById('kpi-prof-discs').textContent = state.minhasDisciplinas.length;
    const totalAlunos = state.minhasDisciplinas.reduce((acc, d) => acc + Number(d.total_inscritos || 0), 0);
    document.getElementById('kpi-prof-alunos').textContent = totalAlunos;
    const ativasOuQuorum = state.minhasDisciplinas.filter((d) => (d.total_inscritos || 0) >= (d.min_alunos || 3)).length;
    document.getElementById('kpi-prof-quorum').textContent = `${ativasOuQuorum} / ${state.minhasDisciplinas.length}`;

    renderCardsDisciplinas();
    if (state.minhasDisciplinas.length) {
      await selecionarDisciplina(state.minhasDisciplinas[0].id);
    }
  } catch (err) {
    showToast(`Erro ao carregar disciplinas: ${err.message}`, 'danger');
  }
}

function renderCardsDisciplinas() {
  const container = document.getElementById('lista-disciplinas-prof');
  if (!state.minhasDisciplinas.length) {
    container.innerHTML = '<div class="col-12"><div class="alert alert-info">Nenhuma disciplina atribuída a você no semestre atual.</div></div>';
    return;
  }

  container.innerHTML = state.minhasDisciplinas
    .map((d) => {
      const selected = state.disciplinaSelecionada?.id === d.id ? 'selected' : '';
      const quorumOk = (d.total_inscritos || 0) >= (d.min_alunos || 3);
      return `
        <div class="col-md-6 col-xl-4">
          <div class="card card-panel disciplina-prof-card h-100 ${selected}" data-select-disc="${d.id}">
            <div class="card-body">
              <div class="d-flex justify-content-between align-items-start mb-2">
                <span class="badge bg-dark">${escapeHtml(d.codigo)}</span>
                ${badgeStatusDisciplina(d.status, d.total_inscritos, d.max_alunos)}
              </div>
              <h6 class="fw-bold mb-1">${escapeHtml(d.nome)}</h6>
              <div class="small text-muted mb-3">${escapeHtml(d.curso?.nome || '')} • Sem. ${escapeHtml(d.semestre?.codigo || '')}</div>
              <div class="d-flex justify-content-between align-items-center small">
                <span><i class="bi bi-people-fill me-1 text-primary"></i><strong>${d.total_inscritos || 0}</strong> / ${d.max_alunos || 60} alunos</span>
                ${
                  quorumOk
                    ? '<span class="text-success fw-medium"><i class="bi bi-check-circle-fill me-1"></i>Quórum (&ge;3)</span>'
                    : '<span class="text-warning-emphasis fw-medium"><i class="bi bi-exclamation-circle-fill me-1"></i>&lt; 3 alunos</span>'
                }
              </div>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  container.querySelectorAll('[data-select-disc]').forEach((card) => {
    card.addEventListener('click', () => selecionarDisciplina(card.dataset.selectDisc));
  });
}

async function selecionarDisciplina(disciplinaId) {
  state.disciplinaSelecionada = state.minhasDisciplinas.find((d) => d.id === disciplinaId) || null;
  renderCardsDisciplinas();

  if (!state.disciplinaSelecionada) return;
  document.getElementById('titulo-turma-selecionada').textContent = `${state.disciplinaSelecionada.codigo} — ${state.disciplinaSelecionada.nome}`;
  document.getElementById('subtitulo-turma-selecionada').textContent = `Ocupação: ${state.disciplinaSelecionada.total_inscritos || 0} de ${state.disciplinaSelecionada.max_alunos || 60} vagas (mínimo de 3 alunos para ativação)`;

  try {
    state.alunosMatriculados = await dbService.listarMatriculas({
      disciplinaId,
      apenasConfirmadas: true,
    });
    renderTabelaAlunos();
  } catch (err) {
    showToast(`Erro ao buscar alunos: ${err.message}`, 'danger');
  }
}

function renderTabelaAlunos() {
  const tbody = document.getElementById('tbody-alunos-turma');
  const lista = state.alunosMatriculados.filter((m) => {
    const nome = (m.aluno?.nome || '').toLowerCase();
    const ra = (m.aluno?.numero_matricula || '').toLowerCase();
    return nome.includes(state.filtroAluno) || ra.includes(state.filtroAluno);
  });

  if (!lista.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">Nenhum aluno matriculado nesta disciplina.</td></tr>';
    return;
  }

  tbody.innerHTML = lista
    .map(
      (m, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><span class="badge bg-light text-dark border">${escapeHtml(m.aluno?.numero_matricula || '—')}</span></td>
        <td class="fw-semibold">${escapeHtml(m.aluno?.nome || '—')}</td>
        <td>${escapeHtml(m.aluno?.email || '—')}</td>
        <td>${badgeTipoMatricula(m.tipo)}</td>
        <td>${formatarDataHora(m.data_matricula)}</td>
      </tr>
    `
    )
    .join('');
}
