export const MIN_ALUNOS_ATIVACAO = 3;
export const MAX_ALUNOS_TURMA = 60;

export class Disciplina {
  constructor({
    id = null,
    codigo = '',
    nome = '',
    creditos = 4,
    valor = 380,
    tipoPadrao = 'OBRIGATORIA',
    tipo_padrao = null,
    cursoId = null,
    curso_id = null,
    semestreId = null,
    semestre_id = null,
    professorId = null,
    professor_id = null,
    minAlunos = MIN_ALUNOS_ATIVACAO,
    min_alunos = null,
    maxAlunos = MAX_ALUNOS_TURMA,
    max_alunos = null,
    totalInscritos = 0,
    total_inscritos = null,
    status = 'ABERTA',
  } = {}) {
    this.id = id;
    this.codigo = codigo;
    this.nome = nome;
    this.creditos = Number(creditos);
    this.valor = Number(valor);
    this.tipoPadrao = tipo_padrao ?? tipoPadrao;
    this.cursoId = curso_id ?? cursoId;
    this.semestreId = semestre_id ?? semestreId;
    this.professorId = professor_id ?? professorId;
    this.minAlunos = Number(min_alunos ?? minAlunos);
    this.maxAlunos = Number(max_alunos ?? maxAlunos);
    this.totalInscritos = Number(total_inscritos ?? totalInscritos);
    this.status = status; // 'ABERTA' | 'LOTADA' | 'ATIVA' | 'CANCELADA'
  }

  temVagasDisponiveis() {
    return this.status === 'ABERTA' && this.totalInscritos < this.maxAlunos;
  }

  atingiuQuorumMinimo() {
    return this.totalInscritos >= this.minAlunos;
  }

  avaliarStatusPosPeriodo() {
    return this.atingiuQuorumMinimo() ? 'ATIVA' : 'CANCELADA';
  }

  calcularVagasRestantes() {
    return Math.max(0, this.maxAlunos - this.totalInscritos);
  }
}
