import { Cobranca } from '../models/Cobranca.js';
import { loadDemoDB, saveDemoDB, generateId } from './DemoDataStore.js';
import { isDemoMode } from '../config/supabaseClient.js';

/**
 * Serviço de integração/notificação com o Sistema de Cobranças.
 * - No Supabase: a trigger `trg_atualizar_vagas_e_cobranca` notifica automaticamente no PostgreSQL.
 * - No Modo Demo: esta classe executa a notificação e persiste o protocolo em `cobrancas`.
 */
export class CobrancaService {
  notificarSistemaDeCobrancasDemo(alunoId, semestreId) {
    if (!isDemoMode()) return null;
    const db = loadDemoDB();

    const matriculasAtivas = db.matriculas.filter(
      (m) => m.aluno_id === alunoId && m.semestre_id === semestreId && m.status === 'CONFIRMADA'
    );

    const itens = matriculasAtivas
      .map((m) => {
        const d = db.disciplinas.find((disc) => disc.id === m.disciplina_id);
        return d ? { ...d, tipoMatricula: m.tipo } : null;
      })
      .filter(Boolean);

    const cobModel = new Cobranca({ alunoId, semestreId });
    cobModel.recalcular(itens);

    const existenteIdx = db.cobrancas.findIndex(
      (c) => c.aluno_id === alunoId && c.semestre_id === semestreId
    );

    const registro = {
      id: existenteIdx >= 0 ? db.cobrancas[existenteIdx].id : generateId('cob'),
      aluno_id: alunoId,
      semestre_id: semestreId,
      valor_total: cobModel.valorTotal,
      qtd_disciplinas: cobModel.qtdDisciplinas,
      status: existenteIdx >= 0 && cobModel.qtdDisciplinas > 0 ? 'ATUALIZADA' : cobModel.status,
      protocolo_notificacao: cobModel.protocoloNotificacao,
      detalhes: cobModel.detalhes,
      notificado_em: cobModel.notificadoEm,
    };

    if (existenteIdx >= 0) db.cobrancas[existenteIdx] = registro;
    else db.cobrancas.unshift(registro);

    saveDemoDB(db);
    return registro;
  }
}

export const cobrancaService = new CobrancaService();
