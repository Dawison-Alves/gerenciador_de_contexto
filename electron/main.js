'use strict';

const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const leitor = require('../nucleo/leitor');
const gravador = require('../nucleo/gravador');

app.setName('Gerenciador de Contexto');

/**
 * Portátil: guarda os dados ao lado do executável, nunca em AppData.
 * No alvo `portable` do electron-builder, o executável real fica em
 * PORTABLE_EXECUTABLE_DIR (o processo roda de uma pasta temporária).
 * Se a pasta for somente leitura, cai no userData padrão do Electron.
 */
if (app.isPackaged) {
    const base = process.env.PORTABLE_EXECUTABLE_DIR || path.dirname(process.execPath);
    const dados = path.join(base, 'dados');
    try {
        fs.mkdirSync(dados, { recursive: true });
        fs.accessSync(dados, fs.constants.W_OK);
        app.setPath('userData', dados);
    } catch {
        // Sem permissão de escrita ao lado do executável: usa o padrão.
    }
}

let janela = null;

function criarJanela() {
    janela = new BrowserWindow({
        width: 1180,
        height: 800,
        minWidth: 720,
        minHeight: 520,
        title: 'Gerenciador de Contexto',
        backgroundColor: '#f4f5f7',
        icon: path.join(__dirname, '..', 'favicon.ico'),
        show: false,
        autoHideMenuBar: true,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
        },
    });

    janela.once('ready-to-show', () => janela.show());
    janela.loadFile(path.join(__dirname, '..', 'tela', 'index.html'));

    // Nada navega para fora do app; links externos abrem no navegador padrão.
    janela.webContents.on('will-navigate', (evento) => evento.preventDefault());
    janela.webContents.setWindowOpenHandler(({ url }) => {
        if (/^https?:/i.test(url)) {
            shell.openExternal(url);
        }
        return { action: 'deny' };
    });

    janela.on('closed', () => {
        janela = null;
    });
}

function texto(valor) {
    return typeof valor === 'string' ? valor.slice(0, 4096) : '';
}

function registrarIpc() {
    ipcMain.handle('painel:ler', (_evento, pasta) => {
        try {
            const resolvida = leitor.resolverPasta(texto(pasta));
            if (resolvida === null) {
                return {
                    ok: false,
                    erro: 'Não encontrei pendencias.md nessa pasta nem em contexto/. '
                        + 'Escolha a raiz do projeto ou a própria pasta do contexto.',
                };
            }
            const caminhoPendencias = path.join(resolvida.contexto, 'pendencias.md');
            return {
                ok: true,
                dados: {
                    raiz: resolvida.raiz,
                    contexto: resolvida.contexto,
                    estado: leitor.lerEstado(path.join(resolvida.contexto, 'estado-atual.md')),
                    pendencias: leitor.lerPendencias(caminhoPendencias),
                    revisao: gravador.revisao(caminhoPendencias),
                    lidoEm: leitor.agora(),
                },
            };
        } catch (erro) {
            return { ok: false, erro: erro.message };
        }
    });

    ipcMain.handle('painel:alterarStatus', (_evento, entrada) => {
        try {
            const pedido = entrada && typeof entrada === 'object' ? entrada : {};
            const resolvida = leitor.resolverPasta(texto(pedido.pasta));
            if (resolvida === null) {
                return { ok: false, erro: 'Pasta do contexto não encontrada.' };
            }
            return {
                ok: true,
                dados: gravador.alterarStatus(
                    path.join(resolvida.contexto, 'pendencias.md'),
                    texto(pedido.id),
                    texto(pedido.status),
                    pedido.revisao && typeof pedido.revisao === 'object' ? pedido.revisao : null,
                ),
            };
        } catch (erro) {
            return { ok: false, erro: erro.message };
        }
    });

    ipcMain.handle('painel:versao', () => app.getVersion());

    ipcMain.handle('painel:listar', (_evento, pasta) => {
        try {
            return { ok: true, dados: leitor.listarPastas(texto(pasta)) };
        } catch (erro) {
            return { ok: false, erro: erro.message };
        }
    });

    ipcMain.handle('painel:escolherPasta', async (_evento, inicial) => {
        const caminhoInicial = texto(inicial).trim();
        const resultado = await dialog.showOpenDialog(janela, {
            title: 'Escolher a pasta do projeto ou do contexto',
            defaultPath: caminhoInicial || undefined,
            properties: ['openDirectory'],
        });
        if (resultado.canceled || resultado.filePaths.length === 0) {
            return null;
        }
        return resultado.filePaths[0];
    });

    ipcMain.handle('painel:abrirPasta', async (_evento, caminho) => {
        const resolvida = leitor.resolverPasta(texto(caminho));
        if (resolvida === null) {
            return { ok: false, erro: 'Pasta do contexto não encontrada.' };
        }
        const erro = await shell.openPath(resolvida.contexto);
        return erro ? { ok: false, erro } : { ok: true };
    });
}

const temInstanciaUnica = app.requestSingleInstanceLock();

if (!temInstanciaUnica) {
    app.quit();
} else {
    app.on('second-instance', () => {
        if (!janela) {
            return;
        }
        if (janela.isMinimized()) {
            janela.restore();
        }
        janela.focus();
    });

    app.whenReady().then(() => {
        registrarIpc();
        criarJanela();

        app.on('activate', () => {
            if (BrowserWindow.getAllWindows().length === 0) {
                criarJanela();
            }
        });
    });

    app.on('window-all-closed', () => {
        if (process.platform !== 'darwin') {
            app.quit();
        }
    });
}
