import { supabase, isDemoMode } from '../config/supabaseClient.js';
import { Aluno } from '../models/Aluno.js';
import { Disciplina } from '../models/Disciplina.js';
import { Semestre } from '../models/Semestre.js';
import { loadDemoDB, saveDemoDB, generateId } from './DemoDataStore.js';
import { cobrancaService } from './CobrancaService.js';

/**
 * Serviço central das regras de negócio de matrícula:
 * - Período de matrículas aberto
 * - Máximo 4 disciplinas obrigatórias (1ª opção) e 2 optativas (alternativas)
 * - Máximo 60 alunos por disciplina (encerra inscrições automaticamente)
 * - Mínimo 3 alunos no encerramento do período (ativa >= 3, cancelada < 3)
 * - Notificação automática ao Sistema de Cobranças
 */
export class MatriculaService {
  async matricular({ alunoId, disciplinaId, semestreId, tipo }) {
    if (isDemoMode()) {
      const db = loadDemoDB();
      const semRaw = db.semestres.find((s) => s.id === semestreId);
      const discRaw = db.disciplinas.find((d) => d.id === disciplinaId);
      const alunoRaw = db.usuarios.find((u) => u.id === alunoId);

      if (!semRaw) throw new Error('Semestre não encontrado.');
      const semestre = new Semestre(semRaw);
      if (!semestre.estaNoPeriodoDeMatricula()) {
        throw new Error('O período de matrículas deste semestre está encerrado.');
      }

      if (!discRaw) throw new Error('Disciplina não encontrada.');
      const disciplina = new Disciplina(discRaw);
      if (!disciplina.temVagasDisponiveis()) {
        throw new Error(`Inscrições encerradas para ${disciplina.nome} (limite de ${disciplina.maxAlunos} alunos).`);
      }

      const jaMatriculado = db.matriculas.some(
        (m) => m.aluno_id === alunoId && m.disciplina_id === disciplinaId && m.status === 'CONFIRMADA'
      );
      if (jaMatriculado) {
        throw new Error('Você já está matriculado nesta disciplina.');
      }

      const matriculasDoAluno = db.matriculas.filter(
        (m) => m.aluno_id === alunoId && m.semestre_id === semestreId && m.status === 'CONFIRMADA'
      );
      const aluno = new Aluno(alunoRaw);
      const check = aluno.podeMatricular(matriculasDoAluno, tipo);
      if (!check.permitido) throw new Error(check.motivo);

      const novaMatricula = {
        id: generateId('mat'),
        aluno_id: alunoId,
        disciplina_id: disciplinaId,
        semestre_id: semestreId,
        tipo,
        status: 'CONFIRMADA',
        data_matricula: new Date().toISOString(),
        data_cancelamento: null,
      };
      db.matriculas.push(novaMatricula);

      // Atualiza total de inscritos e verifica limite de 60 alunos
      discRaw.total_inscritos = db.matriculas.filter(
        (m) => m.disciplina_id === disciplinaId && m.status === 'CONFIRMADA'
      ).length;
      if (discRaw.total_inscritos >= discRaw.max_alunos) {
        discRaw.status = 'LOTADA';
      }

      saveDemoDB(db);

      // Notifica o Sistema de Cobranças
      const cobranca = cobrancaService.notificarSistemaDeCobrancasDemo(alunoId, semestreId);
      return { matricula: novaMatricula, cobranca };
    }

    // Modo Supabase Real (triggers no PostgreSQL validam 4 obrig, 2 opt, 60 vagas e notificam cobrança)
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
    if (isDemoMode()) {
      const db = loadDemoDB();
      const mat = db.matriculas.find((m) => m.id === matriculaId);
      if (!mat) throw new Error('Matrícula não encontrada.');

      const semRaw = db.semestres.find((s) => s.id === mat.semestre_id);
      const semestre = new Semestre(semRaw);
      if (!semestre.estaNoPeriodoDeMatricula()) {
        throw new Error('Não é possível cancelar matrícula após o encerramento do período.');
      }

      mat.status = 'CANCELADA';
      mat.data_cancelamento = new Date().toISOString();

      const discRaw = db.disciplinas.find((d) => d.id === mat.disciplina_id);
      if (discRaw) {
        discRaw.total_inscritos = db.matriculas.filter(
          (m) => m.disciplina_id === discRaw.id && m.status === 'CONFIRMADA'
        ).length;
        if (discRaw.status === 'LOTADA' && discRaw.total_inscritos < discRaw.max_alunos) {
          discRaw.status = 'ABERTA';
        }
      }

      saveDemoDB(db);
      const cobranca = cobrancaService.notificarSistemaDeCobrancasDemo(mat.aluno_id, mat.semestre_id);
      return { matricula: mat, cobranca };
    }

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
    if (isDemoMode()) {
      const db = loadDemoDB();
      const sem = db.semestres.find((s) => s.id === semestreId);
      if (!sem) throw new Error('Semestre não encontrado.');

      sem.matricula_aberta = false;
      sem.consolidado = true;

      let ativas = 0;
      let canceladas = 0;

      db.disciplinas
        .filter((d) => d.semestre_id === semestreId)
        .forEach((d) => {
          const discModel = new Disciplina(d);
          d.status = discModel.avaliarStatusPosPeriodo();
          if (d.status === 'ATIVA') ativas++;
          else canceladas++;
        });

      saveDemoDB(db);
      return {
        semestre_id: semestreId,
        disciplinas_ativas: ativas,
        disciplinas_canceladas: canceladas,
      };
    }

    const { data, error } = await supabase.rpc('encerrar_periodo_matricula', {
      p_semestre_id: semestreId,
    });
    if (error) throw new Error(error.message);
    return data;
  }

  async reabrirPeriodoDemo(semestreId) {
    if (isDemoMode()) {
      const db = loadDemoDB();
      const sem = db.semestres.find((s) => s.id === semestreId);
      if (!sem) throw new Error('Semestre não encontrado.');
      sem.matricula_aberta = true;
      sem.consolidado = false;
      db.disciplinas
        .filter((d) => d.semestre_id === semestreId)
        .forEach((d) => {
          d.status = d.total_inscritos >= d.max_alunos ? 'LOTADA' : 'ABERTA';
        });
      saveDemoDB(db);
      return sem;
    }
    const { data, error } = await supabase
      .from('semestres')
      .update({ matricula_aberta: true, consolidado: false })
      .eq('id', semestreId)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }
}

export const matriculaService = new MatriculaService();
