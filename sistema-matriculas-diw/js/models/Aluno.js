import { Usuario } from './Usuario.js';

export const LIMITE_OBRIGATORIAS = 4;
export const LIMITE_OPTATIVAS = 2;

export class Aluno extends Usuario {
  constructor(dados = {}) {
    super({ ...dados, perfil: 'ALUNO' });
    this.numeroMatricula = dados.numeroMatricula || dados.numero_matricula || '';
    this.cursoId = dados.cursoId || dados.curso_id || null;
  }

  contarPorTipo(matriculasAtivas = []) {
    const obrigatorias = matriculasAtivas.filter(
      (m) => m.status === 'CONFIRMADA' && m.tipo === 'OBRIGATORIA'
    ).length;
    const optativas = matriculasAtivas.filter(
      (m) => m.status === 'CONFIRMADA' && m.tipo === 'OPTATIVA'
    ).length;
    return { obrigatorias, optativas, total: obrigatorias + optativas };
  }

  podeMatricular(matriculasAtivas = [], tipo = 'OBRIGATORIA') {
    const { obrigatorias, optativas } = this.contarPorTipo(matriculasAtivas);
    if (tipo === 'OBRIGATORIA' && obrigatorias >= LIMITE_OBRIGATORIAS) {
      return {
        permitido: false,
        motivo: `Limite máximo de ${LIMITE_OBRIGATORIAS} disciplinas obrigatórias (1ª opção) já atingido.`,
      };
    }
    if (tipo === 'OPTATIVA' && optativas >= LIMITE_OPTATIVAS) {
      return {
        permitido: false,
        motivo: `Limite máximo de ${LIMITE_OPTATIVAS} disciplinas optativas (alternativas) já atingido.`,
      };
    }
    return { permitido: true, motivo: null };
  }
}
