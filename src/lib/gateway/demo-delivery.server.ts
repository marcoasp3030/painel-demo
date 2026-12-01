/**
 * Modo demonstração do iFood e da 99Food (apresentação no ambiente local).
 *
 * Liga com PAINEL_DEMO_DELIVERY=1 no servidor do painel. Com ele ligado, as chamadas ao gateway
 * em /ifood/*, /99food/*, /pedidos/indicadores e na exclusão de pedido devolvem dados fictícios
 * daqui, sem ir ao gateway. Desligado (padrão), nada muda.
 *
 * Os dados são gerados a partir de uma semente fixa: a mesma tela mostra os mesmos números.
 */
import type { MetodoGateway } from "./cliente.server";
import type {
  CredenciaisIfood,
  ListaLojasEmpresaIfood,
  LojaAutorizadaIfood,
  LojaEmpresaIfood,
} from "../ifood-lojas";
import type {
  BlocoIfoodIndicadores,
  ListaPedidosIfood,
  PedidoIfoodDetalhe,
  PedidoIfoodLista,
} from "../ifood-pedidos";
import type { FinanceiroIfood } from "../ifood-financeiro";
import type { CredenciaisFood99, ListaLojasFood99, LojaFood99 } from "../food99";
import type {
  BlocoFood99Indicadores,
  ListaPedidosFood99,
  PedidoFood99Detalhe,
  PedidoFood99Lista,
} from "../food99-pedidos";
import type { IndicadoresPedidos, ResumoVendas } from "../pedidos-visao-vendas";

export function demoDeliveryLigado(): boolean {
  return process.env["PAINEL_DEMO_DELIVERY"] === "1" || process.env["PAINEL_DEMO_DELIVERY"] === "true";
}

type Query =
  | {
      de?: unknown;
      ate?: unknown;
      status?: unknown;
      loja?: unknown;
      unidade?: unknown;
      antes?: unknown;
      limite?: unknown;
      agrupar?: unknown;
      origem?: unknown;
      sumido_dias?: unknown;
    }
  | undefined;

// ---------- utilitários ----------

function sementeAleatoria(semente: number) {
  let s = semente >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const dinheiro = (v: number) => Math.round(v * 100) / 100;
const iso = (d: Date) => d.toISOString();
const dia = (d: Date) => d.toISOString().slice(0, 10);
const agora = () => new Date();
const menosMin = (min: number) => new Date(agora().getTime() - min * 60_000);
const AUTOR = "demo@luxbrain.com.br";

const CARDAPIO = [
  { nome: "Temaki Salmão Grande", preco: 38.5, categoria: "Temakis" },
  { nome: "Combo Sushi 20 peças", preco: 79.9, categoria: "Combos" },
  { nome: "Hot Roll Filadélfia (10)", preco: 34.9, categoria: "Hots" },
  { nome: "Yakisoba Tradicional", preco: 42.0, categoria: "Pratos quentes" },
  { nome: "Uramaki Skin (8)", preco: 28.9, categoria: "Uramakis" },
  { nome: "Guioza (6)", preco: 24.9, categoria: "Entradas" },
  { nome: "Refrigerante Lata", preco: 7.0, categoria: "Bebidas" },
  { nome: "Combo Família 40 peças", preco: 149.9, categoria: "Combos" },
];
const CLIENTES = [
  "Ana Paula", "Bruno Costa", "Carla Mendes", "Diego Rocha", "Eduarda Lima", "Felipe Souza",
  "Gabriela Alves", "Henrique Dias", "Isabela Nunes", "João Pedro", "Larissa Melo", "Marcos Vieira",
];
const BAIRROS = ["Consolação", "Morumbi", "Pinheiros", "Bela Vista", "Higienópolis", "Vila Madalena"];

function itensDe(r: () => number) {
  const n = r() < 0.6 ? 1 : r() < 0.85 ? 2 : 3;
  return Array.from({ length: n }, () => {
    const p = CARDAPIO[Math.floor(r() * CARDAPIO.length)]!;
    const q = r() < 0.85 ? 1 : 2;
    return { ...p, quantidade: q, total: dinheiro(p.preco * q) };
  });
}

// ---------- iFood ----------

const LOJAS_IFOOD: LojaEmpresaIfood[] = [
  {
    merchant_id: "a1f3c9d2-4b7e-4e21-9c55-1d2e3f4a5b60",
    nome: "Koji Sushi · Consolação",
    unidade: "consolacao",
    ativo: true,
    situacao: "conectada",
    conferida_em: iso(menosMin(12)),
    ligado_em: iso(menosMin(60 * 24 * 21)),
    ligado_por: AUTOR,
  },
  {
    merchant_id: "b7e2d4c1-9a3f-4c88-8e11-6f5a4b3c2d10",
    nome: "Koji Sushi · Morumbi",
    unidade: "morumbi",
    ativo: true,
    situacao: "conectada",
    conferida_em: iso(menosMin(15)),
    ligado_em: iso(menosMin(60 * 24 * 9)),
    ligado_por: AUTOR,
  },
];

function pedidosIfood(): PedidoIfoodDetalhe[] {
  const r = sementeAleatoria(20261201);
  const status = ["PLACED", "CONFIRMED", "READY_TO_PICKUP", "DISPATCHED", "CONCLUDED", "CONCLUDED", "CONCLUDED", "CANCELLED"];
  return Array.from({ length: 300 }, (_, i) => {
    const minutos = i < 4 ? 3 + i * 7 : 40 + i * 144 + Math.floor(r() * 60);
    const itens = itensDe(r);
    const subtotal = dinheiro(itens.reduce((s, x) => s + x.total, 0));
    const taxa = r() < 0.3 ? 0 : 6.99;
    const desconto = r() < 0.25 ? 10 : 0;
    const total = dinheiro(subtotal + taxa - desconto);
    const loja = LOJAS_IFOOD[i % 2]!;
    const st = i < 4 ? status[i]! : r() < 0.06 ? "CANCELLED" : "CONCLUDED";
    const criado = menosMin(minutos);
    const numero = String(4120 - i);
    return {
      order_id: `ifd-${(9_000_000 + i * 7919).toString(16)}-demo`,
      numero,
      loja: loja.merchant_id,
      status: st,
      teste: false,
      criado_em: iso(criado),
      tipo: r() < 0.85 ? "DELIVERY" : "TAKEOUT",
      canal_venda: "IFOOD",
      total,
      cliente_nome: CLIENTES[Math.floor(r() * CLIENTES.length)]!,
      bairro: BAIRROS[Math.floor(r() * BAIRROS.length)]!,
      detalhado: true,
      numero_itens: itens.length,
      momento: "IMMEDIATE",
      categoria: "FOOD",
      subtotal,
      taxa_entrega: taxa,
      descontos: desconto,
      taxas_adicionais: 0,
      itens: itens.map((x) => ({
        nome: x.nome,
        codigo: null,
        quantidade: x.quantidade,
        preco_unitario: x.preco,
        total: x.total,
        opcoes: [],
      })),
      pagamentos: [
        { forma: "ONLINE", tipo: "CREDIT", valor: total, bandeira: r() < 0.5 ? "VISA" : "MASTERCARD" },
      ],
      eventos: [
        { codigo: "PLACED", criado_em: iso(criado) },
        ...(st !== "PLACED" ? [{ codigo: "CONFIRMED", criado_em: iso(new Date(criado.getTime() + 90_000)) }] : []),
        ...(st === "CONCLUDED" || st === "DISPATCHED"
          ? [{ codigo: "DISPATCHED", criado_em: iso(new Date(criado.getTime() + 25 * 60_000)) }]
          : []),
        ...(st === "CONCLUDED" ? [{ codigo: "CONCLUDED", criado_em: iso(new Date(criado.getTime() + 50 * 60_000)) }] : []),
        ...(st === "CANCELLED" ? [{ codigo: "CANCELLED", criado_em: iso(new Date(criado.getTime() + 8 * 60_000)) }] : []),
      ],
      financeiro: [
        { nome: "Valor dos itens", descricao: null, valor: subtotal, com_repasse: true, taxa_pct: null, pagamento_previsto: dia(new Date(criado.getTime() + 30 * 86_400_000)) },
        { nome: "Comissão iFood", descricao: "Plano Básico", valor: dinheiro(-subtotal * 0.12), com_repasse: true, taxa_pct: 12, pagamento_previsto: dia(new Date(criado.getTime() + 30 * 86_400_000)) },
        { nome: "Taxa de pagamento online", descricao: null, valor: dinheiro(-total * 0.032), com_repasse: true, taxa_pct: 3.2, pagamento_previsto: dia(new Date(criado.getTime() + 30 * 86_400_000)) },
      ],
    };
  });
}

function listaDe<T extends { criado_em: string; status: string; teste?: boolean }>(
  todos: T[],
  q: Query,
  campoLoja: keyof T,
  limitePadrao = 30,
) {
  const de = typeof q?.de === "string" ? q.de : null;
  const ate = typeof q?.ate === "string" ? q.ate : null;
  const status = q?.status;
  const loja = typeof q?.loja === "string" ? q.loja : typeof q?.unidade === "string" ? q.unidade : null;
  const antes = typeof q?.antes === "string" ? q.antes : null;
  const limite = Number(q?.limite) || limitePadrao;
  const filtrados = todos.filter((p) => {
    const d = p.criado_em.slice(0, 10);
    if (de && d < de) return false;
    if (ate && d > ate) return false;
    if (antes && p.criado_em >= antes) return false;
    if (loja && String(p[campoLoja]) !== loja) return false;
    if (status) {
      const lista = Array.isArray(status) ? status : String(status).split(",");
      if (lista.length && !lista.includes(p.status)) return false;
    }
    return true;
  });
  return { pagina: filtrados.slice(0, limite), mais: filtrados.length > limite };
}

function financeiroIfood(q: Query): FinanceiroIfood {
  const hoje = agora();
  const de = typeof q?.de === "string" ? q.de : dia(new Date(hoje.getTime() - 29 * 86_400_000));
  const ate = typeof q?.ate === "string" ? q.ate : dia(hoje);
  const loja = typeof q?.loja === "string" ? q.loja : null;
  const validos = pedidosIfood().filter(
    (p) =>
      p.status !== "CANCELLED" &&
      p.criado_em.slice(0, 10) >= de &&
      p.criado_em.slice(0, 10) <= ate &&
      (!loja || p.loja === loja),
  );
  const porDia = [] as FinanceiroIfood["por_dia"];
  for (let t = new Date(de + "T12:00:00Z"); dia(t) <= ate; t = new Date(t.getTime() + 86_400_000)) {
    const doDia = validos.filter((p) => p.criado_em.slice(0, 10) === dia(t));
    const creditos = dinheiro(doDia.reduce((s, p) => s + (p.total ?? 0), 0));
    const debitos = dinheiro(creditos * 0.152);
    porDia.push({ data: dia(t), creditos, debitos, repasse: dinheiro(creditos - debitos) });
  }
  const creditos = dinheiro(porDia.reduce((s, x) => s + x.creditos, 0));
  const debitos = dinheiro(porDia.reduce((s, x) => s + x.debitos, 0));
  const pedidos = validos.length;
  const proximas = [7, 14, 21].map((n) => dia(new Date(hoje.getTime() + n * 86_400_000)));
  return {
    periodo: { de, ate },
    resumo: {
      creditos,
      debitos,
      repasse_liquido: dinheiro(creditos - debitos),
      recebido_direto: dinheiro(creditos * 0.04),
      pedidos,
      eventos: pedidos * 3,
    },
    por_tipo: [
      { nome: "Valor dos itens", descricao: "Vendas dos pedidos", eventos: pedidos, valor: creditos, com_repasse: true },
      { nome: "Comissão iFood", descricao: "Plano Básico · 12%", eventos: pedidos, valor: dinheiro(-creditos * 0.12), com_repasse: true },
      { nome: "Taxa de pagamento online", descricao: "3,2% do valor pago online", eventos: pedidos, valor: dinheiro(-creditos * 0.032), com_repasse: true },
      { nome: "Pagamento na entrega", descricao: "Recebido direto pela loja", eventos: Math.round(pedidos * 0.05), valor: dinheiro(creditos * 0.04), com_repasse: false },
    ],
    por_dia: porDia,
    por_forma: [
      { forma: "Crédito", bandeira: "Visa", valor: dinheiro(creditos * 0.34), eventos: Math.round(pedidos * 0.34) },
      { forma: "Crédito", bandeira: "Mastercard", valor: dinheiro(creditos * 0.27), eventos: Math.round(pedidos * 0.27) },
      { forma: "Pix", bandeira: null, valor: dinheiro(creditos * 0.25), eventos: Math.round(pedidos * 0.25) },
      { forma: "Vale-refeição", bandeira: "Alelo", valor: dinheiro(creditos * 0.1), eventos: Math.round(pedidos * 0.1) },
      { forma: "Dinheiro", bandeira: null, valor: dinheiro(creditos * 0.04), eventos: Math.round(pedidos * 0.04) },
    ],
    a_receber: {
      total: dinheiro((creditos - debitos) * 0.6),
      por_data: proximas.map((d, i) => ({ data: d, valor: dinheiro((creditos - debitos) * [0.25, 0.2, 0.15][i]!) })),
    },
    repasses: {
      pago: dinheiro((creditos - debitos) * 0.4),
      pendente: dinheiro((creditos - debitos) * 0.6),
      retido_recebiveis: 0,
      boletos: 0,
      renegociado: 0,
      itens: proximas.map((d, i) => ({
        titulo: `REP-${2026120 + i}`,
        loja: LOJAS_IFOOD[i % 2]!.merchant_id,
        tipo: "REPASSE",
        produto: "Pedidos iFood",
        valor: dinheiro((creditos - debitos) * [0.25, 0.2, 0.15][i]!),
        status: "PENDENTE",
        pagamento_em: d,
        periodo_inicio: de,
        periodo_fim: ate,
      })),
    },
    coletas: LOJAS_IFOOD.map((l) => ({
      loja: l.merchant_id,
      nome: l.nome,
      sucesso_em: iso(menosMin(35)),
      erro: null,
      coletando: false,
      coletado_desde: de,
    })),
  };
}

// ---------- 99Food ----------

const LOJAS_99: LojaFood99[] = [
  {
    id: "99-loja-consolacao",
    unidade: "consolacao",
    shop_id: "5764607523034234880",
    nome: "Koji Sushi Consolação",
    situacao: "conectada",
    erro_codigo: null,
    conferida_em: iso(menosMin(20)),
    criado_por: AUTOR,
    criado_em: iso(menosMin(60 * 24 * 14)),
  },
];

function pedidos99(): PedidoFood99Detalhe[] {
  const r = sementeAleatoria(9999);
  const status = ["novo", "confirmado", "pronto", "concluido", "concluido", "concluido", "cancelado"];
  const pagamentos = ["online", "online", "carteira_99", "dinheiro", "cartao_na_entrega"];
  return Array.from({ length: 150 }, (_, i) => {
    const minutos = i < 3 ? 6 + i * 11 : 60 + i * 288 + Math.floor(r() * 90);
    const itens = itensDe(r);
    const subtotal = dinheiro(itens.reduce((s, x) => s + x.total, 0));
    const taxa = r() < 0.4 ? 0 : 5.99;
    const desconto = r() < 0.3 ? 8 : 0;
    const total = dinheiro(subtotal + taxa - desconto);
    const st = i < 3 ? status[i]! : r() < 0.07 ? "cancelado" : "concluido";
    const criado = menosMin(minutos);
    return {
      order_id: String(5764607523034234880n + BigInt(i * 104729)),
      numero: String(880 - i),
      loja: LOJAS_99[0]!.id,
      unidade: "consolacao",
      status: st,
      teste: false,
      criado_em: iso(criado),
      tipo_entrega: r() < 0.7 ? "entrega_99" : "entrega_loja",
      total,
      pagamento: pagamentos[Math.floor(r() * pagamentos.length)]!,
      detalhado: true,
      numero_itens: itens.length,
      subtotal,
      taxa_entrega: taxa,
      descontos: desconto,
      total_pago: total,
      itens: itens.map((x) => ({ nome: x.nome, quantidade: x.quantidade, total: x.total, opcoes: [] })),
      eventos: [
        { tipo: "novo", recebido_em: iso(criado) },
        ...(st !== "novo" ? [{ tipo: "confirmado", recebido_em: iso(new Date(criado.getTime() + 120_000)) }] : []),
        ...(st === "concluido" ? [{ tipo: "concluido", recebido_em: iso(new Date(criado.getTime() + 55 * 60_000)) }] : []),
        ...(st === "cancelado" ? [{ tipo: "cancelado", recebido_em: iso(new Date(criado.getTime() + 9 * 60_000)) }] : []),
      ],
    };
  });
}

// ---------- Visão de vendas ----------

function resumoCanal(lista: { total: number | null; status: string }[], cancelado: string) {
  const validos = lista.filter((p) => p.status !== cancelado);
  const faturamento = dinheiro(validos.reduce((s, p) => s + (p.total ?? 0), 0));
  return {
    pedidos: validos.length,
    faturamento,
    ticket_medio: validos.length ? dinheiro(faturamento / validos.length) : 0,
    cancelados: lista.length - validos.length,
    aguardando: 0,
    recebidos: lista.length,
  };
}

function produtosDe(itens: { nome: string | null; quantidade: number | null; total: number | null }[]) {
  const mapa = new Map<string, { nome: string; quantidade: number; faturamento: number }>();
  for (const x of itens) {
    const k = x.nome ?? "Item";
    const a = mapa.get(k) ?? { nome: k, quantidade: 0, faturamento: 0 };
    a.quantidade += x.quantidade ?? 0;
    a.faturamento = dinheiro(a.faturamento + (x.total ?? 0));
    mapa.set(k, a);
  }
  return [...mapa.values()].sort((a, b) => b.faturamento - a.faturamento);
}

function escala<T extends Record<string, number>>(o: T, f: number): T {
  return Object.fromEntries(
    Object.entries(o).map(([k, v]) => [k, k === "pedidos" || k === "cancelados" || k === "aguardando" || k === "recebidos" || k === "clientes" ? Math.round(v * f) : dinheiro(v * f)]),
  ) as T;
}

/** Rede com 8 unidades: Consolação puxa as vendas, Morumbi tem o maior ticket, Pinheiros cresce mais e Santana cai. */
const UNIDADES_DEMO = [
  { unidade: "consolacao", nome: "Consolação", peso: 0.2, ticket: 1.0, cresc: 0.14 },
  { unidade: "morumbi", nome: "Morumbi", peso: 0.16, ticket: 1.22, cresc: 0.06 },
  { unidade: "pinheiros", nome: "Pinheiros", peso: 0.14, ticket: 0.95, cresc: 0.31 },
  { unidade: "moema", nome: "Moema", peso: 0.13, ticket: 1.12, cresc: 0.09 },
  { unidade: "vila-mariana", nome: "Vila Mariana", peso: 0.11, ticket: 0.98, cresc: -0.04 },
  { unidade: "tatuape", nome: "Tatuapé", peso: 0.1, ticket: 0.9, cresc: 0.18 },
  { unidade: "santana", nome: "Santana", peso: 0.09, ticket: 0.88, cresc: -0.12 },
  { unidade: "butanta", nome: "Butantã", peso: 0.07, ticket: 0.93, cresc: 0.02 },
];

function unidadesComparadas(
  delivery: { pedidos: number; faturamento: number },
  retirada: { pedidos: number; faturamento: number },
  ifd: PedidoIfoodDetalhe[],
  n99: PedidoFood99Detalhe[],
): IndicadoresPedidos["unidades"] {
  const somaTicket = UNIDADES_DEMO.reduce((s, u) => s + u.peso * u.ticket, 0);
  return UNIDADES_DEMO.map((u) => {
    const fatias = (m: { pedidos: number; faturamento: number }) => ({
      pedidos: Math.round(m.pedidos * u.peso),
      faturamento: dinheiro((m.faturamento * u.peso * u.ticket) / somaTicket),
    });
    const lojas = LOJAS_IFOOD.filter((l) => l.unidade === u.unidade).map((l) => l.merchant_id);
    const pi = ifd.filter((p) => lojas.includes(p.loja) && p.status !== "CANCELLED");
    const p9 = n99.filter((p) => p.unidade === u.unidade && p.status !== "cancelado");
    const canais = {
      delivery: fatias(delivery),
      retirada: fatias(retirada),
      ifood: { pedidos: pi.length, faturamento: dinheiro(pi.reduce((s, p) => s + (p.total ?? 0), 0)) },
      "99food": { pedidos: p9.length, faturamento: dinheiro(p9.reduce((s, p) => s + (p.total ?? 0), 0)) },
    };
    const pedidos = Object.values(canais).reduce((s, c) => s + c.pedidos, 0);
    const faturamento = dinheiro(Object.values(canais).reduce((s, c) => s + c.faturamento, 0));
    return {
      unidade: u.unidade,
      nome: u.nome,
      pedidos,
      faturamento,
      ticket_medio: pedidos ? dinheiro(faturamento / pedidos) : 0,
      recebidos: Math.round(pedidos * 1.04),
      anterior: {
        pedidos: Math.round(pedidos / (1 + u.cresc * 0.8)),
        faturamento: dinheiro(faturamento / (1 + u.cresc)),
      },
      canais,
    };
  });
}

function indicadores(q: Query): IndicadoresPedidos {
  const hoje = agora();
  const de = typeof q?.de === "string" ? q.de : dia(new Date(hoje.getTime() - 29 * 86_400_000));
  const ate = typeof q?.ate === "string" ? q.ate : dia(hoje);
  const dias = Math.max(1, Math.round((Date.parse(ate) - Date.parse(de)) / 86_400_000) + 1);
  const agrupar = (q?.agrupar as "dia" | "semana" | "mes") ?? (dias > 62 ? "semana" : "dia");
  const antAte = dia(new Date(Date.parse(de) - 86_400_000));
  const antDe = dia(new Date(Date.parse(de) - dias * 86_400_000));
  const r = sementeAleatoria(Date.parse(de) / 86_400_000 + dias);

  const noPeriodo = <T extends { criado_em: string }>(l: T[]) =>
    l.filter((p) => p.criado_em.slice(0, 10) >= de && p.criado_em.slice(0, 10) <= ate);
  const ifd = noPeriodo(pedidosIfood());
  const n99 = noPeriodo(pedidos99());

  const rIfood = resumoCanal(ifd, "CANCELLED");
  const r99 = resumoCanal(n99, "cancelado");

  // Pedidos do próprio sistema (WhatsApp/agente), proporcionais ao período.
  const proprioPedidos = Math.round(dias * (14 + r() * 4));
  const proprioFat = dinheiro(proprioPedidos * (68 + r() * 10));
  const delivery = { pedidos: Math.round(proprioPedidos * 0.78), faturamento: dinheiro(proprioFat * 0.8) };
  const retirada = { pedidos: proprioPedidos - delivery.pedidos, faturamento: dinheiro(proprioFat - delivery.faturamento) };

  const evolucao: IndicadoresPedidos["evolucao"] = [];
  const porCanalEvol: NonNullable<IndicadoresPedidos["canais"]>["evolucao"] = [];
  const passo = agrupar === "mes" ? 30 : agrupar === "semana" ? 7 : 1;
  for (let t = Date.parse(de); t <= Date.parse(ate); t += passo * 86_400_000) {
    const inicio = dia(new Date(t));
    const fimBloco = dia(new Date(t + (passo - 1) * 86_400_000));
    const dentro = <T extends { criado_em: string }>(l: T[]) =>
      l.filter((p) => p.criado_em.slice(0, 10) >= inicio && p.criado_em.slice(0, 10) <= fimBloco);
    const pi = dentro(ifd);
    const p9 = dentro(n99);
    const dp = Math.round(passo * (11 + r() * 6));
    const df = dinheiro(dp * (66 + r() * 12));
    const fi = dinheiro(pi.reduce((s, p) => s + (p.total ?? 0), 0));
    const f9 = dinheiro(p9.reduce((s, p) => s + (p.total ?? 0), 0));
    const rp = Math.round(dp * 0.22);
    const rf = dinheiro(df * 0.2);
    evolucao.push({ inicio, pedidos: dp + pi.length + p9.length, faturamento: dinheiro(df + fi + f9) });
    porCanalEvol.push({
      inicio,
      pedidos: dp + pi.length + p9.length,
      faturamento: dinheiro(df + fi + f9),
      por_canal: {
        delivery: { pedidos: dp - rp, faturamento: dinheiro(df - rf) },
        retirada: { pedidos: rp, faturamento: rf },
        ifood: { pedidos: pi.length, faturamento: fi },
        "99food": { pedidos: p9.length, faturamento: f9 },
      },
    });
  }

  const resumo: ResumoVendas = {
    faturamento: proprioFat,
    pedidos: proprioPedidos,
    ticket_medio: dinheiro(proprioFat / Math.max(1, proprioPedidos)),
    produtos: CARDAPIO.length,
    taxas_entrega: dinheiro(delivery.pedidos * 6.5),
    frete_gratis: Math.round(delivery.pedidos * 0.18),
    itens_vendidos: Math.round(proprioPedidos * 2.3),
    clientes: Math.round(proprioPedidos * 0.62),
    clientes_novos: Math.round(proprioPedidos * 0.18),
    clientes_recorrentes: Math.round(proprioPedidos * 0.44),
    agendados: Math.round(proprioPedidos * 0.06),
    modalidade: { delivery, retirada },
    recebidos: proprioPedidos + Math.round(proprioPedidos * 0.04),
    fora_da_venda: { cancelado: { pedidos: Math.round(proprioPedidos * 0.04), valor: dinheiro(proprioFat * 0.035) } },
    perda_pct: 3.8,
  };
  const anterior = escala(resumo as unknown as Record<string, number>, 0.9) as unknown as ResumoVendas;
  anterior.modalidade = { delivery: escala(delivery, 0.9), retirada: escala(retirada, 0.9) };
  anterior.fora_da_venda = resumo.fora_da_venda;
  anterior.perda_pct = 4.4;

  const totalItens = CARDAPIO.reduce((s, _, i) => s + (60 - i * 6), 0);
  const produtos = CARDAPIO.map((p, i) => {
    const quantidade = Math.round((60 - i * 6) * (dias / 30) + 1);
    const faturamento = dinheiro(quantidade * p.preco);
    return {
      item_id: 100 + i,
      codigo: `P${100 + i}`,
      nome: p.nome,
      categoria: p.categoria,
      quantidade,
      faturamento,
      pedidos: Math.round(quantidade * 0.8),
      participacao_pct: Math.round(((60 - i * 6) / totalItens) * 1000) / 10,
      curva: (i < 3 ? "A" : i < 6 ? "B" : "C") as "A" | "B" | "C",
      quantidade_anterior: Math.round(quantidade * 0.9),
      variacao_quantidade: 11.1,
    };
  });

  const cliente = (nome: string, i: number) => ({
    nome,
    telefone: `+55 11 9${(8100_0000 + i * 1234567).toString().slice(0, 4)}-${(1000 + i * 37).toString().slice(0, 4)}`,
    pedidos: 9 - i,
    faturamento: dinheiro((9 - i) * 74.3),
    ticket_medio: 74.3,
    primeiro_pedido_em: iso(new Date(hoje.getTime() - (120 + i * 7) * 86_400_000)),
    ultimo_pedido_em: iso(new Date(hoje.getTime() - (1 + i) * 86_400_000)),
  });

  const blocoIfood: BlocoIfoodIndicadores = {
    resumo: { ...rIfood, clientes: Math.round(rIfood.pedidos * 0.8) },
    anterior: escala({ ...rIfood, clientes: Math.round(rIfood.pedidos * 0.8) }, 0.85),
    variacao_pct: { faturamento: 17.6, pedidos: 12.4, ticket_medio: 4.6 },
    evolucao: porCanalEvol.map((e) => ({ inicio: e.inicio, ...e.por_canal["ifood"]! })),
    produtos: produtosDe(ifd.flatMap((p) => p.itens)).slice(0, 8),
  };
  const bloco99: BlocoFood99Indicadores = {
    resumo: r99,
    anterior: escala(r99, 0.8),
    variacao_pct: { faturamento: 25.0, pedidos: 21.3, ticket_medio: 3.1 },
    evolucao: porCanalEvol.map((e) => ({ inicio: e.inicio, ...e.por_canal["99food"]! })),
    produtos: produtosDe(n99.flatMap((p) => p.itens)).slice(0, 8),
  };

  const totalPed = resumo.pedidos + rIfood.pedidos + r99.pedidos;
  const totalFat = dinheiro(resumo.faturamento + rIfood.faturamento + r99.faturamento);
  const canal = (c: string, m: { pedidos: number; faturamento: number }) => ({
    canal: c,
    pedidos: m.pedidos,
    faturamento: m.faturamento,
    ticket_medio: m.pedidos ? dinheiro(m.faturamento / m.pedidos) : 0,
    participacao_pct: totalFat ? Math.round((m.faturamento / totalFat) * 1000) / 10 : 0,
  });

  return {
    periodo: { de, ate, dias, agrupar, fuso: "America/Sao_Paulo", anterior: { de: antDe, ate: antAte } },
    filtros: {
      unidade: typeof q?.unidade === "string" ? q.unidade : null,
      origem: String(q?.origem ?? "real").split(","),
      sumido_dias: Number(q?.sumido_dias) || 30,
    },
    resumo,
    anterior,
    variacao_pct: { faturamento: 11.1, pedidos: 11.1, ticket_medio: 0, itens_vendidos: 11.1, clientes: 11.1, clientes_novos: 11.1 },
    evolucao,
    horarios: Array.from({ length: 7 * 13 }, (_, k) => {
      const d = Math.floor(k / 13);
      const h = 11 + (k % 13);
      const pico = (h >= 12 && h <= 13) || (h >= 19 && h <= 21) ? 3 : 1;
      const fim = d === 5 || d === 6 || d === 0 ? 1.6 : 1;
      const pedidos = Math.round(pico * fim * (dias / 7) * (0.6 + r()));
      return { dia_semana: d, hora: h, pedidos, faturamento: dinheiro(pedidos * 71) };
    }),
    produtos: {
      itens: produtos,
      total: produtos.length,
      curva: { A: 3, B: 3, C: 2 },
      categorias: [...new Set(CARDAPIO.map((p) => p.categoria))].map((c) => {
        const ps = produtos.filter((p) => p.categoria === c);
        return {
          categoria: c,
          quantidade: ps.reduce((s, p) => s + p.quantidade, 0),
          faturamento: dinheiro(ps.reduce((s, p) => s + p.faturamento, 0)),
        };
      }),
      sem_venda: {
        itens: [{ item_id: 300, codigo: "P300", nome: "Sunomono", categoria: "Entradas", unidade: null }],
        total: 1,
      },
    },
    clientes: {
      por_valor: CLIENTES.slice(0, 6).map(cliente),
      por_frequencia: CLIENTES.slice(3, 9).map(cliente),
      sumidos: {
        itens: CLIENTES.slice(9, 12).map((n, i) => ({ ...cliente(n, i + 5), dias_sem_comprar: 34 + i * 6 })),
        total: 3,
        dias: Number(q?.sumido_dias) || 30,
      },
    },
    pagamentos: [
      { forma: "pix", rotulo: "Pix", pedidos: Math.round(proprioPedidos * 0.46), faturamento: dinheiro(proprioFat * 0.45), participacao_pct: 45 },
      { forma: "cartao", rotulo: "Cartão na entrega", pedidos: Math.round(proprioPedidos * 0.38), faturamento: dinheiro(proprioFat * 0.4), participacao_pct: 40 },
      { forma: "dinheiro", rotulo: "Dinheiro", pedidos: Math.round(proprioPedidos * 0.16), faturamento: dinheiro(proprioFat * 0.15), participacao_pct: 15 },
    ],
    bairros: BAIRROS.map((b, i) => ({
      bairro: b,
      pedidos: Math.round(delivery.pedidos * [0.28, 0.2, 0.17, 0.14, 0.12, 0.09][i]!),
      faturamento: dinheiro(delivery.faturamento * [0.28, 0.2, 0.17, 0.14, 0.12, 0.09][i]!),
      taxa_media: [4.99, 6.99, 6.99, 7.99, 8.99, 9.99][i]!,
    })),
    operacao: {
      aceite: { mediana_min: 2, p90_min: 5, pedidos: proprioPedidos },
      preparo: { mediana_min: 18, p90_min: 29, pedidos: proprioPedidos },
      total: { mediana_min: 42, p90_min: 63, pedidos: delivery.pedidos },
      motivos_perda: [
        { status: "cancelado", motivo: "Cliente desistiu", pedidos: Math.max(1, Math.round(proprioPedidos * 0.02)) },
        { status: "cancelado", motivo: "Fora da área de entrega", pedidos: Math.max(1, Math.round(proprioPedidos * 0.01)) },
      ],
    },
    unidades: unidadesComparadas(delivery, retirada, ifd, n99),
    ifood: blocoIfood,
    "99food": bloco99,
    canais: {
      disponiveis: ["delivery", "retirada", "ifood", "99food"],
      total: { pedidos: totalPed, faturamento: totalFat, ticket_medio: dinheiro(totalFat / Math.max(1, totalPed)) },
      resumo: [
        canal("delivery", delivery),
        canal("retirada", retirada),
        canal("ifood", rIfood),
        canal("99food", r99),
      ],
      evolucao: porCanalEvol,
      dias_semana: [],
      horas: [],
      horarios: [],
      pagamentos: [],
      produtos: { itens: [], total: 0 },
    },
  };
}

// ---------- roteador ----------

const semDetalhe = <T extends { itens?: unknown }>(p: T) => {
  const { itens, eventos, pagamentos, financeiro, subtotal, taxa_entrega, descontos, taxas_adicionais, momento, categoria, total_pago, ...resto } =
    p as Record<string, unknown>;
  void itens; void eventos; void pagamentos; void financeiro; void subtotal; void taxa_entrega;
  void descontos; void taxas_adicionais; void momento; void categoria; void total_pago;
  return resto;
};

/**
 * Resposta fictícia para a rota pedida, ou `null` quando a rota não é do iFood/99Food
 * (aí a chamada segue normal para o gateway).
 */
export function respostaDemoDelivery(
  metodo: MetodoGateway,
  partes: string[],
  opcoes: { query?: Query; corpo?: unknown } = {},
): { status: number; dados: unknown } | null {
  if (!demoDeliveryLigado()) return null;
  const [a, b, c, d] = partes;
  const q = opcoes.query;
  const ok = (dados: unknown) => ({ status: 200, dados });

  if (a === "pedidos" && b === "indicadores" && metodo === "GET") return ok(indicadores(q));
  if (a === "pedidos" && c === "excluir") return ok({ excluido: true, numero: b });

  if (a === "ifood") {
    if (b === "credenciais") {
      const cred: CredenciaisIfood = {
        configurado: true,
        origem: "painel",
        client_id_final: "…7f2a",
        atualizado_por: AUTOR,
        atualizado_em: iso(menosMin(60 * 24 * 30)),
      };
      return ok(cred);
    }
    if (b === "lojas-autorizadas") {
      const itens: LojaAutorizadaIfood[] = [
        ...LOJAS_IFOOD.map((l) => ({
          merchant_id: l.merchant_id,
          nome: l.nome,
          razao_social: "Koji Restaurante Ltda.",
          ligada_a: { tenant_id: "bykoji", unidade: l.unidade, ativo: true },
        })),
        { merchant_id: "c3d9e1f0-1111-4a2b-9c3d-000000000003", nome: "Koji Sushi · Pinheiros", razao_social: "Koji Restaurante Ltda.", ligada_a: null },
      ];
      return ok({ itens });
    }
    if (b === "lojas") {
      if (!c && metodo === "GET") {
        const lista: ListaLojasEmpresaIfood = { configurado: true, itens: LOJAS_IFOOD };
        return ok(lista);
      }
      const loja = LOJAS_IFOOD.find((l) => l.merchant_id === c) ?? { ...LOJAS_IFOOD[0]!, merchant_id: c ?? "" };
      if (metodo === "DELETE") return ok({ ok: true });
      if (d === "conferir") return ok({ ...loja, situacao: "conectada", conferida_em: iso(agora()) });
      return ok({ ...loja, ativo: true, ligado_em: iso(agora()), ligado_por: AUTOR });
    }
    if (b === "pedidos") {
      if (c === "atualizar") return ok({ detalhados: 0, pendentes: 0 });
      if (c && d === "excluir") return ok({ excluido: true, order_id: c });
      const todos = pedidosIfood();
      if (c) return ok(todos.find((p) => p.order_id === c) ?? todos[0]);
      const { pagina, mais } = listaDe(todos, q, "loja");
      const lista: ListaPedidosIfood = {
        itens: pagina.map(semDetalhe) as PedidoIfoodLista[],
        proximo_antes: mais ? pagina[pagina.length - 1]!.criado_em : null,
      };
      return ok(lista);
    }
    if (b === "financeiro") {
      if (c === "atualizar") return ok({ coletando: 0 });
      return ok(financeiroIfood(q));
    }
  }

  if (a === "99food") {
    if (b === "credenciais") {
      const cred: CredenciaisFood99 = {
        configurado: true,
        app_id_final: "…4c19",
        ambiente: "producao",
        webhook_url: "https://painel.luxbrain.com.br/api/public/food99/webhook?token=demo",
        atualizado_por: AUTOR,
        atualizado_em: iso(menosMin(60 * 24 * 15)),
      };
      return ok(cred);
    }
    if (b === "lojas") {
      if (!c && metodo === "GET") {
        const lista: ListaLojasFood99 = {
          configurado: true,
          aviso_conexao: "Depois de conectar, autorize o acesso no portal da 99Food.",
          itens: LOJAS_99,
        };
        return ok(lista);
      }
      if (!c && metodo === "POST") {
        return ok({
          loja: { ...LOJAS_99[0]!, id: "99-loja-nova", situacao: "aguardando_autorizacao", shop_id: null },
          url_autorizacao: "https://example.com/autorizacao-99food-demo",
          aviso: "Demonstração: nenhuma loja real foi conectada.",
        });
      }
      if (metodo === "DELETE") return ok({ ok: true });
      return ok({ ...LOJAS_99[0]!, conferida_em: iso(agora()) });
    }
    if (b === "pedidos") {
      if (c === "atualizar") return ok({ atualizados: 0 });
      if (c && d === "excluir") return ok({ excluido: true, order_id: c });
      const todos = pedidos99();
      if (c) return ok(todos.find((p) => p.order_id === c) ?? todos[0]);
      const { pagina, mais } = listaDe(todos, q, "unidade");
      const lista: ListaPedidosFood99 = {
        itens: pagina.map((p) => {
          const { subtotal, taxa_entrega, descontos, total_pago, itens, eventos, ...resto } = p;
          void subtotal; void taxa_entrega; void descontos; void total_pago; void itens; void eventos;
          return resto;
        }) as PedidoFood99Lista[],
        mais,
      };
      return ok(lista);
    }
  }

  return null;
}
