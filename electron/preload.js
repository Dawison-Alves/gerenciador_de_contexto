'use strict';

const { contextBridge, ipcRenderer } = require('electron');

/**
 * Ponte segura entre a tela e o processo principal.
 * A tela não tem acesso a Node, ao sistema de arquivos nem ao shell.
 */
contextBridge.exposeInMainWorld('painel', {
    ler: (pasta) => ipcRenderer.invoke('painel:ler', pasta),
    listar: (pasta) => ipcRenderer.invoke('painel:listar', pasta),
    escolherPasta: (inicial) => ipcRenderer.invoke('painel:escolherPasta', inicial),
    abrirPasta: (caminho) => ipcRenderer.invoke('painel:abrirPasta', caminho),
    plataforma: process.platform,
});
