import { authService } from '../services/AuthService.js';
import { dbService } from '../services/DatabaseService.js';
import { matriculaService } from '../services/MatriculaService.js';
import { isDemoMode } from '../config/supabaseClient.js';
import {
  formatarMoeda,
  formatarData,
  formatarDataHora,
  badgeStatusDisciplina,
  showToast,
  escapeHtml,
} from '../utils/uiHelpers.js';

let state = {
  usuario: null,
  cursos: [],
  semestres: [],
  disciplinas: [],
  professores: [],
  alunos: [],
  cobrancas: [],
  semestreAtivo: null,
};

document.addEventListener('DOMContentLoaded', async () => {
  state.usuario = await authService.exigirAutenticacao('SECRETARIA');
  if (!state.usuario) return;

  document.getElementById('user-name-nav').textContent = state.usuario.nome;
  if (isDemoMode()) {
    document.getElementById('demo-indicator').classList.remove('d-none');
  }

  document.getElementById('btn-logout').addEventListener('click', async () => {
    await authService.signOut();
    window.location.href = '../index.html';
  });

  bindForms();
  await carregarTudo();
});

async function carregarTudo() {
  try {
    const [cursos, semestres, disciplinas, professores, alunos, cobrancas] = await Promise.all([
      dbService.listarCursos(),
      dbService.listarSemestres(),
      dbService.listarDisciplinas(),
      dbService.listarUsuarios('PROFESSOR'),
      dbService.listarUsuarios('ALUNO'),
      dbService.listarCobrancas(),
    ]);

    state.cursos = cursos;
    state.semestres = semestres;
    state.disciplinas = disciplinas;
    state.professores = professores;
    state.alunos = alunos;
    state.cobrancas = cobrancas;
    state.semestreAtivo = semestres[0] || null;

    renderKPIs();
    renderSemestres();
    renderCursos();
    renderDisciplinas();
    renderUsuarios();
    renderCobrancas();
    popularSelects();
  } catch (err) {
    showToast(`Erro ao carregar dados: ${err.message}`, 'danger');
  }
}

function renderKPIs() {
  document.getElementById('kpi-cursos').textContent = state.cursos.length;
  document.getElementById('kpi-disciplinas').textContent = state.disciplinas.length;
  document.getElementById('kpi-alunos').textContent = state.alunos.length;
  document.getElementById('kpi-professores').textContent = state.professores.length;

  const sem = state.semestreAtivo;
  const banner = document.getElementById('periodo-status-banner');
  if (!sem) {
    banner.className = 'alert alert-secondary d-flex justify-content-between align-items-center mb-4';
    banner.innerHTML = '<span>Nenhum semestre cadastrado. Crie o currículo do semestre na aba abaixo.</span>';
    return;
  }

  if (sem.matricula_aberta && !sem.consolidado) {
    banner.className = 'alert alert-success border-0 shadow-sm d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4';
    banner.innerHTML = `
      <div>
        <i class="bi bi-calendar-check-fill me-2"></i>
        <strong>Semestre ${escapeHtml(sem.codigo)} — Período de Matrículas ABERTO</strong>
        <span class="ms-2 small">(${formatarData(sem.data_inicio_matricula)} até ${formatarData(sem.data_fim_matricula)})</span>
      </div>
      <button class="btn btn-danger btn-sm fw-semibold" id="btn-encerrar-periodo-top">
        <i class="bi bi-lock-fill me-1"></i>Encerrar Período & Consolidar Turmas (mín. 3 alunos)
      </button>
    `;
    document.getElementById('btn-encerrar-periodo-top').addEventListener('click', () => encerrarPeriodo(sem.id));
  } else {
    banner.className = 'alert alert-warning border-0 shadow-sm d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4';
    banner.innerHTML = `
      <div>
        <i class="bi bi-lock-fill me-2"></i>
        <strong>Semestre ${escapeHtml(sem.codigo)} — Período ENCERRADO e Consolidado</strong>
        <span class="ms-2 small">(Disciplinas com &lt; 3 alunos foram canceladas; disciplinas com &ge; 3 alunos estão ativas)</span>
      </div>
      <button class="btn btn-outline-dark btn-sm fw-semibold" id="btn-reabrir-periodo-top">
        <i class="bi bi-unlock-fill me-1"></i>Reabrir Período para Testes
      </button>
    `;
    document.getElementById('btn-reabrir-periodo-top').addEventListener('click', () => reabrirPeriodo(sem.id));
  }
}

async function encerrarPeriodo(semestreId) {
  if (!confirm('Deseja encerrar o período de matrículas agora?

Disciplinas com menos de 3 alunos serão CANCELADAS e disciplinas com 3 ou mais alunos serão marcadas como ATIVAS.')) {
    return;
  }
  try {
    const res = await matriculaService.encerrarPeriodo(semestreId);
    showToast(
      `Período encerrado! ${res.disciplinas_ativas} disciplina(s) ATIVA(S) e ${res.disciplinas_canceladas} CANCELADA(S).`,
      'info'
    );
    await carregarTudo();
  } catch (err) {
    showToast(err.message, 'danger');
  }
}

async function reabrirPeriodo(semestreId) {
  try {
    await matriculaService.reabrirPeriodoDemo(semestreId);
    showToast('Período de matrículas reaberto!', 'success');
    await carregarTudo();
  } catch (err) {
    showToast(err.message, 'danger');
  }
}

function renderSemestres() {
  const tbody = document.getElementById('tbody-semestres');
  if (!state.semestres.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">Nenhum semestre cadastrado.</td></tr>';
    return;
  }
  tbody.innerHTML = state.semestres
    .map((s) => {
      const discs = state.disciplinas.filter((d) => d.semestre_id === s.id);
      const badge = s.matricula_aberta && !s.consolidado
        ? '<span class="badge bg-success">Matrículas Abertas</span>'
        : '<span class="badge bg-secondary">Encerrado / Consolidado</span>';
      return `
        <tr>
          <td class="fw-semibold">${escapeHtml(s.codigo)}</td>
          <td>${formatarData(s.data_inicio_matricula)} até ${formatarData(s.data_fim_matricula)}</td>
          <td>${discs.length} disciplina(s)</td>
          <td>${badge}</td>
          <td class="text-end">
            ${
              s.matricula_aberta && !s.consolidado
                ? `<button class="btn btn-sm btn-outline-danger" data-action="encerrar-sem" data-id="${s.id}">
                     <i class="bi bi-lock me-1"></i>Encerrar
                   </button>`
                : `<button class="btn btn-sm btn-outline-primary" data-action="reabrir-sem" data-id="${s.id}">
                     <i class="bi bi-unlock me-1"></i>Reabrir
                   </button>`
            }
          </td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('[data-action="encerrar-sem"]').forEach((b) =>
    b.addEventListener('click', () => encerrarPeriodo(b.dataset.id))
  );
  tbody.querySelectorAll('[data-action="reabrir-sem"]').forEach((b) =>
    b.addEventListener('click', () => reabrirPeriodo(b.dataset.id))
  );
}

function renderCursos() {
  const tbody = document.getElementById('tbody-cursos');
  if (!state.cursos.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">Nenhum curso cadastrado.</td></tr>';
    return;
  }
  tbody.innerHTML = state.cursos
    .map((c) => {
      const qtdDisc = state.disciplinas.filter((d) => d.curso_id === c.id).length;
      return `
        <tr>
          <td><span class="badge bg-light text-dark border">${escapeHtml(c.codigo)}</span></td>
          <td class="fw-semibold">${escapeHtml(c.nome)}</td>
          <td>${c.total_creditos} créditos</td>
          <td>${qtdDisc} disciplina(s)</td>
          <td class="text-end">
            <button class="btn btn-sm btn-outline-danger" data-del-curso="${c.id}" title="Excluir">
              <i class="bi bi-trash"></i>
            </button>
          </td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('[data-del-curso]').forEach((b) => {
    b.addEventListener('click', async () => {
      if (!confirm('Excluir este curso?')) return;
      try {
        await dbService.excluirCurso(b.dataset.delCurso);
        showToast('Curso excluído.', 'info');
        await carregarTudo();
      } catch (err) {
        showToast(err.message, 'danger');
      }
    });
  });
}

function renderDisciplinas() {
  const tbody = document.getElementById('tbody-disciplinas');
  if (!state.disciplinas.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted py-4">Nenhuma disciplina ofertada.</td></tr>';
    return;
  }
  tbody.innerHTML = state.disciplinas
    .map((d) => {
      const pct = Math.min(100, Math.round(((d.total_inscritos || 0) / (d.max_alunos || 60)) * 100));
      const quorumWarn =
        d.status === 'ABERTA' && (d.total_inscritos || 0) < (d.min_alunos || 3)
          ? `<div class="small text-warning-emphasis"><i class="bi bi-exclamation-triangle me-1"></i>Abaixo de 3 alunos</div>`
          : '';
      return `
        <tr>
          <td><span class="fw-semibold">${escapeHtml(d.codigo)}</span></td>
          <td>
            <div class="fw-semibold">${escapeHtml(d.nome)}</div>
            <div class="small text-muted">${escapeHtml(d.curso?.nome || '—')} • Sem. ${escapeHtml(d.semestre?.codigo || '—')}</div>
          </td>
          <td>${escapeHtml(d.professor?.nome || 'Não atribuído')}</td>
          <td>${d.creditos} cr. / ${formatarMoeda(d.valor)}</td>
          <td>${d.tipo_padrao === 'OBRIGATORIA' ? 'Obrigatória' : 'Optativa'}</td>
          <td style="min-width: 145px;">
            <div class="d-flex justify-content-between small">
              <span>${d.total_inscritos || 0} / ${d.max_alunos || 60}</span>
              <span>${pct}%</span>
            </div>
            <div class="progress progress-vagas mt-1">
              <div class="progress-bar ${pct >= 100 ? 'bg-warning' : 'bg-primary'}" style="width:${pct}%"></div>
            </div>
            ${quorumWarn}
          </td>
          <td>${badgeStatusDisciplina(d.status, d.total_inscritos, d.max_alunos)}</td>
          <td class="text-end">
            <button class="btn btn-sm btn-outline-danger" data-del-disc="${d.id}" title="Excluir">
              <i class="bi bi-trash"></i>
            </button>
          </td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('[data-del-disc]').forEach((b) => {
    b.addEventListener('click', async () => {
      if (!confirm('Excluir esta disciplina do currículo?')) return;
      try {
        await dbService.excluirDisciplina(b.dataset.delDisc);
        showToast('Disciplina removida.', 'info');
        await carregarTudo();
      } catch (err) {
        showToast(err.message, 'danger');
      }
    });
  });
}

function renderUsuarios() {
  const tbProf = document.getElementById('tbody-professores');
  tbProf.innerHTML = state.professores.length
    ? state.professores
        .map(
          (p) => `
        <tr>
          <td class="fw-semibold">${escapeHtml(p.nome)}</td>
          <td>${escapeHtml(p.email)}</td>
          <td>${escapeHtml(p.departamento || 'ICEI - Computação')}</td>
          <td>${escapeHtml(p.titulacao || 'Mestre')}</td>
        </tr>`
        )
        .join('')
    : '<tr><td colspan="4" class="text-center text-muted py-3">Nenhum professor cadastrado.</td></tr>';

  const tbAluno = document.getElementById('tbody-alunos');
  tbAluno.innerHTML = state.alunos.length
    ? state.alunos
        .map(
          (a) => `
        <tr>
          <td><span class="badge bg-light text-dark border">${escapeHtml(a.numero_matricula || '—')}</span></td>
          <td class="fw-semibold">${escapeHtml(a.nome)}</td>
          <td>${escapeHtml(a.email)}</td>
          <td>${escapeHtml(a.curso?.nome || 'Ciência da Computação')}</td>
        </tr>`
        )
        .join('')
    : '<tr><td colspan="4" class="text-center text-muted py-3">Nenhum aluno cadastrado.</td></tr>';
}

function renderCobrancas() {
  const tbody = document.getElementById('tbody-cobrancas');
  if (!state.cobrancas.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">Nenhuma notificação emitida ao Sistema de Cobranças.</td></tr>';
    return;
  }
  tbody.innerHTML = state.cobrancas
    .map(
      (c) => `
      <tr>
        <td><code>${escapeHtml(c.protocolo_notificacao)}</code></td>
        <td class="fw-semibold">${escapeHtml(c.aluno?.nome || c.aluno_id)}</td>
        <td>${escapeHtml(c.semestre?.codigo || '—')}</td>
        <td>${c.qtd_disciplinas} disciplina(s)</td>
        <td class="fw-semibold text-success">${formatarMoeda(c.valor_total)}</td>
        <td>
          <span class="badge bg-info-subtle text-info-emphasis border border-info-subtle">${escapeHtml(c.status)}</span>
          <div class="small text-muted">${formatarDataHora(c.notificado_em)}</div>
        </td>
      </tr>
    `
    )
    .join('');
}

function popularSelects() {
  const selCursoDisc = document.getElementById('disc-curso');
  const selCursoAluno = document.getElementById('usr-curso');
  const cursoOpts = state.cursos
    .map((c) => `<option value="${c.id}">${escapeHtml(c.codigo)} - ${escapeHtml(c.nome)}</option>`)
    .join('');
  selCursoDisc.innerHTML = cursoOpts;
  selCursoAluno.innerHTML = cursoOpts;

  const selSem = document.getElementById('disc-semestre');
  selSem.innerHTML = state.semestres
    .map((s) => `<option value="${s.id}">${escapeHtml(s.codigo)}</option>`)
    .join('');

  const selProf = document.getElementById('disc-professor');
  selProf.innerHTML =
    '<option value="">-- Selecione o professor --</option>' +
    state.professores
      .map((p) => `<option value="${p.id}">${escapeHtml(p.nome)}</option>`)
      .join('');
}

function bindForms() {
  // Novo Semestre / Período de Matrículas
  document.getElementById('form-semestre').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await dbService.salvarSemestre({
        codigo: document.getElementById('sem-codigo').value.trim(),
        data_inicio_matricula: document.getElementById('sem-inicio').value,
        data_fim_matricula: document.getElementById('sem-fim').value,
        matricula_aberta: true,
      });
      e.target.reset();
      showToast('Currículo semestral e período de matrículas criados!', 'success');
      await carregarTudo();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });

  // Novo Curso
  document.getElementById('form-curso').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await dbService.salvarCurso({
        codigo: document.getElementById('curso-codigo').value.trim().toUpperCase(),
        nome: document.getElementById('curso-nome').value.trim(),
        total_creditos: Number(document.getElementById('curso-creditos').value),
      });
      e.target.reset();
      showToast('Curso cadastrado com sucesso!', 'success');
      await carregarTudo();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });

  // Nova Disciplina
  document.getElementById('form-disciplina').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await dbService.salvarDisciplina({
        codigo: document.getElementById('disc-codigo').value.trim().toUpperCase(),
        nome: document.getElementById('disc-nome').value.trim(),
        creditos: Number(document.getElementById('disc-creditos').value),
        valor: Number(document.getElementById('disc-valor').value),
        tipo_padrao: document.getElementById('disc-tipo').value,
        curso_id: document.getElementById('disc-curso').value,
        semestre_id: document.getElementById('disc-semestre').value,
        professor_id: document.getElementById('disc-professor').value || null,
        max_alunos: Number(document.getElementById('disc-max').value || 60),
      });
      e.target.reset();
      document.getElementById('disc-max').value = 60;
      showToast('Disciplina adicionada ao currículo!', 'success');
      await carregarTudo();
    } catch (err) {
      showToast(err.message, 'danger');
    }
  });

  // Novo Professor ou Aluno (Secretaria)
  const selPerfil = document.getElementById('usr-perfil');
  selPerfil.addEventListener('change', () => {
    document.getElementById('wrap-usr-curso').classList.toggle('d-none', selPerfil.value !== 'ALUNO');
    document.getElementById('wrap-usr-depto').classList.toggle('d-none', selPerfil.value !== 'PROFESSOR');
  });

  document.getElementById('form-usuario').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await dbService.criarUsuarioAdmin({
        perfil: selPerfil.value,
        nome: document.getElementById('usr-nome').value.trim(),
        email: document.getElementById('usr-email').value.trim(),
        curso_id: selPerfil.value === 'ALUNO' ? document.getElementById('usr-curso').value : null,
        departamento: selPerfil.value === 'PROFESSOR' ? document.getElementById('usr-depto').value.trim() : null,
        senha: document.getElementById('usr-senha').value || '123456',
      });
      e.target.reset();
      showToast('Cadastro realizado com sucesso!', 'success');
      await carregarTudo();
    } catch (err) {
      showToast(err.message, 'warning');
    }
  });
}
