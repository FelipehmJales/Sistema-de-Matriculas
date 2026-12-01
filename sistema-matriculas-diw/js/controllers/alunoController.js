import { authService } from '../services/AuthService.js';
import { dbService } from '../services/DatabaseService.js';
import { matriculaService } from '../services/MatriculaService.js';
import { cobrancaService } from '../services/CobrancaService.js';
import { Aluno, LIMITE_OBRIGATORIAS, LIMITE_OPTATIVAS } from '../models/Aluno.js';
import { Semestre } from '../models/Semestre.js';
import {
  formatarMoeda,
  formatarData,
  formatarDataHora,
  badgeStatusDisciplina,
  badgeTipoMatricula,
  showToast,
  escapeHtml,
} from '../utils/uiHelpers.js';

let state = {
  usuario: null,
  semestreAtual: null,
  disciplinas: [],
  minhasMatriculas: [],
  minhasCobrancas: [],
  filtroBusca: '',
};

document.addEventListener('DOMContentLoaded', async () => {
  state.usuario = await authService.exigirAutenticacao('ALUNO');
  if (!state.usuario) return;

  document.getElementById('user-name-nav').textContent = state.usuario.nome;
  document.getElementById('user-ra-nav').textContent = state.usuario.numero_matricula || 'RA não informado';

  document.getElementById('btn-logout').addEventListener('click', async () => {
    await authService.signOut();
    window.location.href = '../index.html';
  });

  document.getElementById('busca-disciplina').addEventListener('input', (e) => {
    state.filtroBusca = e.target.value.toLowerCase();
    renderOfertaDisciplinas();
  });

  await carregarTudo();
});

async function carregarTudo() {
  try {
    const semestres = await dbService.listarSemestres();
    state.semestreAtual = semestres[0] || null;

    const [disciplinas, matriculas, cobrancas] = await Promise.all([
      dbService.listarDisciplinas(state.semestreAtual?.id || null),
      dbService.listarMatriculas({
        alunoId: state.usuario.id,
        semestreId: state.semestreAtual?.id || null,
        apenasConfirmadas: true,
      }),
      cobrancaService.listarPorAluno(state.usuario.id),
    ]);

    state.disciplinas = disciplinas;
    state.minhasMatriculas = matriculas;
    state.minhasCobrancas = cobrancas;

    renderBannerPeriodo();
    renderResumoCotas();
    renderOfertaDisciplinas();
    renderMinhasMatriculas();
    renderCobrancas();
  } catch (err) {
    showToast(`Erro ao carregar painel do aluno: ${err.message}`, 'danger');
  }
}

function periodoEstaAberto() {
  if (!state.semestreAtual) return false;
  return new Semestre(state.semestreAtual).estaNoPeriodoDeMatricula();
}

function renderBannerPeriodo() {
  const el = document.getElementById('aluno-periodo-banner');
  const sem = state.semestreAtual;
  if (!sem) {
    el.className = 'alert alert-secondary mb-4';
    el.textContent = 'Nenhum semestre letivo disponível no momento.';
    return;
  }
  if (periodoEstaAberto()) {
    el.className = 'alert alert-success border-0 shadow-sm d-flex justify-content-between align-items-center mb-4';
    el.innerHTML = `
      <div>
        <i class="bi bi-calendar2-check-fill me-2"></i>
        <strong>Período de Matrículas ABERTO — Semestre ${escapeHtml(sem.codigo)}</strong>
        <span class="ms-2 small">Prazo: ${formatarData(sem.data_inicio_matricula)} a ${formatarData(sem.data_fim_matricula)}</span>
      </div>
      <span class="badge bg-success-subtle text-success border border-success-subtle">Você pode incluir ou cancelar disciplinas</span>
    `;
  } else {
    el.className = 'alert alert-warning border-0 shadow-sm d-flex justify-content-between align-items-center mb-4';
    el.innerHTML = `
      <div>
        <i class="bi bi-lock-fill me-2"></i>
        <strong>Período de Matrículas ENCERRADO — Semestre ${escapeHtml(sem.codigo)}</strong>
        <span class="ms-2 small">Novas inscrições e cancelamentos estão bloqueados. Confira abaixo as disciplinas confirmadas (Ativas).</span>
      </div>
    `;
  }
}

function renderResumoCotas() {
  const alunoModel = new Aluno(state.usuario);
  const { obrigatorias, optativas } = alunoModel.contarPorTipo(state.minhasMatriculas);
  const totalCreditos = state.minhasMatriculas.reduce((acc, m) => acc + Number(m.disciplina?.creditos || 0), 0);
  const totalValor = state.minhasMatriculas.reduce((acc, m) => acc + Number(m.disciplina?.valor || 0), 0);

  document.getElementById('kpi-obrig').textContent = `${obrigatorias} / ${LIMITE_OBRIGATORIAS}`;
  document.getElementById('kpi-opt').textContent = `${optativas} / ${LIMITE_OPTATIVAS}`;
  document.getElementById('kpi-creditos').textContent = totalCreditos;
  document.getElementById('kpi-valor').textContent = formatarMoeda(totalValor);
}

function renderOfertaDisciplinas() {
  const tbody = document.getElementById('tbody-oferta');
  const aberto = periodoEstaAberto();
  const idsMatriculados = new Set(state.minhasMatriculas.map((m) => m.disciplina_id));

  const filtradas = state.disciplinas.filter(
    (d) =>
      d.nome.toLowerCase().includes(state.filtroBusca) ||
      d.codigo.toLowerCase().includes(state.filtroBusca)
  );

  if (!filtradas.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted py-4">Nenhuma disciplina encontrada.</td></tr>';
    return;
  }

  tbody.innerHTML = filtradas
    .map((d) => {
      const jaInscrito = idsMatriculados.has(d.id);
      const lotada = d.status === 'LOTADA' || (d.total_inscritos || 0) >= (d.max_alunos || 60);

      let acaoHtml = '';
      if (jaInscrito) {
        acaoHtml = '<span class="badge bg-success"><i class="bi bi-check2-circle me-1"></i>Matriculado</span>';
      } else if (!aberto) {
        acaoHtml = '<span class="text-muted small">Período fechado</span>';
      } else if (lotada) {
        acaoHtml = '<span class="badge bg-warning text-dark">Vagas Esgotadas (60/60)</span>';
      } else {
        acaoHtml = `
          <div class="btn-group btn-group-sm">
            <button class="btn btn-primary" data-mat-disc="${d.id}" data-mat-tipo="OBRIGATORIA" title="Matricular como 1ª Opção (Obrigatória)">
              + 1ª Opção
            </button>
            <button class="btn btn-outline-primary" data-mat-disc="${d.id}" data-mat-tipo="OPTATIVA" title="Matricular como Alternativa (Optativa)">
              + Optativa
            </button>
          </div>
        `;
      }

      return `
        <tr>
          <td class="fw-semibold">${escapeHtml(d.codigo)}</td>
          <td>
            <div class="fw-semibold">${escapeHtml(d.nome)}</div>
            <div class="small text-muted">Prof.: ${escapeHtml(d.professor?.nome || 'A definir')} • ${escapeHtml(d.curso?.nome || '')}</div>
          </td>
          <td>${d.creditos} cr.</td>
          <td>${formatarMoeda(d.valor)}</td>
          <td>
            <span class="fw-medium">${d.total_inscritos || 0} / ${d.max_alunos || 60}</span>
          </td>
          <td>${badgeStatusDisciplina(d.status, d.total_inscritos, d.max_alunos)}</td>
          <td class="text-end">${acaoHtml}</td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('[data-mat-disc]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const alunoModel = new Aluno(state.usuario);
      const check = alunoModel.podeMatricular(state.minhasMatriculas, btn.dataset.matTipo);
      if (!check.permitido) {
        showToast(check.motivo, 'warning');
        return;
      }

      btn.disabled = true;
      try {
        await matriculaService.matricular({
          alunoId: state.usuario.id,
          disciplinaId: btn.dataset.matDisc,
          semestreId: state.semestreAtual.id,
          tipo: btn.dataset.matTipo,
        });
        showToast('Matrícula confirmada! O Sistema de Cobranças foi notificado automaticamente.', 'success');
        await carregarTudo();
      } catch (err) {
        showToast(err.message, 'danger');
        btn.disabled = false;
      }
    });
  });
}

function renderMinhasMatriculas() {
  const tbody = document.getElementById('tbody-minhas-matriculas');
  const aberto = periodoEstaAberto();

  if (!state.minhasMatriculas.length) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted py-4">Você ainda não está matriculado em nenhuma disciplina neste semestre.</td></tr>';
    return;
  }

  tbody.innerHTML = state.minhasMatriculas
    .map((m) => {
      const disc = m.disciplina || {};
      return `
        <tr>
          <td class="fw-semibold">${escapeHtml(disc.codigo || '—')}</td>
          <td>${escapeHtml(disc.nome || '—')}</td>
          <td>${badgeTipoMatricula(m.tipo)}</td>
          <td>${formatarMoeda(disc.valor)}</td>
          <td>${badgeStatusDisciplina(disc.status || 'ABERTA')}</td>
          <td class="text-end">
            ${
              aberto
                ? `<button class="btn btn-sm btn-outline-danger" data-cancel-mat="${m.id}">
                     <i class="bi bi-x-circle me-1"></i>Cancelar
                   </button>`
                : '<span class="text-muted small">Bloqueado</span>'
            }
          </td>
        </tr>
      `;
    })
    .join('');

  tbody.querySelectorAll('[data-cancel-mat]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('Deseja cancelar sua matrícula nesta disciplina? O Sistema de Cobranças será atualizado.')) return;
      try {
        await matriculaService.cancelarMatricula(btn.dataset.cancelMat);
        showToast('Matrícula cancelada e Sistema de Cobranças atualizado.', 'info');
        await carregarTudo();
      } catch (err) {
        showToast(err.message, 'danger');
      }
    });
  });
}

function renderCobrancas() {
  const container = document.getElementById('cobrancas-container');
  if (!state.minhasCobrancas.length) {
    container.innerHTML = '<p class="text-muted mb-0">Nenhuma notificação registrada pelo Sistema de Cobranças ainda. Ao realizar uma matrícula, a cobrança semestral será emitida automaticamente.</p>';
    return;
  }

  container.innerHTML = state.minhasCobrancas
    .map((c) => {
      const itens = Array.isArray(c.detalhes) ? c.detalhes : [];
      return `
        <div class="border rounded-3 p-3 mb-3 bg-light-subtle">
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
            <div>
              <span class="badge bg-primary me-2">Semestre ${escapeHtml(c.semestre?.codigo || 'Atual')}</span>
              <span class="small text-muted">Protocolo: <code>${escapeHtml(c.protocolo_notificacao)}</code></span>
            </div>
            <div>
              <span class="badge bg-info-subtle text-info-emphasis border border-info-subtle me-2">${escapeHtml(c.status)}</span>
              <strong class="fs-5 text-success">${formatarMoeda(c.valor_total)}</strong>
            </div>
          </div>
          <div class="small text-muted mb-2">
            <i class="bi bi-bell-fill text-primary me-1"></i>
            Notificado ao Sistema de Cobranças em ${formatarDataHora(c.notificado_em)} (${c.qtd_disciplinas} disciplina(s))
          </div>
          ${
            itens.length
              ? `<ul class="list-group list-group-flush small">
                  ${itens
                    .map(
                      (it) => `
                    <li class="list-group-item bg-transparent d-flex justify-content-between px-0 py-1">
                      <span><strong>${escapeHtml(it.codigo)}</strong> - ${escapeHtml(it.disciplina)} (${escapeHtml(it.tipo)})</span>
                      <span>${formatarMoeda(it.valor)}</span>
                    </li>`
                    )
                    .join('')}
                </ul>`
              : '<div class="small text-muted fst-italic">Sem disciplinas ativas no momento (valor zerado).</div>'
          }
        </div>
      `;
    })
    .join('');
}
