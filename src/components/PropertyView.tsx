import { useState } from 'react';
import { Building2, Calculator, MapPin, X } from 'lucide-react';
import { getLoanRateForType } from '../data/economyData';
import { PROPERTY_LISTINGS } from '../data/seedData';
import { CityName, GameState, PropertyListing } from '../types/finance';
import { calculateEMI, formatINR, formatINRCompact } from '../utils/format';
import { CitySkylineArt, getCitySkylineTag } from './CitySkylineArt';

interface PropertyViewProps {
  state: GameState;
  onBuyProperty: (listing: PropertyListing, mode: 'cash' | 'loan', tenureYears: number) => void;
  onSellProperty: (instanceId: string) => void;
}

const CITIES: ('All' | CityName)[] = [
  'All',
  'Pune',
  'Mumbai',
  'Bengaluru',
  'Hyderabad',
  'Delhi NCR',
  'Jaipur',
  'Chennai',
  'Ahmedabad',
];

export function PropertyView({ state, onBuyProperty, onSellProperty }: PropertyViewProps) {
  const liveHomeLoanRate = getLoanRateForType('home', state);
  const [cityFilter, setCityFilter] = useState<'All' | CityName>('All');
  const [modalListing, setModalListing] = useState<PropertyListing | null>(null);
  const [buyMode, setBuyMode] = useState<'cash' | 'loan'>('loan');
  const [tenureYears, setTenureYears] = useState<number>(20);

  // Built-in EMI Calculator state
  const [calcLoan, setCalcLoan] = useState<number>(2500000);
  const [calcRate, setCalcRate] = useState<number>(liveHomeLoanRate);
  const [calcTenure, setCalcTenure] = useState<number>(20);

  const filteredListings =
    cityFilter === 'All'
      ? PROPERTY_LISTINGS
      : PROPERTY_LISTINGS.filter((p) => p.city === cityFilter);

  const calcEMI = calculateEMI(calcLoan, calcRate, calcTenure);
  const calcTotalPayment = calcEMI * calcTenure * 12;
  const calcTotalInterest = calcTotalPayment - calcLoan;
  const principalPct = calcTotalPayment > 0 ? Math.round((calcLoan / calcTotalPayment) * 100) : 50;

  function openPurchase(listing: PropertyListing) {
    setModalListing(listing);
    setBuyMode('loan');
    setTenureYears(20);
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
        <div className="space-y-1">
          <p className="text-xs text-slate-400">
            Virtual / Simulated Real Estate · Includes stamp duty (6–7%), society maintenance & vacancy risk · Rate:{' '}
            <span className="font-mono-num text-amber-400">{liveHomeLoanRate.toFixed(2)}%</span> · Cash:{' '}
            <span className="font-mono-num text-emerald-400 font-medium">
              {formatINR(Math.round(state.cash))}
            </span>
          </p>
          <h1 className="text-2xl font-semibold text-slate-50 tracking-tight">Real Estate & Mortgages</h1>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0F1520] border border-slate-800 overflow-x-auto max-w-full">
          {CITIES.map((city) => (
            <button
              key={city}
              onClick={() => setCityFilter(city)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                cityFilter === city
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {city}
            </button>
          ))}
        </div>
      </div>

      {/* Owned Properties */}
      {state.ownedProperties.length > 0 && (
        <section className="bg-[#0F1520] border border-slate-800/90 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-100">
              Owned Properties ({state.ownedProperties.length})
            </h2>
            <span className="text-xs text-slate-400">Maintenance, vacancy & floating EMIs apply monthly</span>
          </div>
          <div className="divide-y divide-slate-800/80">
            {state.ownedProperties.map((prop) => {
              const gain = prop.currentValue - prop.purchasePrice;
              const effectiveRent = prop.vacantMonthsRemaining > 0 ? 0 : prop.monthlyRent;
              const monthlyTax = Math.round((prop.annualPropertyTax ?? 0) / 12);
              const netFlow =
                effectiveRent -
                (prop.monthlyMaintenance ?? 0) -
                monthlyTax -
                (prop.loanRemaining > 0 ? prop.monthlyEMI : 0);
              const saleProceeds = Math.max(0, prop.currentValue - prop.loanRemaining);
              return (
                <div
                  key={prop.instanceId}
                  className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-16 h-12 rounded-lg overflow-hidden shrink-0 border border-slate-800">
                      <CitySkylineArt city={prop.city} height={96} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-100 truncate">{prop.title}</p>
                      <p className="text-xs text-slate-400">
                        {prop.neighborhood}, {prop.city}
                        {prop.propertyCategory === 'commercial' ? ' · Commercial' : ''} · Bought M{prop.boughtMonth}
                        {prop.vacantMonthsRemaining > 0 ? (
                          <span className="text-amber-400"> · Vacant ({prop.vacantMonthsRemaining}m)</span>
                        ) : null}
                        {(prop.delayedRentMonths ?? 0) > 0 ? (
                          <span className="text-rose-400"> · Rent Delayed ({prop.delayedRentMonths}m)</span>
                        ) : null}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono-num">
                        Upkeep paid: {formatINR(prop.totalMaintenancePaid ?? 0)} · Tax paid:{' '}
                        {formatINR(prop.totalPropertyTaxPaid ?? 0)} · Vacancy loss:{' '}
                        {formatINR(prop.totalVacancyLoss ?? 0)}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono-num">
                    <div>
                      <p className="text-slate-400 font-sans">Sim. Value</p>
                      <p className="text-slate-100 font-medium">{formatINRCompact(prop.currentValue)}</p>
                      <p className={gain >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                        {formatINRCompact(gain)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400 font-sans">Loan Left</p>
                      <p className="text-slate-100 font-medium">
                        {prop.loanRemaining > 0 ? formatINRCompact(prop.loanRemaining) : 'Paid off'}
                      </p>
                      <p className="text-slate-500">
                        {prop.loanRemaining > 0 ? `${prop.tenureMonthsLeft}m left` : 'Debt-free'}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400 font-sans">Net Monthly</p>
                      <p className="text-slate-300">
                        Rent {formatINR(effectiveRent)} · Upkeep -{formatINR(prop.monthlyMaintenance ?? 0)}
                      </p>
                      <p className={netFlow >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                        Net {formatINR(Math.round(netFlow), true)}
                      </p>
                    </div>
                    <div className="flex items-center sm:justify-end">
                      <button
                        onClick={() => onSellProperty(prop.instanceId)}
                        className="px-3 py-2 min-h-[38px] rounded-lg border border-slate-700 hover:border-rose-500/60 hover:text-rose-300 text-slate-200 font-sans text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                        title={`Estimated equity after loan payoff: ${formatINR(Math.round(saleProceeds))}`}
                      >
                        Sell Property
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Property Marketplace Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredListings.map((listing) => {
          const yieldPct = ((listing.monthlyRent * 12) / listing.price) * 100;
          const down20 = listing.price * 0.2;
          const emi20 = calculateEMI(listing.price * 0.8, liveHomeLoanRate, 20);
          return (
            <article
              key={listing.id}
              className="bg-[#101624] border border-slate-800/90 rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[4/3] w-full overflow-hidden">
                  <CitySkylineArt city={listing.city} height={240} />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#090D16]/90 via-[#090D16]/20 to-transparent" />
                  <div className="absolute top-3 left-3 text-[10px] font-medium text-slate-200/90 bg-[#06090F]/65 px-2 py-0.5 rounded-md border border-white/10">
                    {getCitySkylineTag(listing.city)}
                  </div>
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                    <div>
                      <p className="inline-flex items-center gap-1 text-xs text-slate-200">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                        {listing.neighborhood}, {listing.city}
                      </p>
                      <h3 className="text-base font-semibold text-white leading-tight mt-0.5">
                        {listing.title}
                      </h3>
                    </div>
                  </div>
                </div>

                <div className="p-5 space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-xl font-semibold font-mono-num text-slate-50">
                      {formatINR(listing.price)}
                    </p>
                    <span className="text-xs text-slate-400">
                      {listing.type} · {listing.areaSqFt} sq ft
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">{listing.highlight}</p>

                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-800/80 text-xs">
                    <div>
                      <p className="text-slate-400">Rent / mo</p>
                      <p className="font-mono-num text-emerald-400 font-medium mt-0.5">
                        {formatINR(listing.monthlyRent)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Yield / yr</p>
                      <p className="font-mono-num text-slate-100 font-medium mt-0.5">
                        {yieldPct.toFixed(1)}%
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Est. Growth</p>
                      <p className="font-mono-num text-slate-100 font-medium mt-0.5">
                        +{listing.annualAppreciation}%/yr
                      </p>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 font-mono-num">
                    20% down: {formatINRCompact(down20)} · Stamp {listing.stampDutyPct}% + Reg {listing.registrationCostPct}% · Tax {formatINR(listing.annualPropertyTax)}/yr
                  </p>
                  <p className="text-[11px] text-slate-500 font-mono-num">
                    Demand Index: <span className="text-sky-400">{listing.locationDemandIndex}/100</span> · Vacancy Risk:{' '}
                    <span className={listing.vacancyRiskLabel === 'Elevated' ? 'text-amber-400' : 'text-slate-300'}>
                      {listing.vacancyRiskLabel}
                    </span>{' '}
                    · 20y EMI: {formatINR(Math.round(emi20))}/mo
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5">
                <button
                  onClick={() => openPurchase(listing)}
                  className="w-full min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition-colors cursor-pointer"
                >
                  Review Purchase Options
                </button>
              </div>
            </article>
          );
        })}
      </section>

      {/* Real EMI Calculator */}
      <section className="bg-[#101624] border border-slate-800/90 rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center gap-2 border-b border-slate-800/80 pb-4">
          <Calculator className="w-5 h-5 text-emerald-400" />
          <div>
            <h2 className="text-base font-semibold text-slate-100">Home Loan EMI Calculator</h2>
            <p className="text-xs text-slate-400">
              See the real interest cost behind long-tenure Indian home loans.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <label htmlFor="emi-loan" className="text-slate-300">Loan Amount</label>
                <span className="font-mono-num text-slate-100 font-semibold">
                  {formatINR(calcLoan)}
                </span>
              </div>
              <input
                id="emi-loan"
                type="range"
                min={200000}
                max={15000000}
                step={100000}
                value={calcLoan}
                onChange={(e) => setCalcLoan(Number(e.target.value))}
                className="fin-slider"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <label htmlFor="emi-rate" className="text-slate-300">Interest Rate (% p.a.)</label>
                <span className="font-mono-num text-slate-100 font-semibold">
                  {calcRate.toFixed(1)}%
                </span>
              </div>
              <input
                id="emi-rate"
                type="range"
                min={6.5}
                max={12}
                step={0.1}
                value={calcRate}
                onChange={(e) => setCalcRate(Number(e.target.value))}
                className="fin-slider"
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <label htmlFor="emi-tenure" className="text-slate-300">Loan Tenure</label>
                <span className="font-mono-num text-slate-100 font-semibold">
                  {calcTenure} years
                </span>
              </div>
              <input
                id="emi-tenure"
                type="range"
                min={5}
                max={30}
                step={1}
                value={calcTenure}
                onChange={(e) => setCalcTenure(Number(e.target.value))}
                className="fin-slider"
              />
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="text-center sm:text-left">
              <p className="text-xs text-slate-400">Monthly EMI</p>
              <p className="text-3xl font-mono-num font-semibold text-emerald-400 mt-1">
                {formatINR(Math.round(calcEMI))}
              </p>
            </div>

            <div className="space-y-2">
              <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-800">
                <div className="bg-emerald-500 h-full" style={{ width: `${principalPct}%` }} />
                <div className="bg-rose-500 h-full" style={{ width: `${100 - principalPct}%` }} />
              </div>
              <div className="flex justify-between text-xs text-slate-400 font-mono-num">
                <span>Principal {principalPct}%</span>
                <span>Interest {100 - principalPct}%</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800/80 text-xs font-mono-num">
              <div>
                <p className="text-slate-400 font-sans">Total Interest</p>
                <p className="text-rose-400 font-semibold mt-0.5">
                  {formatINR(Math.round(calcTotalInterest))}
                </p>
              </div>
              <div>
                <p className="text-slate-400 font-sans">Total Payable</p>
                <p className="text-slate-100 font-semibold mt-0.5">
                  {formatINR(Math.round(calcTotalPayment))}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Purchase Modal */}
      {modalListing && (() => {
        const stampDuty = Math.round(modalListing.price * (modalListing.stampDutyPct / 100));
        const regFee = Math.round(modalListing.price * (modalListing.registrationCostPct / 100));
        const downPayment = buyMode === 'cash' ? modalListing.price : Math.round(modalListing.price * 0.2);
        const upfrontCash = downPayment + stampDuty + regFee;
        const loanPrincipal = buyMode === 'cash' ? 0 : modalListing.price - downPayment;
        const emi = buyMode === 'cash' ? 0 : calculateEMI(loanPrincipal, liveHomeLoanRate, tenureYears);
        const totalInterest = buyMode === 'cash' ? 0 : emi * tenureYears * 12 - loanPrincipal;
        const canAfford = state.cash >= upfrontCash;
        const monthlyTax = Math.round(modalListing.annualPropertyTax / 12);
        const monthlyGap = modalListing.monthlyRent - modalListing.monthlyMaintenance - monthlyTax - emi;

        return (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4">
            <div className="bg-[#0F1520] border border-slate-700 rounded-t-3xl sm:rounded-2xl w-full max-w-lg p-6 space-y-5 animate-slide-up max-h-[90vh] overflow-y-auto">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-400 inline-flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-sky-400" />
                    {modalListing.neighborhood}, {modalListing.city}
                  </p>
                  <h3 className="text-lg font-semibold text-slate-50 mt-0.5">
                    {modalListing.title}
                  </h3>
                </div>
                <button
                  onClick={() => setModalListing(null)}
                  className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                  aria-label="Close purchase dialog"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800">
                <button
                  onClick={() => setBuyMode('loan')}
                  className={`py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    buyMode === 'loan'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  20% Down + Loan ({liveHomeLoanRate.toFixed(2)}%)
                </button>
                <button
                  onClick={() => setBuyMode('cash')}
                  className={`py-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    buyMode === 'cash'
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  100% Cash Purchase
                </button>
              </div>

              {buyMode === 'loan' && (
                <div className="space-y-2">
                  <p className="text-xs text-slate-400">Select Loan Tenure</p>
                  <div className="grid grid-cols-3 gap-2">
                    {[10, 15, 20].map((yr) => (
                      <button
                        key={yr}
                        onClick={() => setTenureYears(yr)}
                        className={`py-2 rounded-lg border text-xs font-mono-num font-medium transition-colors cursor-pointer ${
                          tenureYears === yr
                            ? 'border-blue-500 bg-blue-500/15 text-blue-300'
                            : 'border-slate-700 bg-slate-900 text-slate-300'
                        }`}
                      >
                        {yr} Years
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2.5 pt-2 border-t border-slate-800/80 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Property Price</span>
                  <span className="font-mono-num text-slate-100">{formatINR(modalListing.price)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Stamp Duty ({modalListing.stampDutyPct}%)</span>
                  <span className="font-mono-num text-slate-300">{formatINR(stampDuty)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Registration Fee ({modalListing.registrationCostPct}%)</span>
                  <span className="font-mono-num text-slate-300">{formatINR(regFee)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Upfront Cash Needed</span>
                  <span className="font-mono-num font-semibold text-amber-400">
                    {formatINR(upfrontCash)}
                  </span>
                </div>
                {buyMode === 'loan' && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Loan Principal ({liveHomeLoanRate.toFixed(2)}% p.a. floating)</span>
                      <span className="font-mono-num text-slate-200">
                        {formatINR(loanPrincipal)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Monthly EMI</span>
                      <span className="font-mono-num text-rose-400 font-medium">
                        -{formatINR(Math.round(emi))}/mo
                      </span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Total Interest over {tenureYears} yrs (at current rate)</span>
                      <span className="font-mono-num text-slate-400">
                        {formatINR(Math.round(totalInterest))}
                      </span>
                    </div>
                  </>
                )}
                <div className="flex justify-between pt-2 border-t border-slate-800/80">
                  <span className="text-slate-400">Monthly Rent (when occupied)</span>
                  <span className="font-mono-num text-emerald-400 font-medium">
                    +{formatINR(modalListing.monthlyRent)}/mo
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Monthly Society & Maintenance</span>
                  <span className="font-mono-num text-rose-400">
                    -{formatINR(modalListing.monthlyMaintenance)}/mo
                  </span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Property Tax ({formatINR(modalListing.annualPropertyTax)}/yr)</span>
                  <span className="font-mono-num text-rose-400">
                    -{formatINR(monthlyTax)}/mo
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Est. Net Monthly Cash Flow</span>
                  <span
                    className={`font-mono-num font-semibold ${
                      monthlyGap >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {formatINR(Math.round(monthlyGap), true)}/mo
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Note: Actual net flow drops during tenant vacancy months and maintenance adjusts with CPI inflation.
                </p>
              </div>

              {!canAfford && (
                <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3">
                  Insufficient virtual cash. You need {formatINR(upfrontCash)} upfront (incl. stamp duty), and hold{' '}
                  {formatINR(Math.round(state.cash))} in wallet. Transfer from Savings or advance months to accumulate funds.
                </p>
              )}

              <button
                disabled={!canAfford}
                onClick={() => {
                  onBuyProperty(modalListing, buyMode, tenureYears);
                  setModalListing(null);
                }}
                className="w-full min-h-[48px] rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                {canAfford
                  ? `Confirm Virtual Purchase (${formatINR(upfrontCash)} upfront)`
                  : 'Need More Virtual Cash'}
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
