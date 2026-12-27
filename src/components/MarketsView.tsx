import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  Info,
  Search,
  StepForward,
  TrendingUp,
  X,
} from 'lucide-react';
import { TRADING_COSTS } from '../data/economyData';
import { MARKET_MODEL_ASSUMPTIONS, REFERENCE_SNAPSHOT_DATE } from '../data/marketData';
import { MUTUAL_FUND_TEMPLATES } from '../data/sipIpoData';
import {
  calculateBuyCharges,
  calculateSellCharges,
} from '../engine/marketEngine';
import {
  AssetCategory,
  GameState,
  IndexTier,
  MarketAsset,
  MarketSector,
} from '../types/finance';
import { formatINR, formatPercent } from '../utils/format';
import { AreaChart, CandlestickMiniChart, Sparkline } from './Sparkline';

interface MarketsViewProps {
  state: GameState;
  onToggleMarketSession: () => void;
  onSimulateDay: () => void;
  onToggleMarketMode: () => void;
  onBuyAsset: (assetId: string, rupeeAmount: number) => void;
  onSellAsset: (assetId: string, rupeeAmount: number) => void;
  onStartSip: (fundId: string, monthlyAmount: number) => void;
  onToggleSip: (mandateId: string) => void;
  onRedeemFund: (fundId: string) => void;
  onSubscribeIPO: (ipoId: string, lots: number) => void;
  onPassIPO: (ipoId: string) => void;
  initialAssetId?: string | null;
  onClearInitialAsset?: () => void;
}

const SECTORS: ('All' | MarketSector)[] = [
  'All',
  'Index',
  'Banking',
  'IT',
  'Auto',
  'FMCG',
  'Healthcare',
  'Energy',
  'Infrastructure',
  'Manufacturing',
  'Metals',
  'Consumer',
  'Telecom',
  'ConsumerTech',
  'Commodities',
  'DigitalAssets',
];

const TIERS: ('All' | IndexTier)[] = [
  'All',
  'Nifty 50',
  'Nifty Next 50',
  'Mid-Cap',
  'Commodity',
  'Crypto',
];

type SortKey = 'symbol' | 'price' | 'change' | 'marketCap' | 'pe' | 'dividend';

export function MarketsView({
  state,
  onToggleMarketSession,
  onSimulateDay,
  onToggleMarketMode,
  onBuyAsset,
  onSellAsset,
  onStartSip,
  onToggleSip,
  onRedeemFund,
  onSubscribeIPO,
  onPassIPO,
  initialAssetId,
  onClearInitialAsset,
}: MarketsViewProps) {
  const [marketTab, setMarketTab] = useState<'stocks' | 'sip' | 'ipo'>('stocks');
  const [sipAmounts, setSipAmounts] = useState<Record<string, string>>({});
  const [ipoLots, setIpoLots] = useState<Record<string, number>>({});
  const [filter, setFilter] = useState<'all' | AssetCategory>('all');
  const [sectorFilter, setSectorFilter] = useState<'All' | MarketSector>('All');
  const [tierFilter, setTierFilter] = useState<'All' | IndexTier>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('marketCap');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [drawerAssetId, setDrawerAssetId] = useState<string | null>(initialAssetId ?? null);
  const [tradeSide, setTradeSide] = useState<'buy' | 'sell'>('buy');
  const [amountInput, setAmountInput] = useState<string>('10000');
  const [showAssumptions, setShowAssumptions] = useState(false);
  const [chartStyle, setChartStyle] = useState<'candle' | 'line'>('candle');

  useEffect(() => {
    if (initialAssetId) {
      setMarketTab('stocks');
      setDrawerAssetId(initialAssetId);
      setTradeSide('buy');
      onClearInitialAsset?.();
    }
  }, [initialAssetId, onClearInitialAsset]);

  const isRefMode = state.marketDataMode === 'reference';

  const getDisplayPrice = (asset: MarketAsset) =>
    isRefMode ? asset.basePrice : asset.price;

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.assets
      .filter((a) => {
        if (filter !== 'all' && a.category !== filter) return false;
        if (sectorFilter !== 'All' && a.sector !== sectorFilter) return false;
        if (tierFilter !== 'All' && a.indexTier !== tierFilter) return false;
        if (q && !a.symbol.toLowerCase().includes(q) && !a.name.toLowerCase().includes(q) && !a.sector.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const pA = getDisplayPrice(a);
        const pB = getDisplayPrice(b);
        const cA = a.basePrice > 0 ? (pA - a.basePrice) / a.basePrice : 0;
        const cB = b.basePrice > 0 ? (pB - b.basePrice) / b.basePrice : 0;
        let cmp = 0;
        if (sortBy === 'symbol') cmp = a.symbol.localeCompare(b.symbol);
        else if (sortBy === 'price') cmp = pA - pB;
        else if (sortBy === 'change') cmp = cA - cB;
        else if (sortBy === 'marketCap') cmp = (a.marketCapCr ?? 0) - (b.marketCapCr ?? 0);
        else if (sortBy === 'pe') cmp = (a.peRatio ?? 0) - (b.peRatio ?? 0);
        else if (sortBy === 'dividend') cmp = (a.dividendYieldAnnual ?? 0) - (b.dividendYieldAnnual ?? 0);
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [state.assets, filter, sectorFilter, tierFilter, searchQuery, sortBy, sortDir, isRefMode]);

  const toggleSort = (key: SortKey) => {
    if (sortBy === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(key);
      setSortDir(key === 'symbol' ? 'asc' : 'desc');
    }
  };

  const selectedAsset: MarketAsset | null = drawerAssetId
    ? state.assets.find((a) => a.id === drawerAssetId) ?? null
    : null;

  const activeHoldings = state.assets
    .map((asset) => {
      const h = state.holdings[asset.id];
      if (!h || h.units <= 0.000001) return null;
      const value = h.units * asset.price;
      const pnl = value - h.totalInvested;
      const pnlPct = h.totalInvested > 0 ? (pnl / h.totalInvested) * 100 : 0;
      return { asset, holding: h, value, pnl, pnlPct };
    })
    .filter(Boolean) as {
    asset: MarketAsset;
    holding: { assetId: string; units: number; avgPrice: number; totalInvested: number };
    value: number;
    pnl: number;
    pnlPct: number;
  }[];

  const totalInvestments = activeHoldings.reduce((s, r) => s + r.value, 0);
  const totalCost = activeHoldings.reduce((s, r) => s + r.holding.totalInvested, 0);
  const totalPnL = totalInvestments - totalCost;
  const totalPnLPct = totalCost > 0 ? (totalPnL / totalCost) * 100 : 0;

  return (
    <div className="space-y-6 pb-8">
      {/* Header Toolbar */}
      <div className="space-y-3 border-b border-slate-800/80 pb-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-slate-400">
              {isRefMode
                ? `REFERENCE SNAPSHOT (${REFERENCE_SNAPSHOT_DATE}) — STATIC BENCHMARK VIEW`
                : '100% VIRTUAL / SIMULATED PRICES — NOT LIVE NSE/BSE QUOTES'}{' '}
              · Updated: <span className="font-mono-num text-slate-300">{state.lastMarketUpdateTs}</span> ·
              Sentiment: <span className="font-mono-num text-slate-200">{state.indicators.investorSentiment}/100</span>
            </p>
            <h1 className="text-2xl font-semibold text-slate-50 tracking-tight">
              Indian Stock & Asset Market ({state.assets.length})
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onToggleMarketMode}
              className={`px-3 py-2 min-h-[36px] rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isRefMode
                  ? 'border-amber-500/60 bg-amber-500/10 text-amber-300'
                  : 'border-slate-700 bg-[#0F1520] hover:bg-slate-800 text-slate-200'
              }`}
            >
              Mode: {isRefMode ? 'Reference Snapshot' : 'Simulated Live'}
            </button>

            <button
              onClick={onSimulateDay}
              disabled={isRefMode}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-xs font-semibold text-white transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
            >
              <StepForward className="w-3.5 h-3.5" />
              Simulate 1 Day
            </button>

            <button
              onClick={onToggleMarketSession}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] rounded-lg border border-slate-700 bg-[#0F1520] hover:bg-slate-800 text-xs font-medium text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Clock className="w-3.5 h-3.5 text-sky-400" />
              NSE: {state.marketSessionOpen ? 'Open' : 'Closed'}
            </button>

            <button
              onClick={() => setShowAssumptions((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] rounded-lg border border-slate-800 bg-[#0F1520] hover:bg-slate-800 text-xs text-slate-300 cursor-pointer whitespace-nowrap"
            >
              <Info className="w-3.5 h-3.5" />
              Model Notes
            </button>
          </div>
        </div>

        {/* Market Sub-Tab Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0F1520] border border-slate-800">
            {(
              [
                { id: 'stocks', label: `Stocks & Assets (${state.assets.length})` },
                { id: 'sip', label: `Mutual Funds & SIPs (${(state.sipMandates || []).filter((m) => m.active).length})` },
                { id: 'ipo', label: `IPO Watch (${(state.activeIPOs || []).length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setMarketTab(t.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  marketTab === t.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={() => setChartStyle((s) => (s === 'candle' ? 'line' : 'candle'))}
              className="px-2.5 py-1.5 rounded-md border border-slate-700 bg-[#0F1520] hover:border-sky-500/50 text-[11px] font-medium text-slate-300 cursor-pointer whitespace-nowrap"
            >
              Mini Chart: {chartStyle === 'candle' ? 'Candlesticks' : 'Sparkline'}
            </button>
            <span className="text-xs text-slate-400 font-mono-num">
              Cash: <strong className="text-emerald-400">{formatINR(Math.round(state.cash))}</strong>
            </span>
          </div>
        </div>

        {/* Phase 5: Limited-Time Market Windows (Dip Alerts, Earnings, IPOs) */}
        {(state.marketWindows ?? []).length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2">
            {(state.marketWindows ?? []).slice(0, 3).map((win) => (
              <button
                key={win.id}
                type="button"
                onClick={() => {
                  if (win.kind === 'ipo') setMarketTab('ipo');
                  else if (win.assetId) setDrawerAssetId(win.assetId);
                }}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer animate-card-in ${
                  win.kind === 'dip_alert'
                    ? 'bg-rose-500/10 border-rose-400/35 hover:border-rose-300'
                    : win.kind === 'ipo'
                    ? 'bg-violet-500/10 border-violet-400/35 hover:border-violet-300'
                    : 'bg-sky-500/10 border-sky-400/35 hover:border-sky-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-white truncate">{win.title}</span>
                  <span className="font-mono-num text-amber-300 shrink-0">
                    Closes M{win.expiresMonth}
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 mt-1 leading-snug line-clamp-2">{win.detail}</p>
              </button>
            ))}
          </div>
        )}

        {/* Search & Filters (Stocks Tab Only) */}
        {marketTab === 'stocks' && (
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search symbol, company, sector..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#0F1520] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0F1520] border border-slate-800">
            {(['all', 'equity', 'gold', 'crypto'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => {
                  setFilter(cat);
                  setSectorFilter('All');
                }}
                className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer ${
                  filter === cat ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value as 'All' | IndexTier)}
            aria-label="Filter by index tier"
            className="px-2.5 py-1.5 rounded-lg bg-[#0F1520] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            {TIERS.map((tier) => (
              <option key={tier} value={tier}>
                Tier: {tier}
              </option>
            ))}
          </select>

          <select
            value={sectorFilter}
            onChange={(e) => setSectorFilter(e.target.value as 'All' | MarketSector)}
            aria-label="Filter by sector"
            className="px-2.5 py-1.5 rounded-lg bg-[#0F1520] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            {SECTORS.map((sec) => (
              <option key={sec} value={sec}>
                Sector: {sec}
              </option>
            ))}
          </select>

          <span className="text-xs text-slate-400 ml-auto font-mono-num">
            Cash: <strong className="text-emerald-400">{formatINR(Math.round(state.cash))}</strong> · Div:{' '}
            <strong className="text-sky-400">{formatINR(Math.round(state.totalDividendsEarned))}</strong>
          </span>
        </div>
        )}

        {showAssumptions && (
          <div className="bg-[#0B1019] border border-slate-800 rounded-xl p-4 space-y-1.5 text-xs text-slate-400">
            <p className="text-slate-200 font-semibold">Simulated Market Model Assumptions</p>
            <ul className="list-disc pl-4 space-y-1 leading-relaxed">
              {MARKET_MODEL_ASSUMPTIONS.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
              <li>
                Daily prices move only when you click <strong>Simulate 1 Day</strong> or advance months — no arbitrary jitter ticks.
              </li>
              <li>
                Circuit breakers lock equities that breach daily/monthly circuit limits (10–20%).
              </li>
            </ul>
          </div>
        )}
      </div>

      {/* Mutual Funds & SIP Sub-Tab */}
      {marketTab === 'sip' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {MUTUAL_FUND_TEMPLATES.map((tpl) => {
              const fh = state.fundHoldings?.[tpl.id];
              const currentNav = fh?.currentNav ?? tpl.baseNav;
              const units = fh?.units ?? 0;
              const currentValue = units * currentNav;
              const invested = fh?.totalInvested ?? 0;
              const pnl = currentValue - invested;
              const inputAmt = Number(sipAmounts[tpl.id] ?? String(Math.max(tpl.minSip, 2000))) || 0;
              const activeMandate = (state.sipMandates || []).find((m) => m.fundId === tpl.id && m.active);
              return (
                <div
                  key={tpl.id}
                  className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] text-slate-400">
                          {tpl.category} · {tpl.benchmark} · Risk: {tpl.riskLabel}
                        </p>
                        <h3 className="text-base font-semibold text-slate-100">{tpl.name}</h3>
                      </div>
                      <div className="text-right font-mono-num shrink-0">
                        <p className="text-sm font-semibold text-slate-100">₹{currentNav.toFixed(2)}</p>
                        <p
                          className={`text-[11px] ${
                            (fh?.lastMonthReturnPct ?? 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {(fh?.lastMonthReturnPct ?? 0) >= 0 ? '+' : ''}
                          {(fh?.lastMonthReturnPct ?? 0).toFixed(2)}% 1M
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">{tpl.description}</p>
                    <p className="text-[11px] font-mono-num text-slate-500">
                      Expense Ratio: {tpl.expenseRatioAnnualPct}% p.a. · Min SIP: {formatINR(tpl.minSip)} · {tpl.exitLoadNote}
                    </p>
                    {units > 0.0001 && (
                      <div className="rounded-lg bg-[#0B1019] border border-slate-800 p-3 flex items-center justify-between text-xs font-mono-num">
                        <div>
                          <p className="font-sans text-slate-400">Held ({units.toFixed(2)} units)</p>
                          <p className="text-slate-100 font-semibold">{formatINR(Math.round(currentValue))}</p>
                        </div>
                        <div className="text-right">
                          <p className={pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                            {formatINR(Math.round(pnl), true)}
                          </p>
                          <button
                            onClick={() => onRedeemFund(tpl.id)}
                            className="text-[11px] font-sans text-sky-400 hover:underline cursor-pointer mt-0.5"
                          >
                            Redeem All
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t border-slate-800/80">
                    <input
                      type="number"
                      min={tpl.minSip}
                      step={500}
                      value={sipAmounts[tpl.id] ?? String(Math.max(tpl.minSip, 2000))}
                      onChange={(e) =>
                        setSipAmounts((prev) => ({ ...prev, [tpl.id]: e.target.value }))
                      }
                      className="w-28 px-2.5 py-2 rounded-lg bg-[#0B1019] border border-slate-700 text-xs font-mono-num text-slate-100"
                    />
                    <button
                      disabled={inputAmt < tpl.minSip}
                      onClick={() => onStartSip(tpl.id, inputAmt)}
                      className="flex-1 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                    >
                      {activeMandate ? 'Add SIP Mandate' : 'Start Monthly SIP'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {(state.sipMandates || []).length > 0 && (
            <section className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 space-y-3">
              <h2 className="text-base font-semibold text-slate-100 border-b border-slate-800/80 pb-2.5">
                Active & Paused SIP Mandates
              </h2>
              <div className="divide-y divide-slate-800/70 text-xs">
                {(state.sipMandates || []).map((m) => {
                  const tpl = MUTUAL_FUND_TEMPLATES.find((t) => t.id === m.fundId);
                  return (
                    <div key={m.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold text-slate-100">{tpl?.name ?? m.fundId}</p>
                        <p className="font-mono-num text-slate-400">
                          {formatINR(m.monthlyAmount)}/mo · Paid: {m.installmentsPaid} ({formatINR(m.totalDebited)})
                          {m.missedInstallments > 0 ? ` · Missed: ${m.missedInstallments}` : ''}
                        </p>
                      </div>
                      <button
                        onClick={() => onToggleSip(m.id)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                          m.active
                            ? 'border-amber-500/40 text-amber-300 hover:bg-amber-500/10'
                            : 'border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10'
                        }`}
                      >
                        {m.active ? 'Pause SIP' : 'Resume SIP'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Dynamic IPO Watch Sub-Tab */}
      {marketTab === 'ipo' && (
        <div className="space-y-5">
          {(state.activeIPOs || []).length === 0 ? (
            <div className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-8 text-center space-y-2">
              <p className="text-sm font-medium text-slate-200">No open IPOs this month</p>
              <p className="text-xs text-slate-400">
                Advance months to see new simulated Indian primary-market offerings open with financials and risk disclosures.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {(state.activeIPOs || []).map((ipo) => {
                const lots = ipoLots[ipo.id] ?? 1;
                const reqCash = ipo.minInvestment * lots;
                const canApply = ipo.status === 'open' && state.cash >= reqCash;
                return (
                  <div
                    key={ipo.id}
                    className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] text-slate-400">
                          {ipo.sector} · Simulated IPO · Lists M{ipo.listingMonth}
                        </p>
                        <h3 className="text-lg font-semibold text-slate-50">{ipo.companyName}</h3>
                      </div>
                      <span className="font-mono-num text-xs font-semibold text-sky-400 shrink-0">
                        {formatINR(ipo.issuePrice)}/sh
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">{ipo.summary}</p>
                    <div className="grid grid-cols-3 gap-2.5 text-xs font-mono-num bg-[#0B1019] border border-slate-800 rounded-lg p-3">
                      <div>
                        <p className="font-sans text-slate-400">Revenue / Profit</p>
                        <p className={ipo.profitCr >= 0 ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                          ₹{ipo.revenueCr}Cr / {ipo.profitCr >= 0 ? '+' : ''}₹{ipo.profitCr}Cr
                        </p>
                      </div>
                      <div>
                        <p className="font-sans text-slate-400">Debt / P/E</p>
                        <p className="text-slate-200">
                          ₹{ipo.debtCr}Cr · {ipo.peEstimate > 0 ? `${ipo.peEstimate}x` : 'Loss'}
                        </p>
                      </div>
                      <div>
                        <p className="font-sans text-slate-400">Sim. GMP / Sub</p>
                        <p className={ipo.gmpEstimatePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                          {ipo.gmpEstimatePct >= 0 ? '+' : ''}{ipo.gmpEstimatePct}% · {ipo.subscriptionMultiple}x
                        </p>
                        <p className="text-[10px] text-cyan-300/90 mt-0.5">
                          {Math.round((ipo.allotmentProbability ?? 0.65) * 100)}% allotment · {ipo.isFeaturedNova ? 'Featured window' : `Closes M${ipo.windowClosesMonth ?? ipo.listingMonth}`}
                        </p>
                      </div>
                    </div>
                    <div className="text-[11px] text-amber-300/90 space-y-0.5">
                      {ipo.riskFactors.map((rf, i) => (
                        <p key={i}>• Risk: {rf}</p>
                      ))}
                    </div>
                    {ipo.status === 'subscribed' ? (
                      <p className="text-xs font-medium text-emerald-400">
                        Subscribed ({ipo.subscribedLots} lot(s) · {formatINR(ipo.investedAmount ?? 0)} blocked). Settles at Month {ipo.listingMonth} close.
                      </p>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/80">
                        <select
                          value={lots}
                          onChange={(e) =>
                            setIpoLots((prev) => ({ ...prev, [ipo.id]: Number(e.target.value) }))
                          }
                          className="px-2.5 py-2 rounded-lg bg-[#0B1019] border border-slate-700 text-xs font-mono-num text-slate-100"
                        >
                          {[1, 2, 3].map((n) => (
                            <option key={n} value={n}>
                              {n} lot ({formatINR(ipo.minInvestment * n)})
                            </option>
                          ))}
                        </select>
                        <button
                          disabled={!canApply}
                          onClick={() => onSubscribeIPO(ipo.id, lots)}
                          className="flex-1 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                        >
                          Subscribe ({formatINR(reqCash)})
                        </button>
                        <button
                          onClick={() => onPassIPO(ipo.id)}
                          className="py-2 px-3 rounded-lg border border-slate-700 text-slate-300 hover:text-white text-xs cursor-pointer"
                        >
                          Pass
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {(state.ipoHistory || []).length > 0 && (
            <section className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 space-y-3">
              <h2 className="text-base font-semibold text-slate-100 border-b border-slate-800/80 pb-2.5">
                IPO Listing History
              </h2>
              <div className="divide-y divide-slate-800/70 text-xs">
                {(state.ipoHistory || []).map((rec) => (
                  <div key={rec.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-100">
                        {rec.companyName} (M{rec.listedMonth})
                      </p>
                      <p className="text-slate-400">{rec.outcomeNote}</p>
                    </div>
                    <div className="text-right font-mono-num">
                      <p className={rec.profitLoss >= 0 ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                        {formatINR(rec.profitLoss, true)} ({rec.gainPct >= 0 ? '+' : ''}{rec.gainPct}%)
                      </p>
                      <p className="text-slate-500">
                        {formatINR(rec.issuePrice)} → {formatINR(rec.listingPrice)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Main 71-Instrument Screener Table */}
      {marketTab === 'stocks' && (
      <>
      <section className="bg-[#0F1520] border border-slate-800/90 rounded-xl overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
          <span>
            Showing {filteredAssets.length} of {state.assets.length} instruments — click any row for fundamentals & order ticket
          </span>
          <span className="hidden sm:inline">Tax: STCG/LTCG/VDA applied on sells</span>
        </div>

        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-[#0B1019] z-10 border-b border-slate-800 text-[11px] text-slate-400 uppercase tracking-wide">
              <tr>
                <th className="py-2.5 px-4 font-medium cursor-pointer hover:text-slate-100" onClick={() => toggleSort('symbol')}>
                  Instrument {sortBy === 'symbol' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                </th>
                <th className="py-2.5 px-3 font-medium hidden md:table-cell">Tier / Sector</th>
                <th className="py-2.5 px-3 font-medium text-right hidden lg:table-cell cursor-pointer hover:text-slate-100" onClick={() => toggleSort('marketCap')}>
                  Mkt Cap (Cr) {sortBy === 'marketCap' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                </th>
                <th className="py-2.5 px-3 font-medium text-right hidden xl:table-cell cursor-pointer hover:text-slate-100" onClick={() => toggleSort('pe')}>
                  P/E {sortBy === 'pe' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                </th>
                <th className="py-2.5 px-3 font-medium text-right hidden xl:table-cell cursor-pointer hover:text-slate-100" onClick={() => toggleSort('dividend')}>
                  Div % {sortBy === 'dividend' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                </th>
                <th className="py-2.5 px-3 font-medium text-center hidden sm:table-cell">Trend</th>
                <th className="py-2.5 px-3 font-medium text-right cursor-pointer hover:text-slate-100" onClick={() => toggleSort('price')}>
                  Price {sortBy === 'price' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                </th>
                <th className="py-2.5 px-4 font-medium text-right cursor-pointer hover:text-slate-100" onClick={() => toggleSort('change')}>
                  vs Base {sortBy === 'change' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-xs">
              {filteredAssets.map((asset) => {
                const displayPrice = getDisplayPrice(asset);
                const changePct =
                  asset.basePrice > 0 ? ((displayPrice - asset.basePrice) / asset.basePrice) * 100 : 0;
                const isHeld = (state.holdings[asset.id]?.units ?? 0) > 0.000001;

                return (
                  <tr
                    key={asset.id}
                    onClick={() => {
                      setDrawerAssetId(asset.id);
                      setTradeSide('buy');
                    }}
                    className="hover:bg-slate-800/45 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-slate-100 whitespace-nowrap">
                          {asset.symbol}
                        </span>
                        {isHeld && <span className="text-[11px] text-sky-400">· Held</span>}
                        {asset.isSuspended && (
                          <span className="text-[11px] text-rose-400 font-semibold">· Suspended</span>
                        )}
                        {!asset.isSuspended && asset.activeEventTag && (
                          <span
                            className={`text-[11px] font-medium ${
                              asset.activeEventTag === 'Expansion' || asset.activeEventTag === 'Recovery'
                                ? 'text-emerald-400'
                                : 'text-amber-400'
                            }`}
                          >
                            · {asset.activeEventTag}
                          </span>
                        )}
                        {asset.isCircuitLocked && (
                          <span className="text-[11px] text-amber-400 font-medium">
                            · {asset.isCircuitLocked === 'upper' ? 'UC' : 'LC'}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 truncate max-w-[230px]">
                        {asset.name}
                        {asset.healthRating && asset.healthRating !== 'Healthy' && (
                          <span
                            className={
                              asset.healthRating === 'Distressed' || asset.healthRating === 'Suspended'
                                ? ' text-rose-400'
                                : asset.healthRating === 'Strong'
                                ? ' text-emerald-400/90'
                                : ' text-amber-400'
                            }
                          >
                            {' '}· {asset.healthRating}
                          </span>
                        )}
                        {asset.personality === 'new_age_loss' && (
                          <span className="text-amber-300"> · New-Age Loss</span>
                        )}
                        {asset.personality === 'penny_debt' && (
                          <span className="text-rose-400 font-semibold"> · Junk Debt</span>
                        )}
                        {asset.personality === 'fintech_reg' && (
                          <span className="text-orange-300"> · Reg-Risk</span>
                        )}
                        {asset.personality === 'psu_bank' && (
                          <span className="text-sky-300"> · PSU Bank</span>
                        )}
                      </p>
                    </td>
                    <td className="py-3 px-3 hidden md:table-cell text-slate-400 whitespace-nowrap">
                      <span className="text-slate-300">{asset.indexTier}</span> · {asset.sector}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-slate-300 hidden lg:table-cell">
                      {asset.marketCapCr > 0
                        ? `₹${(asset.marketCapCr / 1000).toFixed(asset.marketCapCr >= 100000 ? 0 : 1)}K`
                        : '—'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-slate-300 hidden xl:table-cell">
                      {asset.peRatio > 0 ? asset.peRatio.toFixed(1) : '—'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-emerald-400/90 hidden xl:table-cell">
                      {asset.dividendYieldAnnual > 0
                        ? `${(asset.dividendYieldAnnual * 100).toFixed(1)}%`
                        : '—'}
                    </td>
                    <td className="py-3 px-3 hidden sm:table-cell">
                      <div className="flex justify-center">
                        {chartStyle === 'candle' ? (
                          <CandlestickMiniChart data={asset.history} width={78} height={24} />
                        ) : (
                          <Sparkline
                            data={asset.history}
                            width={74}
                            height={22}
                            positive={changePct >= 0}
                          />
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num font-semibold text-slate-100 whitespace-nowrap">
                      {formatINR(displayPrice, false, displayPrice < 1000 ? 1 : 0)}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono-num font-medium whitespace-nowrap ${
                        changePct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      <span className="inline-flex items-center gap-0.5">
                        {changePct >= 0 ? (
                          <ArrowUpRight className="w-3 h-3" />
                        ) : (
                          <ArrowDownRight className="w-3 h-3" />
                        )}
                        {formatPercent(changePct)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Portfolio Holdings Table */}
      <section className="bg-[#0F1520] border border-slate-800/90 rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-100">Simulated Portfolio Holdings</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Includes unrealized drawdowns and statutory taxes on liquidation.
            </p>
          </div>
          {activeHoldings.length > 0 && (
            <div className="text-xs font-mono-num sm:text-right">
              <p className="text-slate-200 font-semibold">
                Value: {formatINR(Math.round(totalInvestments))}
              </p>
              <p className={totalPnL >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                Unrealized P&L: {formatINR(Math.round(totalPnL), true)} ({formatPercent(totalPnLPct)})
              </p>
            </div>
          )}
        </div>

        {activeHoldings.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <TrendingUp className="w-7 h-7 text-slate-600 mx-auto" />
            <p className="text-sm font-medium text-slate-300">No active holdings</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Select any stock, index ETF, gold, or crypto asset above to inspect fundamentals and simulate a trade.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800/80 text-xs text-slate-400">
                  <th className="py-3 px-5 font-medium">Instrument</th>
                  <th className="py-3 px-4 font-medium text-right">Units</th>
                  <th className="py-3 px-4 font-medium text-right">Avg Cost</th>
                  <th className="py-3 px-4 font-medium text-right">Sim. Price</th>
                  <th className="py-3 px-4 font-medium text-right">Current Value</th>
                  <th className="py-3 px-5 font-medium text-right">Unrealized P&L</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-sm">
                {activeHoldings.map(({ asset, holding: h, value, pnl, pnlPct }) => (
                  <tr
                    key={asset.id}
                    onClick={() => setDrawerAssetId(asset.id)}
                    className="hover:bg-slate-900/60 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-5">
                      <p className="font-semibold text-slate-100">{asset.symbol}</p>
                      <p className="text-xs text-slate-400">{asset.sector}</p>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-slate-300">
                      {h.units.toFixed(4)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-slate-300">
                      {formatINR(h.avgPrice, false, 1)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-slate-100">
                      {formatINR(asset.price, false, 1)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-medium text-slate-100">
                      {formatINR(Math.round(value))}
                    </td>
                    <td
                      className={`py-3 px-5 text-right font-mono-num font-medium ${
                        pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      <div>{formatINR(Math.round(pnl), true)}</div>
                      <div className="text-xs">{formatPercent(pnlPct)}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      </>
      )}

      {/* Company Profile & Order Ticket Modal/Drawer */}
      {selectedAsset && (() => {
        const holding = state.holdings[selectedAsset.id];
        const heldUnits = holding?.units ?? 0;
        const heldValue = heldUnits * selectedAsset.price;
        const holdingMonths = holding?.lastBuyMonth ? Math.max(0, state.month - holding.lastBuyMonth) : 0;
        const numericAmount = Number(amountInput) || 0;
        const brokerageRate = state.ownedUpgrades.includes('pro_trader')
          ? TRADING_COSTS.proBrokerageRate
          : TRADING_COSTS.standardBrokerageRate;

        const buyBreakdown = calculateBuyCharges(selectedAsset, numericAmount, brokerageRate);
        const clampedSellAmt = Math.min(numericAmount, heldValue);
        const fractionSold = heldValue > 0 ? Math.min(1, clampedSellAmt / heldValue) : 0;
        const costBasisSold = (holding?.totalInvested ?? 0) * fractionSold;
        const sellBreakdown = calculateSellCharges(
          selectedAsset,
          clampedSellAmt,
          costBasisSold,
          holdingMonths,
          brokerageRate
        );
        const estUnits = selectedAsset.price > 0 ? numericAmount / selectedAsset.price : 0;
        const marketBlocked = !state.marketSessionOpen && selectedAsset.category === 'equity';
        const circuitBlocked = Boolean(selectedAsset.isCircuitLocked) && selectedAsset.category === 'equity';
        const suspendedBlocked = Boolean(selectedAsset.isSuspended) && tradeSide === 'buy';
        const refBlocked = isRefMode;
        const canExecute =
          !marketBlocked &&
          !refBlocked &&
          !circuitBlocked &&
          !suspendedBlocked &&
          (tradeSide === 'buy'
            ? numericAmount >= 500 && Math.abs(buyBreakdown.netCashImpact) <= state.cash
            : numericAmount >= 100 && numericAmount <= heldValue + 0.01);
        const assetChangePct =
          selectedAsset.basePrice > 0
            ? ((selectedAsset.price - selectedAsset.basePrice) / selectedAsset.basePrice) * 100
            : 0;

        return (
          <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
            <div className="bg-[#0F1520] border-l border-slate-800 w-full max-w-xl h-full overflow-y-auto p-5 sm:p-6 space-y-5">
              <div className="flex items-start justify-between gap-4 border-b border-slate-800/80 pb-4">
                <div className="space-y-1 min-w-0">
                  <p className="text-xs text-slate-400">
                    {selectedAsset.exchange} · {selectedAsset.indexTier} · {selectedAsset.sector} · Risk: {selectedAsset.riskLabel}
                  </p>
                  <h2 className="text-xl font-semibold text-slate-50 truncate">
                    {selectedAsset.name} ({selectedAsset.symbol})
                  </h2>
                  <div className="flex items-baseline gap-3">
                    <span className="text-2xl font-mono-num font-semibold text-slate-100">
                      {formatINR(isRefMode ? selectedAsset.basePrice : selectedAsset.price, false, 2)}
                    </span>
                    <span
                      className={`text-xs font-mono-num font-medium ${
                        assetChangePct >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {formatPercent(assetChangePct)} vs base
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setDrawerAssetId(null)}
                  className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
                  aria-label="Close company profile"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <AreaChart
                labels={selectedAsset.history.map((_, i) =>
                  i === selectedAsset.history.length - 1 ? 'Now' : `-${selectedAsset.history.length - 1 - i}`
                )}
                values={selectedAsset.history}
                height={148}
                positive={assetChangePct >= 0}
                formatValue={(v) => formatINR(Math.round(v))}
              />

              {/* Fundamentals Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono-num bg-[#0B1019] border border-slate-800 rounded-xl p-4">
                <div>
                  <p className="text-slate-400 font-sans">Mkt Cap</p>
                  <p className="text-slate-100 font-semibold mt-0.5">
                    {selectedAsset.marketCapCr > 0
                      ? `₹${(selectedAsset.marketCapCr / 1000).toFixed(0)}K Cr`
                      : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 font-sans">Revenue (FY)</p>
                  <p className="text-slate-100 font-semibold mt-0.5">
                    {selectedAsset.revenueCr > 0
                      ? `₹${(selectedAsset.revenueCr / 1000).toFixed(1)}K Cr`
                      : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 font-sans">Profit (FY)</p>
                  <p className="text-emerald-400 font-semibold mt-0.5">
                    {selectedAsset.profitCr > 0
                      ? `₹${(selectedAsset.profitCr / 1000).toFixed(1)}K Cr`
                      : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 font-sans">Total Debt</p>
                  <p className="text-amber-400 font-semibold mt-0.5">
                    {selectedAsset.debtCr > 0
                      ? `₹${(selectedAsset.debtCr / 1000).toFixed(1)}K Cr`
                      : '₹0'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 font-sans">Debt / Equity</p>
                  <p className="text-slate-200 font-semibold mt-0.5">
                    {selectedAsset.debtToEquity > 0 ? selectedAsset.debtToEquity.toFixed(2) : '0.00'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 font-sans">P/E Ratio</p>
                  <p className="text-slate-200 font-semibold mt-0.5">
                    {selectedAsset.peRatio > 0 ? selectedAsset.peRatio.toFixed(1) : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 font-sans">Div Yield</p>
                  <p className="text-emerald-400 font-semibold mt-0.5">
                    {(selectedAsset.dividendYieldAnnual * 100).toFixed(2)}%
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 font-sans">Beta / Circuit</p>
                  <p className="text-slate-200 font-semibold mt-0.5">
                    {selectedAsset.beta.toFixed(2)} / ±{selectedAsset.circuitLimitPct}%
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                {selectedAsset.description} <span className="text-slate-300">{selectedAsset.indiaNote}</span>
              </p>

              {(selectedAsset.companyNews || selectedAsset.corporateActionNote) && (
                <div className="bg-[#0B1019] border border-slate-800 rounded-lg p-3.5 space-y-1.5 text-xs">
                  {selectedAsset.companyNews && (
                    <p className="text-slate-300">
                      <strong className="text-sky-400">Company News:</strong> {selectedAsset.companyNews}
                    </p>
                  )}
                  {selectedAsset.corporateActionNote && (
                    <p className="text-slate-300">
                      <strong className="text-emerald-400">Corporate Action:</strong> {selectedAsset.corporateActionNote}
                    </p>
                  )}
                </div>
              )}

              {selectedAsset.lastEarnings && (
                <div className="bg-[#0B1019] border border-slate-800 rounded-lg p-3.5 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-200">
                      Simulated {selectedAsset.lastEarnings.quarterLabel} Earnings
                    </span>
                    <span
                      className={
                        selectedAsset.lastEarnings.verdict === 'Beat'
                          ? 'text-emerald-400 font-semibold'
                          : selectedAsset.lastEarnings.verdict === 'Miss'
                          ? 'text-rose-400 font-semibold'
                          : 'text-slate-400'
                      }
                    >
                      {selectedAsset.lastEarnings.verdict}
                    </span>
                  </div>
                  <p className="text-slate-400 leading-snug">{selectedAsset.lastEarnings.summary}</p>
                </div>
              )}

              {selectedAsset.category === 'crypto' && (
                <div className="flex items-start gap-2 text-xs text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                  <span>
                    Extreme volatility risk. Simulated crypto sells automatically apply 30% flat VDA tax on gains + 1% TDS on proceeds.
                  </span>
                </div>
              )}

              {refBlocked && (
                <div className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
                  You are viewing the static Reference Snapshot ({REFERENCE_SNAPSHOT_DATE}). Switch back to Simulated Live mode to place orders.
                </div>
              )}

              {circuitBlocked && (
                <div className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
                  Trading paused: {selectedAsset.symbol} hit its {selectedAsset.isCircuitLocked} circuit limit (±{selectedAsset.circuitLimitPct}%) for this session.
                </div>
              )}

              {/* Order Ticket */}
              <div className="pt-3 border-t border-slate-800/80 space-y-4">
                <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#0B1019] border border-slate-800">
                  <button
                    onClick={() => setTradeSide('buy')}
                    className={`py-2 min-h-[38px] rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      tradeSide === 'buy'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Buy {selectedAsset.symbol}
                  </button>
                  <button
                    onClick={() => setTradeSide('sell')}
                    className={`py-2 min-h-[38px] rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                      tradeSide === 'sell'
                        ? 'bg-rose-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Sell {selectedAsset.symbol}
                  </button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <label htmlFor="drawer-trade-rupees">Order Amount (₹)</label>
                    <span className="font-mono-num">
                      {tradeSide === 'buy'
                        ? `Cash: ${formatINR(Math.round(state.cash))}`
                        : `Held: ${formatINR(Math.round(heldValue))}`}
                    </span>
                  </div>
                  <input
                    id="drawer-trade-rupees"
                    type="number"
                    min="500"
                    step="500"
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B1019] border border-slate-700 focus:border-blue-500 focus:outline-none text-slate-100 font-mono-num text-base"
                  />
                  <div className="grid grid-cols-4 gap-2">
                    {[5000, 10000, 25000].map((preset) => (
                      <button
                        key={preset}
                        onClick={() => setAmountInput(String(preset))}
                        className="py-1.5 rounded-md border border-slate-800 bg-[#0B1019] hover:border-slate-600 text-xs font-mono-num text-slate-300 cursor-pointer"
                      >
                        ₹{preset / 1000}K
                      </button>
                    ))}
                    <button
                      onClick={() =>
                        setAmountInput(
                          String(
                            Math.floor(
                              tradeSide === 'buy'
                                ? Math.max(0, state.cash * 0.994)
                                : heldValue
                            )
                          )
                        )
                      }
                      className="py-1.5 rounded-md border border-slate-800 bg-[#0B1019] hover:border-slate-600 text-xs font-medium text-sky-400 cursor-pointer"
                    >
                      Max
                    </button>
                  </div>
                </div>

                <div className="space-y-1 text-xs text-slate-400 font-mono-num bg-[#0B1019] border border-slate-800/80 rounded-lg p-3">
                  <div className="flex justify-between">
                    <span>Est. units</span>
                    <span className="text-slate-200">{estUnits.toFixed(4)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Brokerage ({(brokerageRate * 100).toFixed(2)}%) + GST</span>
                    <span className="text-slate-300">
                      {formatINR(
                        tradeSide === 'buy'
                          ? buyBreakdown.brokerage + buyBreakdown.gstOnBrokerage
                          : sellBreakdown.brokerage + sellBreakdown.gstOnBrokerage
                      )}
                    </span>
                  </div>
                  {selectedAsset.category === 'equity' && (
                    <div className="flex justify-between">
                      <span>STT (0.10% delivery)</span>
                      <span className="text-slate-300">
                        {formatINR(tradeSide === 'buy' ? buyBreakdown.stt : sellBreakdown.stt)}
                      </span>
                    </div>
                  )}
                  {tradeSide === 'sell' && (
                    <>
                      {sellBreakdown.tds > 0 && (
                        <div className="flex justify-between">
                          <span>Crypto TDS (1%)</span>
                          <span className="text-amber-400">{formatINR(sellBreakdown.tds)}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>Est. Capital Gains Tax</span>
                        <span className="text-rose-400">
                          {formatINR(sellBreakdown.estimatedCapGainsTax)}
                        </span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between pt-1.5 border-t border-slate-800 text-slate-100 font-semibold">
                    <span>{tradeSide === 'buy' ? 'Total Debit' : 'Net Proceeds'}</span>
                    <span>
                      {formatINR(
                        Math.abs(
                          tradeSide === 'buy' ? buyBreakdown.netCashImpact : sellBreakdown.netCashImpact
                        )
                      )}
                    </span>
                  </div>
                </div>

                <button
                  disabled={!canExecute}
                  onClick={() => {
                    if (!canExecute) return;
                    if (tradeSide === 'buy') onBuyAsset(selectedAsset.id, numericAmount);
                    else onSellAsset(selectedAsset.id, clampedSellAmt);
                  }}
                  className={`w-full min-h-[44px] rounded-lg font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500 ${
                    tradeSide === 'buy'
                      ? 'bg-blue-600 hover:bg-blue-500 text-white'
                      : 'bg-rose-600 hover:bg-rose-500 text-white'
                  }`}
                >
                  {refBlocked
                    ? 'Switch to Simulated Mode'
                    : circuitBlocked
                    ? 'Circuit Limit Locked'
                    : marketBlocked
                    ? 'Market Session Closed'
                    : tradeSide === 'buy'
                    ? `Simulate Buy ${selectedAsset.symbol}`
                    : `Simulate Sell ${selectedAsset.symbol}`}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
