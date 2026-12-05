'use strict';

/**
 * Leitor do sistema de contexto — porte fiel de `leitor.php` para Node.
 * SOMENTE LEITURA: nenhuma função aqui grava arquivo.
 * Lê apenas `pendencias.md` e `estado-atual.md`.
 */

const fs = require('node:fs');
const path = require('node:path');

const ACENTOS = {
    'á': 'a', 'à': 'a', 'â': 'a', 'ã': 'a',
    'é': 'e', 'ê': 'e', 'í': 'i',
    'ó': 'o', 'ô': 'o', 'õ': 'o',
    'ú': 'u', 'ç': 'c',
    'Á': 'a', 'À': 'a', 'Â': 'a', 'Ã': 'a',
    'É': 'e', 'Ê': 'e', 'Í': 'i',
    'Ó': 'o', 'Ô': 'o', 'Õ': 'o',
    'Ú': 'u', 'Ç': 'c',
};

function normalizar(texto) {
    let saida = '';
    for (const caractere of String(texto ?? '').trim()) {
        saida += ACENTOS[caractere] ?? caractere;
    }
    return saida.toLowerCase();
}

function lerArquivo(caminho) {
    return fs.readFileSync(caminho, 'utf8').replace(/^\uFEFF/, '');
}

function ehArquivo(caminho) {
    try {
        return fs.statSync(caminho).isFile();
    } catch {
        return false;
    }
}

function ehPasta(caminho) {
    try {
        return fs.statSync(caminho).isDirectory();
    } catch {
        return false;
    }
}

/**
 * Aceita a raiz do projeto (com subpasta `contexto/`) ou a própria pasta do contexto.
 * @returns {{raiz: string, contexto: string} | null}
 */
function resolverPasta(pasta) {
    const limpa = String(pasta ?? '').trim();
    if (limpa === '') {
        return null;
    }

    let real;
    try {
        real = fs.realpathSync(limpa);
    } catch {
        return null;
    }
    if (!ehPasta(real)) {
        return null;
    }

    const candidatos = [path.join(real, 'contexto'), real];
    for (const candidato of candidatos) {
        if (ehArquivo(path.join(candidato, 'pendencias.md'))) {
            return { raiz: real, contexto: candidato };
        }
    }
    return null;
}

/** Divide uma linha de tabela Markdown respeitando `\|` dentro da célula. */
function dividirLinha(linha) {
    const limpa = String(linha).trim().replace(/^\||\|$/g, '');
    return limpa
        .split(/(?<!\\)\|/)
        .map((parte) => parte.trim().replace(/\\\|/g, '|'));
}

/**
 * Lê todas as tabelas Markdown, agrupadas pelo título `##` mais próximo.
 * Cada linha vira um objeto com o cabeçalho normalizado como chave.
 * @returns {Record<string, Array<Record<string, string>>>}
 */
function lerTabelas(md) {
    const secoes = {};
    let secao = '';
    let cabecalho = null;

    for (const linha of String(md).split(/\r\n|\n|\r/)) {
        const titulo = linha.match(/^##\s+(.+)$/u);
        if (titulo) {
            secao = normalizar(titulo[1]);
            cabecalho = null;
            continue;
        }
        if (!linha.trimStart().startsWith('|')) {
            cabecalho = null;
            continue;
        }
        const celulas = dividirLinha(linha);
        if (cabecalho === null) {
            cabecalho = celulas.map(normalizar);
            continue;
        }
        if (/^:?-+:?$/.test(celulas[0] ?? '')) {
            continue; // linha separadora |---|---|
        }
        const linhaAssoc = {};
        cabecalho.forEach((nome, indice) => {
            linhaAssoc[nome] = celulas[indice] ?? '';
        });
        (secoes[secao] ??= []).push(linhaAssoc);
    }
    return secoes;
}

function secaoComPrefixo(tabelas, prefixo) {
    for (const [nome, linhas] of Object.entries(tabelas)) {
        if (nome.startsWith(prefixo)) {
            return linhas;
        }
    }
    return [];
}

function campo(linha, prefixos) {
    for (const [chave, valor] of Object.entries(linha)) {
        for (const prefixo of prefixos) {
            if (chave.startsWith(prefixo)) {
                return String(valor);
            }
        }
    }
    return '';
}

/** Converte uma linha da tabela no formato único usado pela tela. Ignora linhas sem ID P-###. */
function montarPendencias(linhas, statusFixo) {
    const saida = [];
    for (const linha of linhas) {
        const id = campo(linha, ['id']).toUpperCase();
        if (!/^P-\d+$/.test(id)) {
            continue; // ignora a linha vazia do template
        }
        saida.push({
            id,
            pri: Number.parseInt(campo(linha, ['pri']), 10) || 0,
            status: statusFixo ?? normalizar(campo(linha, ['status'])),
            origem: normalizar(campo(linha, ['origem'])),
            titulo: campo(linha, ['titulo']),
            dono: campo(linha, ['dono']),
            motivo: campo(linha, ['motivo']),
            evidencia: campo(linha, ['evidencia']),
            atualizado: campo(linha, ['atualizado', 'validado', 'data']),
        });
    }
    return saida;
}

function lerPendencias(caminho) {
    const md = lerArquivo(caminho);
    const tabelas = lerTabelas(md);

    const ativas = montarPendencias(secaoComPrefixo(tabelas, 'ativas'), null);
    const concluidas = montarPendencias(secaoComPrefixo(tabelas, 'concluidas'), 'concluido');
    const descartadas = montarPendencias(secaoComPrefixo(tabelas, 'descartadas'), 'descartado');

    const resumoAtivas = md.match(/^\s*-\s*Ativas:\s*(\d+)/mi);
    const declaradas = resumoAtivas ? Number.parseInt(resumoAtivas[1], 10) : null;
    const resumoUltimoId = md.match(/ultimo_id:\s*(P-\d+)/i);
    const ultimoId = resumoUltimoId ? resumoUltimoId[1].toUpperCase() : null;

    const contagem = { pendente: 0, parcial: 0, analise: 0 };
    for (const pendencia of ativas) {
        if (Object.hasOwn(contagem, pendencia.status)) {
            contagem[pendencia.status]++;
        }
    }

    return {
        ativas,
        concluidas,
        descartadas,
        contagem,
        ativasCalculadas: contagem.pendente + contagem.parcial + contagem.analise,
        ativasDeclaradas: declaradas,
        ultimoId,
    };
}

function lerEstado(caminho) {
    if (!ehArquivo(caminho)) {
        return { existe: false, yaml: {}, anotacoes: [] };
    }
    const md = lerArquivo(caminho);
    const linhas = md.split(/\r\n|\n|\r/);

    // Bloco ```yaml do topo
    const yaml = {};
    const blocoYaml = md.match(/```yaml(?:\r\n|\n|\r)([\s\S]*?)```/);
    if (blocoYaml) {
        for (let linha of blocoYaml[1].split(/\r\n|\n|\r/)) {
            linha = linha.replace(/#.*$/, '').trim();
            if (linha === '' || !linha.includes(':')) {
                continue;
            }
            const separador = linha.indexOf(':');
            const chave = linha.slice(0, separador).trim();
            const valor = linha.slice(separador + 1).trim();
            yaml[chave] = valor === '' || valor.toLowerCase() === 'null' ? null : valor;
        }
    }

    // Bloco "Anotações manuais": vai até a próxima linha de traços ou próximo `##`
    const anotacoes = [];
    let dentro = false;
    for (let linha of linhas) {
        if (!dentro) {
            if (/^##\s+Anota[cç]/iu.test(linha)) {
                dentro = true;
            }
            continue;
        }
        if (/^-{3,}\s*$/.test(linha) || /^##\s/.test(linha)) {
            break;
        }
        let limpa = linha.trim();
        if (limpa === '' || limpa.startsWith('>')) {
            continue;
        }
        limpa = limpa.replace(/^[-*]\s+/, '');
        let id = null;
        const comId = limpa.match(/^(P-\d+)\b[\s:.\-—]*(.*)$/u);
        if (comId) {
            id = comId[1].toUpperCase();
            limpa = comId[2];
        }
        anotacoes.push({ id, texto: limpa });
    }

    return { existe: true, yaml, anotacoes };
}

/** Lista subpastas de um caminho (vazio = raízes do sistema). Só leitura de diretório. */
function listarPastas(caminho) {
    const windows = process.platform === 'win32';
    const limpo = String(caminho ?? '').trim();

    if (limpo === '') {
        const raizes = [];
        if (windows) {
            for (let codigo = 65; codigo <= 90; codigo++) {
                const letra = String.fromCharCode(codigo);
                const raiz = letra + ':\\';
                if (ehPasta(raiz)) {
                    raizes.push({ nome: letra + ':', caminho: raiz, temContexto: false });
                }
            }
        } else {
            raizes.push({ nome: '/', caminho: '/', temContexto: false });
        }
        return { caminho: '', pai: null, pastas: raizes, temContexto: false };
    }

    let real;
    try {
        real = fs.realpathSync(limpo);
    } catch {
        throw new Error('Pasta não encontrada.');
    }
    if (!ehPasta(real)) {
        throw new Error('Pasta não encontrada.');
    }

    let pai = path.dirname(real);
    if (pai === real) {
        pai = windows ? '' : null; // chegou na raiz
    }

    const pastas = [];
    let itens = [];
    try {
        itens = fs.readdirSync(real);
    } catch {
        itens = [];
    }
    for (const item of itens) {
        const completo = path.join(real, item);
        if (!ehPasta(completo)) {
            continue;
        }
        pastas.push({
            nome: item,
            caminho: completo,
            temContexto: resolverPasta(completo) !== null,
        });
    }
    pastas.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }));

    return {
        caminho: real,
        pai,
        pastas,
        temContexto: resolverPasta(real) !== null,
    };
}

/** Data/hora local no mesmo formato do PHP (`Y-m-d H:i:s`). */
function agora() {
    const data = new Date();
    const doisDigitos = (numero) => String(numero).padStart(2, '0');
    return `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}`
        + ` ${doisDigitos(data.getHours())}:${doisDigitos(data.getMinutes())}:${doisDigitos(data.getSeconds())}`;
}

module.exports = {
    normalizar,
    lerArquivo,
    resolverPasta,
    dividirLinha,
    lerTabelas,
    lerPendencias,
    lerEstado,
    listarPastas,
    agora,
};
