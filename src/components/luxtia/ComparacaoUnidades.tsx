/**
 * Comparação entre unidades na Visão de vendas.
 * Até 3 unidades: cartões lado a lado. A partir de 4: destaques + ranking em lista (com busca e "ver todas"),
 * que continua legível com dezenas de unidades.
 */
import { useState } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Minus,
  Receipt,
  Search,
  TrendingUp,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import { reais } from "@/lib/gateway/pedidos";
import type { IndicadoresPedidos } from "@/lib/pedidos-visao-vendas";

type UnidadeVendas = IndicadoresPedidos["unidades"][number];
type Metrica = "faturamento" | "pedidos" | "ticket_medio";

const LIMITE_CARTOES = 3;
const LINHAS_INICIAIS = 6;

const METRICAS: [Metrica, string][] = [
  ["faturamento", "Faturamento"],
  ["pedidos", "Pedidos"],
  ["ticket_medio", "Ticket médio"],
];

const CANAIS: { id: string; nome: string; cor: string }[] = [
  { id: "delivery", nome: "WhatsApp · entrega", cor: "#0512d2" },
  { id: "retirada", nome: "WhatsApp · retirada", cor: "#7fa2ff" },
  { id: "ifood", nome: "iFood", cor: "#ea1d2c" },
  { id: "99food", nome: "99Food", cor: "#f5a623" },
];

const valorDe = (u: UnidadeVendas, m: Metrica) => u[m];
const formatar = (v: number, m: Metrica) => (m === "pedidos" ? String(v) : reais(v));
const pctTexto = (pct: number) => `${pct > 0 ? "+" : ""}${pct.toFixed(1).replace(".", ",")}%`;

function variacao(u: UnidadeVendas, m: Metrica): number | null {
  const a = u.anterior;
  if (!a) return null;
  const antes =
    m === "faturamento"
      ? a.faturamento
      : m === "pedidos"
        ? a.pedidos
        : a.pedidos
          ? a.faturamento / a.pedidos
          : 0;
  if (!antes) return null;
  return ((valorDe(u, m) - antes) / antes) * 100;
}

function Variacao({ pct }: { pct: number | null }) {
  if (pct == null) return <span className="text-xs text-ink-300">—</span>;
  const alta = pct > 0.5;
  const baixa = pct < -0.5;
  const Icone = alta ? ArrowUpRight : baixa ? ArrowDownRight : Minus;
  const cor = alta ? "text-success" : baixa ? "text-destructive" : "text-ink-500";
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-xs font-semibold tabular-nums ${cor}`}
      title="Comparado ao período anterior"
    >
      <Icone className="size-3.5" aria-hidden />
      {pctTexto(pct)}
    </span>
  );
}

function BarraCanais({ u, altura = "h-2" }: { u: UnidadeVendas; altura?: string }) {
  const soma = u.canais ? Object.values(u.canais).reduce((s, c) => s + c.faturamento, 0) : 0;
  if (!u.canais || soma <= 0) return null;
  return (
    <div className={`flex ${altura} overflow-hidden rounded-full bg-base-100`}>
      {CANAIS.map((c) => {
        const f = u.canais?.[c.id]?.faturamento ?? 0;
        if (!f) return null;
        return (
          <span
            key={c.id}
            title={`${c.nome}: ${reais(f)} (${((f / soma) * 100).toFixed(0)}%)`}
            style={{ width: `${(f / soma) * 100}%`, background: c.cor }}
          />
        );
      })}
    </div>
  );
}

function LegendaCanais({ u }: { u?: UnidadeVendas }) {
  const soma = u?.canais ? Object.values(u.canais).reduce((s, c) => s + c.faturamento, 0) : 0;
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-ink-700">
      {CANAIS.map((c) => {
        const f = u?.canais?.[c.id]?.faturamento ?? 0;
        if (u && !f) return null;
        return (
          <li key={c.id} className="flex items-center gap-1">
            <span className="size-2 rounded-full" style={{ background: c.cor }} aria-hidden />
            {c.nome}
            {u && soma ? ` ${((f / soma) * 100).toFixed(0)}%` : null}
          </li>
        );
      })}
    </ul>
  );
}

function SeletorMetrica({ valor, mudar }: { valor: Metrica; mudar: (m: Metrica) => void }) {
  return (
    <div role="radiogroup" aria-label="Comparar por" className="flex gap-1 rounded-full bg-base-100 p-1">
      {METRICAS.map(([id, rotulo]) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={valor === id}
          onClick={() => mudar(id)}
          className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
            valor === id ? "bg-purple-800 text-white" : "text-ink-700 hover:bg-base-200"
          }`}
        >
          {rotulo}
        </button>
      ))}
    </div>
  );
}

// ---------- poucas unidades: cartões ----------

function Cartoes({
  ordenadas,
  metrica,
  totalFat,
}: {
  ordenadas: UnidadeVendas[];
  metrica: Metrica;
  totalFat: number;
}) {
  const lider = ordenadas[0];
  const maior = lider ? valorDe(lider, metrica) : 0;
  return (
    <ol className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
      {ordenadas.map((u, i) => {
        const valor = valorDe(u, metrica);
        const proporcao = maior ? valor / maior : 0;
        const atrasLider = i > 0 && maior ? ((valor - maior) / maior) * 100 : null;
        return (
          <li
            key={u.unidade}
            className={`flex flex-col gap-2 rounded-lg border p-3 ${
              i === 0 ? "border-purple-300 bg-purple-50/60" : "border-base-200"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2">
                <Posicao i={i} />
                <span className="truncate text-sm font-semibold text-ink-900">{u.nome}</span>
              </span>
              <Variacao pct={variacao(u, metrica)} />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-semibold leading-tight tabular-nums text-ink-900">
                {formatar(valor, metrica)}
              </span>
              <span className="text-xs text-ink-500">
                {i === 0
                  ? "Maior do período"
                  : atrasLider != null
                    ? `${atrasLider.toFixed(0)}% vs. ${lider?.nome}`
                    : null}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-base-100">
              <div
                className="h-full rounded-full bg-purple-800 transition-[width] duration-300"
                style={{ width: `${Math.max(4, proporcao * 100)}%` }}
              />
            </div>
            <dl className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <dt className="text-ink-500">Pedidos</dt>
                <dd className="font-medium tabular-nums text-ink-900">{u.pedidos}</dd>
              </div>
              <div>
                <dt className="text-ink-500">Ticket</dt>
                <dd className="font-medium tabular-nums text-ink-900">{reais(u.ticket_medio)}</dd>
              </div>
              <div>
                <dt className="text-ink-500">Do total</dt>
                <dd className="font-medium tabular-nums text-ink-900">
                  {totalFat ? ((u.faturamento / totalFat) * 100).toFixed(0) : 0}%
                </dd>
              </div>
            </dl>
            {u.canais ? (
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium uppercase tracking-wide text-ink-500">
                  Faturamento por canal
                </p>
                <BarraCanais u={u} altura="h-2.5" />
                <LegendaCanais u={u} />
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

function Posicao({ i }: { i: number }) {
  return (
    <span
      className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums ${
        i === 0 ? "bg-purple-800 text-white" : "bg-base-200 text-ink-700"
      }`}
      aria-label={`${i + 1}º lugar`}
    >
      {i === 0 ? <Trophy className="size-3.5" aria-hidden /> : i + 1}
    </span>
  );
}

// ---------- muitas unidades: destaques + ranking ----------

function Destaque({
  icone: Icone,
  titulo,
  nome,
  valor,
  tom,
}: {
  icone: LucideIcon;
  titulo: string;
  nome: string;
  valor: string;
  tom: "marca" | "alta" | "alerta";
}) {
  const cores = {
    marca: "bg-purple-50 text-purple-800",
    alta: "bg-success-soft text-success",
    alerta: "bg-destructive/10 text-destructive",
  }[tom];
  return (
    <div className="flex min-w-0 items-center gap-2.5 rounded-lg border border-base-200 p-2.5">
      <span className={`grid size-8 shrink-0 place-items-center rounded-full ${cores}`}>
        <Icone className="size-4" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="block text-[11px] font-medium uppercase tracking-wide text-ink-500">
          {titulo}
        </span>
        <span className="block truncate text-sm font-semibold text-ink-900">{nome}</span>
        <span className="block text-xs tabular-nums text-ink-500">{valor}</span>
      </span>
    </div>
  );
}

function Destaques({ unidades }: { unidades: UnidadeVendas[] }) {
  const porFat = [...unidades].sort((a, b) => b.faturamento - a.faturamento);
  const porTicket = [...unidades].sort((a, b) => b.ticket_medio - a.ticket_medio);
  const comVar = unidades
    .map((u) => ({ u, v: variacao(u, "faturamento") }))
    .filter((x): x is { u: UnidadeVendas; v: number } => x.v != null)
    .sort((a, b) => b.v - a.v);
  const cresce = comVar[0];
  const cai = comVar[comVar.length - 1];
  const lider = porFat[0]!;
  const ticket = porTicket[0]!;
  return (
    <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      <Destaque icone={Trophy} titulo="Maior faturamento" nome={lider.nome} valor={reais(lider.faturamento)} tom="marca" />
      {cresce ? (
        <Destaque icone={TrendingUp} titulo="Mais cresceu" nome={cresce.u.nome} valor={pctTexto(cresce.v)} tom="alta" />
      ) : null}
      <Destaque icone={Receipt} titulo="Maior ticket" nome={ticket.nome} valor={reais(ticket.ticket_medio)} tom="marca" />
      {cai && cai.v < 0 ? (
        <Destaque icone={AlertTriangle} titulo="Precisa de atenção" nome={cai.u.nome} valor={`${pctTexto(cai.v)} no faturamento`} tom="alerta" />
      ) : cai ? (
        <Destaque icone={Minus} titulo="Menor crescimento" nome={cai.u.nome} valor={pctTexto(cai.v)} tom="marca" />
      ) : null}
    </div>
  );
}

function Ranking({
  ordenadas,
  metrica,
  totalFat,
}: {
  ordenadas: UnidadeVendas[];
  metrica: Metrica;
  totalFat: number;
}) {
  const [busca, setBusca] = useState("");
  const [todas, setTodas] = useState(false);
  const maior = ordenadas[0] ? valorDe(ordenadas[0], metrica) : 0;
  const termo = busca.trim().toLowerCase();
  const filtradas = ordenadas
    .map((u, posicao) => ({ u, posicao }))
    .filter(({ u }) => !termo || u.nome.toLowerCase().includes(termo));
  const visiveis = todas || termo ? filtradas : filtradas.slice(0, LINHAS_INICIAIS);
  const ocultas = filtradas.length - visiveis.length;

  return (
    <div className="mt-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <LegendaCanais />
        {ordenadas.length > LINHAS_INICIAIS ? (
          <label className="relative block w-full sm:w-56">
            <span className="sr-only">Buscar unidade</span>
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-500" aria-hidden />
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar unidade"
              className="h-8 w-full rounded-full border border-base-200 bg-card pl-8 pr-3 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </label>
        ) : null}
      </div>

      <div className="overflow-x-auto rounded-lg border border-base-200">
        <table className="w-full min-w-[44rem] text-left text-sm">
          <thead className="border-b border-base-200 bg-base-50 text-[11px] uppercase tracking-wide text-ink-500">
            <tr>
              <th scope="col" className="w-10 px-3 py-2 font-medium">#</th>
              <th scope="col" className="px-3 py-2 font-medium">Unidade</th>
              <th scope="col" className="w-[34%] px-3 py-2 font-medium">
                {METRICAS.find(([id]) => id === metrica)?.[1]}
              </th>
              <th scope="col" className="px-3 py-2 font-medium">Variação</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Pedidos</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Ticket</th>
              <th scope="col" className="px-3 py-2 text-right font-medium">Do total</th>
            </tr>
          </thead>
          <tbody>
            {visiveis.map(({ u, posicao }) => {
              const valor = valorDe(u, metrica);
              const v = variacao(u, "faturamento");
              return (
                <tr
                  key={u.unidade}
                  className={`border-b border-base-100 last:border-0 ${v != null && v < 0 ? "bg-destructive/[0.03]" : ""}`}
                >
                  <td className="px-3 py-2">
                    <Posicao i={posicao} />
                  </td>
                  <td className="px-3 py-2">
                    <span className="block font-medium text-ink-900">{u.nome}</span>
                    <span className="mt-1 block w-28">
                      <BarraCanais u={u} altura="h-1.5" />
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <span className="flex items-center gap-2">
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-base-100">
                        <span
                          className="block h-full rounded-full bg-purple-800 transition-[width] duration-300"
                          style={{ width: `${Math.max(3, maior ? (valor / maior) * 100 : 0)}%` }}
                        />
                      </span>
                      <span className="w-24 shrink-0 text-right font-semibold tabular-nums text-ink-900">
                        {formatar(valor, metrica)}
                      </span>
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <Variacao pct={variacao(u, metrica)} />
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">{u.pedidos}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{reais(u.ticket_medio)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {totalFat ? ((u.faturamento / totalFat) * 100).toFixed(0) : 0}%
                  </td>
                </tr>
              );
            })}
            {visiveis.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-3 py-4 text-center text-xs text-ink-500">
                  Nenhuma unidade com “{busca}”.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {ocultas > 0 || (todas && !termo && filtradas.length > LINHAS_INICIAIS) ? (
        <button
          type="button"
          onClick={() => setTodas((t) => !t)}
          className="mt-2 text-xs font-medium text-purple-800 hover:underline"
        >
          {todas ? "Mostrar só as primeiras" : `Ver todas as ${filtradas.length} unidades`}
        </button>
      ) : null}
    </div>
  );
}

export function ComparacaoUnidades({ unidades }: { unidades: UnidadeVendas[] }) {
  const [metrica, setMetrica] = useState<Metrica>("faturamento");
  const ordenadas = [...unidades].sort((a, b) => valorDe(b, metrica) - valorDe(a, metrica));
  const totalFat = unidades.reduce((s, u) => s + u.faturamento, 0);
  const totalPed = unidades.reduce((s, u) => s + u.pedidos, 0);
  const muitas = unidades.length > LIMITE_CARTOES;

  return (
    <section aria-labelledby="comparacao-unidades" className="rounded-lg border border-base-200 bg-card p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 id="comparacao-unidades" className="text-sm font-semibold text-ink-900">
            Comparação entre unidades
          </h3>
          <p className="text-xs text-ink-500">
            {unidades.length} unidades · todos os canais somados: {reais(totalFat)} em {totalPed}{" "}
            pedidos.
          </p>
        </div>
        <SeletorMetrica valor={metrica} mudar={setMetrica} />
      </div>

      {muitas ? (
        <>
          <Destaques unidades={unidades} />
          <Ranking ordenadas={ordenadas} metrica={metrica} totalFat={totalFat} />
        </>
      ) : (
        <Cartoes ordenadas={ordenadas} metrica={metrica} totalFat={totalFat} />
      )}

      <p className="mt-2 text-[11px] text-ink-500">
        Variação comparada ao período anterior de mesmo tamanho. Passe o mouse na barra de canais
        para ver os valores.
      </p>
    </section>
  );
}
