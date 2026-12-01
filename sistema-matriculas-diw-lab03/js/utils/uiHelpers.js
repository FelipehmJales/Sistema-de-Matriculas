export function formatarMoeda(valor) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(valor || 0));
}

export function formatarData(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString.length === 10 ? isoString + 'T12:00:00' : isoString);
  return d.toLocaleDateString('pt-BR');
}

export function formatarDataHora(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  return d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

export function badgeStatusDisciplina(status, totalInscritos = 0, maxAlunos = 60) {
  const map = {
    ABERTA: '<span class="badge bg-primary-subtle text-primary border border-primary-subtle">Aberta</span>',
    LOTADA: `<span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle">Encerrada (${totalInscritos}/${maxAlunos})</span>`,
    ATIVA: '<span class="badge bg-success-subtle text-success border border-success-subtle">Ativa (Confirmada)</span>',
    CANCELADA: '<span class="badge bg-danger-subtle text-danger border border-danger-subtle">Cancelada (&lt;3 alunos)</span>',
  };
  return map[status] || `<span class="badge bg-secondary">${status}</span>`;
}

export function badgeTipoMatricula(tipo) {
  return tipo === 'OBRIGATORIA'
    ? '<span class="badge bg-indigo text-white">1ª Opção (Obrigatória)</span>'
    : '<span class="badge bg-info-subtle text-info-emphasis border border-info-subtle">Alternativa (Optativa)</span>';
}

export function showToast(message, type = 'success') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container position-fixed bottom-0 end-0 p-3';
    container.style.zIndex = '1100';
    document.body.appendChild(container);
  }

  const colorMap = {
    success: 'text-bg-success',
    danger: 'text-bg-danger',
    warning: 'text-bg-warning',
    info: 'text-bg-primary',
  };

  const toastEl = document.createElement('div');
  toastEl.className = `toast align-items-center ${colorMap[type] || 'text-bg-dark'} border-0 shadow`;
  toastEl.setAttribute('role', 'alert');
  toastEl.innerHTML = `
    <div class="d-flex">
      <div class="toast-body fw-medium">${escapeHtml(message)}</div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
    </div>
  `;
  container.appendChild(toastEl);

  if (window.bootstrap && window.bootstrap.Toast) {
    const toast = new window.bootstrap.Toast(toastEl, { delay: 4200 });
    toast.show();
    toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
  } else {
    setTimeout(() => toastEl.remove(), 4200);
  }
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function exportarCSV(filename, headers, rows) {
  const csvLines = [
    headers.join(';'),
    ...rows.map((r) => r.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(';')),
  ];
  const blob = new Blob(['﻿' + csvLines.join('
')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
