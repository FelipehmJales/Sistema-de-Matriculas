export class Cobranca {
  constructor({
    id = null,
    alunoId = null,
    aluno_id = null,
    semestreId = null,
    semestre_id = null,
    valorTotal = 0,
    valor_total = null,
    qtdDisciplinas = 0,
    qtd_disciplinas = null,
    status = 'NOTIFICADA',
    protocoloNotificacao = '',
    protocolo_notificacao = null,
    detalhes = [],
    notificadoEm = null,
    notificado_em = null,
  } = {}) {
    this.id = id;
    this.alunoId = aluno_id ?? alunoId;
    this.semestreId = semestre_id ?? semestreId;
    this.valorTotal = Number(valor_total ?? valorTotal);
    this.qtdDisciplinas = Number(qtd_disciplinas ?? qtdDisciplinas);
    this.status = status;
    this.protocoloNotificacao = protocolo_notificacao ?? protocoloNotificacao ?? this.gerarProtocolo();
    this.detalhes = Array.isArray(detalhes) ? detalhes : [];
    this.notificadoEm = notificado_em ?? notificadoEm ?? new Date().toISOString();
  }

  recalcular(disciplinasMatriculadas = []) {
    this.qtdDisciplinas = disciplinasMatriculadas.length;
    this.valorTotal = disciplinasMatriculadas.reduce((sum, item) => sum + Number(item.valor || 0), 0);
    this.detalhes = disciplinasMatriculadas.map((d) => ({
      codigo: d.codigo,
      disciplina: d.nome,
      tipo: d.tipoMatricula || d.tipoPadrao,
      creditos: d.creditos,
      valor: Number(d.valor),
    }));
    this.status = this.qtdDisciplinas === 0 ? 'ISENTA' : 'NOTIFICADA';
    this.protocoloNotificacao = this.gerarProtocolo();
    this.notificadoEm = new Date().toISOString();
    return this.valorTotal;
  }

  gerarProtocolo() {
    const ts = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
    const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
    return `COB-${ts}-${rand}`;
  }
}
