import { FraudScenario, MonthlyChallengeState } from '../types/finance';

export const FRAUD_SCENARIOS: FraudScenario[] = [
  {
    id: 'fraud_phishing',
    category: 'Phishing',
    title: 'Urgent KYC Suspension SMS',
    message:
      'SMS: "Dear Customer, your bank account will be frozen in 2 hours due to expired PAN KYC. Click http://sbi-kyc-update-fast.in and enter OTP to keep access."',
    redFlags: [
      'Shortened or unofficial lookalike URL instead of official bank domain',
      'Artificial 2-hour urgency to trigger panic',
      'Requesting OTP over a link — banks never ask for OTPs via SMS links',
    ],
    options: [
      {
        label: 'Ignore the link, delete the SMS, and verify directly via your official bank app',
        safe: true,
        outcome: 'Correct! You avoided credential theft and unauthorized transfers.',
        xpDelta: 45,
        potentialLoss: 0,
      },
      {
        label: 'Click the link to check if your account number matches',
        safe: false,
        outcome: 'Unsafe: Phishing pages capture login tokens and install malicious APKs.',
        xpDelta: 0,
        potentialLoss: 25000,
      },
      {
        label: 'Reply with your PAN card photo so they update it faster',
        safe: false,
        outcome: 'Unsafe: Sharing PAN + phone details enables identity theft and fake loans.',
        xpDelta: 0,
        potentialLoss: 35000,
      },
    ],
    lessonTip: 'Never click KYC links from SMS/WhatsApp. Navigate manually to your bank’s official website or branch.',
  },
  {
    id: 'fraud_fake_invest',
    category: 'Fake Investment',
    title: 'Telegram "Guaranteed 4% Weekly" Algo Group',
    message:
      'A stranger adds you to a VIP group showing screenshot profits from "AI Nifty Options Arbitrage" promising 4% guaranteed weekly payouts if you deposit ₹25,000.',
    redFlags: [
      'Guaranteed high returns (4%/week exceeds 200%/year — mathematically unrealistic)',
      'Unregistered Telegram entity claiming SEBI exemption',
      'Payment requested to a personal UPI ID instead of a registered broker clearing pool',
    ],
    options: [
      {
        label: 'Exit and report the group; never transfer funds to personal UPI IDs',
        safe: true,
        outcome: 'Smart call! Fake profit screenshots are trivially forged to trap retail savers.',
        xpDelta: 45,
        potentialLoss: 0,
      },
      {
        label: 'Test with ₹5,000 first to see if they withdraw profits',
        safe: false,
        outcome: 'Classic bait: Scammers sometimes return tiny payouts to lure a much larger deposit later.',
        xpDelta: 0,
        potentialLoss: 20000,
      },
      {
        label: 'Verify screenshots from group members before joining',
        safe: false,
        outcome: 'Most testimonials inside scam groups come from bot accounts controlled by the operator.',
        xpDelta: 0,
        potentialLoss: 25000,
      },
    ],
    lessonTip: 'Verify every advisor on SEBI’s official Intermediaries portal. No legitimate instrument guarantees high equity returns.',
  },
  {
    id: 'fraud_ponzi',
    category: 'Ponzi Scheme',
    title: 'Referral-Based "Double Money in 100 Days" Scheme',
    message:
      'An acquaintance pitches a cooperative fund paying early joiners 18% monthly using cash brought in by new recruits, promising extra bonus for every 3 friends you refer.',
    redFlags: [
      'Returns depend on recruiting new members instead of real business cash flows',
      'No audited financial statements or regulatory registration',
      'Pressure to bring friends and family into the pool',
    ],
    options: [
      {
        label: 'Decline politely and warn family against recruitment-funded payout schemes',
        safe: true,
        outcome: 'Correct! Every Ponzi collapses mathematically once new inflows slow down.',
        xpDelta: 45,
        potentialLoss: 0,
      },
      {
        label: 'Join early so you can exit before it collapses',
        safe: false,
        outcome: 'Dangerous & unethical: Operators freeze withdrawals abruptly, wiping out late and early participants alike.',
        xpDelta: 0,
        potentialLoss: 50000,
      },
    ],
    lessonTip: 'Ask: "Where does the actual profit come from?" If the answer is "new investors," it is a Ponzi scheme.',
  },
  {
    id: 'fraud_loan_app',
    category: 'Fake Loan App',
    title: 'Instant ₹50,000 Loan With Zero CIBIL Check',
    message:
      'An APK link sent on WhatsApp promises 5-minute approval with no documents — only asking for Contacts, Gallery, and SMS permissions plus a ₹3,500 "processing deposit" upfront.',
    redFlags: [
      'Upfront fee demanded before loan disbursement via personal UPI',
      'Distributed as sideloaded APK outside regulated app stores',
      'Excessive permissions (Contacts/Gallery) used for extortion/harassment',
    ],
    options: [
      {
        label: 'Reject immediately and borrow only from RBI-registered banks or NBFCs',
        safe: true,
        outcome: 'Protected! You avoided upfront fee loss and contact-list blackmail.',
        xpDelta: 45,
        potentialLoss: 0,
      },
      {
        label: 'Grant permissions briefly and delete the app after receiving the loan',
        safe: false,
        outcome: 'Unsafe: Contacts and photos are uploaded instantly within seconds of permission grant.',
        xpDelta: 0,
        potentialLoss: 30000,
      },
    ],
    lessonTip: 'Legitimate lenders deduct processing fees from the disbursed loan — never via advance UPI transfer.',
  },
  {
    id: 'fraud_cc',
    category: 'Credit Card Fraud',
    title: 'Reward Points Expiry Call Asking for CVV',
    message:
      'A caller claiming to be from "Card Rewards Desk" says ₹4,800 worth of points expire tonight and asks you to read the 3-digit CVV and incoming OTP to credit cashback.',
    redFlags: [
      'Asking for CVV and OTP — neither is ever required to RECEIVE money/cashback',
      'Late-evening urgency tactic',
      'Caller spoofed a standard mobile number',
    ],
    options: [
      {
        label: 'Hang up immediately and report the call on your bank’s official helpline',
        safe: true,
        outcome: 'Well handled! Never sharing OTP/CVV keeps your card shielded.',
        xpDelta: 45,
        potentialLoss: 0,
      },
      {
        label: 'Share the OTP only after confirming the last 4 digits of your card',
        safe: false,
        outcome: 'Unsafe: Last 4 digits are often leaked; OTP authorizes an immediate charge.',
        xpDelta: 0,
        potentialLoss: 42000,
      },
    ],
    lessonTip: 'Remember: OTP/PIN/CVV are strictly for PAYING money out — never for receiving refunds or rewards.',
  },
  {
    id: 'fraud_crypto',
    category: 'Crypto Scam',
    title: 'Fake Airdrop & Wallet Recovery Phrase Prompt',
    message:
      'A social media DM says you won 1.5 ETH in a giveaway. To claim it, connect your wallet and paste your 12-word seed phrase onto a claim portal.',
    redFlags: [
      'Unsolicited giveaway win you never entered',
      'Request for your 12/24-word seed phrase grants complete permanent wallet takeover',
      'Domain impersonates a popular exchange',
    ],
    options: [
      {
        label: 'Ignore, block the sender, and never enter your seed phrase on any website',
        safe: true,
        outcome: 'Safe! Anyone holding a seed phrase owns all funds permanently with zero chargeback.',
        xpDelta: 45,
        potentialLoss: 0,
      },
      {
        label: 'Use a secondary wallet and enter the phrase just to claim the free ETH',
        safe: false,
        outcome: 'Drainer script empties any connected wallet immediately and tracks linked transfers.',
        xpDelta: 0,
        potentialLoss: 30000,
      },
    ],
    lessonTip: 'No legitimate exchange or project ever asks for your private keys or seed phrase.',
  },
  {
    id: 'fraud_identity',
    category: 'Identity Theft',
    title: 'Unverified Job Offer Asking for Aadhaar/PAN Copy + Security Fee',
    message:
      'A recruiter on email offers a remote ₹95,000/month job without an interview and requests unmasked Aadhaar, PAN, bank passbook, and ₹6,000 refundable laptop deposit.',
    redFlags: [
      'High-paying job offered with zero technical or HR interview',
      'Demanding refundable security deposit for laptop/onboarding',
      'Requesting unmasked identity documents to a free personal email address',
    ],
    options: [
      {
        label: 'Decline and verify hiring directly on the company’s official careers portal',
        safe: true,
        outcome: 'Safe! You prevented both advance-fee loss and fraudulent SIM/loan impersonation.',
        xpDelta: 45,
        potentialLoss: 0,
      },
      {
        label: 'Send documents now and negotiate the deposit later',
        safe: false,
        outcome: 'Risky: Unmasked PAN + Aadhaar copies can be abused for fake accounts and identity fraud.',
        xpDelta: 0,
        potentialLoss: 18000,
      },
    ],
    lessonTip: 'Use masked Aadhaar (VID) when legally needed and never pay money to accept a legitimate job offer.',
  },
];

export const MONTHLY_CHALLENGE_POOL: Omit<MonthlyChallengeState, 'month' | 'completedChoiceIndex'>[] = [
  {
    title: 'Emergency Cash vs Equity Rally',
    scenario:
      'Your equity portfolio is up 22% this year, you only have 1.5 months of emergency cash, and you receive a ₹25,000 performance bonus.',
    options: [
      {
        label: 'Move the entire ₹25,000 into high-beta mid-cap stocks to chase momentum',
        isBest: false,
        xpReward: 10,
        feedback: 'Risky: With only 1.5 months of liquid buffer, one shock forces selling stocks or taking high-interest debt.',
      },
      {
        label: 'Park ₹25,000 in liquid savings/FD until emergency reserves reach 6 months',
        isBest: true,
        xpReward: 40,
        feedback: 'Disciplined choice! Solvency protects your existing equity holdings during sudden downturns.',
      },
      {
        label: 'Upgrade to a new flagship smartphone on 12-month no-cost EMI',
        isBest: false,
        xpReward: 5,
        feedback: 'Weak choice: Adds fixed monthly obligation while your safety buffer remains dangerously thin.',
      },
    ],
  },
  {
    title: 'RBI Rate Hike & Home Loan Decision',
    scenario:
      'Inflation climbs to 7.1%, RBI hikes repo rate by 50 bps, and your floating home loan rate jumps from 8.5% to 9.4%. You have ₹60,000 spare cash above your emergency fund.',
    options: [
      {
        label: 'Make a partial principal prepayment toward the home loan to reduce interest drag',
        isBest: true,
        xpReward: 40,
        feedback: 'Strong move: Prepaying a 9.4% loan gives a risk-free, tax-free equivalent 9.4% return and trims tenure.',
      },
      {
        label: 'Leave it idle in a 3.5% savings account indefinitely',
        isBest: false,
        xpReward: 15,
        feedback: 'Negative spread: Earning 3.5% pre-tax while paying 9.4% interest erodes net worth every month.',
      },
      {
        label: 'Speculate in crypto to try paying off the loan faster',
        isBest: false,
        xpReward: 5,
        feedback: 'Hazardous: Speculating with debt-relief money during rate hikes frequently deepens drawdowns.',
      },
    ],
  },
  {
    title: 'High Credit Card Utilization Trap',
    scenario:
      'Your credit card bill hits ₹45,000 on a ₹60,000 limit (75% utilization). You can pay the full ₹45,000 from savings or pay ₹2,250 minimum due.',
    options: [
      {
        label: 'Pay only ₹2,250 minimum due so your wallet looks fuller',
        isBest: false,
        xpReward: 5,
        feedback: 'Expensive trap: Remaining ₹42,750 triggers ~36% annualized interest from day one and hurts credit score.',
      },
      {
        label: 'Clear the full ₹45,000 bill immediately and lower next month’s discretionary spend',
        isBest: true,
        xpReward: 40,
        feedback: 'Best decision: Zero interest penalty, utilization drops, and your bureau score improves.',
      },
    ],
  },
  {
    title: 'Layoff Rumors at Work',
    scenario:
      'Two peer teams just faced layoffs during a slowdown. Your fixed obligations consume 58% of take-home pay.',
    options: [
      {
        label: 'Freeze non-essential upgrades, keep personal health insurance active, and refresh interviews',
        isBest: true,
        xpReward: 40,
        feedback: 'Proactive crisis readiness: Cutting burn early and protecting medical cover buys critical runway.',
      },
      {
        label: 'Cancel personal health insurance to save ₹1,150/month',
        isBest: false,
        xpReward: 5,
        feedback: 'Dangerous: Employer cover ends on your last working day, leaving you exposed to catastrophic bills.',
      },
    ],
  },
];

export function buildMonthlyChallenge(month: number): MonthlyChallengeState {
  const tpl = MONTHLY_CHALLENGE_POOL[(month - 1) % MONTHLY_CHALLENGE_POOL.length];
  return {
    month,
    title: tpl.title,
    scenario: tpl.scenario,
    options: tpl.options,
    completedChoiceIndex: null,
  };
}
