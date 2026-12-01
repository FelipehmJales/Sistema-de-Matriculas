import { Usuario } from './Usuario.js';

export class Secretaria extends Usuario {
  constructor(dados = {}) {
    super({ ...dados, perfil: 'SECRETARIA' });
    this.registroFuncional = dados.registroFuncional || dados.registro_funcional || '';
    this.setor = dados.setor || 'Secretaria Acadêmica';
  }

  gerarCurriculoSemestral(semestre) {
    if (!semestre.codigo) {
      throw new Error('O código do semestre (ex.: 2026/2) é obrigatório.');
    }
    return semestre;
  }

  avaliarConsolidacaoDisciplinas(disciplinas) {
    let ativas = 0;
    let canceladas = 0;
    const resultado = disciplinas.map((disc) => {
      const novoStatus = disc.avaliarStatusPosPeriodo();
      if (novoStatus === 'ATIVA') ativas++;
      else canceladas++;
      return { ...disc, status: novoStatus };
    });
    return { disciplinas: resultado, ativas, canceladas };
  }
}
