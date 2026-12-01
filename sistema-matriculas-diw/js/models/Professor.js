import { Usuario } from './Usuario.js';

export class Professor extends Usuario {
  constructor(dados = {}) {
    super({ ...dados, perfil: 'PROFESSOR' });
    this.registroDocente = dados.registroDocente || dados.registro_docente || '';
    this.titulacao = dados.titulacao || 'Mestre';
    this.departamento = dados.departamento || 'Ciência da Computação';
  }

  listarMinhasDisciplinas(todasDisciplinas = []) {
    return todasDisciplinas.filter((d) => d.professorId === this.id || d.professor_id === this.id);
  }

  consultarAlunos(disciplinaId, matriculas = []) {
    return matriculas.filter(
      (m) => (m.disciplinaId === disciplinaId || m.disciplina_id === disciplinaId) && m.status === 'CONFIRMADA'
    );
  }
}
