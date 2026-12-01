import { supabase, assertSupabaseConfigured } from '../config/supabaseClient.js';

/**
 * Serviço central das regras de negócio de matrícula no Supabase:
 * - Período de matrículas aberto
 * - Máximo 4 disciplinas obrigatórias (1ª opção) e 2 optativas (alternativas)
 * - Máximo 60 alunos por disciplina (encerra inscrições automaticamente)
 * - Mínimo 3 alunos no encerramento do período (ativa >= 3, cancelada < 3)
 * - Notificação automática ao Sistema de Cobranças via trigger PostgreSQL
 */
export class MatriculaService {
  async matricular({ alunoId, disciplinaId, semestreId, tipo }) {
    assertSupabaseConfigured();
    const { data, error } = await supabase
      .from('matriculas')
      .insert({
        aluno_id: alunoId,
        disciplina_id: disciplinaId,
        semestre_id: semestreId,
        tipo,
        status: 'CONFIRMADA',
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return { matricula: data };
  }

  async cancelarMatricula(matriculaId) {
    assertSupabaseConfigured();
    const { data, error } = await supabase
      .from('matriculas')
      .update({
        status: 'CANCELADA',
        data_cancelamento: new Date().toISOString(),
      })
      .eq('id', matriculaId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return { matricula: data };
  }

  async encerrarPeriodo(semestreId) {
    assertSupabaseConfigured();
    const { data, error } = await supabase.rpc('encerrar_periodo_matricula', {
      p_semestre_id: semestreId,
    });
    if (error) throw new Error(error.message);
    return data;
  }

  async reabrirPeriodo(semestreId) {
    assertSupabaseConfigured();
    const { data, error } = await supabase.rpc('reabrir_periodo_matricula', {
      p_semestre_id: semestreId,
    });
    if (error) throw new Error(error.message);
    return data;
  }
}

export const matriculaService = new MatriculaService();
