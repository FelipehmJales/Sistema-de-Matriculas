export class Usuario {
  constructor({ id = null, nome = '', email = '', perfil = 'ALUNO', ativo = true, criadoEm = null } = {}) {
    this.id = id;
    this.nome = nome;
    this.email = email;
    this.perfil = perfil; // 'SECRETARIA' | 'PROFESSOR' | 'ALUNO'
    this.ativo = ativo;
    this.criadoEm = criadoEm || new Date().toISOString();
  }

  validarPermissao(perfilEsperado) {
    return this.ativo && this.perfil === perfilEsperado;
  }

  toJSON() {
    return {
      id: this.id,
      nome: this.nome,
      email: this.email,
      perfil: this.perfil,
      ativo: this.ativo,
      criado_em: this.criadoEm,
    };
  }
}
