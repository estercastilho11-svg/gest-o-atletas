/**
 * pdf.js
 * Responsabilidade única: geração dos PDFs (lista geral e ficha individual),
 * usando jsPDF + jspdf-autotable (carregados via CDN no index.html).
 */

const PdfExport = {
    _formatarData(dataISO) {
        return dataISO.split('-').reverse().join('/');
    },

    exportarLista(listaFiltradaAtual) {
        if (listaFiltradaAtual.length === 0) {
            alert('Gere uma lista na tela primeiro!');
            return;
        }

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        doc.text('RELATÓRIO DE ATLETAS', 14, 15);

        const colunas = ['Nome', 'Data Nasc.', 'CPF', 'Modalidade', 'Categoria', 'Status'];
        const linhas = listaFiltradaAtual.map(a => [
            a.nome.toUpperCase(),
            this._formatarData(a.nascimento),
            a.cpf,
            a.modalidade,
            a.categoria || '—',
            a.status || 'Ativo'
        ]);

        doc.autoTable({ head: [colunas], body: linhas, startY: 25, theme: 'grid' });
        doc.save('lista_atletas.pdf');
    },

    exportarFichaIndividual(atleta) {
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        // Paleta alinhada à identidade visual do sistema (ver style.css)
        const COR_PRIMARIA = [15, 30, 60];        // --primary
        const COR_ACCENT = [34, 197, 94];         // --accent
        const COR_SUBTITULO = [190, 199, 214];    // branco ~75% sobre o fundo escuro
        const COR_BADGE_BG = [231, 248, 238];     // --accent-bg

        // Cartão do cabeçalho (mesmo padrão visual do header do app)
        const MARGEM = 10;
        const CARD_X = MARGEM;
        const CARD_Y = 10;
        const CARD_LARGURA = 210 - 2 * MARGEM;
        const CARD_ALTURA = 34;
        const RAIO = 4;

        doc.setFillColor(...COR_PRIMARIA);
        doc.roundedRect(CARD_X, CARD_Y, CARD_LARGURA, CARD_ALTURA, RAIO, RAIO, 'F');

        // Barra de destaque vertical à esquerda
        doc.setFillColor(...COR_ACCENT);
        doc.roundedRect(CARD_X + 8, CARD_Y + 8, 1.3, CARD_ALTURA - 16, 0.6, 0.6, 'F');

        // Título e subtítulo
        const TEXTO_X = CARD_X + 15;
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(16);
        doc.text('FICHA INDIVIDUAL DO ATLETA', TEXTO_X, CARD_Y + 16);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(...COR_SUBTITULO);
        doc.text('Gestão Esportiva Meninos da Colina', TEXTO_X, CARD_Y + 24);

        doc.setTextColor(0, 0, 0);
        doc.setFontSize(12);

        // Foto do atleta, em badge arredondado no canto direito do cartão
        if (atleta.foto) {
            try {
                const formato = atleta.foto.includes('image/png') ? 'PNG' : 'JPEG';
                const FOTO_LARGURA = 26;
                const FOTO_ALTURA = 26;
                const FOTO_X = CARD_X + CARD_LARGURA - 10 - FOTO_LARGURA;
                const FOTO_Y = CARD_Y + (CARD_ALTURA - FOTO_ALTURA) / 2;
                doc.setFillColor(...COR_BADGE_BG);
                doc.roundedRect(FOTO_X - 2, FOTO_Y - 2, FOTO_LARGURA + 4, FOTO_ALTURA + 4, 3, 3, 'F');
                doc.addImage(atleta.foto, formato, FOTO_X, FOTO_Y, FOTO_LARGURA, FOTO_ALTURA);
            } catch (erro) {
                console.warn('Não foi possível inserir a foto no PDF:', erro);
            }
        }

        let y = CARD_Y + CARD_ALTURA + 20;
        const escreverLinha = (rotulo, valor) => {
            doc.setFont('helvetica', 'bold');
            doc.text(rotulo + ':', 20, y);
            doc.setFont('helvetica', 'normal');
            doc.text(String(valor || '---'), 70, y);
            y += 10;
        };

        escreverLinha('NOME COMPLETO', atleta.nome.toUpperCase());
        escreverLinha('CPF', atleta.cpf);
        escreverLinha('NASCIMENTO', this._formatarData(atleta.nascimento));
        escreverLinha('MODALIDADE', atleta.modalidade);
        escreverLinha('POSIÇÃO', atleta.posicao);
        escreverLinha('CATEGORIA', atleta.categoria);
        escreverLinha('STATUS', atleta.status || 'Ativo');
        escreverLinha('TELEFONE', atleta.telefone);
        escreverLinha('MÃE', atleta.mae);
        escreverLinha('PAI', atleta.pai);
        escreverLinha('CIDADE', atleta.cidade + ' / ' + atleta.estado);

        doc.save(`Ficha_${atleta.nome}.pdf`);
    }
};
