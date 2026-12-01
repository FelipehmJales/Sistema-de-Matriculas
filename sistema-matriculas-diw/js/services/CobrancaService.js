import { Cobranca } from '../models/Cobranca.js';
import { dbService } from './DatabaseService.js';

/**
 * Serviço de consulta e mapeamento das notificações enviadas ao Sistema de Cobranças.
 * No PostgreSQL (Supabase), a trigger `trg_atualizar_vagas_e_cobranca` gera e atualiza
 * automaticamente os registros na tabela `public.cobrancas` a cada matrícula ou cancelamento.
 */
export class CobrancaService {
  async listarPorAluno(alunoId) {
    const registros = await dbService.listarCobrancas(alunoId);
    return registros.map((r) => ({
      ...r,
      modelo: new Cobranca(r),
    }));
  }

  async listarTodas() {
    const registros = await dbService.listarCobrancas();
    return registros.map((r) => ({
      ...r,
      modelo: new Cobranca(r),
    }));
  }
}

export const cobrancaService = new CobrancaService();
