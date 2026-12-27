export type TabId =
  | 'home'
  | 'life'
  | 'career'
  | 'business'
  | 'news'
  | 'markets'
  | 'property'
  | 'bank'
  | 'learn'
  | 'tools';

export type AssetCategory = 'equity' | 'gold' | 'crypto';

export type IndexTier = 'Nifty 50' | 'Nifty Next 50' | 'Mid-Cap' | 'Commodity' | 'Crypto';

export type MarketSector =
  | 'Index'
  | 'Energy'
  | 'IT'
  | 'Banking'
  | 'FMCG'
  | 'Auto'
  | 'Healthcare'
  | 'Telecom'
  | 'Infrastructure'
  | 'Manufacturing'
  | 'Metals'
  | 'Consumer'
  | 'ConsumerTech'
  | 'Commodities'
  | 'DigitalAssets';

export type EconomyRegimeId =
  | 'stable_growth'
  | 'bull_run'
  | 'slowdown'
  | 'recession'
  | 'market_crash'
  | 'stagflation'
  | 'rate_hike'
  | 'gold_rush'
  | 'crypto_mania'
  | 'banking_crisis'
  | 'currency_depreciation'
  | 'global_financial_crisis'
  | 'housing_slowdown';

export type PolicyStance =
  | 'Accommodative'
  | 'Neutral'
  | 'Restrictive'
  | 'Emergency Easing';

export interface EconomicIndicators {
  inflationRate: number; // annual CPI %
  rbiRepoRate: number; // annual %
  gdpGrowthRate: number; // annual %
  unemploymentRate: number; // %
  corporatePerformance: number; // 0-150 index (100 = baseline)
  housingDemandIndex: number; // 0-150 index (100 = baseline)
  fuelPricePerLitre: number; // INR / L
  salaryGrowthRate: number; // annual %
  investorSentiment: number; // 0-100 (Fear to Greed)
  // V4 Living Global & Policy Dimensions
  usdInrRate?: number; // e.g., 83.80
  brentCrudeUsd?: number; // e.g., 78.5 $/bbl
  consumerDemandIndex?: number; // 0-150 (100 = baseline)
  businessConfidenceIndex?: number; // 0-150 (100 = baseline)
  globalGrowthPct?: number; // annual global GDP %
  policyStance?: PolicyStance;
  // Phase 2 Coupled Macro & Banking Transmission
  industrialProductionIndex?: number; // IIP (100 = baseline)
  govtSpendingIndex?: number; // Fiscal impulse / infra capex (100 = baseline)
  govtTaxRatePct?: number; // Effective corporate/indirect tax rate %
  savingsRatePct?: number; // Transmitted bank savings rate %
  depositRatePct?: number; // Transmitted bank 1Y FD rate %
  lendingRatePct?: number; // Transmitted prime bank lending rate %
}

export interface EconomyRegime {
  id: EconomyRegimeId;
  name: string;
  shortDesc: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  rbiRepoRate: number;
  inflationRate: number;
  gdpGrowthRate: number;
  unemploymentRate: number;
  corporatePerformance: number;
  housingDemandIndex: number;
  fuelPriceBase: number;
  salaryGrowthRate: number;
  savingsRate: number;
  fdBaseRate: number;
  loanBaseRate: number;
  expenseMultiplier: number;
  equityDrift: number;
  goldDrift: number;
  cryptoDrift: number;
  propertyDrift: number;
  layoffRiskMultiplier: number;
  sectorAdjustments: Record<MarketSector, number>; // additive monthly drift
}

export interface EconomyHistoryEntry {
  month: number;
  regimeId: EconomyRegimeId;
  name: string;
  rbiRepoRate: number;
  inflationRate: number;
  gdpGrowthRate: number;
  unemploymentRate: number;
  note: string;
  // Phase 2 Extended Macro Snapshots
  usdInrRate?: number;
  brentCrudeUsd?: number;
  consumerDemandIndex?: number;
  industrialProductionIndex?: number;
  govtSpendingIndex?: number;
  govtTaxRatePct?: number;
  depositRatePct?: number;
  lendingRatePct?: number;
}

export interface QuarterlyEarningsReport {
  quarterLabel: string; // e.g., Q1 FY27
  month: number;
  revenueGrowthPct: number;
  profitGrowthPct: number;
  epsEstimate: number;
  epsActual: number;
  verdict: 'Beat' | 'In-Line' | 'Miss';
  dividendPerUnit: number;
  summary: string;
}

export interface MarketAsset {
  id: string;
  symbol: string;
  name: string;
  exchange: string;
  indexTier: IndexTier;
  category: AssetCategory;
  sector: MarketSector;
  price: number;
  basePrice: number;
  previousTickPrice: number;
  lastMonthClose: number;
  history: number[];
  volatility: number; // per-day simulated volatility
  monthlyVolatility: number; // per-month
  monthlyDrift: number;
  dividendYieldAnnual: number; // e.g., 0.015 for 1.5%
  peRatio: number;
  beta: number;
  marketCapCr: number; // INR Crore
  revenueCr: number; // Annual INR Crore
  profitCr: number; // Annual INR Crore
  debtCr: number; // Total Debt INR Crore
  debtToEquity: number;
  dailyVolume: number; // Shares traded in last session
  circuitLimitPct: number; // e.g. 10 or 20
  isCircuitLocked?: 'upper' | 'lower' | null;
  riskLabel: 'Moderate' | 'High' | 'Very High';
  description: string;
  indiaNote: string;
  companyNews?: string;
  corporateActionNote?: string;
  lastEarnings?: QuarterlyEarningsReport;
  earningsHistory?: QuarterlyEarningsReport[];
  isIPO?: boolean;
  // V4 Corporate Lifecycle & Health
  healthRating?: 'Strong' | 'Healthy' | 'Watch' | 'Distressed' | 'Suspended';
  investorConfidence?: number; // 0..100
  activeEventTag?: string; // e.g. 'Expansion' | 'Scandal' | 'Debt Crisis' | 'Recovery' | 'CEO Change' | 'Competition'
  activeEventMonthsLeft?: number;
  dividendCutActive?: boolean;
  isSuspended?: boolean;
  // Phase 2 Living Company Universe
  operatingExpensesCr?: number; // Annualized operating cost (excl. interest/tax)
  cashReservesCr?: number; // Cash & liquid equivalents in INR Crore
  employees?: number; // Simulated headcount
  marketSharePct?: number; // % share within its sector (peers sum ~100%)
  growthRatePct?: number; // Annualized underlying revenue growth %
  businessConfidence?: number; // Management outlook 0..100
  competitors?: string[]; // Sector rival symbols
  weakQuartersStreak?: number; // Consecutive loss/miss quarters
  isDelisted?: boolean; // Permanently bankrupt / delisted
  delistedMonth?: number;
  stockSplitCount?: number; // Cumulative 2:1 splits applied
  lastCausalReason?: string; // Concrete reason for latest price/fundamental move
  // Phase 2.1 Sector-Aware Insolvency Diagnostics
  interestCoverage?: number; // Annualized EBIT / interest expense
  liquidityMonths?: number; // Cash reserves in months of opEx + interest burn
  distressScore?: number; // 0..100 composite sector-aware insolvency risk
  // Phase 4 Market Personalities & Harder Risks
  personality?: 'steady' | 'cyclical' | 'defensive' | 'new_age_loss' | 'penny_debt' | 'fintech_reg' | 'psu_bank';
  regulatorProbeMonths?: number;
  isJunk?: boolean;
}

export interface Holding {
  assetId: string;
  units: number;
  avgPrice: number;
  totalInvested: number;
  lastBuyMonth?: number;
}

export type CityName =
  | 'Pune'
  | 'Mumbai'
  | 'Bengaluru'
  | 'Hyderabad'
  | 'Delhi NCR'
  | 'Jaipur'
  | 'Chennai'
  | 'Ahmedabad'
  | 'Kolkata';

export type PropertyCategory =
  | 'small_apt'
  | 'family_apt'
  | 'premium_apt'
  | 'house'
  | 'commercial';

export interface PropertyListing {
  id: string;
  title: string;
  neighborhood: string;
  city: CityName;
  type: string;
  propertyCategory?: PropertyCategory;
  areaSqFt: number;
  price: number;
  monthlyRent: number;
  monthlyMaintenance: number;
  stampDutyPct: number;
  registrationCostPct: number;
  annualPropertyTax: number;
  locationDemandIndex: number; // 0..100
  vacancyRiskLabel: 'Low' | 'Moderate' | 'Elevated';
  annualAppreciation: number;
  imageUrl: string;
  highlight: string;
}

export interface OwnedProperty {
  instanceId: string;
  listingId: string;
  title: string;
  neighborhood: string;
  city: CityName;
  propertyCategory?: PropertyCategory;
  imageUrl: string;
  purchasePrice: number;
  currentValue: number;
  monthlyRent: number;
  monthlyMaintenance: number;
  annualPropertyTax: number;
  loanRemaining: number;
  loanInterestRate: number;
  monthlyEMI: number;
  tenureMonthsLeft: number;
  boughtMonth: number;
  financed: boolean;
  annualAppreciation: number;
  vacantMonthsRemaining: number;
  delayedRentMonths?: number;
  totalMaintenancePaid: number;
  totalPropertyTaxPaid: number;
  totalVacancyLoss: number;
  isPrimaryResidence?: boolean;
}

export interface FixedDeposit {
  id: string;
  principal: number;
  annualRate: number;
  tenureMonths: number;
  monthsElapsed: number;
  startMonth: number;
  maturityMonth: number;
  maturityAmount: number;
  lockInMonths: number;
}

export type BondTemplateId = 'govt' | 'corporate' | 'infra';

export interface BondHolding {
  id: string;
  templateId: BondTemplateId;
  name: string;
  principal: number;
  annualCouponRate: number;
  tenureMonths: number;
  monthsLeft: number;
  monthlyCoupon: number;
  boughtMonth: number;
  lockInMonths: number;
}

export interface RecurringDeposit {
  id: string;
  monthlyAmount: number;
  annualRate: number;
  tenureMonths: number;
  monthsPaid: number;
  totalDeposited: number;
  startMonth: number;
  maturityMonth: number;
}

export type LoanTypeId = 'home' | 'personal' | 'car' | 'education' | 'gold' | 'credit_card';

export interface ActiveLoan {
  id: string;
  type: LoanTypeId;
  label: string;
  principal: number;
  remainingBalance: number;
  annualRate: number;
  monthlyEMI: number;
  tenureMonths: number;
  monthsLeft: number;
  missedCount: number;
  takenMonth: number;
}

export interface CreditScoreEntry {
  month: number;
  score: number;
  delta: number;
  reason: string;
}

export interface CreditCardState {
  active: boolean;
  creditLimit: number;
  balanceUsed: number;
  aprAnnual: number; // e.g. 36%
  minDuePct: number; // 0.05 (5%)
  missedPayments: number;
  lastInterestCharged: number;
}

export interface InsuranceState {
  healthActive: boolean;
  healthSumInsured: number;
  termActive: boolean;
  termSumAssured: number;
  // Phase 3 Financial Policy Terms (no medical diagnosis)
  healthDeductible?: number;
  healthWaitingMonthsLeft?: number;
  healthAnnualLimit?: number;
  healthUsedThisYear?: number;
  healthPolicyStartMonth?: number;
  exclusions?: string[];
}

export interface InsuranceClaimRecord {
  id: string;
  month: number;
  title: string;
  grossBill: number;
  deductiblePaid: number;
  copayPaid: number;
  uncoveredPaid: number;
  insurerPaid: number;
  status: 'paid' | 'partial' | 'denied_waiting' | 'denied_exclusion' | 'no_policy';
  reason: string;
}

/* ==================== BUSINESS SIMULATOR TYPES ==================== */

export type BusinessCategoryId =
  | 'cloud_kitchen'
  | 'd2c_apparel'
  | 'it_agency'
  | 'mini_mart'
  | 'ev_service'
  | 'edtech_tutor';

export interface BusinessHistoryEntry {
  month: number;
  revenue: number;
  expenses: number;
  netProfit: number;
  note: string;
}

export interface BusinessState {
  id: string;
  name: string;
  categoryId: BusinessCategoryId;
  categoryLabel: string;
  tier: number; // 1..4 expansion level
  capitalInvested: number;
  assetValue: number; // estimated resale / liquidation basis
  employees: number;
  monthlyFixedCost: number;
  monthlyWagePerEmployee: number;
  baseMonthlyRevenue: number;
  competitionLevel: 'Low' | 'Moderate' | 'High';
  businessDebt: number;
  debtAnnualRate: number;
  monthsOperating: number;
  cumulativeProfit: number;
  lastMonthRevenue: number;
  lastMonthExpense: number;
  lastMonthProfit: number;
  history: BusinessHistoryEntry[];
  startedMonth: number;
}

/* ==================== FRAUD & SECURITY TYPES ==================== */

export type FraudCategory =
  | 'Phishing'
  | 'Fake Investment'
  | 'Ponzi Scheme'
  | 'Fake Loan App'
  | 'Credit Card Fraud'
  | 'Crypto Scam'
  | 'Identity Theft';

export interface FraudScenario {
  id: string;
  category: FraudCategory;
  title: string;
  message: string;
  redFlags: string[];
  options: {
    label: string;
    safe: boolean;
    outcome: string;
    xpDelta: number;
    potentialLoss: number;
  }[];
  lessonTip: string;
}

export interface MonthlyChallengeState {
  month: number;
  title: string;
  scenario: string;
  options: {
    label: string;
    isBest: boolean;
    xpReward: number;
    feedback: string;
  }[];
  completedChoiceIndex: number | null;
}

export type UpgradeId =
  | 'advisor'
  | 'pro_trader'
  | 'tax_saver'
  | 'premium_banking'
  | 'scholar_pack'
  | 'credit_course';

export interface UpgradeItem {
  id: UpgradeId;
  name: string;
  cost: number;
  minLevel: number;
  summary: string;
  effectLabel: string;
  oneTimeEffect?: boolean;
}

/* ==================== CAREER & LIFE TYPES ==================== */

export type EmploymentStatus = 'employed' | 'probation' | 'unemployed' | 'retired';

export type CareerTrack = 'Technology' | 'Finance' | 'Operations' | 'Product';

export interface CareerRole {
  id: string;
  level: number;
  title: string;
  company: string;
  track: CareerTrack;
  baseSalaryMonthly: number;
  probationMonths: number;
  requiredSkill: number;
  requiredTenureMonths: number;
}

export interface JobOffer {
  id: string;
  title: string;
  company: string;
  track: CareerTrack;
  salaryMonthly: number;
  probationMonths: number;
  signingBonus: number;
  relocationCost: number;
  layoffRisk: 'Low' | 'Moderate' | 'Elevated';
  expiresMonth: number;
  description: string;
}

export interface CareerEventRecord {
  month: number;
  title: string;
  detail: string;
  salaryDelta?: number;
}

export type DifficultyMode = 'normal' | 'hard' | 'survival';

export type ProfessionId =
  | 'software_dev'
  | 'teacher'
  | 'doctor'
  | 'engineer'
  | 'designer'
  | 'accountant'
  | 'govt_employee'
  | 'business_owner'
  | 'freelancer'
  | 'marketing'
  | 'entrepreneur';

export interface ProfessionProfile {
  id: ProfessionId;
  label: string;
  track: CareerTrack;
  startingRole: string;
  startingCompany: string;
  startingSalaryMonthly: number;
  annualGrowthBasePct: number;
  layoffRiskMultiplier: number;
  skillGrowthBonus: number;
  freelanceChance: number;
  freelanceRange: [number, number];
  stabilityLabel: 'Very High' | 'High' | 'Moderate' | 'Variable' | 'Volatile';
  summary: string;
}

export interface CategoryInflationRates {
  food: number; // annual %
  housing: number; // annual %
  healthcare: number; // annual %
  education: number; // annual %
  transport: number; // annual %
}

export interface MutualFundTemplate {
  id: string;
  name: string;
  category: 'Index' | 'Large & Flexi-Cap' | 'Debt / Corporate Bond' | 'Liquid';
  benchmark: string;
  riskLabel: 'Low' | 'Moderate' | 'High';
  expenseRatioAnnualPct: number;
  baseNav: number;
  minSip: number;
  exitLoadNote: string;
  description: string;
}

export interface FundHolding {
  fundId: string;
  units: number;
  avgNav: number;
  currentNav: number;
  totalInvested: number;
  navHistory: number[];
  lastMonthReturnPct: number;
}

export interface SipMandate {
  id: string;
  fundId: string;
  monthlyAmount: number;
  active: boolean;
  startMonth: number;
  totalDebited: number;
  installmentsPaid: number;
  missedInstallments: number;
}

export interface IPOOffering {
  id: string;
  companyName: string;
  symbol: string;
  sector: MarketSector;
  issuePrice: number;
  lotSize: number;
  minInvestment: number;
  revenueCr: number;
  profitCr: number;
  debtCr: number;
  valuationCr: number;
  peEstimate: number;
  gmpEstimatePct: number; // simulated unofficial sentiment indicator
  subscriptionMultiple: number;
  openMonth: number;
  listingMonth: number;
  riskFactors: string[];
  summary: string;
  status: 'open' | 'subscribed' | 'listed' | 'passed';
  subscribedLots?: number;
  investedAmount?: number;
  listingPrice?: number;
  listingGainPct?: number;
  // Phase 4 IPO Allotment Lottery & Limited-Time Window
  allotmentProbability?: number; // 0.1..1.0
  windowClosesMonth?: number;
  allottedLots?: number;
  refundedAmount?: number;
  isFeaturedNova?: boolean;
}

export interface IPOSubscriptionRecord {
  id: string;
  companyName: string;
  symbol: string;
  sector: MarketSector;
  issuePrice: number;
  listingPrice: number;
  lots: number;
  investedAmount: number;
  proceeds: number;
  profitLoss: number;
  gainPct: number;
  listedMonth: number;
  outcomeNote: string;
}

export interface InsolvencyState {
  isInsolvent: boolean;
  enteredMonth: number | null;
  recoveryMonthsCompleted: number;
  austerityActive: boolean;
  restructuredCount: number;
}

export interface RetirementPlan {
  targetRetirementAge: number;
  expectedMonthlyExpenseToday: number;
  healthcareBufferMonthly: number;
  expectedReturnPct: number;
  expectedInflationPct: number;
  monthlyPensionEst: number;
}

export interface CareerState {
  status: EmploymentStatus;
  professionId?: ProfessionId;
  roleTitle: string;
  company: string;
  track: CareerTrack;
  careerLevel: number; // 1..6
  monthsInRole: number;
  monthsUnemployed: number;
  probationMonthsRemaining: number;
  performanceScore: number; // 40..100
  skillScore: number; // 0..100
  reputation: number; // 0..100
  lastAppraisalMonth: number;
  activeOffers: JobOffer[];
  history: CareerEventRecord[];
  upskillCompletedIds: string[];
  // Phase 3 Career, Employer & Education Extensions
  employerAssetId?: string;
  industry?: JobIndustry;
  city?: CityName;
  experienceMonths?: number;
  productivityScore?: number; // 40..100
  attendanceScore?: number; // 50..100
  employmentType?: 'full_time' | 'contract' | 'part_time' | 'self_employed' | 'student';
  workingHoursPerWeek?: number;
  qualifications?: string[];
  salaryHistory?: SalaryHistoryEntry[];
  warningsCount?: number;
  benefitsMonthly?: number;
  lastBonusMonth?: number;
  activeApplications?: JobApplication[];
  activeEnrollments?: ActiveCourseEnrollment[];
  educationHistory?: EducationRecord[];
}

export interface ExpenseBreakdown {
  rent: number;
  utilities: number;
  groceries: number;
  transport: number;
  familySupport: number;
  education: number;
  lifestyle: number;
}

export type HousingStatus = 'with_family' | 'shared_pg' | 'rented_1bhk' | 'rented_2bhk' | 'own_home';

export interface LifeState {
  ageYears: number;
  monthsIntoAge: number;
  city: CityName;
  housingStatus: HousingStatus;
  hasFamilyDependents: boolean;
  parentsRetired: boolean;
  familySupportActive: boolean;
  lifestyleTier: 'frugal' | 'balanced' | 'comfort';
  relationshipScore: number; // 0..100
  stressLevel: number; // 0..100
  healthIndex: number; // 0..100
  cumulativeInflationFactor: number; // starts at 1.0, grows monthly
  categoryInflationRates?: CategoryInflationRates;
  categoryInflationFactors?: CategoryInflationRates; // cumulative multipliers starting at 1.0
  lastRentHikeMonth: number;
  baseExpenses: ExpenseBreakdown;
  emergencyFundTargetMonths: number;
  retired: boolean;
  // Phase 3 Continuous Life Extensions
  playerName?: string;
  startingScenario?: StartingScenarioId;
  lifeStage?: LifeStage;
  householdMembers?: HouseholdMember[];
  recurringExpenses?: RecurringExpenseItem[];
  personalAssets?: PersonalAsset[];
  lifeTimeline?: LifeTimelineEntry[];
  milestones?: string[];
  relocationHistory?: RelocationRecord[];
}

/* ==================== PHASE 3 CONTINUOUS LIFE TYPES ==================== */

export type StartingScenarioId =
  | 'entry_employee'
  | 'experienced_pro'
  | 'job_seeker'
  | 'small_biz_owner'
  | 'graduating_student';

export type LifeStage =
  | 'Student / Early Career'
  | 'Young Professional'
  | 'Mid-Career'
  | 'Peak Earning'
  | 'Pre-Retirement'
  | 'Retired';

export type HouseholdMemberRole = 'self' | 'partner' | 'child' | 'parent' | 'sibling' | 'roommate';

export interface HouseholdMember {
  id: string;
  name: string;
  role: HouseholdMemberRole;
  ageYears: number;
  dependent: boolean;
  monthlyIncome: number;
  monthlyExpenseShare: number;
  addedMonth: number;
}

export interface RecurringExpenseItem {
  key:
    | 'rent'
    | 'groceries'
    | 'electricity'
    | 'water'
    | 'gas'
    | 'internet'
    | 'transport'
    | 'healthcare'
    | 'education'
    | 'maintenance'
    | 'insurance'
    | 'family_support'
    | 'entertainment'
    | 'personal';
  label: string;
  amount: number;
  category: 'Essential' | 'Family' | 'Asset' | 'Discretionary';
}

export type JobIndustry =
  | 'Technology'
  | 'Banking'
  | 'Healthcare'
  | 'Education'
  | 'Engineering'
  | 'Manufacturing'
  | 'Retail'
  | 'Government'
  | 'Logistics'
  | 'Media & Design'
  | 'Hospitality'
  | 'Entrepreneurship';

export interface JobVacancy {
  id: string;
  title: string;
  company: string;
  employerAssetId?: string;
  employerHealth?: 'Strong' | 'Healthy' | 'Watch' | 'Distressed' | 'Suspended';
  industry: JobIndustry;
  track: CareerTrack;
  city: CityName;
  level: number;
  salaryMonthly: number;
  benefitsMonthly: number;
  probationMonths: number;
  signingBonus: number;
  relocationCost: number;
  requiredSkill: number;
  requiredExperienceMonths: number;
  requiredQualification?: string;
  layoffRisk: 'Low' | 'Moderate' | 'Elevated';
  postedMonth: number;
  expiresMonth: number;
  description: string;
}

export type ApplicationStage =
  | 'applied'
  | 'interview'
  | 'offer'
  | 'negotiated'
  | 'accepted'
  | 'rejected'
  | 'withdrawn'
  | 'expired';

export interface JobApplication {
  id: string;
  vacancyId: string;
  title: string;
  company: string;
  employerAssetId?: string;
  industry: JobIndustry;
  track: CareerTrack;
  city: CityName;
  level: number;
  stage: ApplicationStage;
  appliedMonth: number;
  expiresMonth: number;
  offeredSalary: number;
  benefitsMonthly: number;
  signingBonus: number;
  relocationCost: number;
  probationMonths: number;
  layoffRisk: 'Low' | 'Moderate' | 'Elevated';
  qualificationMatchPct: number;
  interviewScore: number;
  negotiated: boolean;
  statusNote: string;
}

export interface SalaryHistoryEntry {
  month: number;
  salary: number;
  company: string;
  title: string;
  reason: string;
}

export type EducationType =
  | 'University'
  | 'Vocational'
  | 'Technical Cert'
  | 'Professional'
  | 'Management'
  | 'Industry Skill'
  | 'Online Course';

export interface EducationCourse {
  id: string;
  title: string;
  type: EducationType;
  cost: number;
  durationMonths: number;
  weeklyStudyHours: number;
  prerequisites: string[];
  minSkill: number;
  skillGain: number;
  xpGain: number;
  qualificationEarned?: string;
  relevantIndustries: JobIndustry[];
  summary: string;
}

export interface ActiveCourseEnrollment {
  courseId: string;
  title: string;
  type: EducationType;
  startMonth: number;
  durationMonths: number;
  monthsCompleted: number;
  weeklyStudyHours: number;
  totalFee: number;
  feePaidUpfront: number;
  monthlyInstallment: number;
  financedByLoanId?: string;
  qualificationEarned?: string;
  skillGain: number;
  xpGain: number;
}

export interface EducationRecord {
  courseId: string;
  title: string;
  type: EducationType;
  completedMonth: number;
  qualificationEarned?: string;
  totalCost: number;
}

export type PersonalAssetCategory =
  | 'smartphone'
  | 'computer'
  | 'electronics'
  | 'furniture'
  | 'appliance'
  | 'motorcycle'
  | 'car';

export interface PersonalAsset {
  id: string;
  templateId: string;
  name: string;
  category: PersonalAssetCategory;
  purchasePrice: number;
  marketValue: number; // Depreciated resale value used in net worth
  purchaseMonth: number;
  annualDepreciationPct: number;
  monthlyMaintenance: number;
  monthlyInsurance: number;
  monthlyFuelBase: number; // Non-zero for motorcycles/cars
  conditionPct: number; // 10..100
  linkedLoanId?: string;
  isVehicle: boolean;
}

export interface CityProfile {
  city: CityName;
  tier: 'Tier 1' | 'Tier 2';
  salaryMultiplier: number;
  rentMultiplier: number;
  colMultiplier: number;
  transportMultiplier: number;
  businessCostMultiplier: number;
  hiringMultiplier: number;
  summary: string;
}

export interface RelocationQuote {
  fromCity: CityName;
  toCity: CityName;
  movingCost: number;
  travelCost: number;
  rentalDeposit: number;
  brokerageFee: number;
  tempHousingCost: number;
  employerAllowance: number;
  totalUpfrontCost: number;
  projectedMonthlyRent: number;
  projectedMonthlyColDelta: number;
  projectedSalaryMonthly: number;
  transitionUnemploymentMonths: number;
}

export interface RelocationRecord {
  month: number;
  fromCity: CityName;
  toCity: CityName;
  netCost: number;
  reason: string;
}

export type ContextualEventDomain = 'career' | 'household' | 'business' | 'economy' | 'asset';

export interface ContextualEvent {
  id: string;
  domain: ContextualEventDomain;
  month: number;
  title: string;
  source: string;
  trigger: string;
  description: string;
  amountImpact: number;
  resolved: boolean;
}

export interface DecisionOption {
  id: string;
  label: string;
  description: string;
  preview?: string;
  minLiquidCash?: number;
  cashDelta?: number;
  bankDelta?: number;
  stressDelta?: number;
  relationshipDelta?: number;
  healthDelta?: number;
  skillDelta?: number;
  reputationDelta?: number;
  xpDelta?: number;
  note: string;
}

export interface ContextualDecision {
  id: string;
  domain: ContextualEventDomain;
  source: string;
  trigger: string;
  createdMonth: number;
  expiresMonth: number;
  title: string;
  description: string;
  options: DecisionOption[];
  status: 'pending' | 'resolved' | 'expired';
  resolvedOptionId?: string;
  resolvedMonth?: number;
  resolvedNote?: string;
}

export interface LifeTimelineEntry {
  id: string;
  month: number;
  ageYears: number;
  category: 'milestone' | 'career' | 'household' | 'relocation' | 'education' | 'asset' | 'business' | 'retirement' | 'economy';
  title: string;
  detail: string;
  isMilestone?: boolean;
}

export interface ProvidentFundState {
  balance: number; // EPF / Provident Fund accumulated corpus
  employeeMonthlyContribution: number;
  employerMonthlyContribution: number;
  annualInterestRatePct: number;
  monthsContributed: number;
  pensionEligible: boolean;
}

/* ==================== STORY ENGINE TYPES ==================== */

export type StoryChapterId =
  | 'ch1_first_job'
  | 'ch2_independent_living'
  | 'ch3_family_duties'
  | 'ch4_emergencies'
  | 'ch5_investing'
  | 'ch6_buying_home'
  | 'ch7_career_volatility'
  | 'ch8_market_crash'
  | 'ch9_inflation_slowdown'
  | 'ch10_retirement';

export interface StoryChoiceEffect {
  cashDelta?: number;
  bankDelta?: number;
  salaryDelta?: number;
  monthlyRentDelta?: number;
  familySupportDelta?: number;
  lifestyleDelta?: number;
  creditDelta?: number;
  xpDelta?: number;
  relationshipDelta?: number;
  stressDelta?: number;
  healthDelta?: number;
  skillDelta?: number;
  reputationDelta?: number;
  setFlag?: string;
  takeLoan?: {
    type: LoanTypeId;
    amount: number;
    tenureYears: number;
    label: string;
  };
  activateHealthInsurance?: boolean;
  activateTermInsurance?: boolean;
  setHousingStatus?: HousingStatus;
  triggerUnemploymentMonths?: number;
  setRetired?: boolean;
  consequenceNote: string;
}

export interface StoryChoice {
  id: string;
  label: string;
  description: string;
  requiresFlag?: string;
  minCash?: number;
  effectPreview: string;
  effect: StoryChoiceEffect;
}

export interface StoryEventInstance {
  id: string;
  templateId: string;
  chapterId: StoryChapterId;
  chapterTitle: string;
  month: number;
  title: string;
  narrative: string;
  stakesLabel: string;
  choices: StoryChoice[];
  linkedQuizSubject?: QuizSubject;
  resolvedChoiceId?: string;
  resolvedNote?: string;
}

export interface StoryChapterMeta {
  id: StoryChapterId;
  number: number;
  title: string;
  subtitle: string;
  minMonth: number;
  theme: string;
}

export interface LifeEventRecord {
  month: number;
  title: string;
  amount: number;
  description: string;
  category: 'income' | 'expense' | 'protected' | 'career' | 'story' | 'property';
}

/* ==================== DYNAMIC QUIZ ENGINE TYPES ==================== */

export type QuizSubject =
  | 'budgeting'
  | 'banking_debt'
  | 'equities'
  | 'mutual_funds'
  | 'real_estate'
  | 'macro_inflation'
  | 'tax_insurance'
  | 'crypto_risk';

export type QuizDifficulty = 1 | 2 | 3 | 4;

export interface QuizSubjectStats {
  attempts: number;
  correct: number;
  totalQuestions: number;
  accuracyPct: number;
}

export interface QuizQuestion {
  id: string;
  subject: QuizSubject;
  difficulty: QuizDifficulty;
  kind: 'concept' | 'numerical' | 'scenario';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  storyTag?: StoryChapterId;
}

export interface QuizAttemptRecord {
  id: string;
  month: number;
  subject: QuizSubject | 'mixed';
  difficulty: QuizDifficulty;
  score: number;
  total: number;
  xpEarned: number;
}

export interface LessonSection {
  heading: string;
  body: string;
  example?: string;
}

export interface Lesson {
  id: string;
  subject: QuizSubject;
  number: string;
  title: string;
  subtitle: string;
  readTime: string;
  xpReward: number;
  takeaway: string;
  riskNote: string;
  sections: LessonSection[];
  formula?: {
    label: string;
    expression: string;
    note: string;
  };
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  xpReward: number;
  completed: boolean;
  progressText: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  category: 'Learning' | 'Investing' | 'Property' | 'Wealth' | 'Life';
  rarity?: 'Bronze' | 'Silver' | 'Gold';
}

/* ==================== PHASE 4: SCAM INBOX, MYSTERY CARDS, RECORDS & MONTHLY QUIZ ==================== */

export type ScamInboxKind = 'double_money' | 'preapproved_loan' | 'fake_insider_ipo';

export interface ScamInboxOffer {
  id: string;
  kind: ScamInboxKind;
  month: number;
  expiresMonth: number;
  sender: string;
  title: string;
  pitch: string;
  redFlagHint: string;
  trapCost: number;
  creditPenalty: number;
  resolved: boolean;
  playerChoice?: 'accepted_trap' | 'ignored_safe';
  outcomeNote?: string;
}

export interface MysteryEventCard {
  id: string;
  month: number;
  title: string;
  prompt: string;
  oddsSummary: string;
  lowChancePct: number; // Minor expense
  midChancePct: number; // Routine / neutral
  highChancePct: number; // Variable modest payout
  lowAmount: number;
  highAmount: number;
  revealed: boolean;
  outcomeTier?: 'low' | 'mid' | 'high';
  outcomeAmount?: number;
  outcomeNote?: string;
}

export interface PersonalRecords {
  bestNetWorth: number;
  bestMonthlyStreak: number;
  currentLowStressStreak: number;
  lowestStressStreak: number;
  debtFreeMonthsStreak: number;
  bestDebtFreeStreak: number;
  scamsAvoidedCount: number;
  scamsFallenCount: number;
  monthlyQuizBestScore: number;
  monthlyQuizStreak: number;
  lastMonthlyQuizMonth: number | null;
  bestSavingsRatePct?: number;
  lowestStressMonthScore?: number;
}

export interface MonthlyQuizChallenge {
  month: number;
  questionIds: string[];
  currentIndex: number;
  answers: number[]; // selected option indices
  score: number;
  completed: boolean;
  xpAwarded: number;
}

export type NewsCategory = 'Macro' | 'Earnings' | 'Equity' | 'Property' | 'Gold' | 'Crypto' | 'Personal';

export interface NewsItem {
  id: string;
  headline: string;
  impactLabel: string;
  sentiment: 'positive' | 'negative' | 'neutral';
  category: NewsCategory;
  summary: string;
  monthTag: number;
  sourceDesk: string;
  relatedSymbols?: string[];
  isBreaking?: boolean;
  // V4 5-part causal journalism
  whatHappened?: string;
  whyItHappened?: string;
  affectedSectors?: MarketSector[];
  personalImpact?: string;
}

export interface LedgerEntry {
  id: string;
  month: number;
  type:
    | 'salary'
    | 'expense'
    | 'rent'
    | 'emi'
    | 'buy'
    | 'sell'
    | 'dividend'
    | 'tax'
    | 'bonus'
    | 'property'
    | 'maintenance'
    | 'bank'
    | 'interest'
    | 'insurance'
    | 'event'
    | 'story'
    | 'upgrade'
    | 'career'
    | 'business';
  title: string;
  source: string;
  amount: number;
  timestamp: string;
  /** Strictly monotonic sequence ID assigned by the central ledger engine. */
  seq?: number;
  /** Signed delta applied to wallet cash (for reconciliation). */
  walletDelta?: number;
  /** Signed delta applied to savings bank balance (for reconciliation). */
  bankDelta?: number;
  /** Post-transaction wallet cash snapshot. */
  walletAfter?: number;
  /** Post-transaction bank savings snapshot. */
  bankAfter?: number;
  /** True for net-cash-neutral transfers between wallet and savings account. */
  isInternalTransfer?: boolean;
}

export interface MonthlyStepLog {
  label: string;
  value: string;
  tone: 'positive' | 'negative' | 'neutral' | 'amber';
}

export interface FinancialHealthBreakdown {
  overallScore: number; // 0..100
  band: 'Critical' | 'Fragile' | 'Developing' | 'Strong' | 'Resilient';
  pillars: {
    financialLiteracy: number;
    investmentKnowledge: number;
    debtManagement: number;
    savingsDiscipline: number;
    riskManagement: number;
    decisionAccuracy: number;
    financialStability: number;
  };
}

export interface MonthlyStatement {
  month: number;
  regimeName: string;
  regimeChanged: boolean;
  salaryCredited: number;
  businessProfit: number;
  livingExpenses: number;
  expenseItems: { label: string; amount: number }[];
  savingsInterest: number;
  fdMaturedTotal: number;
  bondCoupons: number;
  dividendsCredited: number;
  rdDebited: number;
  rdMaturedTotal: number;
  insurancePremium: number;
  propertyMaintenance: number;
  propertyTaxPaid: number;
  propertyVacancyLoss: number;
  creditCardInterest: number;
  lifeEvent: LifeEventRecord | null;
  storyTriggered: string | null;
  rentCollected: number;
  propertyEMIDeducted: number;
  personalEMIDeducted: number;
  interestPaidTotal: number;
  taxPaidThisMonth: number;
  missedEMIPenalty: number;
  totalIncome: number;
  totalExpenses: number;
  savingsRatePct: number;
  netCashFlow: number;
  marketChange: number;
  propertyChange: number;
  netWorthBefore: number;
  netWorthAfter: number;
  xpEarned: number;
  creditScoreDelta: number;
  inflationRate: number;
  repoRate: number;
  financialHealthScore: number;
  biggestMistake: string;
  bestDecision: string;
  recommendations: string[];
  advisorTip: string | null;
  headline: string;
  steps: MonthlyStepLog[];
  notes: string[];
}

export interface NetWorthPoint {
  month: number;
  netWorth: number;
  cash: number;
  investments: number;
  propertyEquity: number;
  debt: number;
}

export interface GameState {
  version: number;
  seed: number;
  rngState: number;
  difficulty: DifficultyMode;
  lastSavedAt: string;
  month: number;
  dayCounter: number; // simulated trading days since start
  processedMonths: number[];
  cash: number; // Wallet / liquid cash
  bankBalance: number; // Savings account balance
  monthlySalary: number;
  monthlyExpenses: number; // Computed total snapshot for backwards compatibility
  xp: number;
  realizedPnL: number;
  totalTrades: number;
  totalTaxesPaid: number;
  totalDividendsEarned: number;
  totalInterestPaid: number;
  assets: MarketAsset[];
  holdings: Record<string, Holding>;
  sipMandates: SipMandate[];
  fundHoldings: Record<string, FundHolding>;
  activeIPOs: IPOOffering[];
  ipoHistory: IPOSubscriptionRecord[];
  ownedProperties: OwnedProperty[];
  marketSessionOpen: boolean;
  marketDataMode: 'simulated' | 'reference';
  lastMarketUpdateTs: string;
  // Economy v3
  economyRegime: EconomyRegimeId;
  monthsInRegime: number;
  indicators: EconomicIndicators;
  economyHistory: EconomyHistoryEntry[];
  lastMacroDrivers?: string[];
  bankRateShiftNote?: string;
  // Career & Life v3
  career: CareerState;
  life: LifeState;
  insolvency: InsolvencyState;
  retirementPlan: RetirementPlan;
  // Business Simulator v3
  activeBusinesses: BusinessState[];
  closedBusinessesCount: number;
  // Story Engine v3
  currentChapterId: StoryChapterId;
  pendingStoryEvent: StoryEventInstance | null;
  storyHistory: StoryEventInstance[];
  seenStoryTemplateIds: string[];
  storyFlags: string[];
  // Banking & Credit
  fixedDeposits: FixedDeposit[];
  bonds: BondHolding[];
  recurringDeposits: RecurringDeposit[];
  activeLoans: ActiveLoan[];
  creditCard: CreditCardState;
  creditScore: number;
  creditHistory: CreditScoreEntry[];
  // Insurance & Events
  insurance: InsuranceState;
  lifeEventHistory: LifeEventRecord[];
  ownedUpgrades: UpgradeId[];
  // Learning, Fraud Lab & Adaptive Quiz v3
  completedLessons: string[];
  lessonBestScores: Record<string, number>;
  quizMastery: Record<QuizSubject, number>; // 0..100
  quizSubjectStats: Record<QuizSubject, QuizSubjectStats>;
  recentQuizQuestionIds: string[];
  quizAttempts: QuizAttemptRecord[];
  completedFraudIds: string[];
  fraudSafeCount: number;
  fraudAttemptsCount: number;
  monthlyChallenge: MonthlyChallengeState | null;
  // Quests & Achievements
  claimedQuestIds: string[];
  unlockedAchievementIds: string[];
  // History & Statements
  netWorthHistory: NetWorthPoint[];
  ledger: LedgerEntry[];
  ledgerSeq?: number;
  activeNewsIndex: number;
  newsFeed: NewsItem[];
  lastStatement: MonthlyStatement | null;
  livePricesEnabled: boolean;
  // Phase 3 Continuous Life Simulation Extensions
  providentFund?: ProvidentFundState;
  jobMarket?: JobVacancy[];
  contextualEvents?: ContextualEvent[];
  pendingDecisions?: ContextualDecision[];
  decisionHistory?: ContextualDecision[];
  insuranceClaims?: InsuranceClaimRecord[];
  // Phase 4: Harder Real-Life Systems & Ethical Retention Loops
  scamInbox?: ScamInboxOffer[];
  mysteryCard?: MysteryEventCard | null;
  records?: PersonalRecords;
  monthlyQuizChallenge?: MonthlyQuizChallenge | null;
  monthStreak?: number;
  knowledgeConfettiTick?: number;
  nextEarningsMonth?: number;
  decemberTaxDuePaidYears?: number[];
  gigMonthsLeft?: number;
  gigMonthlyIncome?: number;
  // Phase 4.1 Audits: Frequent Monthly Changes & Hard-Curve Life Audit
  lastMonthChanges?: MonthlyChangeItem[];
  latestAudit?: MonthlyAuditReport | null;
  auditHistory?: MonthlyAuditReport[];
  yearlyAudits?: YearlyAuditSummary[];
  billFluctuations?: BillFluctuations;
  monthlySubscriptionsBase?: number;
  householdNeedsNote?: string;
  questionOfMonth?: QuestionOfMonthState | null;
  // Phase 5: Deeper Realism, Frequent Movement & Hard Addictive Loops
  lastSalarySlip?: SalarySlip | null;
  tdsPaidThisYear?: number;
  calendarDueDates?: CalendarDueDate[];
  weeklyEnvelopes?: WeeklyEnvelope[];
  envelopeMode?: 'strict' | 'normal' | 'relaxed';
  cityColIndices?: Partial<Record<CityName, number>>;
  chartEventMarkers?: ChartEventMarker[];
  seasonalChallenge?: SeasonalChallengeState | null;
  marketWindows?: MarketWindow[];
  yearlyAuditLetters?: YearlyAuditLetter[];
  activeBlackSwan?: BlackSwanEvent | null;
  blackSwanHistory?: BlackSwanEvent[];
  lastEnvelopePenaltyNote?: string;
  // Phase 6: Customizable Character, Liberty Trade-offs & Ethical Cosmetic Progression
  character?: import('./character').CharacterProfile;
  characterBannerDismissed?: boolean;
  bestAuditGradeEver?: AuditGrade;
}

/* ==================== PHASE 4.1: AUDITS TYPES ==================== */

export interface MonthlyChangeItem {
  id: string;
  label: string;
  category: 'market' | 'expense' | 'income' | 'household' | 'tax' | 'countdown' | 'life';
  detail: string;
  deltaText: string;
  direction: 'up' | 'down' | 'flat';
  tone: 'good' | 'bad' | 'neutral';
}

export type AuditGrade = 'A+' | 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C+' | 'C' | 'D' | 'F';

export interface AuditMetric {
  key: 'savings' | 'debt' | 'emergency' | 'insurance' | 'stress' | 'learning';
  label: string;
  valueText: string;
  grade: AuditGrade;
  score: number; // 0..100
  note: string;
}

export interface MonthlyAuditReport {
  month: number;
  year: number;
  overallGrade: AuditGrade;
  overallScore: number; // 0..100
  previousGrade: AuditGrade | null;
  scoreDelta: number;
  metrics: AuditMetric[];
  verdict: string;
}

export interface YearlyAuditSummary {
  year: number;
  avgScore: number;
  grade: AuditGrade;
  bestGrade: AuditGrade;
  worstGrade: AuditGrade;
  monthsAudited: number;
  highlight: string;
}

export interface BillFluctuations {
  food: number; // multiplicative factor e.g. 0.94..1.14
  fuel: number;
  utilities: number;
  subscriptions: number;
}

export interface QuestionOfMonthState {
  month: number;
  questionId: string;
  answeredIndex: number | null;
  correct: boolean | null;
  xpAwarded: number;
}

/* ==================== PHASE 5: REALISM, GRAPHICS & LOOPS ==================== */

export interface SalarySlip {
  month: number;
  grossPay: number;
  basicPay: number;
  hra: number;
  specialAllowance: number;
  pfDeduction: number;
  professionalTax: number;
  monthlyTds: number;
  inHandPay: number;
  effectiveDeductionPct: number;
  note: string;
}

export interface CalendarDueDate {
  id: string;
  dayOfMonth: number;
  label: string;
  category: 'rent' | 'utilities' | 'emi' | 'sip' | 'festival' | 'annual';
  amount: number;
  status: 'paid' | 'due' | 'seasonal';
}

export interface WeeklyEnvelope {
  key: 'food' | 'fuel' | 'fun';
  label: string;
  budget: number;
  spent: number;
  weekAmounts: [number, number, number, number];
  status: 'ok' | 'tight' | 'overspent';
  stressImpact: number;
}

export interface ChartEventMarker {
  month: number;
  kind: 'job_change' | 'crash' | 'home_purchase' | 'black_swan' | 'milestone';
  label: string;
}

export interface SeasonalChallengeState {
  id: string;
  month: number;
  calendarMonth: number; // 1..12
  title: string;
  goalLabel: string;
  targetDescription: string;
  status: 'active' | 'completed' | 'missed';
  streak: number;
  bestStreak: number;
  progressPct: number;
}

export interface MarketWindow {
  id: string;
  kind: 'dip_alert' | 'earnings' | 'ipo';
  symbol: string;
  assetId?: string;
  title: string;
  detail: string;
  createdMonth: number;
  expiresMonth: number;
  changePct?: number;
}

export interface YearlyAuditLetter {
  year: number;
  ageYears: number;
  grade: AuditGrade;
  avgScore: number;
  subject: string;
  body: string;
  closingNote: string;
}

export interface BlackSwanEvent {
  id: string;
  month: number;
  kind: 'layoff_wave' | 'fd_rate_jump' | 'family_health';
  title: string;
  summary: string;
  financialImpact: number;
  protectedByInsurance?: boolean;
}

