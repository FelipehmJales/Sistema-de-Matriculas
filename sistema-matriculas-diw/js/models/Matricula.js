export class Matricula {
  constructor({
    id = null,
    alunoId = null,
    aluno_id = null,
    disciplinaId = null,
    disciplina_id = null,
    semestreId = null,
    semestre_id = null,
    tipo = 'OBRIGATORIA',
    status = 'CONFIRMADA',
    dataMatricula = null,
    data_matricula = null,
    dataCancelamento = null,
    data_cancelamento = null,
  } = {}) {
    this.id = id;
    this.alunoId = aluno_id ?? alunoId;
    this.disciplinaId = disciplina_id ?? disciplinaId;
    this.semestreId = semestre_id ?? semestreId;
    this.tipo = tipo; // 'OBRIGATORIA' | 'OPTATIVA'
    this.status = status; // 'CONFIRMADA' | 'CANCELADA'
    this.dataMatricula = data_matricula ?? dataMatricula ?? new Date().toISOString();
    this.dataCancelamento = data_cancelamento ?? dataCancelamento;
  }

  estaAtiva() {
    return this.status === 'CONFIRMADA';
  }

  cancelar() {
    this.status = 'CANCELADA';
    this.dataCancelamento = new Date().toISOString();
  }
}
