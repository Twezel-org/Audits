import { useState } from 'react';
import { Calendar, Newspaper } from 'lucide-react';
import { ECONOMY_REGIMES } from '../data/economyData';
import {
  buildMacroPersonalImpact,
  getSectorMacroHeatmap,
  getUpcomingEconomicCalendar,
} from '../engine/worldIntel';
import { GameState, NewsCategory } from '../types/finance';
import { formatINRCompact, monthLabel } from '../utils/format';

interface NewsViewProps {
  state: GameState;
  onSelectSymbol?: (symbol: string) => void;
}

const CATEGORIES: ('All' | NewsCategory)[] = [
  'All',
  'Macro',
  'Earnings',
  'Equity',
  'Property',
  'Gold',
  'Personal',
];

export function NewsView({ state, onSelectSymbol }: NewsViewProps) {
  const [subTab, setSubTab] = useState<'wire' | 'calendar'>('wire');
  const [filter, setFilter] = useState<'All' | NewsCategory>('All');
  const regime = ECONOMY_REGIMES[state.economyRegime];
  const { indicators } = state;

  const filtered =
    filter === 'All'
      ? state.newsFeed
      : state.newsFeed.filter((item) => item.category === filter);

  const calendarEvents = getUpcomingEconomicCalendar(state);
  const sectorRows = getSectorMacroHeatmap(state);
  const macroImpactNote = buildMacroPersonalImpact(state, state.economyRegime);

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b terminal-divider pb-4">
        <div className="space-y-1">
          <p className="text-xs text-slate-400">
            Simulated Financial Intelligence · {monthLabel(state.month)} · Causal Event Analysis
          </p>
          <h1 className="text-2xl font-semibold text-slate-50 tracking-tight">
            News Terminal & Macro Calendar
          </h1>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-md terminal-panel-subtle self-start sm:self-auto">
          <button
            onClick={() => setSubTab('wire')}
            className={`px-3.5 py-1.5 rounded-sm text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'wire' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Intelligence Wire
          </button>
          <button
            onClick={() => setSubTab('calendar')}
            className={`px-3.5 py-1.5 rounded-sm text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'calendar' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Calendar & Sectors
          </button>
        </div>
      </div>

      {/* Global Macro Ribbon */}
      <section className="terminal-panel rounded-lg p-5 space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4 text-xs font-mono-num">
          <div>
            <p className="text-slate-500 font-sans">Regime</p>
            <p className="text-slate-100 font-semibold font-sans mt-0.5 truncate">{regime.name}</p>
          </div>
          <div>
            <p className="text-slate-500 font-sans">Policy</p>
            <p className="text-sky-400 font-sans font-medium mt-0.5">{indicators.policyStance ?? 'Neutral'}</p>
          </div>
          <div>
            <p className="text-slate-500 font-sans">CPI / Repo</p>
            <p className="text-amber-400 font-semibold mt-0.5">
              {indicators.inflationRate.toFixed(1)}% / {indicators.rbiRepoRate.toFixed(2)}%
            </p>
          </div>
          <div>
            <p className="text-slate-500 font-sans">GDP / Global</p>
            <p className="text-slate-100 font-semibold mt-0.5">
              {indicators.gdpGrowthRate.toFixed(1)}% / {(indicators.globalGrowthPct ?? 3.1).toFixed(1)}%
            </p>
          </div>
          <div>
            <p className="text-slate-500 font-sans">USD / INR</p>
            <p className="text-slate-100 font-semibold mt-0.5">₹{(indicators.usdInrRate ?? 84.1).toFixed(2)}</p>
          </div>
          <div>
            <p className="text-slate-500 font-sans">Brent Crude</p>
            <p className="text-slate-100 font-semibold mt-0.5">${(indicators.brentCrudeUsd ?? 77).toFixed(1)}</p>
          </div>
          <div>
            <p className="text-slate-500 font-sans">Demand</p>
            <p className="text-slate-200 font-semibold mt-0.5">{indicators.consumerDemandIndex ?? 100}</p>
          </div>
          <div>
            <p className="text-slate-500 font-sans">Confidence</p>
            <p
              className={`font-semibold mt-0.5 ${
                (indicators.businessConfidenceIndex ?? indicators.investorSentiment) >= 95
                  ? 'text-emerald-400'
                  : (indicators.businessConfidenceIndex ?? indicators.investorSentiment) <= 75
                  ? 'text-rose-400'
                  : 'text-amber-400'
              }`}
            >
              {indicators.businessConfidenceIndex ?? indicators.investorSentiment}
            </p>
          </div>
        </div>
        <p className="text-xs text-slate-400 border-t terminal-divider pt-2.5 leading-relaxed">
          <span className="text-slate-200 font-medium">Portfolio & Household Read:</span> {macroImpactNote}
        </p>
      </section>

      {subTab === 'wire' && (
        <>
          <div className="flex items-center gap-1 overflow-x-auto pb-1">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={`px-3 py-1.5 rounded-sm text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  filter === cat
                    ? 'bg-blue-600/20 border-blue-500/40 text-blue-300'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="terminal-panel rounded-lg divide-y terminal-divider">
            {filtered.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <Newspaper className="w-7 h-7 text-slate-600 mx-auto" />
                <p className="text-sm text-slate-300">No stories in this category yet</p>
                <p className="text-xs text-slate-500">
                  Advance months to generate simulated macro shifts, earnings surprises, and corporate events.
                </p>
              </div>
            ) : (
              filtered.map((item) => {
                const sentColor =
                  item.sentiment === 'positive'
                    ? 'text-emerald-400'
                    : item.sentiment === 'negative'
                    ? 'text-rose-400'
                    : 'text-slate-400';
                return (
                  <article key={item.id} className="p-5 sm:p-6 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-slate-400">
                        <span className="font-medium text-slate-300">{item.sourceDesk}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">M{item.monthTag} ({monthLabel(item.monthTag)})</span>
                        {item.isBreaking && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-400 font-semibold">Market Moving</span>
                          </>
                        )}
                      </div>
                      <span className={`font-medium ${sentColor}`}>{item.impactLabel}</span>
                    </div>

                    <h2 className="text-base sm:text-lg font-semibold text-slate-100 leading-snug">
                      {item.headline}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-4xl">
                      {item.summary}
                    </p>

                    {/* 5-Part Causal Breakdown when available */}
                    {(item.whatHappened || item.whyItHappened || item.personalImpact) && (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2.5 border-t terminal-divider text-xs">
                        {item.whatHappened && (
                          <div>
                            <p className="text-[11px] text-slate-500 font-medium">What Happened</p>
                            <p className="text-slate-300 mt-0.5 leading-snug">{item.whatHappened}</p>
                          </div>
                        )}
                        {item.whyItHappened && (
                          <div>
                            <p className="text-[11px] text-slate-500 font-medium">Why It Happened</p>
                            <p className="text-slate-300 mt-0.5 leading-snug">{item.whyItHappened}</p>
                          </div>
                        )}
                        {item.personalImpact && (
                          <div>
                            <p className="text-[11px] text-sky-400 font-medium">Impact on You</p>
                            <p className="text-slate-300 mt-0.5 leading-snug">{item.personalImpact}</p>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs">
                      {item.affectedSectors && item.affectedSectors.length > 0 && (
                        <span className="text-slate-500">
                          Sectors: <span className="text-slate-300">{item.affectedSectors.join(' · ')}</span>
                        </span>
                      )}
                      {item.relatedSymbols && item.relatedSymbols.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-slate-500">Research:</span>
                          {item.relatedSymbols.map((sym) => (
                            <button
                              key={sym}
                              onClick={() => onSelectSymbol?.(sym)}
                              className="font-mono-num text-blue-400 hover:text-blue-300 hover:underline cursor-pointer"
                            >
                              {sym}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </>
      )}

      {subTab === 'calendar' && (
        <div className="space-y-6">
          {/* Rolling Economic Calendar */}
          <section className="terminal-panel rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b terminal-divider flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-blue-400" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-100">Upcoming 6-Month Economic Calendar</h2>
                  <p className="text-xs text-slate-500">
                    RBI MPC reviews, earnings seasons, fiscal windows, IPO listings, and personal milestones.
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono-num text-slate-500">{calendarEvents.length} events</span>
            </div>
            <div className="divide-y terminal-divider">
              {calendarEvents.map((ev) => (
                <div key={ev.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num text-slate-400">M{ev.month} ({ev.label})</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="text-slate-200 font-semibold">{ev.title}</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="text-slate-500">{ev.category}</span>
                    </div>
                    <p className="text-slate-400 leading-snug">{ev.description}</p>
                  </div>
                  <span
                    className={`font-medium shrink-0 ${
                      ev.impact === 'High' ? 'text-amber-400' : 'text-slate-400'
                    }`}
                  >
                    {ev.impact} Impact
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Live Sector Macro Performance Matrix */}
          <section className="terminal-panel rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b terminal-divider flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">Sector Sensitivity & Momentum Matrix</h2>
                <p className="text-xs text-slate-500">
                  Live monthly sector moves under {regime.name} paired with your portfolio exposure.
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b terminal-divider text-slate-400 bg-[#080C14]">
                  <tr>
                    <th className="py-2.5 px-5 font-medium">Sector</th>
                    <th className="py-2.5 px-3 font-medium">Macro Outlook</th>
                    <th className="py-2.5 px-3 font-medium text-right">Regime Drift</th>
                    <th className="py-2.5 px-3 font-medium text-right">Avg MoM Move</th>
                    <th className="py-2.5 px-3 font-medium text-right">Distressed</th>
                    <th className="py-2.5 px-5 font-medium text-right">Your Exposure</th>
                  </tr>
                </thead>
                <tbody className="divide-y terminal-divider font-mono-num">
                  {sectorRows.map((row) => (
                    <tr key={row.sector} className="hover:bg-slate-800/20">
                      <td className="py-2.5 px-5 font-sans font-medium text-slate-100">
                        {row.sector}{' '}
                        <span className="text-slate-500 font-mono-num text-[11px]">({row.assetCount})</span>
                      </td>
                      <td
                        className={`py-2.5 px-3 font-sans font-medium ${
                          row.outlook === 'Tailwind'
                            ? 'text-emerald-400'
                            : row.outlook === 'Headwind'
                            ? 'text-rose-400'
                            : 'text-slate-400'
                        }`}
                      >
                        {row.outlook}
                      </td>
                      <td className={`py-2.5 px-3 text-right ${row.regimeDriftPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {row.regimeDriftPct >= 0 ? '+' : ''}
                        {row.regimeDriftPct.toFixed(2)}%
                      </td>
                      <td className={`py-2.5 px-3 text-right ${row.avgMonthlyMovePct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {row.avgMonthlyMovePct >= 0 ? '+' : ''}
                        {row.avgMonthlyMovePct.toFixed(2)}%
                      </td>
                      <td className={`py-2.5 px-3 text-right ${row.distressedCount > 0 ? 'text-rose-400' : 'text-slate-500'}`}>
                        {row.distressedCount}
                      </td>
                      <td className="py-2.5 px-5 text-right text-slate-200">
                        {row.ownedValue > 0 ? formatINRCompact(row.ownedValue) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Economic Crisis & Regime History */}
          <section className="terminal-panel rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b terminal-divider flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">Economic Crisis & Regime History</h2>
                <p className="text-xs text-slate-500">Logged macro shifts across your financial timeline.</p>
              </div>
              <span className="text-xs font-mono-num text-slate-500">{state.economyHistory.length} regimes</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b terminal-divider text-slate-400 bg-[#080C14]">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Month</th>
                    <th className="py-2.5 px-3 font-medium">Regime</th>
                    <th className="py-2.5 px-3 font-medium text-right">Repo</th>
                    <th className="py-2.5 px-3 font-medium text-right">CPI</th>
                    <th className="py-2.5 px-3 font-medium text-right">GDP</th>
                    <th className="py-2.5 px-3 font-medium text-right">Unemp.</th>
                    <th className="py-2.5 px-4 font-medium">Economic Impact</th>
                  </tr>
                </thead>
                <tbody className="divide-y terminal-divider font-mono-num">
                  {state.economyHistory.map((h, i) => (
                    <tr key={`${h.month}-${i}`}>
                      <td className="py-2.5 px-4 text-slate-300">M{h.month}</td>
                      <td className="py-2.5 px-3 font-sans font-medium text-slate-100 whitespace-nowrap">{h.name}</td>
                      <td className="py-2.5 px-3 text-right text-slate-200">{h.rbiRepoRate.toFixed(2)}%</td>
                      <td className="py-2.5 px-3 text-right text-amber-400">{h.inflationRate.toFixed(1)}%</td>
                      <td className={`py-2.5 px-3 text-right ${h.gdpGrowthRate < 0 ? 'text-rose-400' : 'text-sky-400'}`}>
                        {h.gdpGrowthRate.toFixed(1)}%
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-300">{h.unemploymentRate.toFixed(1)}%</td>
                      <td className="py-2.5 px-4 font-sans text-slate-400 min-w-[220px]">{h.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
