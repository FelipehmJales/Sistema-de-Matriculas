export class Semestre {
  constructor({
    id = null,
    codigo = '',
    dataInicioMatricula = null,
    data_inicio_matricula = null,
    dataFimMatricula = null,
    data_fim_matricula = null,
    matriculaAberta = true,
    matricula_aberta = null,
    consolidado = false,
  } = {}) {
    this.id = id;
    this.codigo = codigo;
    this.dataInicioMatricula = data_inicio_matricula ?? dataInicioMatricula;
    this.dataFimMatricula = data_fim_matricula ?? dataFimMatricula;
    this.matriculaAberta = matricula_aberta ?? matriculaAberta;
    this.consolidado = Boolean(consolidado);
  }

  estaNoPeriodoDeMatricula(dataReferencia = new Date()) {
    if (!this.matriculaAberta || this.consolidado) return false;
    if (!this.dataInicioMatricula || !this.dataFimMatricula) return Boolean(this.matriculaAberta);
    const ref = new Date(dataReferencia.toISOString().slice(0, 10) + 'T12:00:00');
    const inicio = new Date(this.dataInicioMatricula + 'T00:00:00');
    const fim = new Date(this.dataFimMatricula + 'T23:59:59');
    return ref >= inicio && ref <= fim;
  }

  podeEncerrar() {
    return !this.consolidado;
  }
}
