/**
 * relatorios.js
 * Responsabilidade única: montar a tabela de "Relatórios e Filtros"
 * (busca por nome + filtro por modalidade + paginação) e desenhá-la no DOM.
 * Guarda a última lista filtrada (sem paginação), usada depois pela exportação em PDF.
 */

const ITENS_POR_PAGINA = 10;

const Relatorios = {
    listaFiltradaAtual: [],
    paginaAtual: 1,
    termoBusca: '',
    modalidadeSelecionada: '',

    atualizarFiltros({ termo, modalidade } = {}) {
        if (termo !== undefined) this.termoBusca = termo;
        if (modalidade !== undefined) this.modalidadeSelecionada = modalidade;
        this.paginaAtual = 1;
        this.renderizar();
    },

    irParaPagina(pagina) {
        this.paginaAtual = pagina;
        this.renderizar();
    },

    renderizar() {
        const atletas = AtletasService.listar();
        this.listaFiltradaAtual = AtletasService.buscarComFiltros(atletas, {
            termo: this.termoBusca,
            modalidade: this.modalidadeSelecionada
        });

        const totalPaginas = Math.max(1, Math.ceil(this.listaFiltradaAtual.length / ITENS_POR_PAGINA));
        if (this.paginaAtual > totalPaginas) this.paginaAtual = totalPaginas;

        const inicio = (this.paginaAtual - 1) * ITENS_POR_PAGINA;
        const paginaDeItens = this.listaFiltradaAtual.slice(inicio, inicio + ITENS_POR_PAGINA);

        this._renderizarTabela(paginaDeItens, atletas);
        this._renderizarPaginacao(totalPaginas);
    },

    _renderizarTabela(itensDaPagina, atletasCompletos) {
        const corpo = document.getElementById('corpoTabelaAtletas');
        const vazio = document.getElementById('tabelaVazia');

        if (itensDaPagina.length === 0) {
            corpo.innerHTML = '';
            vazio.hidden = false;
            return;
        }
        vazio.hidden = true;

        const inicio = (this.paginaAtual - 1) * ITENS_POR_PAGINA;
        corpo.innerHTML = itensDaPagina.map((atleta, i) => {
            const indexOriginal = atletasCompletos.indexOf(atleta);
            return this._templateLinha(atleta, indexOriginal, inicio + i + 1);
        }).join('');
    },

    _templateAvatar(atleta) {
        if (atleta.foto) {
            return `<img class="avatar-foto" src="${atleta.foto}" alt="Foto de ${atleta.nome}">`;
        }
        const { iniciais, cor } = AtletasService.avatarPadrao(atleta.nome);
        return `<div class="avatar-iniciais" style="background:${cor}">${iniciais}</div>`;
    },

    _templateStatus(status) {
        const classe = status === 'Ativo' ? 'status-ativo' : status === 'Lesionado' ? 'status-lesionado' : 'status-inativo';
        return `<span class="status-badge ${classe}"><span class="status-dot"></span>${status || 'Ativo'}</span>`;
    },

    _templateLinha(atleta, indexOriginal, numeroLinha) {
        return `
            <tr>
                <td class="col-numero">${numeroLinha}</td>
                <td>
                    <div class="celula-atleta">
                        ${this._templateAvatar(atleta)}
                        <div class="celula-atleta-texto">
                            <strong>${atleta.nome}</strong>
                            <small>CPF: ${atleta.cpf || '—'}</small>
                        </div>
                    </div>
                </td>
                <td>${atleta.idade} anos</td>
                <td>${atleta.modalidade ? `<span class="badge badge-modalidade">${atleta.modalidade}</span>` : '—'}</td>
                <td>${atleta.posicao || '—'}</td>
                <td>${atleta.categoria ? `<span class="badge badge-categoria">${atleta.categoria}</span>` : '—'}</td>
                <td>${this._templateStatus(atleta.status)}</td>
                <td class="col-acoes">
                    <button class="btn-icone btn-ver" title="Visualizar" onclick="visualizarAtleta(${indexOriginal})"><i class="fa-solid fa-eye" aria-hidden="true"></i></button>
                    <button class="btn-icone btn-editar" title="Editar" onclick="editarAtleta(${indexOriginal})"><i class="fa-solid fa-pen" aria-hidden="true"></i></button>
                    <button class="btn-icone btn-excluir" title="Excluir" onclick="deletarAtleta(${indexOriginal})"><i class="fa-solid fa-trash" aria-hidden="true"></i></button>
                </td>
            </tr>`;
    },

    _renderizarPaginacao(totalPaginas) {
        const container = document.getElementById('paginacaoAtletas');
        const total = this.listaFiltradaAtual.length;

        if (total === 0) {
            container.innerHTML = '';
            return;
        }

        const inicio = (this.paginaAtual - 1) * ITENS_POR_PAGINA + 1;
        const fim = Math.min(this.paginaAtual * ITENS_POR_PAGINA, total);

        const botoesPagina = this._paginasVisiveis(totalPaginas).map(item => {
            if (item === '...') return `<span class="pagina-ellipsis">…</span>`;
            const ativa = item === this.paginaAtual ? 'ativa' : '';
            return `<button class="pagina-btn ${ativa}" onclick="Relatorios.irParaPagina(${item})">${item}</button>`;
        }).join('');

        container.innerHTML = `
            <span class="paginacao-resumo">Mostrando ${inicio} a ${fim} de ${total} atletas</span>
            <div class="paginacao-botoes">
                <button class="pagina-btn pagina-nav" ${this.paginaAtual === 1 ? 'disabled' : ''} onclick="Relatorios.irParaPagina(${this.paginaAtual - 1})"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>
                ${botoesPagina}
                <button class="pagina-btn pagina-nav" ${this.paginaAtual === totalPaginas ? 'disabled' : ''} onclick="Relatorios.irParaPagina(${this.paginaAtual + 1})"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>
            </div>`;
    },

    _paginasVisiveis(totalPaginas) {
        if (totalPaginas <= 5) {
            return Array.from({ length: totalPaginas }, (_, i) => i + 1);
        }
        const paginas = new Set([1, 2, this.paginaAtual - 1, this.paginaAtual, this.paginaAtual + 1, totalPaginas]);
        const validas = [...paginas].filter(p => p >= 1 && p <= totalPaginas).sort((a, b) => a - b);

        const resultado = [];
        validas.forEach((p, i) => {
            if (i > 0 && p - validas[i - 1] > 1) resultado.push('...');
            resultado.push(p);
        });
        return resultado;
    }
};
