import {
  Achievement,
  GameState,
  Lesson,
  NewsItem,
  PropertyListing,
  Quest,
} from '../types/finance';
import { INITIAL_MARKET_ASSETS } from './marketData';
import { createInitialV3State } from '../engine/simulationEngine';

export const CITY_IMAGES = {
  Pune: '/src/assets/images/city_pune_residences_1798278365228.jpg',
  Mumbai: '/src/assets/images/city_mumbai_skyline_1798278365178.jpg',
  Bengaluru: '/src/assets/images/city_bengaluru_living_1798278368472.jpg',
  Hyderabad: '/src/assets/images/city_bengaluru_living_1798278368472.jpg',
  'Delhi NCR': '/src/assets/images/city_mumbai_skyline_1798278365178.jpg',
  Jaipur: '/src/assets/images/city_jaipur_villas_1798278367282.jpg',
  Chennai: '/src/assets/images/city_pune_residences_1798278365228.jpg',
  Ahmedabad: '/src/assets/images/city_jaipur_villas_1798278367282.jpg',
  Kolkata: '/src/assets/images/city_pune_residences_1798278365228.jpg',
} as const;

export const INITIAL_ASSETS = INITIAL_MARKET_ASSETS;

export const PROPERTY_LISTINGS: PropertyListing[] = [
  {
    id: 'jaipur_studio',
    title: 'Vaishali Courtyard Studio',
    neighborhood: 'Vaishali Nagar',
    city: 'Jaipur',
    type: '1 BHK Compact',
    areaSqFt: 510,
    price: 850000,
    monthlyRent: 5600,
    monthlyMaintenance: 1800,
    stampDutyPct: 6.0,
    registrationCostPct: 1.0,
    annualPropertyTax: 4800,
    locationDemandIndex: 68,
    vacancyRiskLabel: 'Moderate',
    annualAppreciation: 5.8,
    imageUrl: CITY_IMAGES.Jaipur,
    highlight: 'Starter rental unit showing society upkeep and occasional tenant turnover.',
  },
  {
    id: 'jaipur_2bhk',
    title: 'Malviya Nagar Residence',
    neighborhood: 'Malviya Nagar',
    city: 'Jaipur',
    type: '2 BHK Apartment',
    areaSqFt: 1080,
    price: 2450000,
    monthlyRent: 13200,
    monthlyMaintenance: 3200,
    stampDutyPct: 6.0,
    registrationCostPct: 1.0,
    annualPropertyTax: 9600,
    locationDemandIndex: 72,
    vacancyRiskLabel: 'Moderate',
    annualAppreciation: 6.4,
    imageUrl: CITY_IMAGES.Jaipur,
    highlight: 'Family apartment near hospitals and transit with moderate maintenance overhead.',
  },
  {
    id: 'pune_1bhk',
    title: 'Baner Hillview Suite',
    neighborhood: 'Baner',
    city: 'Pune',
    type: '1 BHK Modern',
    areaSqFt: 620,
    price: 1650000,
    monthlyRent: 9800,
    monthlyMaintenance: 2500,
    stampDutyPct: 7.0,
    registrationCostPct: 1.0,
    annualPropertyTax: 8400,
    locationDemandIndex: 82,
    vacancyRiskLabel: 'Low',
    annualAppreciation: 6.8,
    imageUrl: CITY_IMAGES.Pune,
    highlight: 'IT corridor rental demand near Hinjewadi; vacancy risk rises in IT slowdowns.',
  },
  {
    id: 'pune_2bhk',
    title: 'Wakad Crest 2 BHK',
    neighborhood: 'Wakad',
    city: 'Pune',
    type: '2 BHK Family Flat',
    areaSqFt: 1020,
    price: 3850000,
    monthlyRent: 19500,
    monthlyMaintenance: 4200,
    stampDutyPct: 7.0,
    registrationCostPct: 1.0,
    annualPropertyTax: 14400,
    locationDemandIndex: 80,
    vacancyRiskLabel: 'Moderate',
    annualAppreciation: 7.2,
    imageUrl: CITY_IMAGES.Pune,
    highlight: 'Balanced gated society showing the real gap between EMI and net rental yield.',
  },
  {
    id: 'bengaluru_1bhk',
    title: 'Indiranagar Terrace Unit',
    neighborhood: 'Indiranagar',
    city: 'Bengaluru',
    type: '1 BHK Boutique',
    areaSqFt: 660,
    price: 2950000,
    monthlyRent: 16800,
    monthlyMaintenance: 3600,
    stampDutyPct: 5.6,
    registrationCostPct: 1.0,
    annualPropertyTax: 12000,
    locationDemandIndex: 89,
    vacancyRiskLabel: 'Low',
    annualAppreciation: 7.6,
    imageUrl: CITY_IMAGES.Bengaluru,
    highlight: 'Strong yield driven by tech workforce, offset by steep maintenance and pricing.',
  },
  {
    id: 'bengaluru_3bhk',
    title: 'Whitefield Grove 3 BHK',
    neighborhood: 'Whitefield',
    city: 'Bengaluru',
    type: '3 BHK Apartment',
    areaSqFt: 1580,
    price: 6200000,
    monthlyRent: 34500,
    monthlyMaintenance: 6200,
    stampDutyPct: 5.6,
    registrationCostPct: 1.0,
    annualPropertyTax: 21600,
    locationDemandIndex: 85,
    vacancyRiskLabel: 'Moderate',
    annualAppreciation: 7.8,
    imageUrl: CITY_IMAGES.Bengaluru,
    highlight: 'Metro-linked family unit illustrating heavy mortgage leverage commitment.',
  },
  {
    id: 'hyderabad_2bhk',
    title: 'Gachibowli Skyline 2 BHK',
    neighborhood: 'Gachibowli',
    city: 'Hyderabad',
    type: '2 BHK Gated',
    areaSqFt: 1180,
    price: 3600000,
    monthlyRent: 21500,
    monthlyMaintenance: 3800,
    stampDutyPct: 6.0,
    registrationCostPct: 0.5,
    annualPropertyTax: 11400,
    locationDemandIndex: 86,
    vacancyRiskLabel: 'Low',
    annualAppreciation: 7.9,
    imageUrl: CITY_IMAGES.Hyderabad,
    highlight: 'Strong IT-corridor absorption and relatively competitive registration charges.',
  },
  {
    id: 'hyderabad_3bhk',
    title: 'Kokapet Lakeview 3 BHK',
    neighborhood: 'Kokapet',
    city: 'Hyderabad',
    type: '3 BHK High-Rise',
    areaSqFt: 1720,
    price: 6850000,
    monthlyRent: 36500,
    monthlyMaintenance: 6500,
    stampDutyPct: 6.0,
    registrationCostPct: 0.5,
    annualPropertyTax: 22800,
    locationDemandIndex: 78,
    vacancyRiskLabel: 'Elevated',
    annualAppreciation: 8.1,
    imageUrl: CITY_IMAGES.Hyderabad,
    highlight: 'Heavy luxury tower supply creates periodic vacancy spikes during slowdowns.',
  },
  {
    id: 'delhi_2bhk',
    title: 'Noida Expressway 2 BHK',
    neighborhood: 'Sector 137, Noida',
    city: 'Delhi NCR',
    type: '2 BHK Apartment',
    areaSqFt: 1120,
    price: 3250000,
    monthlyRent: 17200,
    monthlyMaintenance: 3900,
    stampDutyPct: 7.0,
    registrationCostPct: 1.0,
    annualPropertyTax: 13200,
    locationDemandIndex: 76,
    vacancyRiskLabel: 'Moderate',
    annualAppreciation: 6.7,
    imageUrl: CITY_IMAGES['Delhi NCR'],
    highlight: 'NCR expressway commuter flat; municipal dues and inventory swings matter.',
  },
  {
    id: 'delhi_3bhk',
    title: 'Gurugram Golf Course Ext 3 BHK',
    neighborhood: 'Sector 65, Gurugram',
    city: 'Delhi NCR',
    type: '3 BHK Luxury',
    areaSqFt: 1850,
    price: 8900000,
    monthlyRent: 46000,
    monthlyMaintenance: 9200,
    stampDutyPct: 7.0,
    registrationCostPct: 1.0,
    annualPropertyTax: 26400,
    locationDemandIndex: 84,
    vacancyRiskLabel: 'Elevated',
    annualAppreciation: 7.5,
    imageUrl: CITY_IMAGES['Delhi NCR'],
    highlight: 'High ticket corporate rental with hefty upfront stamp duty and society charges.',
  },
  {
    id: 'chennai_2bhk',
    title: 'OMR Navalur Residence',
    neighborhood: 'OMR IT Corridor',
    city: 'Chennai',
    type: '2 BHK Apartment',
    areaSqFt: 1040,
    price: 2850000,
    monthlyRent: 15800,
    monthlyMaintenance: 3100,
    stampDutyPct: 7.0,
    registrationCostPct: 2.0,
    annualPropertyTax: 10800,
    locationDemandIndex: 79,
    vacancyRiskLabel: 'Low',
    annualAppreciation: 6.5,
    imageUrl: CITY_IMAGES.Chennai,
    highlight: 'Stable coastal IT demand paired with steeper stamp duty + registration fees (9%).',
  },
  {
    id: 'chennai_3bhk',
    title: 'Adyar Palm Grove 3 BHK',
    neighborhood: 'Adyar',
    city: 'Chennai',
    type: '3 BHK Classic',
    areaSqFt: 1520,
    price: 7400000,
    monthlyRent: 34000,
    monthlyMaintenance: 5800,
    stampDutyPct: 7.0,
    registrationCostPct: 2.0,
    annualPropertyTax: 19200,
    locationDemandIndex: 83,
    vacancyRiskLabel: 'Low',
    annualAppreciation: 6.3,
    imageUrl: CITY_IMAGES.Chennai,
    highlight: 'Established residential neighborhood with steady appreciation but lower rental yield.',
  },
  {
    id: 'mumbai_1bhk',
    title: 'Thane West Sky Loft',
    neighborhood: 'Thane West',
    city: 'Mumbai',
    type: '1 BHK High-Rise',
    areaSqFt: 540,
    price: 4400000,
    monthlyRent: 19500,
    monthlyMaintenance: 4800,
    stampDutyPct: 6.0,
    registrationCostPct: 1.0,
    annualPropertyTax: 15600,
    locationDemandIndex: 87,
    vacancyRiskLabel: 'Low',
    annualAppreciation: 6.2,
    imageUrl: CITY_IMAGES.Mumbai,
    highlight: 'MMR suburban reality: elevated purchase ticket with ~3–4% gross rental yield.',
  },
  {
    id: 'mumbai_2bhk',
    title: 'Lower Parel Harbour View',
    neighborhood: 'Lower Parel',
    city: 'Mumbai',
    type: '2 BHK Premium',
    areaSqFt: 980,
    price: 9200000,
    monthlyRent: 42000,
    monthlyMaintenance: 9500,
    stampDutyPct: 6.0,
    registrationCostPct: 1.0,
    annualPropertyTax: 31200,
    locationDemandIndex: 91,
    vacancyRiskLabel: 'Low',
    annualAppreciation: 5.9,
    imageUrl: CITY_IMAGES.Mumbai,
    highlight: 'Prestige asset with steep society dues and severe EMI-vs-rent cash drag.',
  },
  {
    id: 'ahmedabad_2bhk',
    title: 'SG Highway Courtyard 2 BHK',
    neighborhood: 'SG Highway',
    city: 'Ahmedabad',
    type: '2 BHK Apartment',
    propertyCategory: 'family_apt',
    areaSqFt: 1160,
    price: 2900000,
    monthlyRent: 16500,
    monthlyMaintenance: 2600,
    stampDutyPct: 4.9,
    registrationCostPct: 1.0,
    annualPropertyTax: 8200,
    locationDemandIndex: 77,
    vacancyRiskLabel: 'Moderate',
    annualAppreciation: 6.9,
    imageUrl: CITY_IMAGES.Ahmedabad,
    highlight: 'Lower Gujarat stamp duty (~5.9% total) improves net acquisition efficiency.',
  },
  {
    id: 'ahmedabad_commercial',
    title: 'Gift Corridor Retail Office',
    neighborhood: 'Prahlad Nagar / SG',
    city: 'Ahmedabad',
    type: 'Commercial Office',
    propertyCategory: 'commercial',
    areaSqFt: 720,
    price: 5400000,
    monthlyRent: 38500,
    monthlyMaintenance: 5500,
    stampDutyPct: 4.9,
    registrationCostPct: 1.0,
    annualPropertyTax: 18400,
    locationDemandIndex: 74,
    vacancyRiskLabel: 'Elevated',
    annualAppreciation: 6.4,
    imageUrl: CITY_IMAGES.Ahmedabad,
    highlight: 'Higher ~8.5% gross commercial yield, but longer tenant vacancies during business slowdowns.',
  },
];

export const LESSONS: Lesson[] = [
  {
    id: 'budgeting',
    subject: 'budgeting',
    number: '01',
    title: 'Budgeting 50/30/20 & Emergency Buffers',
    subtitle: 'Separate fixed obligations from discretionary lifestyle creep before investing.',
    readTime: '3 min read',
    xpReward: 100,
    takeaway: 'Build 6 months of essential living expenses in liquid reserves before committing long-term capital.',
    riskNote: 'Spending 100% of take-home income turns any medical shock or layoff into high-cost debt.',
    formula: {
      label: 'Baseline Allocation Rule',
      expression: '50% Needs  ·  30% Wants  ·  20% Savings & Debt Repayment',
      note: 'On ₹52,000 take-home pay: ₹26,000 core needs, ₹15,600 wants, ₹10,400 savings.',
    },
    sections: [
      {
        heading: 'Needs vs Fixed Commitments',
        body: 'Rent, utilities, groceries, commute, family remittances, insurance premiums, and contractual EMIs must always be funded first.',
        example: 'When fixed needs exceed 60% of salary, a modest rent hike or rate increase can quickly compress savings to zero.',
      },
      {
        heading: 'Inflation-Adjusted Emergency Fund',
        body: 'Keep 6 months of core monthly burn in a liquid savings account or sweep-in deposit — not in volatile equities or illiquid property.',
      },
      {
        heading: 'Why Cash Flow Resilience Beats High Returns',
        body: 'Forced selling during a market crash or missing an EMI hurts far more than earning 1% less on your safety buffer.',
      },
    ],
  },
  {
    id: 'banking_fd',
    subject: 'banking_debt',
    number: '02',
    title: 'Banking, FDs, Bonds & Debt Cost',
    subtitle: 'Deposit lock-ins, RBI repo rates, credit scores, and post-tax real returns.',
    readTime: '4 min read',
    xpReward: 110,
    takeaway: 'High-interest debt (14–36% APR) destroys wealth faster than almost any investment can build it.',
    riskNote: 'FD and bond interest are taxed at your income slab rate, often leaving thin real returns after inflation.',
    formula: {
      label: 'Real Post-Tax Return',
      expression: 'Real Return ≈ (Nominal Rate × (1 − Tax Rate)) − Inflation',
      note: 'At 7% FD, 20% tax slab, and 5.5% inflation: real gain is only ~0.1% p.a.',
    },
    sections: [
      {
        heading: 'FD Lock-in & Premature Penalties',
        body: 'Fixed deposits reward predictability but penalize premature withdrawal by lowering effective interest (typically 1% penalty).',
        example: 'Eligible bank deposits in India are insured up to ₹5 lakh per depositor per bank by DICGC.',
      },
      {
        heading: 'Credit History & Cost of Borrowing',
        body: 'Missing even a single EMI damages your bureau score and raises future interest spreads across home, car, and personal loans.',
      },
      {
        heading: 'Debt Hierarchy',
        body: 'Always eliminate revolving credit card debt (~30–36% p.a.) and personal loans (12–16% p.a.) before chasing equity upside.',
      },
    ],
  },
  {
    id: 'shares_nifty',
    subject: 'equities',
    number: '03',
    title: 'Equities, Sectors & Business Cycles',
    subtitle: 'How RBI rates, earnings results, and economic regimes drive NSE stock prices.',
    readTime: '4 min read',
    xpReward: 120,
    takeaway: 'Different sectors behave differently across booms, rate hikes, slowdowns, and recessions.',
    riskNote: 'Individual equities can suffer 30–60% drawdowns during crashes or earnings misses.',
    sections: [
      {
        heading: 'Cyclical vs Defensive Sectors',
        body: 'Auto, Infrastructure, Consumer Tech, and Banking accelerate during booms but struggle in slowdowns. FMCG and Telecom tend to cushion downturns.',
      },
      {
        heading: 'Earnings Surprises & Dividends',
        body: 'Stocks react sharply to quarterly revenue/EPS beats and misses relative to expectations. Mature cash-generators like ITC and TCS also distribute dividends.',
      },
      {
        heading: 'Transaction Friction & Taxes',
        body: 'Frequent trading incurs brokerage, STT, GST, and short-term capital gains tax (20% STCG vs 12.5% LTCG illustrative rates).',
      },
    ],
  },
  {
    id: 'mutual_funds_sip',
    subject: 'mutual_funds',
    number: '04',
    title: 'Diversification, Index Funds & SIP',
    subtitle: 'Reducing single-stock blowup risk through systematic, low-cost investing.',
    readTime: '3 min read',
    xpReward: 110,
    takeaway: 'Rupee-cost averaging works only if you stay solvent and continue investing through downturns.',
    riskNote: 'Equity mutual funds carry full market risk and do not guarantee annual positive returns.',
    sections: [
      {
        heading: 'Why Diversification Matters',
        body: 'Owning a broad index like Nifty 50 eliminates catastrophic single-company execution risk.',
      },
      {
        heading: 'Behavior During Drawdowns',
        body: 'Stopping SIPs during recessions locks in missed recovery units. Liquidity reserves allow disciplined holding.',
      },
      {
        heading: 'Expense Ratios Compound Against You',
        body: 'A 1% annual commission gap erodes nearly 20%+ of your final corpus over a 25-year compounding horizon.',
      },
    ],
  },
  {
    id: 'real_estate_emi',
    subject: 'real_estate',
    number: '05',
    title: 'Real Estate, Stamp Duty & Home Loans',
    subtitle: 'Maintenance, vacancy periods, floating-rate EMIs, and illiquidity traps.',
    readTime: '4 min read',
    xpReward: 130,
    takeaway: 'Compare gross rent minus maintenance, vacancy, and taxes against true EMI interest cost.',
    riskNote: 'Indian residential rental yields often sit around 2.5–4% while home loans cost 8–10% p.a.',
    formula: {
      label: 'Net Rental Yield',
      expression: '((Annual Rent − Maintenance − Vacancy) ÷ Total Cost) × 100',
      note: 'Total cost includes property price + 6–7% stamp duty/registration + interiors.',
    },
    sections: [
      {
        heading: 'Hidden Ownership Costs',
        body: 'Beyond the 20% down payment, homebuyers face non-recoverable stamp duty, registration, society dues, repairs, and vacant months.',
      },
      {
        heading: 'Floating Interest Rate Risk',
        body: 'When the RBI hikes repo rates, floating-rate home loan EMIs or remaining tenures jump substantially.',
      },
      {
        heading: 'Illiquidity & Concentration',
        body: 'Real estate cannot be sold in fractions during a medical crisis or job loss.',
      },
    ],
  },
  {
    id: 'macro_inflation',
    subject: 'macro_inflation',
    number: '06',
    title: 'Inflation, GDP & RBI Monetary Policy',
    subtitle: 'Reading CPI, fuel costs, unemployment, and economic regime shifts.',
    readTime: '4 min read',
    xpReward: 120,
    takeaway: 'Inflation silently compounds expenses every month — stagnant salaries lose purchasing power.',
    riskNote: 'Stagflation (high inflation + slow growth) hurts both household budgets and equity valuations simultaneously.',
    sections: [
      {
        heading: 'How Inflation Hits Households',
        body: 'Groceries, utilities, fuel-linked transport, and annual rent hikes compound year after year.',
      },
      {
        heading: 'RBI Repo Rate Mechanism',
        body: 'Raising repo rates cools inflation by making borrowing costlier, pushing up FD rates while slowing housing and auto demand.',
      },
      {
        heading: 'Wage Growth vs CPI',
        body: 'If your appraisal is 4% during 7% CPI inflation, your real standard of living declined by ~3%.',
      },
    ],
  },
  {
    id: 'tax_insurance',
    subject: 'tax_insurance',
    number: '07',
    title: 'Insurance & Indian Tax Trade-offs',
    subtitle: 'Co-pays, independent health cover, pure term life, and regime selection.',
    readTime: '4 min read',
    xpReward: 120,
    takeaway: 'Insurance protects human capital and assets; never mix it with high-commission investment policies.',
    riskNote: 'Even insured hospital bills often carry co-pays or non-payable exclusions.',
    sections: [
      {
        heading: 'Independent Health Insurance',
        body: 'Employer insurance vanishes during job changes or layoffs. Personal cover bridges career transitions.',
      },
      {
        heading: 'Pure Term Life Cover',
        body: 'Provides high financial protection for dependents at low annual cost without endowment lock-in traps.',
      },
      {
        heading: 'Tax Regime Comparisons',
        body: 'Weigh New Tax Regime lower slab rates against Old Tax Regime deductions (80C, 80D, HRA, home loan interest).',
      },
    ],
  },
  {
    id: 'crypto_risks',
    subject: 'crypto_risk',
    number: '08',
    title: 'Speculation, Crypto Taxes & Fraud Defense',
    subtitle: 'Extreme drawdowns, Section 115BBH tax rules, and recognizing guaranteed-return scams.',
    readTime: '3 min read',
    xpReward: 110,
    takeaway: 'If someone guarantees 3–4% monthly returns, assume extreme fraud or Ponzi collapse risk.',
    riskNote: 'Indian VDA tax charges flat 30% on gains plus 1% TDS with zero loss set-off across coins.',
    sections: [
      {
        heading: 'Drawdown Math',
        body: 'A 50% loss requires a 100% gain just to break even. High-beta speculative assets amplify this brutally.',
      },
      {
        heading: 'Tax Asymmetry on VDA',
        body: 'Profits are taxed at 30% regardless of income slab; losses cannot offset gains in any other asset.',
      },
      {
        heading: 'Social Media Tip Risk',
        body: 'Unregistered Telegram groups, fake algo pools, and urgency tactics target beginners during bull waves.',
      },
    ],
  },
];

export const NEWS_POOL: Omit<NewsItem, 'monthTag' | 'sourceDesk'>[] = [
  {
    id: 'n1',
    headline: 'RBI holds policy repo rate steady; banks keep 12–24m FD rates competitive',
    impactLabel: 'Macro · Neutral',
    sentiment: 'neutral',
    category: 'Macro',
    summary: 'Stable policy rates pause fresh EMI resets while prompting savers to compare post-tax deposit yields against CPI.',
  },
  {
    id: 'n2',
    headline: 'Domestic institutional & SIP inflows soften foreign equity outflows',
    impactLabel: 'Equity · Mixed',
    sentiment: 'positive',
    category: 'Equity',
    summary: 'Steady salaried inflows anchor large-cap NSE indices even as valuation concerns keep mid-caps volatile.',
  },
  {
    id: 'n3',
    headline: 'Indian IT majors flag cautious US discretionary budgets this quarter',
    impactLabel: 'IT · Caution',
    sentiment: 'neutral',
    category: 'Equity',
    summary: 'Deal pipelines remain elongated for TCS, Infosys, and Wipro; margin defense takes center stage.',
  },
  {
    id: 'n4',
    headline: 'Urban residential rents climb 8–10% across Pune and Bengaluru IT corridors',
    impactLabel: 'Property · Rent Up',
    sentiment: 'negative',
    category: 'Property',
    summary: 'Annual lease escalations tighten household budgets even while gross rental yields remain near 3.5%.',
  },
  {
    id: 'n5',
    headline: 'Auto lenders tighten underwriting after uptick in entry-level delinquencies',
    impactLabel: 'Banking · Caution',
    sentiment: 'negative',
    category: 'Equity',
    summary: 'Higher unsecured and auto loan spreads reward borrowers with clean repayment histories and 760+ scores.',
  },
  {
    id: 'n6',
    headline: 'Safe-haven demand lifts 24K domestic gold prices amid currency jitters',
    impactLabel: 'Gold · Firm',
    sentiment: 'positive',
    category: 'Gold',
    summary: 'Gold adds defensive cushioning when equities sell off, though it pays zero ongoing dividend or coupon.',
  },
  {
    id: 'n7',
    headline: 'Fuel and food inflation tick higher, compressing monthly savings rates',
    impactLabel: 'Macro · Inflation',
    sentiment: 'negative',
    category: 'Macro',
    summary: 'Households lacking budget buffers face higher grocery and transport outflows every month.',
  },
  {
    id: 'n8',
    headline: 'Regulator reiterates warning against unregistered "guaranteed return" pools',
    impactLabel: 'Personal · Risk',
    sentiment: 'negative',
    category: 'Personal',
    summary: 'Fixed high monthly payout promises remain the primary signature of fraudulent retail investment schemes.',
  },
];

export function computePortfolioTotals(state: GameState) {
  let investmentsValue = 0;
  let investmentsCost = 0;

  for (const [assetId, holding] of Object.entries(state.holdings)) {
    if (holding.units <= 0.0000001) continue;
    const asset = state.assets.find((a) => a.id === assetId);
    if (!asset) continue;
    investmentsValue += holding.units * asset.price;
    investmentsCost += holding.totalInvested;
  }

  let fundInvestmentsValue = 0;
  let fundInvestmentsCost = 0;
  for (const fh of Object.values(state.fundHoldings || {})) {
    if (fh.units <= 0.000001) continue;
    fundInvestmentsValue += fh.units * fh.currentNav;
    fundInvestmentsCost += fh.totalInvested;
  }

  investmentsValue += fundInvestmentsValue;
  investmentsCost += fundInvestmentsCost;

  let propertyValue = 0;
  let propertyLoanTotal = 0;
  let monthlyRent = 0;
  let propertyMonthlyEMI = 0;
  let propertyMonthlyMaintenance = 0;

  for (const prop of state.ownedProperties) {
    propertyValue += prop.currentValue;
    propertyLoanTotal += prop.loanRemaining;
    if (!prop.isPrimaryResidence && prop.vacantMonthsRemaining === 0 && (prop.delayedRentMonths ?? 0) === 0) {
      monthlyRent += prop.monthlyRent;
    }
    propertyMonthlyEMI += prop.loanRemaining > 0 ? prop.monthlyEMI : 0;
    propertyMonthlyMaintenance += prop.monthlyMaintenance ?? 0;
  }

  const fdTotal = (state.fixedDeposits || []).reduce((s, fd) => s + fd.principal, 0);
  const bondsTotal = (state.bonds || []).reduce((s, b) => s + b.principal, 0);
  const rdTotal = (state.recurringDeposits || []).reduce((s, r) => s + r.totalDeposited, 0);
  const liquidSavings = (state.bankBalance || 0);
  const bankAssetsTotal = liquidSavings + fdTotal + bondsTotal + rdTotal;

  const personalLoanTotal = (state.activeLoans || []).reduce((s, l) => s + l.remainingBalance, 0);
  const personalMonthlyEMI = (state.activeLoans || []).reduce(
    (s, l) => s + (l.remainingBalance > 0 ? l.monthlyEMI : 0),
    0
  );
  const creditCardBalance = state.creditCard?.balanceUsed ?? 0;
  const businessValue = (state.activeBusinesses || []).reduce((s, b) => s + b.assetValue, 0);
  const businessDebt = (state.activeBusinesses || []).reduce((s, b) => s + b.businessDebt, 0);
  // Phase 3: Depreciated resale value of personal assets/vehicles + EPF/provident fund balance
  const personalAssetsValue = (state.life?.personalAssets || []).reduce((s, a) => s + Math.max(0, a.marketValue), 0);
  const providentFundValue = Math.max(0, Math.round(state.providentFund?.balance ?? 0));

  const totalLoan = propertyLoanTotal + personalLoanTotal + creditCardBalance + businessDebt;
  const monthlyEMI = propertyMonthlyEMI + personalMonthlyEMI;
  const netWorth =
    state.cash +
    bankAssetsTotal +
    investmentsValue +
    propertyValue +
    businessValue +
    personalAssetsValue +
    providentFundValue -
    totalLoan;

  return {
    investmentsValue,
    investmentsCost,
    fundInvestmentsValue,
    fundInvestmentsCost,
    unrealizedPnL: investmentsValue - investmentsCost,
    propertyValue,
    propertyLoanTotal,
    propertyMonthlyEMI,
    propertyMonthlyMaintenance,
    personalLoanTotal,
    personalMonthlyEMI,
    creditCardBalance,
    businessValue,
    businessDebt,
    personalAssetsValue,
    providentFundValue,
    totalLoan,
    propertyEquity: propertyValue - propertyLoanTotal,
    bankBalance: liquidSavings,
    fdTotal,
    bondsTotal,
    rdTotal,
    bankAssetsTotal,
    monthlyRent,
    monthlyEMI,
    netWorth,
  };
}

/**
 * Quests reward XP and learning recognition ONLY — no artificial free cash.
 */
export function getQuests(state: GameState): Quest[] {
  const totals = computePortfolioTotals(state);
  const activeHoldingsCount = Object.values(state.holdings).filter((h) => h.units > 0.000001).length;
  const liquidBufferMonths =
    state.monthlyExpenses > 0
      ? (Math.max(0, state.cash) + Math.max(0, state.bankBalance)) / state.monthlyExpenses
      : 0;

  return [
    {
      id: 'q_first_story',
      title: 'Make Your First Life Decision',
      description: 'Resolve an event inside the Life & Story section.',
      xpReward: 60,
      completed: state.storyHistory.length >= 1,
      progressText: `${Math.min(1, state.storyHistory.length)}/1 decision`,
    },
    {
      id: 'q_emergency_buffer',
      title: 'Build a 3-Month Emergency Reserve',
      description: 'Hold liquid cash + savings equal to 3× monthly living expenses.',
      xpReward: 120,
      completed: liquidBufferMonths >= 3,
      progressText: `${Math.min(3, liquidBufferMonths).toFixed(1)}/3.0 mo`,
    },
    {
      id: 'q_health_cover',
      title: 'Protect Against Medical Shocks',
      description: 'Activate personal Health Insurance in the Bank section.',
      xpReward: 90,
      completed: state.insurance.healthActive,
      progressText: state.insurance.healthActive ? 'Active' : 'Inactive',
    },
    {
      id: 'q_diversify_3',
      title: 'Diversify Across 3 Instruments',
      description: 'Hold 3 or more market assets simultaneously.',
      xpReward: 110,
      completed: activeHoldingsCount >= 3,
      progressText: `${Math.min(3, activeHoldingsCount)}/3 holdings`,
    },
    {
      id: 'q_quiz_master',
      title: 'Complete 3 Dynamic Quiz Sessions',
      description: 'Pass adaptive scenario quizzes inside Learn.',
      xpReward: 120,
      completed: state.quizAttempts.length >= 3,
      progressText: `${Math.min(3, state.quizAttempts.length)}/3 sessions`,
    },
    {
      id: 'q_survive_year',
      title: 'Complete One Full Financial Year',
      description: 'Simulate through Month 12 including appraisals and rent renewal.',
      xpReward: 150,
      completed: state.month >= 12,
      progressText: `${Math.min(12, state.month)}/12 months`,
    },
    {
      id: 'q_networth_500k',
      title: 'Reach ₹5,00,000 Net Worth',
      description: 'Accumulate real net equity after deducting all loans.',
      xpReward: 200,
      completed: totals.netWorth >= 500000,
      progressText: `₹${Math.max(0, Math.min(500000, Math.round(totals.netWorth))).toLocaleString('en-IN')} / ₹5L`,
    },
  ];
}

export function getAchievements(state: GameState): Achievement[] {
  const totals = computePortfolioTotals(state);
  const liquidMonths =
    state.monthlyExpenses > 0
      ? (Math.max(0, state.cash) + Math.max(0, state.bankBalance)) / state.monthlyExpenses
      : 0;

  return [
    {
      id: 'a_first_decision',
      title: 'Accountable Decision',
      description: 'Resolved your first narrative life choice.',
      unlocked: state.storyHistory.length >= 1,
      category: 'Life',
      rarity: 'Bronze',
    },
    {
      id: 'a_insured',
      title: 'Insured Household',
      description: 'Active personal Health Insurance policy.',
      unlocked: state.insurance.healthActive,
      category: 'Life',
      rarity: 'Bronze',
    },
    {
      id: 'a_scholar',
      title: 'Financial Literacy Core',
      description: 'Reviewed 4+ academy guides and adaptive quizzes.',
      unlocked: state.completedLessons.length >= 4,
      category: 'Learning',
      rarity: 'Bronze',
    },
    {
      id: 'a_fraud_proof',
      title: 'Scam Shield',
      description: 'Blocked 3+ scams across Story or Scam Inbox traps.',
      unlocked:
        state.storyFlags.includes('fraud_resistant') ||
        (state.records?.scamsAvoidedCount ?? 0) >= 3,
      category: 'Learning',
      rarity: 'Silver',
    },
    {
      id: 'a_dividend',
      title: 'Dividend Earner',
      description: 'Received simulated equity dividends from operating companies.',
      unlocked: state.totalDividendsEarned > 0,
      category: 'Investing',
      rarity: 'Silver',
    },
    {
      id: 'a_resilient',
      title: 'Crisis Ready (6m Buffer)',
      description: 'Built 6+ months of liquid emergency savings.',
      unlocked: liquidMonths >= 6,
      category: 'Wealth',
      rarity: 'Silver',
    },
    {
      id: 'a_credit_star',
      title: 'Credit Discipline 780+',
      description: 'Maintained on-time obligations to reach 780+.',
      unlocked: state.creditScore >= 780,
      category: 'Wealth',
      rarity: 'Gold',
    },
    {
      id: 'a_landlord',
      title: 'Property Owner',
      description: 'Acquired residential real estate with full upkeep awareness.',
      unlocked: state.ownedProperties.length >= 1,
      category: 'Property',
      rarity: 'Gold',
    },
  ];
}

export function createInitialState(): GameState {
  return createInitialV3State();
}
