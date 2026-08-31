/**
 * atletas.js
 * Responsabilidade única: regras de negócio sobre os atletas
 * (cadastro, edição, exclusão, cálculo de idade e filtros).
 * Não manipula o DOM e não conhece localStorage diretamente (usa AtletasStorage).
 */

const CAMPOS_CADASTRO = [
    'nome', 'cpf', 'nascimento', 'telefone', 'pai', 'mae',
    'endereco', 'bairro', 'cidade', 'estado', 'modalidade', 'posicao',
    'categoria', 'status'
];

const CORES_AVATAR = ['#2563eb', '#16a34a', '#d97706', '#dc2626', '#7c3aed', '#0891b2', '#db2777'];

const AtletasService = {
    listar() {
        return AtletasStorage.carregar();
    },

    obter(index) {
        return this.listar()[index] || null;
    },

    calcularIdade(dataNascimento) {
        if (!dataNascimento) return 0;
        const hoje = new Date();
        const nascimento = new Date(dataNascimento);
        let idade = hoje.getFullYear() - nascimento.getFullYear();
        const aniversarioAindaNaoChegou =
            hoje.getMonth() < nascimento.getMonth() ||
            (hoje.getMonth() === nascimento.getMonth() && hoje.getDate() < nascimento.getDate());
        if (aniversarioAindaNaoChegou) idade--;
        return idade;
    },

    /**
     * Lê os valores dos campos do formulário pelos ids em CAMPOS_CADASTRO.
     * Mantém o mesmo contrato de ids usado no HTML original.
     * A foto não está em CAMPOS_CADASTRO (não é um input simples de texto/select),
     * por isso é adicionada separadamente por quem chama este método.
     */
    lerFormulario() {
        const dados = {};
        CAMPOS_CADASTRO.forEach(campo => {
            dados[campo] = document.getElementById(campo).value;
        });
        dados.idade = this.calcularIdade(dados.nascimento);
        if (!dados.status) dados.status = 'Ativo';
        return dados;
    },

    validar(dados) {
        return Boolean(dados.nome && dados.nascimento);
    },

    cadastrar(dados) {
        const atletas = this.listar();
        atletas.push(dados);
        AtletasStorage.salvar(atletas);
        return atletas;
    },

    atualizar(index, dados) {
        const atletas = this.listar();
        if (!atletas[index]) return atletas;
        atletas[index] = { ...atletas[index], ...dados };
        AtletasStorage.salvar(atletas);
        return atletas;
    },

    excluir(index) {
        const atletas = this.listar();
        atletas.splice(index, 1);
        AtletasStorage.salvar(atletas);
        return atletas;
    },

    /**
     * Filtro combinado usado pela tabela de Relatórios e Filtros:
     * busca por nome (texto livre) e/ou modalidade (select), sempre ordenado A-Z.
     */
    buscarComFiltros(atletas, { termo = '', modalidade = '' } = {}) {
        const termoNormalizado = termo.trim().toLowerCase();
        return atletas
            .filter(a => !termoNormalizado || a.nome.toLowerCase().includes(termoNormalizado))
            .filter(a => !modalidade || a.modalidade === modalidade)
            .sort((a, b) => a.nome.localeCompare(b.nome));
    },

    /**
     * Iniciais + cor determinística para o avatar de atletas sem foto cadastrada.
     */
    avatarPadrao(nome) {
        const partes = (nome || '?').trim().split(/\s+/);
        const iniciais = ((partes[0]?.[0] || '') + (partes[1]?.[0] || '')).toUpperCase() || '?';
        let hash = 0;
        for (let i = 0; i < nome.length; i++) hash = nome.charCodeAt(i) + ((hash << 5) - hash);
        const cor = CORES_AVATAR[Math.abs(hash) % CORES_AVATAR.length];
        return { iniciais, cor };
    }
};
