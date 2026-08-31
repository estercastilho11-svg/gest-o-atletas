/**
 * modal.js
 * Responsabilidade única: popups personalizados, substituindo prompt()/alert() nativos.
 * Usa o markup fixo do index.html (#modalOverlay) e devolve o resultado via Promise.
 *
 * Modal.prompt(...) -> pede um valor digitado (com campo de texto)
 * Modal.alert(...)  -> mostra apenas uma mensagem, com botão único de confirmação
 */

const Modal = {
    _overlay: null,
    _titulo: null,
    _mensagem: null,
    _campo: null,
    _label: null,
    _input: null,
    _btnCancelar: null,
    _btnConfirmar: null,
    _resolver: null,

    _init() {
        if (this._overlay) return; // já inicializado

        this._overlay = document.getElementById('modalOverlay');
        this._titulo = document.getElementById('modalTitulo');
        this._mensagem = document.getElementById('modalMensagem');
        this._campo = document.getElementById('modalCampo');
        this._label = document.getElementById('modalLabel');
        this._input = document.getElementById('modalInput');
        this._btnCancelar = document.getElementById('modalBtnCancelar');
        this._btnConfirmar = document.getElementById('modalBtnConfirmar');

        this._btnCancelar.addEventListener('click', () => this._fechar(null));
        this._btnConfirmar.addEventListener('click', () => this._fechar(this._campo.hidden ? true : this._input.value));

        this._overlay.addEventListener('click', (evento) => {
            if (evento.target === this._overlay) this._fechar(null);
        });

        this._input.addEventListener('keydown', (evento) => {
            if (evento.key === 'Enter') this._fechar(this._input.value);
            if (evento.key === 'Escape') this._fechar(null);
        });
    },

    /**
     * Mostra o popup com campo de texto e devolve uma Promise com o valor digitado,
     * ou null se o usuário cancelar/fechar sem confirmar.
     */
    prompt({ titulo, label, placeholder = '', tipo = 'text', textoConfirmar = 'Buscar' }) {
        this._init();

        this._titulo.textContent = titulo;
        this._mensagem.hidden = true;
        this._campo.hidden = false;
        this._btnCancelar.hidden = false;
        this._label.textContent = label;
        this._input.type = tipo;
        this._input.placeholder = placeholder;
        this._input.value = '';
        this._btnConfirmar.textContent = textoConfirmar;

        this._overlay.hidden = false;
        setTimeout(() => this._input.focus(), 0);

        return new Promise(resolve => {
            this._resolver = resolve;
        });
    },

    /**
     * Mostra o popup apenas com uma mensagem e um botão de confirmação,
     * substituindo o alert() nativo. Devolve uma Promise resolvida quando fechado.
     */
    alert({ titulo, mensagem, textoBotao = 'OK' }) {
        this._init();

        this._titulo.textContent = titulo;
        this._mensagem.textContent = mensagem;
        this._mensagem.hidden = false;
        this._campo.hidden = true;
        this._btnCancelar.hidden = true;
        this._btnConfirmar.textContent = textoBotao;

        this._overlay.hidden = false;
        setTimeout(() => this._btnConfirmar.focus(), 0);

        return new Promise(resolve => {
            this._resolver = resolve;
        });
    },

    _fechar(valor) {
        this._overlay.hidden = true;
        if (this._resolver) {
            this._resolver(valor);
            this._resolver = null;
        }
    }
};
