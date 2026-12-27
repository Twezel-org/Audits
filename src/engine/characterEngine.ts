import {
  AccessoryId,
  AuraFrameId,
  BottomStyleId,
  BrowStyleId,
  CharacterAvatarLook,
  CharacterMood,
  CharacterPresentation,
  CharacterProfile,
  CharacterTraits,
  CosmeticUnlockInfo,
  ExpressionStyleId,
  EyeStyleId,
  FaceShapeId,
  FacialHairId,
  GlassesStyleId,
  HairStyleId,
  JobTrackChoiceId,
  LifeGoalId,
  LifeGoalProgress,
  LivingSetupId,
  PersonalityStrengthId,
  PersonalityWeaknessId,
  PrestigeTitleDef,
  RiskProfileId,
  ShoeStyleId,
  TopStyleId,
} from '../types/character';
import type { AuditGrade, CityName, GameState, HousingStatus, ProfessionId } from '../types/finance';
import { createBaseExpensesForCity, HOUSING_PRESETS } from '../data/careerLifeData';
import { getProfessionById } from '../data/professionsData';
import { getLevelInfo } from '../utils/format';
import { CITY_PROFILES } from './householdEngine';
import { computeLifeStage } from './lifeSimulationEngine';

const GRADE_RANK: AuditGrade[] = ['F', 'D', 'C', 'C+', 'B-', 'B', 'B+', 'A-', 'A', 'A+'];

export function gradeRank(grade: AuditGrade | undefined | null): number {
  if (!grade) return -1;
  return GRADE_RANK.indexOf(grade);
}

export function maxAuditGrade(a: AuditGrade | undefined | null, b: AuditGrade | undefined | null): AuditGrade {
  if (!a) return b ?? 'C';
  if (!b) return a;
  return gradeRank(a) >= gradeRank(b) ? a : b;
}

/* ==================== CUSTOMIZATION OPTION CATALOGS ==================== */

export const PRESENTATION_OPTIONS: { id: CharacterPresentation; label: string }[] = [
  { id: 'masculine', label: 'Masculine' },
  { id: 'feminine', label: 'Feminine' },
  { id: 'androgynous', label: 'Androgynous' },
  { id: 'neutral', label: 'Neutral' },
];

export const SKIN_TONES: { hex: string; label: string }[] = [
  { hex: '#F6DFCE', label: 'Porcelain' },
  { hex: '#F0CFAF', label: 'Fair Warm' },
  { hex: '#E4B892', label: 'Wheatish' },
  { hex: '#D4A076', label: 'Honey' },
  { hex: '#BA8156', label: 'Caramel' },
  { hex: '#9E663F', label: 'Bronze' },
  { hex: '#7B4B2A', label: 'Rich Brown' },
  { hex: '#54321D', label: 'Espresso' },
];

export const FACE_SHAPES: { id: FaceShapeId; label: string }[] = [
  { id: 'oval', label: 'Oval' },
  { id: 'round', label: 'Round' },
  { id: 'square', label: 'Square' },
  { id: 'heart', label: 'Heart' },
];

export const HAIR_STYLES: { id: HairStyleId; label: string; isHijab?: boolean }[] = [
  { id: 'short', label: 'Short Crop' },
  { id: 'side_part', label: 'Side Part' },
  { id: 'curly', label: 'Curly Afro' },
  { id: 'buzz', label: 'Buzz Cut' },
  { id: 'long', label: 'Long Waves' },
  { id: 'ponytail', label: 'Ponytail' },
  { id: 'bun', label: 'Top Bun' },
  { id: 'bob', label: 'Classic Bob' },
  { id: 'mohawk', label: 'Mohawk' },
  { id: 'bald', label: 'Bald / Clean' },
  { id: 'hijab', label: 'Hijab Wrap', isHijab: true },
  { id: 'hijab_draped', label: 'Hijab Draped', isHijab: true },
];

export const HAIR_COLORS: { hex: string; label: string }[] = [
  { hex: '#111827', label: 'Jet Black' },
  { hex: '#261C15', label: 'Espresso' },
  { hex: '#4A2F1D', label: 'Dark Brown' },
  { hex: '#6E472B', label: 'Chestnut' },
  { hex: '#9C6B3B', label: 'Auburn' },
  { hex: '#C29B61', label: 'Sandy' },
  { hex: '#7C2D12', label: 'Mahogany' },
  { hex: '#334155', label: 'Slate Tint' },
  { hex: '#94A3B8', label: 'Silver' },
  { hex: '#4C1D95', label: 'Plum Dye' },
];

export const FACIAL_HAIR_OPTIONS: { id: FacialHairId; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'stubble', label: 'Stubble' },
  { id: 'mustache', label: 'Mustache' },
  { id: 'beard', label: 'Full Beard' },
];

export const EYE_STYLES: { id: EyeStyleId; label: string }[] = [
  { id: 'round', label: 'Round' },
  { id: 'almond', label: 'Almond' },
  { id: 'wide', label: 'Bright' },
  { id: 'focused', label: 'Focused' },
  { id: 'warm', label: 'Warm' },
];

export const BROW_STYLES: { id: BrowStyleId; label: string }[] = [
  { id: 'natural', label: 'Natural' },
  { id: 'arched', label: 'Arched' },
  { id: 'thick', label: 'Bold' },
  { id: 'soft', label: 'Soft' },
];

export const GLASSES_OPTIONS: { id: GlassesStyleId; label: string; unlockKey?: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'round', label: 'Round' },
  { id: 'square', label: 'Square' },
  { id: 'sunglasses', label: 'Shades' },
  { id: 'rimless', label: 'Rimless', unlockKey: 'glasses_rimless' },
];

export const EXPRESSION_OPTIONS: { id: ExpressionStyleId; label: string }[] = [
  { id: 'smile', label: 'Bright Smile' },
  { id: 'warm', label: 'Warm Grin' },
  { id: 'confident', label: 'Confident' },
  { id: 'calm', label: 'Calm' },
];

export const TOP_STYLES: { id: TopStyleId; label: string; unlockKey?: string }[] = [
  { id: 'tee', label: 'Crew Tee' },
  { id: 'shirt', label: 'Button Shirt' },
  { id: 'kurta', label: 'Kurta Collar' },
  { id: 'hoodie', label: 'Hoodie' },
  { id: 'sweater', label: 'Knit Sweater', unlockKey: 'top_sweater' },
  { id: 'blazer', label: 'Audit Blazer', unlockKey: 'top_blazer' },
];

export const TOP_COLORS: { hex: string; label: string }[] = [
  { hex: '#1E3A8A', label: 'Navy' },
  { hex: '#0F766E', label: 'Teal' },
  { hex: '#4C1D95', label: 'Indigo' },
  { hex: '#334155', label: 'Charcoal' },
  { hex: '#991B1B', label: 'Maroon' },
  { hex: '#B45309', label: 'Mustard' },
  { hex: '#065F46', label: 'Forest' },
  { hex: '#BE185D', label: 'Rosewood' },
  { hex: '#475569', label: 'Stone' },
  { hex: '#E2E8F0', label: 'Ivory' },
];

export const BOTTOM_STYLES: { id: BottomStyleId; label: string }[] = [
  { id: 'jeans', label: 'Jeans' },
  { id: 'trousers', label: 'Trousers' },
  { id: 'joggers', label: 'Joggers' },
  { id: 'skirt', label: 'Pleated Skirt' },
];

export const BOTTOM_COLORS: { hex: string; label: string }[] = [
  { hex: '#1E293B', label: 'Dark Denim' },
  { hex: '#0F172A', label: 'Obsidian' },
  { hex: '#374151', label: 'Graphite' },
  { hex: '#57534E', label: 'Khaki Grey' },
  { hex: '#3B2F2F', label: 'Walnut' },
  { hex: '#1E3A5F', label: 'Indigo' },
];

export const SHOE_STYLES: { id: ShoeStyleId; label: string }[] = [
  { id: 'sneakers', label: 'Sneakers' },
  { id: 'loafers', label: 'Loafers' },
  { id: 'boots', label: 'Boots' },
  { id: 'sandals', label: 'Sandals' },
];

export const ACCESSORY_OPTIONS: { id: AccessoryId; label: string; unlockKey?: string }[] = [
  { id: 'watch', label: 'Watch' },
  { id: 'cap', label: 'Cap' },
  { id: 'backpack', label: 'Backpack' },
  { id: 'headphones', label: 'Headphones' },
  { id: 'earrings', label: 'Earrings' },
  { id: 'lapel_pin', label: 'Audit Pin', unlockKey: 'acc_lapel_pin' },
];

export const AURA_FRAMES: {
  id: AuraFrameId;
  label: string;
  bgFrom: string;
  bgTo: string;
  ring: string;
  unlockKey?: string;
}[] = [
  { id: 'slate', label: 'Midnight Slate', bgFrom: '#0F172A', bgTo: '#1E293B', ring: '#64748B' },
  { id: 'teal', label: 'Teal Horizon', bgFrom: '#082F49', bgTo: '#134E4A', ring: '#2DD4BF' },
  { id: 'violet', label: 'Dusk Violet', bgFrom: '#1E1B4B', bgTo: '#3B0764', ring: '#A78BFA' },
  { id: 'amber', label: 'Amber Pulse', bgFrom: '#451A03', bgTo: '#78350F', ring: '#F59E0B', unlockKey: 'frame_amber' },
  { id: 'emerald', label: 'Emerald Grade', bgFrom: '#022C22', bgTo: '#064E3B', ring: '#10B981', unlockKey: 'frame_emerald' },
  { id: 'gold', label: 'Prestigious Gold', bgFrom: '#3B2506', bgTo: '#713F12', ring: '#FACC15', unlockKey: 'frame_gold' },
];

/* ==================== LIBERTY TRADE-OFF OPTIONS ==================== */

export const LIVING_SETUP_OPTIONS: {
  id: LivingSetupId;
  label: string;
  housingStatus: HousingStatus;
  rentFactor: number;
  familySupportBase: number;
  stressOffset: number;
  summary: string;
  tradeOff: string;
}[] = [
  {
    id: 'with_parents',
    label: 'With Parents',
    housingStatus: 'with_family',
    rentFactor: 0,
    familySupportBase: 6500,
    stressOffset: 4,
    summary: 'Lowest rent & shared meals.',
    tradeOff: '₹6.5k/mo family duty + slight freedom stress',
  },
  {
    id: 'flatmates',
    label: 'Flatmates / PG',
    housingStatus: 'shared_pg',
    rentFactor: 0.62,
    familySupportBase: 0,
    stressOffset: 0,
    summary: 'Balanced shared rent & commute.',
    tradeOff: 'Mid rent, moderate privacy friction',
  },
  {
    id: 'alone_metro',
    label: 'Alone (1BHK)',
    housingStatus: 'rented_1bhk',
    rentFactor: 1.0,
    familySupportBase: 0,
    stressOffset: -4,
    summary: 'Full independence & quiet space.',
    tradeOff: 'Highest rent + utilities burden',
  },
];

export const JOB_TRACK_OPTIONS: {
  id: JobTrackChoiceId;
  label: string;
  professionId: ProfessionId;
  baseSalary: number;
  summary: string;
  tradeOff: string;
  layoffLabel: string;
}[] = [
  {
    id: 'it_tech',
    label: 'IT / Tech',
    professionId: 'software_dev',
    baseSalary: 52000,
    summary: 'Stronger early pay & growth ceiling.',
    tradeOff: 'Higher layoff exposure during slowdowns',
    layoffLabel: 'Elevated risk',
  },
  {
    id: 'govt_psu',
    label: 'Govt / PSU',
    professionId: 'govt_employee',
    baseSalary: 38000,
    summary: 'High stability & predictable pension track.',
    tradeOff: 'Lower start pay & slower increments',
    layoffLabel: 'Very low risk',
  },
  {
    id: 'sales_biz',
    label: 'Sales / Business',
    professionId: 'marketing',
    baseSalary: 41000,
    summary: 'Base salary plus variable commission swings.',
    tradeOff: 'Good months boom; weak months shrink -22%',
    layoffLabel: 'Moderate risk',
  },
  {
    id: 'freelance',
    label: 'Freelance / Gig',
    professionId: 'freelancer',
    baseSalary: 43000,
    summary: 'Flexible schedule & skill-driven upside.',
    tradeOff: 'Irregular income months (-40% to +35% swing)',
    layoffLabel: 'Income swings',
  },
];

export const STRENGTH_OPTIONS: {
  id: PersonalityStrengthId;
  label: string;
  benefit: string;
  cost: string;
}[] = [
  {
    id: 'frugal',
    label: 'Frugal',
    benefit: '-5% monthly living expenses',
    cost: '+3 stress during festival/wedding months',
  },
  {
    id: 'risk_taker',
    label: 'Risk-taker',
    benefit: 'Market drawdowns cause less stress',
    cost: 'Scam & IPO temptation offers arrive more often',
  },
  {
    id: 'studious',
    label: 'Studious',
    benefit: '+15% appraisal boost & faster skill gain',
    cost: '+2 monthly study fatigue stress',
  },
  {
    id: 'family_first',
    label: 'Family-first',
    benefit: '+relationship & stress buffer in audits',
    cost: 'Parents support auto-rises (+₹1,200/mo)',
  },
];

export const WEAKNESS_OPTIONS: {
  id: PersonalityWeaknessId;
  label: string;
  cost: string;
  flipSide: string;
}[] = [
  {
    id: 'impulse_spender',
    label: 'Impulse Spender',
    cost: '+4% lifestyle & discretionary bills',
    flipSide: 'Slight monthly stress relief (-2)',
  },
  {
    id: 'perfectionist',
    label: 'Perfectionist',
    cost: '+3 stress whenever savings rate < 15%',
    flipSide: '+1 performance score drift at work',
  },
  {
    id: 'fomo_investor',
    label: 'FOMO Investor',
    cost: 'More hype/scam temptation alerts hit inbox',
    flipSide: '+10% bonus XP on market lessons',
  },
  {
    id: 'workaholic',
    label: 'Workaholic',
    cost: '-1 health index drift under high stress',
    flipSide: '+1 skill score drift per quarter',
  },
];

export const LIFE_GOAL_OPTIONS: {
  id: LifeGoalId;
  label: string;
  shortLabel: string;
  desc: string;
  auditShiftNote: string;
}[] = [
  {
    id: 'emergency_fund',
    label: 'Emergency Fund First',
    shortLabel: '6m Buffer',
    desc: 'Build 6 months of liquid cash in wallet + bank.',
    auditShiftNote: 'Audit weights Emergency Fund higher (+6%).',
  },
  {
    id: 'home_down_payment',
    label: 'Home Down Payment',
    shortLabel: '₹10L Home',
    desc: 'Save ₹10L liquid or purchase your first property.',
    auditShiftNote: 'Audit weights Savings Rate higher (+5%).',
  },
  {
    id: 'debt_free',
    label: 'Debt-Free Living',
    shortLabel: 'Zero Debt',
    desc: 'Stay completely loan & credit-card free for 6 straight months.',
    auditShiftNote: 'Audit weights Debt / EMI Ratio higher (+6%).',
  },
  {
    id: 'support_parents',
    label: 'Support Parents',
    shortLabel: 'Family Duty',
    desc: 'Maintain steady family support and relationship ≥ 80.',
    auditShiftNote: 'Audit weights Insurance & Stress resilience (+3% each).',
  },
  {
    id: 'wealth_builder',
    label: 'Wealth Builder',
    shortLabel: '₹25L NW',
    desc: 'Grow net worth past ₹25,00,000 through disciplined investing.',
    auditShiftNote: 'Audit weights Savings & Learning slightly higher (+3% each).',
  },
];

export const RISK_PROFILE_OPTIONS: {
  id: RiskProfileId;
  label: string;
  desc: string;
  inboxNote: string;
}[] = [
  {
    id: 'conservative',
    label: 'Conservative',
    desc: 'Prioritizes FDs, EPF, liquid buffer, and capital safety.',
    inboxNote: 'Attracts loan-fee & bank verification phishing traps',
  },
  {
    id: 'balanced',
    label: 'Balanced',
    desc: 'Mix of index SIPs, emergency reserves, and moderate debt.',
    inboxNote: 'Receives a balanced mix of real-world scam offers',
  },
  {
    id: 'aggressive',
    label: 'Aggressive',
    desc: 'Leans toward equities, mid-caps, and growth IPO windows.',
    inboxNote: 'Attracts more "double money" & fake pre-IPO temptations',
  },
];

/* ==================== DEFAULT & RANDOM HELPERS ==================== */

export const DEFAULT_AVATAR_LOOK: CharacterAvatarLook = {
  presentation: 'neutral',
  skinTone: '#D4A076',
  faceShape: 'oval',
  hairStyle: 'short',
  hairColor: '#111827',
  facialHair: 'none',
  eyeStyle: 'almond',
  browStyle: 'natural',
  glasses: 'none',
  expression: 'smile',
  topStyle: 'shirt',
  topColor: '#1E3A8A',
  bottomStyle: 'trousers',
  bottomColor: '#1E293B',
  shoeStyle: 'sneakers',
  accessories: ['watch'],
  auraFrame: 'teal',
};

export const DEFAULT_CHARACTER_TRAITS: CharacterTraits = {
  startingCity: 'Pune',
  livingSetup: 'flatmates',
  jobTrack: 'it_tech',
  strength: 'studious',
  weakness: 'impulse_spender',
  lifeGoal: 'emergency_fund',
  riskProfile: 'balanced',
};

export function createDefaultCharacterFromState(state: GameState): CharacterProfile {
  const selfMember = state.life.householdMembers?.find((m) => m.role === 'self');
  const existingName = selfMember?.name || state.life.playerName || 'Aarav';
  const existingAge = Math.max(21, Math.min(28, selfMember?.ageYears ?? state.life.ageYears ?? 23));
  const livingSetup: LivingSetupId =
    state.life.housingStatus === 'with_family'
      ? 'with_parents'
      : state.life.housingStatus === 'shared_pg'
      ? 'flatmates'
      : 'alone_metro';
  const jobTrack: JobTrackChoiceId =
    state.career.professionId === 'govt_employee'
      ? 'govt_psu'
      : state.career.professionId === 'freelancer'
      ? 'freelance'
      : state.career.professionId === 'marketing' || state.career.professionId === 'business_owner'
      ? 'sales_biz'
      : 'it_tech';

  return {
    created: true,
    isDefaultLegacy: true,
    name: existingName === 'You' ? 'Aarav' : existingName,
    startingAge: existingAge,
    selectedTitleId: 'rookie',
    look: { ...DEFAULT_AVATAR_LOOK, accessories: [...DEFAULT_AVATAR_LOOK.accessories] },
    traits: {
      ...DEFAULT_CHARACTER_TRAITS,
      startingCity: state.life.city,
      livingSetup,
      jobTrack,
    },
  };
}

export function randomizeAvatarLook(
  unlockedIds: Set<string> = new Set()
): CharacterAvatarLook {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  const presentation = pick(PRESENTATION_OPTIONS).id;
  const hairPool = HAIR_STYLES.map((h) => h.id);
  const hairStyle = pick(hairPool);
  const isHijab = hairStyle === 'hijab' || hairStyle === 'hijab_draped';
  const facialHair: FacialHairId =
    presentation === 'feminine' || isHijab ? 'none' : pick(FACIAL_HAIR_OPTIONS).id;

  const glassesPool = GLASSES_OPTIONS.filter((g) => !g.unlockKey || unlockedIds.has(g.unlockKey));
  const topPool = TOP_STYLES.filter((t) => !t.unlockKey || unlockedIds.has(t.unlockKey));
  const framePool = AURA_FRAMES.filter((f) => !f.unlockKey || unlockedIds.has(f.unlockKey));
  const accPool = ACCESSORY_OPTIONS.filter((a) => !a.unlockKey || unlockedIds.has(a.unlockKey));

  const accCount = Math.floor(Math.random() * 3); // 0..2 accessories
  const shuffledAcc = [...accPool].sort(() => Math.random() - 0.5).slice(0, accCount);
  const accessories: AccessoryId[] = shuffledAcc
    .filter((a) => !(isHijab && a.id === 'cap'))
    .map((a) => a.id);

  return {
    presentation,
    skinTone: pick(SKIN_TONES).hex,
    faceShape: pick(FACE_SHAPES).id,
    hairStyle,
    hairColor: pick(HAIR_COLORS).hex,
    facialHair,
    eyeStyle: pick(EYE_STYLES).id,
    browStyle: pick(BROW_STYLES).id,
    glasses: pick(glassesPool).id,
    expression: pick(EXPRESSION_OPTIONS).id,
    topStyle: pick(topPool).id,
    topColor: pick(TOP_COLORS).hex,
    bottomStyle: pick(BOTTOM_STYLES).id,
    bottomColor: pick(BOTTOM_COLORS).hex,
    shoeStyle: pick(SHOE_STYLES).id,
    accessories,
    auraFrame: pick(framePool).id,
  };
}

/* ==================== COSMETIC UNLOCKS & PRESTIGE TITLES ==================== */

export function getCosmeticUnlocks(state: GameState): CosmeticUnlockInfo[] {
  const level = getLevelInfo(state.xp).level;
  const bestGrade = maxAuditGrade(state.bestAuditGradeEver, state.latestAudit?.overallGrade);
  const rank = gradeRank(bestGrade);
  const scamsAvoided = state.records?.scamsAvoidedCount ?? 0;

  return [
    {
      id: 'top_sweater',
      kind: 'top',
      label: 'Knit Sweater',
      unlocked: level >= 2,
      requirementText: 'Reach Level 2',
    },
    {
      id: 'frame_amber',
      kind: 'frame',
      label: 'Amber Pulse Aura',
      unlocked: level >= 3,
      requirementText: 'Reach Level 3',
    },
    {
      id: 'glasses_rimless',
      kind: 'glasses',
      label: 'Rimless Glasses',
      unlocked: level >= 4 || rank >= gradeRank('B'),
      requirementText: 'Level 4 or Audit Grade B',
    },
    {
      id: 'frame_emerald',
      kind: 'frame',
      label: 'Emerald Grade Aura',
      unlocked: rank >= gradeRank('B+'),
      requirementText: 'Earn Audit Grade B+ or higher',
    },
    {
      id: 'top_blazer',
      kind: 'top',
      label: 'Audit Blazer',
      unlocked: level >= 5 || rank >= gradeRank('A-'),
      requirementText: 'Level 5 or Audit Grade A-',
    },
    {
      id: 'acc_lapel_pin',
      kind: 'accessory',
      label: 'Gold Audit Pin',
      unlocked: scamsAvoided >= 3 || rank >= gradeRank('A-'),
      requirementText: 'Block 3 scams or earn Grade A-',
    },
    {
      id: 'frame_gold',
      kind: 'frame',
      label: 'Prestigious Gold Aura',
      unlocked: rank >= gradeRank('A'),
      requirementText: 'Earn Audit Grade A or A+',
    },
  ];
}

export function getUnlockedCosmeticSet(state: GameState): Set<string> {
  return new Set(getCosmeticUnlocks(state).filter((c) => c.unlocked).map((c) => c.id));
}

export function getPrestigeTitles(state: GameState): PrestigeTitleDef[] {
  const level = getLevelInfo(state.xp).level;
  const bestGrade = maxAuditGrade(state.bestAuditGradeEver, state.latestAudit?.overallGrade);
  const rank = gradeRank(bestGrade);
  const bestSavings = state.records?.bestSavingsRatePct ?? 0;
  const debtFreeBest = state.records?.bestDebtFreeStreak ?? 0;
  const scamsAvoided = state.records?.scamsAvoidedCount ?? 0;
  const lowStressBest = state.records?.lowestStressStreak ?? 0;

  return [
    { id: 'rookie', label: 'Audited Rookie', unlocked: true, requirementText: 'Starter title' },
    { id: 'disciplined_saver', label: 'Disciplined Saver', unlocked: bestSavings >= 30, requirementText: '30%+ savings rate in any month' },
    { id: 'calm_investor', label: 'Calm Investor', unlocked: lowStressBest >= 6, requirementText: '6+ months stress ≤ 35' },
    { id: 'debt_slayer', label: 'Debt-Free Realist', unlocked: debtFreeBest >= 6, requirementText: '6+ debt-free months' },
    { id: 'scam_shield', label: 'Scam Shield', unlocked: scamsAvoided >= 3, requirementText: 'Block 3 scam inbox offers' },
    { id: 'honors_audit', label: 'Honors Audited', unlocked: rank >= gradeRank('A-'), requirementText: 'Earn Audit Grade A- or higher' },
    { id: 'capital_steward', label: 'Capital Steward', unlocked: level >= 10, requirementText: 'Reach Level 10' },
    { id: 'audit_legend', label: 'Audit Legend', unlocked: level >= 15 || rank >= gradeRank('A+'), requirementText: 'Level 15 or Audit Grade A+' },
  ];
}

export function getActiveTitleLabel(state: GameState): string {
  const titles = getPrestigeTitles(state);
  const sel = state.character?.selectedTitleId;
  const hit = titles.find((t) => t.id === sel && t.unlocked);
  if (hit) return hit.label;
  return titles[0].label;
}

/* ==================== DYNAMIC MOOD ==================== */

export function deriveDynamicMood(
  stressLevel: number,
  auditGrade?: AuditGrade | null,
  prevAuditGrade?: AuditGrade | null
): { mood: CharacterMood; label: string } {
  const improved = auditGrade && prevAuditGrade && gradeRank(auditGrade) > gradeRank(prevAuditGrade);
  if (stressLevel >= 65) return { mood: 'tired', label: 'Stressed & Tired' };
  if (stressLevel >= 50) return { mood: 'worried', label: 'Under Pressure' };
  if ((improved || (auditGrade && gradeRank(auditGrade) >= gradeRank('B+'))) && stressLevel <= 42) {
    return { mood: 'thriving', label: 'Thriving' };
  }
  if (stressLevel <= 36) return { mood: 'happy', label: 'Steady & Calm' };
  return { mood: 'neutral', label: 'Focused' };
}

/* ==================== SALARY, LIFE GOAL & TRADE-OFFS ==================== */

export function computeStartingSalaryByJobAndCity(
  jobTrack: JobTrackChoiceId,
  city: CityName
): number {
  const job = JOB_TRACK_OPTIONS.find((j) => j.id === jobTrack) ?? JOB_TRACK_OPTIONS[0];
  const cityProfile = CITY_PROFILES[city] ?? CITY_PROFILES.Pune;
  // Realistic damping so Tier-1 doesn't produce dream salaries
  const dampenedMult = 1 + (cityProfile.salaryMultiplier - 1) * 0.72;
  return Math.round((job.baseSalary * dampenedMult) / 500) * 500;
}

export function computeLifeGoalProgress(state: GameState): LifeGoalProgress {
  const goalId: LifeGoalId = state.character?.traits.lifeGoal ?? 'emergency_fund';
  const def = LIFE_GOAL_OPTIONS.find((g) => g.id === goalId) ?? LIFE_GOAL_OPTIONS[0];
  const liquid = Math.max(0, state.cash) + Math.max(0, state.bankBalance);
  const monthlyOut = Math.max(10000, state.monthlyExpenses);
  const totalDebt =
    state.activeLoans.reduce((s, l) => s + l.remainingBalance, 0) +
    state.ownedProperties.reduce((s, p) => s + p.loanRemaining, 0) +
    (state.creditCard?.balanceUsed ?? 0);
  const invVal =
    Object.entries(state.holdings).reduce((s, [id, h]) => {
      const a = state.assets.find((x) => x.id === id);
      return s + (a ? a.price * h.units : 0);
    }, 0) +
    Object.values(state.fundHoldings ?? {}).reduce((s, f) => s + f.units * f.currentNav, 0);
  const propEquity = state.ownedProperties.reduce(
    (s, p) => s + Math.max(0, p.currentValue - p.loanRemaining),
    0
  );
  const netWorth = liquid + invVal + propEquity + (state.providentFund?.balance ?? 0) - totalDebt;

  let progressPct = 0;
  let statusText = '';
  let completed = false;

  if (goalId === 'emergency_fund') {
    const em = liquid / monthlyOut;
    progressPct = Math.min(100, Math.round((em / 6) * 100));
    statusText = `${em.toFixed(1)} / 6.0 mo liquid`;
    completed = em >= 6;
  } else if (goalId === 'home_down_payment') {
    const hasHome = state.ownedProperties.length > 0 || state.life.housingStatus === 'own_home';
    progressPct = hasHome ? 100 : Math.min(100, Math.round((liquid / 1000000) * 100));
    statusText = hasHome ? 'Home Owned' : `₹${(liquid / 100000).toFixed(1)}L / ₹10.0L`;
    completed = hasHome || liquid >= 1000000;
  } else if (goalId === 'debt_free') {
    const streak = state.records?.debtFreeMonthsStreak ?? 0;
    progressPct = totalDebt > 0 ? 0 : Math.min(100, Math.round((streak / 6) * 100));
    statusText = totalDebt > 0 ? `Debt ₹${Math.round(totalDebt / 1000)}k left` : `${streak} / 6 mo free`;
    completed = totalDebt <= 0 && streak >= 6;
  } else if (goalId === 'support_parents') {
    const support = state.life.baseExpenses.familySupport;
    const rel = state.life.relationshipScore;
    const supPct = Math.min(1, support / 6000);
    const relPct = Math.min(1, rel / 80);
    progressPct = Math.round(((supPct + relPct) / 2) * 100);
    statusText = `₹${Math.round(support / 100) / 10}k/mo · Rel ${rel}/80`;
    completed = support >= 6000 && rel >= 80;
  } else {
    progressPct = Math.max(0, Math.min(100, Math.round((netWorth / 2500000) * 100)));
    statusText = `₹${(netWorth / 100000).toFixed(1)}L / ₹25.0L`;
    completed = netWorth >= 2500000;
  }

  return {
    id: goalId,
    title: def.label,
    subtitle: def.desc,
    progressPct,
    statusText,
    completed,
    auditShiftNote: def.auditShiftNote,
  };
}

/** Applies a fresh character creation profile at Month 1 onboarding (zero free cash bonuses). */
export function applyCharacterOnboardingToState(
  base: GameState,
  profile: CharacterProfile
): GameState {
  const { traits, name, startingAge } = profile;
  const cleanName = name.trim() || 'Aarav';
  const clampedAge = Math.max(21, Math.min(28, Math.round(startingAge)));
  const living = LIVING_SETUP_OPTIONS.find((l) => l.id === traits.livingSetup) ?? LIVING_SETUP_OPTIONS[1];
  const job = JOB_TRACK_OPTIONS.find((j) => j.id === traits.jobTrack) ?? JOB_TRACK_OPTIONS[0];
  const prof = getProfessionById(job.professionId);
  const cityExpenses = createBaseExpensesForCity(traits.startingCity);
  const housingPreset = HOUSING_PRESETS[living.housingStatus];

  const rentBase =
    living.id === 'with_parents'
      ? 0
      : Math.round(Math.max(housingPreset.rentBase, cityExpenses.rent) * living.rentFactor);
  const familySupportBase =
    (living.id === 'with_parents' ? living.familySupportBase : 0) +
    (traits.strength === 'family_first' ? 1200 : 0);
  const utilitiesBase =
    living.id === 'with_parents'
      ? Math.round(cityExpenses.utilities * 0.45)
      : cityExpenses.utilities;
  const nextSalary = computeStartingSalaryByJobAndCity(traits.jobTrack, traits.startingCity);
  const baseStress = Math.max(18, Math.min(60, base.life.stressLevel + living.stressOffset));

  const nextBaseExpenses = {
    ...base.life.baseExpenses,
    rent: rentBase,
    utilities: utilitiesBase,
    groceries: cityExpenses.groceries,
    transport: cityExpenses.transport,
    familySupport: Math.max(base.life.baseExpenses.familySupport, familySupportBase),
    lifestyle: cityExpenses.lifestyle,
  };
  const expSum =
    nextBaseExpenses.rent +
    nextBaseExpenses.utilities +
    nextBaseExpenses.groceries +
    nextBaseExpenses.transport +
    nextBaseExpenses.familySupport +
    nextBaseExpenses.education +
    nextBaseExpenses.lifestyle;

  const updatedMembers = (base.life.householdMembers ?? []).map((m) =>
    m.role === 'self'
      ? { ...m, name: cleanName, ageYears: clampedAge }
      : m
  );

  // Add parent member if living with parents and none exists
  if (living.id === 'with_parents' && !updatedMembers.some((m) => m.role === 'parent')) {
    updatedMembers.push({
      id: 'hh_parent_start',
      name: 'Parents',
      role: 'parent',
      ageYears: clampedAge + 28,
      dependent: false,
      monthlyIncome: 0,
      monthlyExpenseShare: 3000,
      addedMonth: base.month,
    });
  }

  return {
    ...base,
    monthlySalary: nextSalary,
    monthlyExpenses: expSum,
    characterBannerDismissed: true,
    character: {
      ...profile,
      name: cleanName,
      startingAge: clampedAge,
      created: true,
      isDefaultLegacy: false,
    },
    career: {
      ...base.career,
      professionId: prof.id,
      roleTitle: prof.startingRole,
      company: prof.startingCompany,
      track: prof.track,
      city: traits.startingCity,
    },
    life: {
      ...base.life,
      playerName: cleanName,
      ageYears: clampedAge,
      city: traits.startingCity,
      housingStatus: living.housingStatus,
      familySupportActive: familySupportBase > 0 || base.life.familySupportActive,
      stressLevel: baseStress,
      lifeStage: computeLifeStage(clampedAge, base.life.retired),
      baseExpenses: nextBaseExpenses,
      householdMembers: updatedMembers,
      relationshipScore:
        traits.strength === 'family_first'
          ? Math.min(92, base.life.relationshipScore + 8)
          : base.life.relationshipScore,
    },
  };
}

/** Updates character look & editable liberty choices mid-life (never modifies cash/bank/ledger!). */
export function updateCharacterProfileMidLife(
  prev: GameState,
  updated: CharacterProfile
): GameState {
  const cleanName = updated.name.trim() || prev.life.playerName || 'Aarav';
  const prevLiving = prev.character?.traits.livingSetup;
  const nextLiving = updated.traits.livingSetup;
  let nextLife = {
    ...prev.life,
    playerName: cleanName,
    householdMembers: (prev.life.householdMembers ?? []).map((m) =>
      m.role === 'self' ? { ...m, name: cleanName } : m
    ),
  };

  if (prevLiving !== nextLiving) {
    const livingOpt = LIVING_SETUP_OPTIONS.find((l) => l.id === nextLiving) ?? LIVING_SETUP_OPTIONS[1];
    const cityExp = createBaseExpensesForCity(nextLife.city);
    const housingPreset = HOUSING_PRESETS[livingOpt.housingStatus];
    const rent =
      nextLiving === 'with_parents'
        ? 0
        : Math.round(Math.max(housingPreset.rentBase, cityExp.rent) * livingOpt.rentFactor);
    nextLife = {
      ...nextLife,
      housingStatus: livingOpt.housingStatus,
      baseExpenses: {
        ...nextLife.baseExpenses,
        rent,
        familySupport:
          nextLiving === 'with_parents'
            ? Math.max(nextLife.baseExpenses.familySupport, livingOpt.familySupportBase)
            : nextLife.baseExpenses.familySupport,
      },
    };
  }

  return {
    ...prev,
    characterBannerDismissed: true,
    character: {
      ...updated,
      name: cleanName,
      created: true,
      isDefaultLegacy: false,
    },
    life: nextLife,
  };
}

/**
 * Ensures every Phase 1–5 legacy save has a valid Phase 6 character derived from
 * the existing household member without wiping or altering cash, bank, holdings, or ledger.
 */
export function hydratePhase6Fields(state: GameState): GameState {
  const character = state.character ?? createDefaultCharacterFromState(state);
  const bestAuditGradeEver = maxAuditGrade(
    state.bestAuditGradeEver,
    state.latestAudit?.overallGrade
  );
  return {
    ...state,
    character,
    bestAuditGradeEver,
    characterBannerDismissed: state.characterBannerDismissed ?? !character.isDefaultLegacy,
  };
}
