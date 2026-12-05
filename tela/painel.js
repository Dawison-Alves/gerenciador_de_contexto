'use strict';

/* Painel de contexto — somente leitura. Todo texto vindo dos .md entra via textContent (nunca innerHTML). */

const CHAVE_PASTA = 'painel-contexto.pasta';
const STATUS_ATIVOS = ['pendente', 'parcial', 'analise'];
const ROTULO_STATUS = {
    pendente: 'pendente',
    parcial: 'parcial',
    analise: 'análise',
    concluido: 'concluído',
    descartado: 'descartado',
};

const estado = { dados: null, filtro: 'ativas', timer: null };

const $ = (seletor) => document.querySelector(seletor);

function el(tag, classe, texto) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texto !== undefined && texto !== null) e.textContent = texto;
    return e;
}

/* ---------- Ponte com o processo principal ---------- */

async function lerPasta(pasta) {
    const resposta = await window.painel.ler(pasta);
    if (!resposta || !resposta.ok) {
        throw new Error((resposta && resposta.erro) || 'Erro ao ler a pasta.');
    }
    return resposta.dados;
}

/* ---------- Carregar e desenhar ---------- */

async function carregar() {
    const pasta = $('#campo-pasta').value.trim();
    const conteudo = $('#conteudo');
    if (!pasta) {
        estado.dados = null;
        $('#btn-abrir-pasta').disabled = true;
        conteudo.replaceChildren(el('p', 'vazio', 'Informe a pasta do projeto ou do contexto.'));
        return;
    }
    try {
        const dados = await lerPasta(pasta);
        estado.dados = dados;
        localStorage.setItem(CHAVE_PASTA, pasta);
        $('#lido-em').textContent = 'Lido em ' + dados.lidoEm + ' — ' + dados.contexto;
        $('#btn-abrir-pasta').disabled = false;
        desenhar();
    } catch (erro) {
        estado.dados = null;
        $('#lido-em').textContent = '';
        $('#btn-abrir-pasta').disabled = true;
        conteudo.replaceChildren(el('div', 'erro', erro.message));
    }
}

function desenhar() {
    const { estado: est, pendencias } = estado.dados;
    const conteudo = $('#conteudo');
    const partes = [];

    partes.push(desenharEstado(est));

    if (pendencias.ativasDeclaradas !== null && pendencias.ativasDeclaradas !== pendencias.ativasCalculadas) {
        partes.push(el('div', 'alerta',
            'Inconsistência: o resumo de pendencias.md diz "Ativas: ' + pendencias.ativasDeclaradas +
            '", mas a tabela tem ' + pendencias.ativasCalculadas + ' (pendente + parcial + análise).'));
    }

    partes.push(desenharResumo(pendencias));
    partes.push(desenharFiltros(pendencias));

    if (est.anotacoes && est.anotacoes.length) {
        partes.push(desenharAnotacoes(est.anotacoes));
    }

    partes.push(desenharLista(pendencias));
    conteudo.replaceChildren(...partes);
}

function desenharEstado(est) {
    const caixa = el('div', 'estado');
    if (!est.existe) {
        caixa.append(el('span', null, 'estado-atual.md não encontrado nessa pasta.'));
        return caixa;
    }
    const y = est.yaml || {};
    const campos = [
        ['Dia de trabalho', y.dia_de_trabalho],
        ['Status do dia', y.status_dia],
        ['Jornada iniciada', y.jornada_iniciada_em],
        ['Último checkpoint', y.ultima_atualizacao],
    ];
    for (const [rotulo, valor] of campos) {
        const item = el('span');
        item.append(el('b', null, rotulo + ': '), document.createTextNode(valor || '—'));
        caixa.append(item);
    }
    return caixa;
}

function desenharResumo(p) {
    const grade = el('div', 'resumo');
    const itens = [
        ['Ativas', p.ativasCalculadas],
        ['Pendente', p.contagem.pendente],
        ['Parcial', p.contagem.parcial],
        ['Em análise', p.contagem.analise],
        ['Concluídas', p.concluidas.length],
        ['Descartadas', p.descartadas.length],
    ];
    for (const [rotulo, valor] of itens) {
        const caixa = el('div', 'num');
        caixa.append(el('div', 'valor', String(valor)), el('div', 'rotulo', rotulo));
        grade.append(caixa);
    }
    return grade;
}

function desenharFiltros(p) {
    const barra = el('div', 'filtros');
    const opcoes = [
        ['ativas', 'Ativas'],
        ['pendente', 'Pendente'],
        ['parcial', 'Parcial'],
        ['analise', 'Em análise'],
        ['anotacao', 'Origem: anotação'],
        ['concluido', 'Concluídas'],
        ['descartado', 'Descartadas'],
        ['todas', 'Todas'],
    ];
    for (const [valor, rotulo] of opcoes) {
        const botao = el('button', valor === estado.filtro ? 'ativo' : '', rotulo);
        botao.type = 'button';
        botao.addEventListener('click', () => {
            estado.filtro = valor;
            desenhar();
        });
        barra.append(botao);
    }
    return barra;
}

function desenharAnotacoes(anotacoes) {
    const caixa = el('div', 'anotacoes');
    caixa.append(el('h2', null, 'Anotações manuais (estado-atual.md)'));
    const lista = el('ul');
    for (const a of anotacoes) {
        const li = el('li');
        if (a.id) {
            li.append(el('strong', null, a.id + ' '), document.createTextNode(a.texto));
        } else {
            li.append(el('span', 'sem-id', '[sem ID] ' + a.texto));
        }
        lista.append(li);
    }
    caixa.append(lista);
    return caixa;
}

function filtrar(p) {
    const todas = [...p.ativas, ...p.concluidas, ...p.descartadas];
    switch (estado.filtro) {
        case 'ativas': return p.ativas.filter((x) => STATUS_ATIVOS.includes(x.status));
        case 'anotacao': return todas.filter((x) => x.origem.startsWith('anotacao'));
        case 'todas': return todas;
        default: return todas.filter((x) => x.status === estado.filtro);
    }
}

function ordenar(lista) {
    // Origem "anotacao" primeiro (prioridade de análise), depois Pri maior, depois ID.
    return [...lista].sort((a, b) => {
        const aa = a.origem.startsWith('anotacao') ? 1 : 0;
        const bb = b.origem.startsWith('anotacao') ? 1 : 0;
        if (aa !== bb) return bb - aa;
        if (a.pri !== b.pri) return b.pri - a.pri;
        return a.id.localeCompare(b.id, 'pt-BR', { numeric: true });
    });
}

function desenharLista(p) {
    const itens = ordenar(filtrar(p));
    if (!itens.length) {
        return el('p', 'vazio', 'Nenhuma pendência nesse filtro.');
    }
    const lista = el('div', 'lista');
    for (const item of itens) lista.append(desenharCard(item));
    return lista;
}

function desenharCard(p) {
    const card = el('article', 'pend s-' + p.status);

    const cab = el('div', 'pend-cab');
    cab.append(el('span', 'pend-id', p.id));
    cab.append(el('span', 'selo ' + p.status, ROTULO_STATUS[p.status] || p.status || 'sem status'));
    cab.append(el('span', 'selo pri', 'Pri ' + p.pri));
    if (p.origem.startsWith('anotacao')) cab.append(el('span', 'selo anotacao', 'anotação'));
    card.append(cab);

    card.append(el('div', 'pend-titulo', p.titulo || '(sem título)'));
    if (p.motivo) card.append(el('div', 'pend-motivo', p.motivo));

    const meta = el('div', 'pend-meta');
    if (p.origem) meta.append(el('span', null, 'Origem: ' + p.origem));
    if (p.dono) meta.append(el('span', null, 'Dono: ' + p.dono));
    if (p.evidencia) meta.append(el('span', null, 'Evidência: ' + p.evidencia));
    if (p.atualizado) meta.append(el('span', null, p.atualizado));
    if (meta.children.length) card.append(meta);

    return card;
}

/* ---------- Escolher e abrir pasta ---------- */

async function abrirDialogo() {
    try {
        const escolhida = await window.painel.escolherPasta($('#campo-pasta').value.trim());
        if (!escolhida) return;
        $('#campo-pasta').value = escolhida;
        await carregar();
    } catch (erro) {
        $('#conteudo').replaceChildren(el('div', 'erro', erro.message));
    }
}

async function abrirPastaAtual() {
    if (!estado.dados) return;
    const resposta = await window.painel.abrirPasta(estado.dados.raiz);
    if (!resposta.ok) {
        $('#lido-em').textContent = resposta.erro;
    }
}

/* ---------- Atualização automática ---------- */

function configurarAuto(ligado) {
    clearInterval(estado.timer);
    estado.timer = ligado ? setInterval(carregar, 10000) : null;
}

/* ---------- Início ---------- */

document.addEventListener('DOMContentLoaded', () => {
    $('#form-pasta').addEventListener('submit', (e) => {
        e.preventDefault();
        carregar();
    });
    $('#btn-procurar').addEventListener('click', abrirDialogo);
    $('#btn-atualizar').addEventListener('click', carregar);
    $('#btn-abrir-pasta').addEventListener('click', abrirPastaAtual);
    $('#auto').addEventListener('change', (e) => configurarAuto(e.target.checked));

    const salva = localStorage.getItem(CHAVE_PASTA);
    if (salva) {
        $('#campo-pasta').value = salva;
        carregar();
    }
});
