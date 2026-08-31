/**
 * main.js
 * Camada de controle/UI: conecta os eventos do HTML aos serviços
 * (AtletasService, Relatorios, PdfExport) e cuida do upload de foto,
 * do fluxo de edição e do modal de detalhes.
 * Depende de: storage.js, atletas.js, modal.js, relatorios.js, pdf.js (nesta ordem).
 */

let fotoSelecionadaBase64 = null;
let indexEmEdicao = null;

function exibirDataAtual() {
    const elData = document.getElementById('dataCompleta');
    const elDiaSemana = document.getElementById('dataDiaSemana');
    if (!elData || !elDiaSemana) return;

    const hoje = new Date();
    elData.textContent = hoje.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
    elDiaSemana.textContent = hoje.toLocaleDateString('pt-BR', { weekday: 'long' });
}

function preencherFiltroModalidade() {
    const origem = document.getElementById('modalidade');
    const destino = document.getElementById('filtroModalidadeSelect');
    if (!origem || !destino) return;

    Array.from(origem.options)
        .filter(opcao => opcao.value)
        .forEach(opcao => {
            const item = document.createElement('option');
            item.value = opcao.value;
            item.textContent = opcao.textContent;
            destino.appendChild(item);
        });
}

function configurarToolbarTabela() {
    const buscaInput = document.getElementById('buscaAtletaInput');
    const filtroSelect = document.getElementById('filtroModalidadeSelect');

    buscaInput.addEventListener('input', () => {
        Relatorios.atualizarFiltros({ termo: buscaInput.value });
    });

    filtroSelect.addEventListener('change', () => {
        Relatorios.atualizarFiltros({ modalidade: filtroSelect.value });
    });
}

/* --- Upload / recorte de foto --- */

function redimensionarImagem(arquivo, tamanho = 220) {
    return new Promise((resolve, reject) => {
        const leitor = new FileReader();
        leitor.onerror = () => reject(new Error('Falha ao ler o arquivo.'));
        leitor.onload = () => {
            const imagem = new Image();
            imagem.onerror = () => reject(new Error('Arquivo não é uma imagem válida.'));
            imagem.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = tamanho;
                canvas.height = tamanho;
                const ctx = canvas.getContext('2d');

                const escala = Math.max(tamanho / imagem.width, tamanho / imagem.height);
                const larguraFinal = imagem.width * escala;
                const alturaFinal = imagem.height * escala;
                const deslocX = (tamanho - larguraFinal) / 2;
                const deslocY = (tamanho - alturaFinal) / 2;

                ctx.drawImage(imagem, deslocX, deslocY, larguraFinal, alturaFinal);
                resolve(canvas.toDataURL('image/jpeg', 0.85));
            };
            imagem.src = leitor.result;
        };
        leitor.readAsDataURL(arquivo);
    });
}

function aplicarPreviewFoto(base64) {
    const preview = document.getElementById('fotoPreview');
    const btnTexto = document.getElementById('btnFotoTexto');
    const btnRemover = document.getElementById('btnFotoRemover');

    fotoSelecionadaBase64 = base64;

    if (base64) {
        preview.style.backgroundImage = `url(${base64})`;
        preview.innerHTML = '';
        btnTexto.textContent = 'Alterar Foto';
        btnRemover.hidden = false;
    } else {
        preview.style.backgroundImage = '';
        preview.innerHTML = '<i class="fa-solid fa-camera" aria-hidden="true"></i>';
        btnTexto.textContent = 'Adicionar Foto';
        btnRemover.hidden = true;
    }
}

function configurarUploadFoto() {
    const btnFoto = document.getElementById('btnFoto');
    const fotoInput = document.getElementById('fotoInput');
    const btnRemover = document.getElementById('btnFotoRemover');

    btnFoto.addEventListener('click', () => fotoInput.click());

    fotoInput.addEventListener('change', async () => {
        const arquivo = fotoInput.files[0];
        if (!arquivo) return;
        try {
            const base64 = await redimensionarImagem(arquivo);
            aplicarPreviewFoto(base64);
        } catch (erro) {
            await Modal.alert({ titulo: 'Erro na foto', mensagem: erro.message });
        } finally {
            fotoInput.value = '';
        }
    });

    btnRemover.addEventListener('click', () => aplicarPreviewFoto(null));
}

/* --- Cadastro / edição --- */

async function salvarAtleta() {
    const dados = AtletasService.lerFormulario();

    if (!AtletasService.validar(dados)) {
        await Modal.alert({
            titulo: 'Campos obrigatórios',
            mensagem: 'Nome e Data de Nascimento são obrigatórios!'
        });
        return;
    }

    if (fotoSelecionadaBase64 !== null) dados.foto = fotoSelecionadaBase64;

    if (indexEmEdicao !== null) {
        AtletasService.atualizar(indexEmEdicao, dados);
        await Modal.alert({ titulo: 'Atleta atualizado', mensagem: dados.nome + ' foi atualizado com sucesso!' });
        cancelarEdicao();
    } else {
        AtletasService.cadastrar(dados);
        await Modal.alert({ titulo: 'Atleta cadastrado', mensagem: dados.nome + ' foi cadastrado com sucesso!' });
        limparCampos();
    }

    Relatorios.renderizar();
}

function limparCampos() {
    document.querySelectorAll('#nome, #cpf, #telefone, #pai, #mae, #endereco, #bairro, #cidade, #posicao').forEach(input => input.value = '');
    document.getElementById('nascimento').value = '';
    document.getElementById('estado').value = '';
    document.getElementById('modalidade').value = '';
    document.getElementById('categoria').value = '';
    document.getElementById('status').value = 'Ativo';
    aplicarPreviewFoto(null);
}

function editarAtleta(index) {
    const atleta = AtletasService.obter(index);
    if (!atleta) return;

    CAMPOS_CADASTRO.forEach(campo => {
        const el = document.getElementById(campo);
        if (el) el.value = atleta[campo] || '';
    });
    aplicarPreviewFoto(atleta.foto || null);

    indexEmEdicao = index;
    document.getElementById('btnSalvarAtletaTexto').textContent = 'Atualizar Atleta';
    document.getElementById('btnCancelarEdicao').hidden = false;

    document.querySelector('.card-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function cancelarEdicao() {
    indexEmEdicao = null;
    document.getElementById('btnSalvarAtletaTexto').textContent = 'Salvar Atleta';
    document.getElementById('btnCancelarEdicao').hidden = true;
    limparCampos();
}

function deletarAtleta(indexNaAtletas) {
    if (!confirm('Deseja realmente excluir este atleta?')) return;
    AtletasService.excluir(indexNaAtletas);
    if (indexEmEdicao === indexNaAtletas) cancelarEdicao();
    Relatorios.renderizar();
}

/* --- Modal de detalhes (ícone de olho) --- */

let atletaEmDetalhe = null;

function visualizarAtleta(index) {
    const atleta = AtletasService.obter(index);
    if (!atleta) return;
    atletaEmDetalhe = atleta;

    const overlay = document.getElementById('modalDetalhesOverlay');
    const avatar = document.getElementById('detalhesAvatar');
    const titulo = document.getElementById('detalhesTitulo');
    const status = document.getElementById('detalhesStatus');
    const grid = document.getElementById('detalhesGrid');

    if (atleta.foto) {
        avatar.style.backgroundImage = `url(${atleta.foto})`;
        avatar.textContent = '';
    } else {
        const { iniciais, cor } = AtletasService.avatarPadrao(atleta.nome);
        avatar.style.backgroundImage = '';
        avatar.style.background = cor;
        avatar.textContent = iniciais;
    }

    titulo.textContent = atleta.nome;
    const classeStatus = atleta.status === 'Ativo' ? 'status-ativo' : atleta.status === 'Lesionado' ? 'status-lesionado' : 'status-inativo';
    status.innerHTML = `<span class="status-badge ${classeStatus}"><span class="status-dot"></span>${atleta.status || 'Ativo'}</span>`;

    const linha = (rotulo, valor) => `<div class="detalhes-item"><span>${rotulo}</span><strong>${valor || '—'}</strong></div>`;
    grid.innerHTML = [
        linha('Idade', atleta.idade + ' anos'),
        linha('CPF', atleta.cpf),
        linha('Data de Nascimento', atleta.nascimento ? atleta.nascimento.split('-').reverse().join('/') : ''),
        linha('Telefone', atleta.telefone),
        linha('Modalidade', atleta.modalidade),
        linha('Posição', atleta.posicao),
        linha('Categoria', atleta.categoria),
        linha('Mãe', atleta.mae),
        linha('Pai', atleta.pai),
        linha('Endereço', [atleta.endereco, atleta.bairro].filter(Boolean).join(', ')),
        linha('Cidade/UF', [atleta.cidade, atleta.estado].filter(Boolean).join(' / '))
    ].join('');

    overlay.hidden = false;
}

function fecharDetalhes() {
    document.getElementById('modalDetalhesOverlay').hidden = true;
    atletaEmDetalhe = null;
}

/* --- PDF --- */

function exportarPDFLista() {
    PdfExport.exportarLista(Relatorios.listaFiltradaAtual);
}

function exportarPDFIndividual(index) {
    const atleta = AtletasService.listar()[index];
    PdfExport.exportarFichaIndividual(atleta);
}

/* --- Inicialização --- */

document.addEventListener('DOMContentLoaded', () => {
    exibirDataAtual();
    preencherFiltroModalidade();
    configurarToolbarTabela();
    configurarUploadFoto();
    Relatorios.renderizar();

    document.getElementById('detalhesFechar').addEventListener('click', fecharDetalhes);
    document.getElementById('modalDetalhesOverlay').addEventListener('click', (evento) => {
        if (evento.target.id === 'modalDetalhesOverlay') fecharDetalhes();
    });
    document.getElementById('detalhesExportarPdf').addEventListener('click', () => {
        if (atletaEmDetalhe) PdfExport.exportarFichaIndividual(atletaEmDetalhe);
    });
});
