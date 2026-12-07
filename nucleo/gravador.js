'use strict';

/**
 * Gravador do Gerenciador de Contexto.
 *
 * Escreve SOMENTE `pendencias.md` e somente:
 *   - a célula Status de uma linha da seção `## Ativas`;
 *   - a linha `- Ativas: N` do resumo.
 *
 * O leitor (`nucleo/leitor.js`) continua puro e somente leitura.
 * A gravação é atômica (temporário + renomear) e recusa sobrescrever um
 * arquivo alterado fora do app.
 */

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const leitor = require('./leitor');

const STATUS_VALIDOS = new Set(['pendente', 'parcial', 'analise', 'concluido', 'descartado']);
const STATUS_ATIVOS = new Set(['pendente', 'parcial', 'analise']);

function normalizarStatus(valor) {
    const status = leitor.normalizar(valor);
    return STATUS_VALIDOS.has(status) ? status : null;
}

function hash(conteudo) {
    return crypto.createHash('sha256').update(conteudo).digest('hex');
}

/** Identidade do arquivo para detectar alteração externa entre ler e gravar. */
function revisao(caminho) {
    const conteudo = fs.readFileSync(caminho);
    const info = fs.statSync(caminho);
    return {
        hash: hash(conteudo),
        tamanho: conteudo.length,
        modificadoEm: info.mtimeMs,
    };
}

/**
 * Divide uma linha de tabela em células, guardando a posição do conteúdo de
 * cada uma. Assim é possível trocar só a célula Status sem desmontar a linha
 * (e sem estragar `\|` nas outras células).
 */
function segmentosDaLinha(linha) {
    const texto = String(linha);
    const comecaComPipe = /^\s*\|/.test(texto);
    const terminaComPipe = /\|\s*$/.test(texto);
    if (!comecaComPipe) {
        return null;
    }

    const brutos = [];
    let inicio = 0;
    let escapado = false;
    for (let i = 0; i < texto.length; i++) {
        const caractere = texto[i];
        if (escapado) {
            escapado = false;
            continue;
        }
        if (caractere === '\\') {
            escapado = true;
            continue;
        }
        if (caractere === '|') {
            brutos.push({ inicio, fim: i });
            inicio = i + 1;
        }
    }
    brutos.push({ inicio, fim: texto.length });

    if (comecaComPipe) {
        brutos.shift(); // trecho antes do primeiro pipe
    }
    if (terminaComPipe) {
        brutos.pop(); // trecho depois do último pipe
    }

    return brutos.map(({ inicio: primeiro, fim: ultimo }) => {
        let a = primeiro;
        let b = ultimo;
        while (a < b && /\s/.test(texto[a])) {
            a++;
        }
        while (b > a && /\s/.test(texto[b - 1])) {
            b--;
        }
        return { inicio: a, fim: b, texto: texto.slice(a, b) };
    });
}

/** Localiza a primeira tabela da seção `## Ativas` e as posições das colunas. */
function analisarAtivas(linhas) {
    let dentro = false;
    let cabecalho = null;
    let idIndice = -1;
    let statusIndice = -1;
    const tabela = [];

    for (let i = 0; i < linhas.length; i++) {
        const linha = linhas[i];
        const titulo = linha.match(/^##\s+(.+)$/u);
        if (titulo) {
            if (dentro) {
                break;
            }
            if (leitor.normalizar(titulo[1]).startsWith('ativas')) {
                dentro = true;
            }
            continue;
        }
        if (!dentro) {
            continue;
        }

        if (cabecalho === null) {
            if (!linha.trimStart().startsWith('|')) {
                continue;
            }
            const celulas = leitor.dividirLinha(linha);
            cabecalho = celulas.map(leitor.normalizar);
            idIndice = cabecalho.findIndex((nome) => nome.startsWith('id'));
            statusIndice = cabecalho.findIndex((nome) => nome.startsWith('status'));
            continue;
        }

        if (!linha.trimStart().startsWith('|')) {
            break;
        }
        const segmentos = segmentosDaLinha(linha);
        if (segmentos === null) {
            break;
        }
        const celulas = leitor.dividirLinha(linha);
        if (/^:?-+:?$/.test(celulas[0] ?? '')) {
            continue; // linha separadora |---|---|
        }
        tabela.push({ indice: i, celulas, segmentos });
    }

    if (!dentro) {
        throw new Error('Seção "## Ativas" não encontrada em pendencias.md.');
    }
    if (cabecalho === null) {
        throw new Error('Tabela da seção "## Ativas" não encontrada em pendencias.md.');
    }
    if (idIndice < 0) {
        throw new Error('A tabela de ativas não tem coluna ID.');
    }
    if (statusIndice < 0) {
        throw new Error('A tabela de ativas não tem coluna Status.');
    }

    return { idIndice, statusIndice, tabela };
}

function escreverAtomico(caminho, texto, modo) {
    const temporario = path.join(
        path.dirname(caminho),
        '.' + path.basename(caminho) + '.' + process.pid + '.' + Date.now() + '.tmp',
    );
    try {
        fs.writeFileSync(temporario, texto, { encoding: 'utf8' });
        try {
            fs.chmodSync(temporario, modo);
        } catch {
            // No Windows o modo não é relevante; a falha aqui não impede gravar.
        }
        fs.renameSync(temporario, caminho);
    } catch (erro) {
        try {
            fs.unlinkSync(temporario);
        } catch {
            // O temporário pode nem ter sido criado.
        }
        throw erro;
    }
}

/**
 * Altera o status de uma pendência da seção Ativas.
 * @param {string} caminho caminho absoluto de pendencias.md
 * @param {string} id ID no formato P-###
 * @param {string} novoStatus pendente | parcial | analise | concluido | descartado
 * @param {{hash?: string}|null} revisaoEsperada revisão devolvida pela última leitura
 */
function alterarStatus(caminho, id, novoStatus, revisaoEsperada) {
    const destino = path.resolve(String(caminho ?? ''));
    if (path.basename(destino).toLowerCase() !== 'pendencias.md') {
        throw new Error('O gravador só altera o arquivo pendencias.md.');
    }

    const idLimpo = String(id ?? '').trim().toUpperCase();
    if (!/^P-\d+$/.test(idLimpo)) {
        throw new Error('ID inválido. Use o formato P-###.');
    }

    const statusNovo = normalizarStatus(novoStatus);
    if (statusNovo === null) {
        throw new Error('Status inválido. Use pendente, parcial, analise, concluido ou descartado.');
    }

    const bruto = fs.readFileSync(destino);
    const info = fs.statSync(destino);
    const revisaoAtual = {
        hash: hash(bruto),
        tamanho: bruto.length,
        modificadoEm: info.mtimeMs,
    };

    if (revisaoEsperada && typeof revisaoEsperada.hash === 'string'
        && revisaoEsperada.hash !== revisaoAtual.hash) {
        throw new Error('O pendencias.md mudou fora do Gerenciador. Recarregue antes de alterar.');
    }

    const temBom = bruto.length >= 3
        && bruto[0] === 0xEF && bruto[1] === 0xBB && bruto[2] === 0xBF;
    const texto = bruto.toString('utf8').replace(/^\uFEFF/, '');
    const eol = texto.includes('\r\n') ? '\r\n'
        : texto.includes('\n') ? '\n'
            : texto.includes('\r') ? '\r' : '\n';
    const linhas = texto.split(/\r\n|\n|\r/);
    const { idIndice, statusIndice, tabela } = analisarAtivas(linhas);

    const alvo = tabela.find(
        ({ celulas }) => String(celulas[idIndice] ?? '').toUpperCase() === idLimpo,
    );
    if (!alvo) {
        throw new Error('Pendência não encontrada na seção Ativas. Itens de Concluídas/Descartadas têm status fixado pela seção.');
    }

    const statusAnterior = leitor.normalizar(alvo.celulas[statusIndice] ?? '');
    if (statusAnterior === statusNovo) {
        return {
            alterado: false,
            id: idLimpo,
            statusAnterior,
            statusNovo,
            ativas: null,
            aviso: null,
            revisao: revisaoAtual,
        };
    }

    let ativas = 0;
    for (const { celulas } of tabela) {
        const idLinha = String(celulas[idIndice] ?? '').toUpperCase();
        if (!/^P-\d+$/.test(idLinha)) {
            continue; // linha vazia do template
        }
        const statusLinha = idLinha === idLimpo
            ? statusNovo
            : leitor.normalizar(celulas[statusIndice] ?? '');
        if (STATUS_ATIVOS.has(statusLinha)) {
            ativas++;
        }
    }

    const segmento = alvo.segmentos[statusIndice];
    if (!segmento) {
        throw new Error('Não encontrei a célula Status da pendência.');
    }
    const linhaOriginal = linhas[alvo.indice];
    linhas[alvo.indice] = linhaOriginal.slice(0, segmento.inicio)
        + statusNovo
        + linhaOriginal.slice(segmento.fim);

    let aviso = null;
    const resumo = /^(\s*-\s*Ativas:\s*)(\d+)/mi;
    let atualizouResumo = false;
    for (let i = 0; i < linhas.length; i++) {
        if (!resumo.test(linhas[i])) {
            continue;
        }
        linhas[i] = linhas[i].replace(resumo, '$1' + ativas);
        atualizouResumo = true;
        break;
    }
    if (!atualizouResumo) {
        aviso = 'A linha "- Ativas:" não foi encontrada; o resumo não foi atualizado.';
    }

    const novoTexto = (temBom ? '\uFEFF' : '') + linhas.join(eol);

    // Confere de novo imediatamente antes de renomear o temporário.
    if (hash(fs.readFileSync(destino)) !== revisaoAtual.hash) {
        throw new Error('O pendencias.md mudou durante a alteração. Tente novamente.');
    }
    escreverAtomico(destino, novoTexto, info.mode);

    return {
        alterado: true,
        id: idLimpo,
        statusAnterior,
        statusNovo,
        ativas,
        aviso,
        revisao: revisao(destino),
    };
}

module.exports = {
    normalizarStatus,
    revisao,
    alterarStatus,
};
