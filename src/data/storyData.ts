import {
  CareerTrack,
  GameState,
  HousingStatus,
  StoryChapterId,
  StoryChapterMeta,
  StoryEventInstance,
} from '../types/finance';
import { RngContext } from '../engine/rng';
import { generateId } from '../utils/format';

export const STORY_CHAPTERS: StoryChapterMeta[] = [
  {
    id: 'ch1_first_job',
    number: 1,
    title: 'First Job & First Salary',
    subtitle: 'Learning to separate fixed obligations from early-career lifestyle pressure.',
    minMonth: 1,
    theme: 'Cash Flow Discipline',
  },
  {
    id: 'ch2_independent_living',
    number: 2,
    title: 'Renting & Living Independently',
    subtitle: 'Security deposits, annual rent hikes, and the real cost of running a home.',
    minMonth: 4,
    theme: 'Fixed Obligations',
  },
  {
    id: 'ch3_family_duties',
    number: 3,
    title: 'Family Responsibilities',
    subtitle: 'Supporting parents, education needs, and major household events without debt traps.',
    minMonth: 8,
    theme: 'Dependence & Balance',
  },
  {
    id: 'ch4_emergencies',
    number: 4,
    title: 'Emergency Expenses',
    subtitle: 'When unexpected medical, repair, or legal shocks test your liquidity buffer.',
    minMonth: 13,
    theme: 'Crisis Resilience',
  },
  {
    id: 'ch5_investing',
    number: 5,
    title: 'Learning to Invest',
    subtitle: 'Distinguishing noise, scams, and speculation from disciplined asset allocation.',
    minMonth: 18,
    theme: 'Risk & Allocation',
  },
  {
    id: 'ch6_buying_home',
    number: 6,
    title: 'Buying a House',
    subtitle: 'Weighing down payments, stamp duty, interest rate risk, and liquidity lock-up.',
    minMonth: 25,
    theme: 'Leverage & Illiquidity',
  },
  {
    id: 'ch7_career_volatility',
    number: 7,
    title: 'Career Growth & Job Loss',
    subtitle: 'Managing promotions, toxic workplaces, probation periods, and sudden layoffs.',
    minMonth: 32,
    theme: 'Human Capital',
  },
  {
    id: 'ch8_market_crash',
    number: 8,
    title: 'Market Crashes',
    subtitle: 'Emotional discipline when portfolio drawdowns collide with fear-driven headlines.',
    minMonth: 40,
    theme: 'Behavioral Finance',
  },
  {
    id: 'ch9_inflation_slowdown',
    number: 9,
    title: 'Inflation & Economic Slowdown',
    subtitle: 'Protecting real purchasing power when living costs outpace salary increments.',
    minMonth: 49,
    theme: 'Real Returns',
  },
  {
    id: 'ch10_retirement',
    number: 10,
    title: 'Retirement & Financial Independence',
    subtitle: 'Transitioning from salary accumulation to sustainable corpus preservation.',
    minMonth: 60,
    theme: 'Capital Longevity',
  },
];

export interface StoryTemplate {
  id: string;
  chapterId: StoryChapterId;
  condition?: (state: GameState) => boolean;
  build: (state: GameState, rng: RngContext) => Omit<StoryEventInstance, 'id' | 'month' | 'chapterTitle'>;
}

export const STORY_TEMPLATES: StoryTemplate[] = [
  /* ===== CHAPTER 1: FIRST JOB & FIRST SALARY ===== */
  {
    id: 'ch1_welcome_salary_plan',
    chapterId: 'ch1_first_job',
    build: (state) => ({
      templateId: 'ch1_welcome_salary_plan',
      chapterId: 'ch1_first_job',
      title: 'Your First Real Salary Split',
      narrative: `Your take-home salary of ₹${state.monthlySalary.toLocaleString('en-IN')} at ${state.career.company} clears in full this month. Colleagues are already financing weekend getaways and new phones on no-cost EMIs, while your parents remind you to keep cash liquid for unexpected costs.`,
      stakesLabel: 'Sets initial savings habit & stress baseline',
      linkedQuizSubject: 'budgeting',
      choices: [
        {
          id: 'auto_emergency',
          label: 'Lock into frugal budget & build buffer',
          description: 'Move ₹15,000 into your Savings Account and keep lifestyle modest.',
          minCash: 15000,
          effectPreview: '₹15,000 Wallet -> Bank · Lifestyle -₹1,200/mo · +20 XP',
          effect: {
            cashDelta: -15000,
            bankDelta: 15000,
            lifestyleDelta: -1200,
            xpDelta: 20,
            stressDelta: -4,
            setFlag: 'early_saver',
            consequenceNote: 'Built early liquidity discipline and lowered monthly lifestyle drag.',
          },
        },
        {
          id: 'upgrade_phone_emi',
          label: 'Finance a flagship phone on EMI',
          description: 'Take a ₹55,000 consumer loan (1 yr) to match peer expectations.',
          effectPreview: 'Loan ₹55,000 · Stress -2 · Lifestyle +₹800/mo · Credit -5',
          effect: {
            lifestyleDelta: 800,
            stressDelta: -2,
            relationshipDelta: 2,
            creditDelta: -5,
            setFlag: 'early_emi_habit',
            takeLoan: {
              type: 'personal',
              amount: 55000,
              tenureYears: 1,
              label: 'Smartphone EMI Loan',
            },
            consequenceNote: 'Committed early salary to depreciating-asset EMI payments.',
          },
        },
        {
          id: 'send_first_gift',
          label: 'Send a ₹10,000 appreciation gift home',
          description: 'Celebrate your first paycheck by honoring family support.',
          minCash: 10000,
          effectPreview: '-₹10,000 cash · Relationship +12 · +15 XP',
          effect: {
            cashDelta: -10000,
            relationshipDelta: 12,
            stressDelta: -3,
            xpDelta: 15,
            setFlag: 'family_first',
            consequenceNote: 'Strengthened family trust early, though liquid reserves dipped.',
          },
        },
      ],
    }),
  },
  {
    id: 'ch1_health_cover_choice',
    chapterId: 'ch1_first_job',
    condition: (s) => !s.insurance.healthActive,
    build: () => ({
      templateId: 'ch1_health_cover_choice',
      chapterId: 'ch1_first_job',
      title: 'Employer Insurance Limits Exposed',
      narrative: 'A teammate underwent an unexpected appendix surgery and discovered the basic company floater capped room rent, leaving ₹32,000 out of pocket. You realize corporate coverage also ends the day you resign or face a layoff.',
      stakesLabel: 'Insurance protection vs monthly cash flow',
      linkedQuizSubject: 'tax_insurance',
      choices: [
        {
          id: 'buy_personal_health',
          label: 'Buy independent ₹5L health insurance',
          description: 'Commit ₹1,150/month for continuous personal medical coverage.',
          effectPreview: 'Health Insurance ON (-₹1,150/mo) · Stress -6 · +25 XP',
          effect: {
            activateHealthInsurance: true,
            stressDelta: -6,
            healthDelta: 4,
            xpDelta: 25,
            setFlag: 'insured_early',
            consequenceNote: 'Activated personal health insurance with 10% realistic co-pay.',
          },
        },
        {
          id: 'rely_on_employer',
          label: 'Rely on corporate policy for now',
          description: 'Save the ₹1,150/month premium, accepting full out-of-pocket risk outside work.',
          effectPreview: '₹0 monthly cost · Higher medical shock exposure',
          effect: {
            stressDelta: 3,
            setFlag: 'deferred_health_cover',
            consequenceNote: 'Saved ₹1,150/month, but any major bill without active policy hits wallet directly.',
          },
        },
      ],
    }),
  },
  {
    id: 'ch1_probation_pressure',
    chapterId: 'ch1_first_job',
    build: (s, rng) => {
      const courseCost = rng.int(6000, 12000);
      return {
        templateId: 'ch1_probation_pressure',
        chapterId: 'ch1_first_job',
        title: 'First Quarterly Manager Check-in',
        narrative: `Your manager notes solid effort during your role as ${s.career.roleTitle}, but mentions that promotions depend on stronger analytical and domain depth. An accredited weekend bootcamp costs ₹${courseCost.toLocaleString('en-IN')}.`,
        stakesLabel: 'Short-term cash vs earning power',
        linkedQuizSubject: 'budgeting',
        choices: [
          {
            id: 'pay_bootcamp',
            label: `Enroll in the bootcamp (-₹${courseCost.toLocaleString('en-IN')})`,
            description: 'Sacrifice weekends and cash to sharpen core job skills.',
            minCash: courseCost,
            effectPreview: `-₹${courseCost.toLocaleString('en-IN')} · Skill +12 · Reputation +8 · Stress +4`,
            effect: {
              cashDelta: -courseCost,
              skillDelta: 12,
              reputationDelta: 8,
              stressDelta: 4,
              xpDelta: 30,
              setFlag: 'skill_builder',
              consequenceNote: 'Invested in human capital; improved odds of appraisal and job offers.',
            },
          },
          {
            id: 'self_study',
            label: 'Self-study free documentation after work',
            description: 'Zero fee, slower skill growth, moderate fatigue.',
            effectPreview: '₹0 cost · Skill +5 · Stress +2 · +15 XP',
            effect: {
              skillDelta: 5,
              stressDelta: 2,
              xpDelta: 15,
              consequenceNote: 'Kept cash intact while slowly building competency.',
            },
          },
          {
            id: 'protect_work_life',
            label: 'Keep steady pace and rest',
            description: 'Prioritize mental recovery; career acceleration pauses for now.',
            effectPreview: 'Stress -6 · Health +4 · Reputation -2',
            effect: {
              stressDelta: -6,
              healthDelta: 4,
              reputationDelta: -2,
              consequenceNote: 'Preserved health and stress balance over accelerated promotion.',
            },
          },
        ],
      };
    },
  },

  /* ===== CHAPTER 2: RENTING & INDEPENDENT LIVING ===== */
  {
    id: 'ch2_rent_renewal',
    chapterId: 'ch2_independent_living',
    condition: (s) => s.life.housingStatus !== 'own_home',
    build: (s, rng) => {
      const hike = Math.round(s.life.baseExpenses.rent * rng.range(0.08, 0.14) / 100) * 100;
      const deposit = rng.int(22000, 38000);
      return {
        templateId: 'ch2_rent_renewal',
        chapterId: 'ch2_independent_living',
        title: 'Landlord Demands Renewal Hike',
        narrative: `Your landlord in ${s.life.city} cites rising maintenance and demand to propose a ₹${hike.toLocaleString('en-IN')}/month rent increase. Moving to a smaller place avoids the hike but requires brokerage and shifting costs.`,
        stakesLabel: 'Permanent housing expense vs relocation friction',
        linkedQuizSubject: 'real_estate',
        choices: [
          {
            id: 'accept_hike',
            label: `Renew and accept +₹${hike.toLocaleString('en-IN')}/mo`,
            description: 'Stay put with zero shifting disruption.',
            effectPreview: `Monthly Rent +₹${hike.toLocaleString('en-IN')} · Stress -2`,
            effect: {
              monthlyRentDelta: hike,
              stressDelta: -2,
              consequenceNote: `Locked into higher fixed rent (+₹${hike.toLocaleString('en-IN')}/mo).`,
            },
          },
          {
            id: 'negotiate_hard',
            label: 'Negotiate half the hike with 11-month lock-in',
            description: 'Counter professionally; landlord meets halfway.',
            effectPreview: `Monthly Rent +₹${Math.round(hike * 0.5).toLocaleString('en-IN')} · +20 XP`,
            effect: {
              monthlyRentDelta: Math.round(hike * 0.5),
              stressDelta: 3,
              xpDelta: 20,
              consequenceNote: 'Negotiated rent increase down to 50% of the initial ask.',
            },
          },
          {
            id: 'downsize_shift',
            label: `Move to cheaper unit (-₹${deposit.toLocaleString('en-IN')} shifting)`,
            description: 'Pay one-time brokerage/movers to cut base rent permanently.',
            minCash: deposit,
            effectPreview: `-₹${deposit.toLocaleString('en-IN')} once · Rent -₹2,500/mo · Stress +6`,
            effect: {
              cashDelta: -deposit,
              monthlyRentDelta: -2500,
              stressDelta: 6,
              setHousingStatus: 'shared_pg' as HousingStatus,
              setFlag: 'downsized_once',
              consequenceNote: 'Took an upfront shifting hit to reduce monthly fixed burn.',
            },
          },
        ],
      };
    },
  },
  {
    id: 'ch2_commute_dilemma',
    chapterId: 'ch2_independent_living',
    build: (s) => ({
      templateId: 'ch2_commute_dilemma',
      chapterId: 'ch2_independent_living',
      title: 'Two-Hour Commute Taking a Toll',
      narrative: `With fuel at ₹${s.indicators.fuelPricePerLitre}/L and traffic worsening in ${s.life.city}, your daily commute leaves you exhausted. A colleague offers to sell a well-maintained used scooter/car combo, or you can absorb higher metro + cab spending.`,
      stakesLabel: 'Debt/cash outflow vs daily time & health',
      linkedQuizSubject: 'banking_debt',
      choices: [
        {
          id: 'used_scooter_cash',
          label: 'Buy a reliable used commuter (-₹42,000)',
          description: 'Pay cash upfront; avoid auto loan interest.',
          minCash: 42000,
          effectPreview: '-₹42,000 cash · Stress -7 · Health +5',
          effect: {
            cashDelta: -42000,
            stressDelta: -7,
            healthDelta: 5,
            xpDelta: 20,
            consequenceNote: 'Reduced commute fatigue without adding loan EMIs.',
          },
        },
        {
          id: 'auto_loan_car',
          label: 'Finance a compact car (₹2,80,000 Auto Loan)',
          description: 'Comfort and family prestige, but 5-year EMI + fuel/maintenance burden.',
          effectPreview: 'Auto Loan ₹2.8L (5 yrs) · Lifestyle +₹2,200/mo · Stress -4',
          effect: {
            lifestyleDelta: 2200,
            stressDelta: -4,
            relationshipDelta: 6,
            creditDelta: -6,
            setFlag: 'owns_financed_car',
            takeLoan: {
              type: 'car',
              amount: 280000,
              tenureYears: 5,
              label: 'Compact Car Loan',
            },
            consequenceNote: 'Added depreciating-asset loan EMI and running expenses.',
          },
        },
        {
          id: 'public_transit',
          label: 'Stick to metro/bus transit',
          description: 'Keep capital fully invested and debt-free despite longer commute.',
          effectPreview: '₹0 upfront · Stress +4 · Health -2',
          effect: {
            stressDelta: 4,
            healthDelta: -2,
            xpDelta: 15,
            consequenceNote: 'Prioritized cash preservation over commute comfort.',
          },
        },
      ],
    }),
  },

  /* ===== CHAPTER 3: FAMILY RESPONSIBILITIES ===== */
  {
    id: 'ch3_parents_retirement',
    chapterId: 'ch3_family_duties',
    build: () => ({
      templateId: 'ch3_parents_retirement',
      chapterId: 'ch3_family_duties',
      title: 'Parents Enter Semi-Retirement',
      narrative: 'Your father’s regular income has ended. They have a modest pension and own their home, but rising medical and grocery bills leave a monthly shortfall. They do not ask directly, yet you see the strain during phone calls.',
      stakesLabel: 'Permanent monthly family commitment vs relationship',
      linkedQuizSubject: 'budgeting',
      choices: [
        {
          id: 'full_monthly_support',
          label: 'Commit ₹8,000/mo regular family support',
          description: 'Reliable recurring remittance tied to your monthly budget.',
          effectPreview: 'Family Support +₹8,000/mo · Relationship +16 · Stress +3',
          effect: {
            familySupportDelta: 8000,
            relationshipDelta: 16,
            stressDelta: 3,
            xpDelta: 25,
            setFlag: 'supports_parents',
            consequenceNote: 'Stepped up with predictable monthly remittance; tightened investable surplus.',
          },
        },
        {
          id: 'modest_support_cover',
          label: 'Commit ₹4,000/mo + review medical cover',
          description: 'Balanced support while preserving emergency savings.',
          effectPreview: 'Family Support +₹4,000/mo · Relationship +8',
          effect: {
            familySupportDelta: 4000,
            relationshipDelta: 8,
            xpDelta: 20,
            setFlag: 'balanced_family_support',
            consequenceNote: 'Created sustainable ongoing family assistance.',
          },
        },
        {
          id: 'one_time_transfer',
          label: 'Provide ₹25,000 one-time cushion only',
          description: 'Avoid permanent monthly drag, risking future friction.',
          minCash: 25000,
          effectPreview: '-₹25,000 once · Relationship -4 · Stress +4',
          effect: {
            cashDelta: -25000,
            relationshipDelta: -4,
            stressDelta: 4,
            consequenceNote: 'Protected monthly cash flow, though parents remain exposed to inflation.',
          },
        },
      ],
    }),
  },
  {
    id: 'ch3_family_wedding',
    chapterId: 'ch3_family_duties',
    build: (s, rng) => {
      const contribution = rng.int(40000, 75000);
      const loanAmt = Math.round(contribution * 0.85);
      return {
        templateId: 'ch3_family_wedding',
        chapterId: 'ch3_family_duties',
        title: 'Sibling’s Wedding Contribution Expected',
        narrative: `Relatives assume a working family member will contribute generously to the upcoming wedding ceremonies. The informal ask is ₹${contribution.toLocaleString('en-IN')}. Saying no creates social awkwardness; borrowing creates years of EMI.`,
        stakesLabel: 'Social pressure vs balance-sheet damage',
        linkedQuizSubject: 'banking_debt',
        choices: [
          {
            id: 'pay_from_cash',
            label: `Pay ₹${contribution.toLocaleString('en-IN')} from savings`,
            description: 'Meet full expectation without taking debt, depleting liquidity.',
            minCash: contribution,
            effectPreview: `-₹${contribution.toLocaleString('en-IN')} cash · Relationship +14 · Stress +3`,
            effect: {
              cashDelta: -contribution,
              relationshipDelta: 14,
              stressDelta: 3,
              consequenceNote: 'Avoided debt while taking a heavy one-time liquidity hit.',
            },
          },
          {
            id: 'set_boundary',
            label: 'Contribute a firm ₹20,000 boundary',
            description: 'Be transparent about your budget and emergency fund rules.',
            minCash: 20000,
            effectPreview: '-₹20,000 cash · Relationship -3 · +25 XP',
            effect: {
              cashDelta: -20000,
              relationshipDelta: -3,
              stressDelta: -2,
              xpDelta: 25,
              setFlag: 'financial_boundaries',
              consequenceNote: 'Protected long-term financial stability by communicating clear limits.',
            },
          },
          {
            id: 'borrow_wedding',
            label: `Take a ₹${loanAmt.toLocaleString('en-IN')} personal loan (2 yrs)`,
            description: 'Preserve image today and repay high-interest EMIs over 24 months.',
            effectPreview: `Personal Loan ₹${loanAmt.toLocaleString('en-IN')} · Credit -10 · Stress +7`,
            effect: {
              relationshipDelta: 10,
              creditDelta: -10,
              stressDelta: 7,
              takeLoan: {
                type: 'personal',
                amount: loanAmt,
                tenureYears: 2,
                label: 'Family Wedding Loan',
              },
              consequenceNote: 'Financed social ceremony using expensive unsecured debt.',
            },
          },
        ],
      };
    },
  },

  /* ===== CHAPTER 4: EMERGENCY EXPENSES ===== */
  {
    id: 'ch4_medical_crisis',
    chapterId: 'ch4_emergencies',
    build: (s, rng) => {
      const bill = rng.int(55000, 95000);
      const insuredOut = Math.round(bill * 0.15); // co-pay & non-payables
      return {
        templateId: 'ch4_medical_crisis',
        chapterId: 'ch4_emergencies',
        title: 'Urgent Hospitalization Shock',
        narrative: s.insurance.healthActive
          ? `A sudden medical procedure incurs a ₹${bill.toLocaleString('en-IN')} hospital bill. Your active health insurance absorbs the majority, leaving ₹${insuredOut.toLocaleString('en-IN')} in co-pay and non-consumables.`
          : `A sudden medical procedure generates an urgent ₹${bill.toLocaleString('en-IN')} hospital bill. Without personal health cover active, the entire cost falls directly on you.`,
        stakesLabel: 'Crisis resilience tested by liquidity & insurance',
        linkedQuizSubject: 'tax_insurance',
        choices: s.insurance.healthActive
          ? [
              {
                id: 'pay_copay',
                label: `Settle ₹${insuredOut.toLocaleString('en-IN')} co-pay from cash`,
                description: 'Clear claim cleanly and protect credit history.',
                minCash: insuredOut,
                effectPreview: `-₹${insuredOut.toLocaleString('en-IN')} · Health +6 · Stress -3 · +25 XP`,
                effect: {
                  cashDelta: -insuredOut,
                  healthDelta: 6,
                  stressDelta: -3,
                  xpDelta: 25,
                  consequenceNote: `Health policy prevented ₹${(bill - insuredOut).toLocaleString('en-IN')} of out-of-pocket loss.`,
                },
              },
              {
                id: 'put_copay_card',
                label: 'Put co-pay on credit card EMI',
                description: 'Keep cash untouched, paying steep card financing rates.',
                effectPreview: `Card Debt ₹${insuredOut.toLocaleString('en-IN')} · Credit -12`,
                effect: {
                  creditDelta: -12,
                  stressDelta: 4,
                  takeLoan: {
                    type: 'credit_card',
                    amount: insuredOut,
                    tenureYears: 1,
                    label: 'Medical Card Balance',
                  },
                  consequenceNote: 'Kept wallet cash intact at the cost of high-interest card debt.',
                },
              },
            ]
          : [
              {
                id: 'pay_full_cash',
                label: `Pay full ₹${bill.toLocaleString('en-IN')} from liquid cash`,
                description: 'Absorbs emergency savings brutally, avoids high-interest loan.',
                minCash: bill,
                effectPreview: `-₹${bill.toLocaleString('en-IN')} · Stress +10 · Health +4`,
                effect: {
                  cashDelta: -bill,
                  stressDelta: 10,
                  healthDelta: 4,
                  consequenceNote: 'Emergency drained substantial cash due to lacking insurance.',
                },
              },
              {
                id: 'medical_personal_loan',
                label: `Finance ₹${bill.toLocaleString('en-IN')} via Personal Loan`,
                description: 'Forced into 2-year unsecured loan to clear hospital discharge.',
                effectPreview: `Personal Loan ₹${bill.toLocaleString('en-IN')} · Credit -15 · Stress +14`,
                effect: {
                  creditDelta: -15,
                  stressDelta: 14,
                  healthDelta: 2,
                  takeLoan: {
                    type: 'personal',
                    amount: bill,
                    tenureYears: 2,
                    label: 'Emergency Medical Loan',
                  },
                  consequenceNote: 'Uninsured emergency created multi-year debt pressure.',
                },
              },
              {
                id: 'pay_and_insure',
                label: 'Settle via loan & activate Health Insurance now',
                description: 'Stop future shocks immediately alongside resolving current bill.',
                effectPreview: `Loan ₹${bill.toLocaleString('en-IN')} + Health Cover ON (-₹1,150/mo)`,
                effect: {
                  creditDelta: -12,
                  stressDelta: 8,
                  activateHealthInsurance: true,
                  xpDelta: 25,
                  takeLoan: {
                    type: 'personal',
                    amount: bill,
                    tenureYears: 2,
                    label: 'Emergency Medical Loan',
                  },
                  consequenceNote: 'Learned the hard way — activated health cover for future shocks.',
                },
              },
            ],
      };
    },
  },
  {
    id: 'ch4_appliance_repair',
    chapterId: 'ch4_emergencies',
    build: (_s, rng) => {
      const repair = rng.int(18000, 32000);
      return {
        templateId: 'ch4_appliance_repair',
        chapterId: 'ch4_emergencies',
        title: 'Plumbing Leak & Appliance Failure',
        narrative: `An unnoticed bathroom seepage damaged the downstairs ceiling and shorted out your inverter/laptop adapter. The urgent repair quote totals ₹${repair.toLocaleString('en-IN')}.`,
        stakesLabel: 'Unexpected repair reserve check',
        linkedQuizSubject: 'budgeting',
        choices: [
          {
            id: 'proper_fix',
            label: `Pay ₹${repair.toLocaleString('en-IN')} for permanent repair`,
            description: 'Use licensed technicians and waterproof properly.',
            minCash: repair,
            effectPreview: `-₹${repair.toLocaleString('en-IN')} · Stress -2`,
            effect: {
              cashDelta: -repair,
              stressDelta: -2,
              consequenceNote: 'Resolved root cause with emergency cash reserve.',
            },
          },
          {
            id: 'card_split',
            label: 'Pay via Credit Card revolving balance',
            description: 'Defer cash hit at punishing 32%+ annual interest.',
            effectPreview: `Card Debt ₹${repair.toLocaleString('en-IN')} · Credit -10 · Stress +5`,
            effect: {
              creditDelta: -10,
              stressDelta: 5,
              takeLoan: {
                type: 'credit_card',
                amount: repair,
                tenureYears: 1,
                label: 'Urgent Repair Card Debt',
              },
              consequenceNote: 'Deferred repair expense into high-APR revolving credit card debt.',
            },
          },
        ],
      };
    },
  },

  /* ===== CHAPTER 5: LEARNING TO INVEST ===== */
  {
    id: 'ch5_guaranteed_tip',
    chapterId: 'ch5_investing',
    build: (_s, rng) => {
      const stake = rng.int(25000, 50000);
      return {
        templateId: 'ch5_guaranteed_tip',
        chapterId: 'ch5_investing',
        title: 'Colleague Pitches "Guaranteed 4% Monthly" Scheme',
        narrative: `A charismatic acquaintance invites you to a private Telegram pool promising "fixed 4% monthly returns" via algo trading. Several office peers claim they got paid out once and are putting in ₹${stake.toLocaleString('en-IN')} each.`,
        stakesLabel: 'Greed vs risk verification & fraud defense',
        linkedQuizSubject: 'crypto_risk',
        choices: [
          {
            id: 'refuse_scheme',
            label: 'Decline immediately & stick to regulated assets',
            description: 'Recognize classic Ponzi risk — if returns are guaranteed at 48%/yr, you are the liquidity.',
            effectPreview: '₹0 risk · +45 XP · Flag: fraud_resistant',
            effect: {
              xpDelta: 45,
              stressDelta: -2,
              setFlag: 'fraud_resistant',
              consequenceNote: 'Avoided an unregulated high-yield fraud trap completely.',
            },
          },
          {
            id: 'fall_for_tip',
            label: `Invest ₹${stake.toLocaleString('en-IN')} to test it`,
            description: 'Chase fast gains despite zero SEBI registration or audited books.',
            minCash: stake,
            effectPreview: 'Extreme loss risk · Likely permanent capital loss',
            effect: {
              cashDelta: -Math.round(stake * 0.85),
              stressDelta: 12,
              setFlag: 'burned_by_tip',
              consequenceNote: `Operator froze withdrawals two months later. Lost ₹${Math.round(stake * 0.85).toLocaleString('en-IN')} permanently.`,
            },
          },
        ],
      };
    },
  },
  {
    id: 'ch5_ulip_vs_term',
    chapterId: 'ch5_investing',
    build: () => ({
      templateId: 'ch5_ulip_vs_term',
      chapterId: 'ch5_investing',
      title: 'March Tax-Saving Bank Pitch',
      narrative: 'Your bank relationship manager pressures you to buy a bundled endowment/ULIP plan promising "tax-free maturity plus life cover" for ₹35,000/year with a 5-year lock-in and high hidden allocation fees.',
      stakesLabel: 'Commission product vs pure term + index investing',
      linkedQuizSubject: 'tax_insurance',
      choices: [
        {
          id: 'reject_bundled',
          label: 'Reject bundled policy; keep insurance separate',
          description: 'Activate pure Term Life cover (₹650/mo) and invest surplus transparently.',
          effectPreview: 'Term Life ON (-₹650/mo) · +35 XP · No lock-in trap',
          effect: {
            activateTermInsurance: true,
            xpDelta: 35,
            setFlag: 'pure_term_investor',
            consequenceNote: 'Avoided low-yield mixed insurance lock-in and secured pure term cover.',
          },
        },
        {
          id: 'buy_bundled',
          label: 'Sign the ₹35,000 bundled plan for peace of mind',
          description: 'Locks cash for 5 years with opaque commission drag.',
          minCash: 35000,
          effectPreview: '-₹35,000 locked · Low effective return drag',
          effect: {
            cashDelta: -35000,
            stressDelta: 2,
            setFlag: 'bought_low_yield_policy',
            consequenceNote: 'Signed a high-fee endowment policy that underperforms inflation.',
          },
        },
      ],
    }),
  },

  /* ===== CHAPTER 6: BUYING A HOUSE ===== */
  {
    id: 'ch6_rent_vs_buy',
    chapterId: 'ch6_buying_home',
    build: (s) => ({
      templateId: 'ch6_rent_vs_buy',
      chapterId: 'ch6_buying_home',
      title: 'The "Stop Paying Rent" Family Pressure',
      narrative: `With Indian residential prices firm and Home Loan rates at ${(s.indicators.rbiRepoRate + 2.1).toFixed(1)}%, relatives urge you to buy immediately instead of "wasting rent." Yet stamp duty, registration, interiors, and high EMIs can lock up years of liquidity.`,
      stakesLabel: 'Liquidity & flexibility vs long-term leverage',
      linkedQuizSubject: 'real_estate',
      choices: [
        {
          id: 'run_numbers_wait',
          label: 'Run rent-vs-buy math & keep investing down payment',
          description: 'Keep mobility high while compounding toward a larger 25–30% down payment.',
          effectPreview: '₹0 forced debt · +35 XP · Flexibility preserved',
          effect: {
            xpDelta: 35,
            stressDelta: -3,
            relationshipDelta: -2,
            setFlag: 'disciplined_renter',
            consequenceNote: 'Decided to buy only via Property tab when cash-flow stress stays manageable.',
          },
        },
        {
          id: 'rush_token',
          label: 'Pay ₹65,000 non-refundable builder booking token',
          description: 'Lock in a pre-launch unit before reading full legal/RERA terms.',
          minCash: 65000,
          effectPreview: '-₹65,000 cash · Relationship +8 · High execution risk',
          effect: {
            cashDelta: -65000,
            relationshipDelta: 8,
            stressDelta: 8,
            setFlag: 'rushed_booking',
            consequenceNote: 'Paid a hasty pre-launch booking deposit; builder delays later forced extra rent.',
          },
        },
      ],
    }),
  },

  /* ===== CHAPTER 7: CAREER VOLATILITY & JOB LOSS ===== */
  {
    id: 'ch7_restructuring_warning',
    chapterId: 'ch7_career_volatility',
    condition: (s) => s.career.status !== 'unemployed' && s.career.status !== 'retired',
    build: (s) => {
      const layoffLikely = s.economyRegime === 'recession' || s.economyRegime === 'slowdown' || s.economyRegime === 'market_crash';
      return {
        templateId: 'ch7_restructuring_warning',
        chapterId: 'ch7_career_volatility',
        title: 'Corporate Restructuring Announcement',
        narrative: `${s.career.company} announces a 12% cost-optimization drive citing ${s.indicators.gdpGrowthRate < 5 ? 'weak macro demand' : 'global margin pressure'}. ${layoffLikely ? 'Your department is directly under review.' : 'Management hints at frozen hikes unless teams absorb extra scope.'}`,
        stakesLabel: 'Unemployment risk vs severance & reputation',
        linkedQuizSubject: 'budgeting',
        choices: [
          {
            id: 'cut_burn_network',
            label: 'Cut discretionary spending & build backup pipeline',
            description: 'Slash lifestyle budget immediately and interview actively.',
            effectPreview: 'Lifestyle -₹2,000/mo · Skill +6 · Stress +4 · +30 XP',
            effect: {
              lifestyleDelta: -2000,
              skillDelta: 6,
              stressDelta: 4,
              xpDelta: 30,
              setFlag: 'recession_ready',
              consequenceNote: 'Lowered monthly burn proactively ahead of uncertainty.',
            },
          },
          {
            id: 'accept_severance',
            label: 'Take voluntary exit (1.5x salary severance, unemployed)',
            description: 'Collect severance cash now and enter job search with zero monthly salary.',
            effectPreview: `+${Math.round(s.monthlySalary * 1.5).toLocaleString('en-IN')} severance · Salary stops`,
            effect: {
              cashDelta: Math.round(s.monthlySalary * 1.5),
              triggerUnemploymentMonths: 2,
              stressDelta: 8,
              xpDelta: 20,
              consequenceNote: 'Exited voluntarily with severance; must manage bills until next offer.',
            },
          },
          {
            id: 'keep_head_down',
            label: 'Stay the course and absorb extra workload',
            description: 'Keep salary steady for now; raises stress and health fatigue.',
            effectPreview: 'Reputation +6 · Stress +9 · Health -4',
            effect: {
              reputationDelta: 6,
              stressDelta: 9,
              healthDelta: -4,
              consequenceNote: 'Retained role through extra hours at elevated burnout risk.',
            },
          },
        ],
      };
    },
  },

  /* ===== CHAPTER 8: MARKET CRASHES ===== */
  {
    id: 'ch8_panic_sell_test',
    chapterId: 'ch8_market_crash',
    build: (s) => ({
      templateId: 'ch8_panic_sell_test',
      chapterId: 'ch8_market_crash',
      title: 'Red Headlines Everywhere — Panic Test',
      narrative: `Investor sentiment has swung sharply (Sentiment Index: ${s.indicators.investorSentiment}/100). Financial TV warns of prolonged stagnation while friends brag about exiting equities to sit in cash.`,
      stakesLabel: 'Emotional selling vs liquidity-backed patience',
      linkedQuizSubject: 'equities',
      choices: [
        {
          id: 'stay_disciplined',
          label: 'Hold allocation & review emergency cash only',
          description: 'Avoid panic liquidation; verify 6-month living costs sit safely in Bank.',
          effectPreview: 'Positions unchanged · Stress -2 · +40 XP',
          effect: {
            xpDelta: 40,
            stressDelta: -2,
            setFlag: 'stayed_invested_crash',
            consequenceNote: 'Maintained investment discipline instead of reacting to headlines.',
          },
        },
        {
          id: 'rebalance_gold',
          label: 'Shift ₹20,000 spare cash into bank safety reserve',
          description: 'Raise cash cushion so forced selling becomes unnecessary.',
          minCash: 20000,
          effectPreview: '₹20,000 Wallet -> Bank · Stress -5 · +30 XP',
          effect: {
            cashDelta: -20000,
            bankDelta: 20000,
            stressDelta: -5,
            xpDelta: 30,
            consequenceNote: 'Fortified emergency liquidity to ride out volatility comfortably.',
          },
        },
      ],
    }),
  },

  /* ===== CHAPTER 9: INFLATION & SLOWDOWN ===== */
  {
    id: 'ch9_inflation_squeeze',
    chapterId: 'ch9_inflation_slowdown',
    build: (s) => ({
      templateId: 'ch9_inflation_squeeze',
      chapterId: 'ch9_inflation_slowdown',
      title: 'Real Wages Falling Behind Inflation',
      narrative: `CPI inflation sits at ${s.indicators.inflationRate}% while corporate increments slowed to ${s.indicators.salaryGrowthRate}%. Your groceries, power bill, and fuel costs quietly rose again while idle savings lose real purchasing power.`,
      stakesLabel: 'Lifestyle creep reversal vs real wealth erosion',
      linkedQuizSubject: 'macro_inflation',
      choices: [
        {
          id: 'audit_inflation_cuts',
          label: 'Cancel unused subscriptions & trim lifestyle ₹3,000/mo',
          description: 'Offset inflation directly without dipping into investments.',
          effectPreview: 'Lifestyle -₹3,000/mo · +30 XP · Stress -3',
          effect: {
            lifestyleDelta: -3000,
            xpDelta: 30,
            stressDelta: -3,
            consequenceNote: 'Reclaimed real monthly surplus during an inflationary cycle.',
          },
        },
        {
          id: 'ignore_squeeze',
          label: 'Maintain existing standard of living',
          description: 'Absorb higher costs silently through lower monthly savings.',
          effectPreview: 'No behavior change · Higher cash-flow compression',
          effect: {
            stressDelta: 6,
            consequenceNote: 'Real savings rate compressed as inflation outpaced salary.',
          },
        },
      ],
    }),
  },

  /* ===== CHAPTER 10: RETIREMENT & FINANCIAL INDEPENDENCE ===== */
  {
    id: 'ch10_fi_crossroads',
    chapterId: 'ch10_retirement',
    build: (s) => ({
      templateId: 'ch10_fi_crossroads',
      chapterId: 'ch10_retirement',
      title: 'Financial Independence Crossroads',
      narrative: `At age ${s.life.ageYears} (Month ${s.month}), you have experienced inflation cycles, market swings, EMIs, and family obligations. Decide whether to shift into conservative capital preservation or remain actively compounding.`,
      stakesLabel: 'Retirement readiness vs continued earned income',
      linkedQuizSubject: 'mutual_funds',
      choices: [
        {
          id: 'stay_working_compound',
          label: 'Continue working & de-risk gradually',
          description: 'Keep salary flowing while growing your safety cushion.',
          effectPreview: 'Career active · Stress -2 · +50 XP',
          effect: {
            stressDelta: -2,
            xpDelta: 50,
            consequenceNote: 'Chose to extend earning years for extra longevity margin.',
          },
        },
        {
          id: 'retire_now',
          label: 'Enter Retirement Mode (salary stops)',
          description: 'Live exclusively off rent, FD/bond interest, dividends, and investments.',
          effectPreview: 'Salary stops · Rely 100% on passive income & corpus',
          effect: {
            setRetired: true,
            stressDelta: -10,
            xpDelta: 75,
            setFlag: 'entered_retirement',
            consequenceNote: 'Entered retirement. Manage withdrawal rate carefully against inflation!',
          },
        },
      ],
    }),
  },
];

export function getChapterForMonth(month: number): StoryChapterMeta {
  let active = STORY_CHAPTERS[0];
  for (const ch of STORY_CHAPTERS) {
    if (month >= ch.minMonth) active = ch;
  }
  return active;
}

export function maybeGenerateStoryEvent(
  state: GameState,
  rng: RngContext
): StoryEventInstance | null {
  // Never overwrite an unresolved story decision
  if (state.pendingStoryEvent) return null;

  const chapter = getChapterForMonth(state.month);
  // First month immediately introduces Chapter 1
  const shouldTrigger = state.month === 1 || rng.chance(state.month <= 6 ? 0.65 : 0.45);
  if (!shouldTrigger) return null;

  const unseenInChapter = STORY_TEMPLATES.filter(
    (tpl) =>
      tpl.chapterId === chapter.id &&
      !state.seenStoryTemplateIds.includes(tpl.id) &&
      (!tpl.condition || tpl.condition(state))
  );

  let chosenTpl = unseenInChapter.length > 0 ? rng.pick(unseenInChapter) : null;

  // Fallback to any unseen eligible earlier chapter event
  if (!chosenTpl) {
    const earlierUnseen = STORY_TEMPLATES.filter(
      (tpl) =>
        STORY_CHAPTERS.find((c) => c.id === tpl.chapterId)!.minMonth <= state.month &&
        !state.seenStoryTemplateIds.includes(tpl.id) &&
        (!tpl.condition || tpl.condition(state))
    );
    if (earlierUnseen.length > 0) chosenTpl = rng.pick(earlierUnseen);
  }

  // Only repeat non-once templates if player is deep in simulation and wants ongoing realism
  if (!chosenTpl && state.month >= 14 && rng.chance(0.28)) {
    const repeatable = ['ch2_rent_renewal', 'ch4_medical_crisis', 'ch4_appliance_repair', 'ch8_panic_sell_test', 'ch9_inflation_squeeze'];
    const pool = STORY_TEMPLATES.filter(
      (tpl) => repeatable.includes(tpl.id) && (!tpl.condition || tpl.condition(state))
    );
    if (pool.length > 0) chosenTpl = rng.pick(pool);
  }

  if (!chosenTpl) return null;
  const built = chosenTpl.build(state, rng);
  const meta = STORY_CHAPTERS.find((c) => c.id === built.chapterId) ?? chapter;

  return {
    ...built,
    id: generateId('story'),
    month: state.month,
    chapterTitle: `Ch ${meta.number}: ${meta.title}`,
  };
}

export const CAREER_TRACK_COMPANIES: Record<CareerTrack, string[]> = {
  Technology: ['Kaveri Systems', 'Deccan Cloud Labs', 'Narmada Digital', 'Meridian FinTech'],
  Finance: ['Sahyadri Capital', 'Bharat Asset Trust', 'Vindhya Bank', 'Indus Advisory'],
  Operations: ['Sagar Logistics', 'Aravalli Infra Corp', 'Konkan Retail Group', 'Trident Mfg'],
  Product: ['Banyan Commerce', 'Horizon Mobility', 'Vayu HealthTech', 'Pulse Payments'],
};

/**
 * Returns the upcoming serialized story chapter and cliffhanger countdown string.
 */
export function getNextChapterCliffhanger(currentMonth: number): {
  nextChapter: StoryChapterMeta | null;
  monthsRemaining: number;
  cliffhangerLine: string;
} {
  const next = STORY_CHAPTERS.find((c) => c.minMonth > currentMonth) ?? null;
  if (!next) {
    return {
      nextChapter: null,
      monthsRemaining: 0,
      cliffhangerLine: 'Final chapter reached — navigate retirement longevity.',
    };
  }
  const monthsRemaining = Math.max(1, next.minMonth - currentMonth);
  return {
    nextChapter: next,
    monthsRemaining,
    cliffhangerLine: `Next chapter ("${next.title}") unlocks in ${monthsRemaining} month${monthsRemaining === 1 ? '' : 's'}.`,
  };
}
