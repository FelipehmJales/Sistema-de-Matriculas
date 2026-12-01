export class Curso {
  constructor({ id = null, codigo = '', nome = '', totalCreditos = 240, total_creditos = null, disciplinas = [] } = {}) {
    this.id = id;
    this.codigo = codigo;
    this.nome = nome;
    this.totalCreditos = Number(total_creditos ?? totalCreditos);
    this.disciplinas = disciplinas;
  }

  adicionarDisciplina(disciplina) {
    this.disciplinas.push(disciplina);
  }

  calcularCreditosOfertados() {
    return this.disciplinas.reduce((acc, d) => acc + Number(d.creditos || 0), 0);
  }

  validar() {
    if (!this.codigo.trim()) throw new Error('Código do curso é obrigatório.');
    if (!this.nome.trim()) throw new Error('Nome do curso é obrigatório.');
    if (!this.totalCreditos || this.totalCreditos <= 0) {
      throw new Error('Total de créditos do curso deve ser maior que zero.');
    }
  }
}
