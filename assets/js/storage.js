/**
 * storage.js
 * Responsabilidade única: persistência dos dados dos atletas no localStorage.
 * Nenhum outro arquivo deve acessar localStorage diretamente.
 */

const STORAGE_KEY = 'bancoAtletas';

const AtletasStorage = {
    carregar() {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    },

    salvar(atletas) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(atletas));
    }
};
