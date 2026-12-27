import type { AuditGrade, CityName } from './finance';

export type CharacterPresentation = 'feminine' | 'masculine' | 'androgynous' | 'neutral';

export type FaceShapeId = 'oval' | 'round' | 'square' | 'heart';

export type HairStyleId =
  | 'short'
  | 'side_part'
  | 'curly'
  | 'buzz'
  | 'long'
  | 'ponytail'
  | 'bun'
  | 'bob'
  | 'mohawk'
  | 'bald'
  | 'hijab'
  | 'hijab_draped';

export type FacialHairId = 'none' | 'stubble' | 'mustache' | 'beard';

export type EyeStyleId = 'round' | 'almond' | 'wide' | 'focused' | 'warm';

export type BrowStyleId = 'natural' | 'arched' | 'thick' | 'soft';

export type GlassesStyleId = 'none' | 'round' | 'square' | 'rimless' | 'sunglasses';

export type ExpressionStyleId = 'smile' | 'warm' | 'confident' | 'calm';

export type TopStyleId = 'tee' | 'shirt' | 'kurta' | 'hoodie' | 'sweater' | 'blazer';

export type BottomStyleId = 'jeans' | 'trousers' | 'joggers' | 'skirt';

export type ShoeStyleId = 'sneakers' | 'loafers' | 'boots' | 'sandals';

export type AccessoryId = 'watch' | 'cap' | 'backpack' | 'headphones' | 'earrings' | 'lapel_pin';

export type AuraFrameId = 'slate' | 'teal' | 'violet' | 'amber' | 'emerald' | 'gold';

export type LivingSetupId = 'with_parents' | 'flatmates' | 'alone_metro';

export type JobTrackChoiceId = 'it_tech' | 'govt_psu' | 'sales_biz' | 'freelance';

export type PersonalityStrengthId = 'frugal' | 'risk_taker' | 'studious' | 'family_first';

export type PersonalityWeaknessId = 'impulse_spender' | 'perfectionist' | 'fomo_investor' | 'workaholic';

export type LifeGoalId =
  | 'emergency_fund'
  | 'home_down_payment'
  | 'debt_free'
  | 'support_parents'
  | 'wealth_builder';

export type RiskProfileId = 'conservative' | 'balanced' | 'aggressive';

export type CharacterMood = 'thriving' | 'happy' | 'neutral' | 'worried' | 'tired';

export interface CharacterAvatarLook {
  presentation: CharacterPresentation;
  skinTone: string;
  faceShape: FaceShapeId;
  hairStyle: HairStyleId;
  hairColor: string;
  facialHair: FacialHairId;
  eyeStyle: EyeStyleId;
  browStyle: BrowStyleId;
  glasses: GlassesStyleId;
  expression: ExpressionStyleId;
  topStyle: TopStyleId;
  topColor: string;
  bottomStyle: BottomStyleId;
  bottomColor: string;
  shoeStyle: ShoeStyleId;
  accessories: AccessoryId[];
  auraFrame: AuraFrameId;
}

export interface CharacterTraits {
  startingCity: CityName;
  livingSetup: LivingSetupId;
  jobTrack: JobTrackChoiceId;
  strength: PersonalityStrengthId;
  weakness: PersonalityWeaknessId;
  lifeGoal: LifeGoalId;
  riskProfile: RiskProfileId;
}

export interface CharacterProfile {
  created: boolean;
  isDefaultLegacy?: boolean;
  name: string;
  startingAge: number;
  selectedTitleId: string;
  look: CharacterAvatarLook;
  traits: CharacterTraits;
}

export interface CosmeticUnlockInfo {
  id: string;
  kind: 'top' | 'glasses' | 'accessory' | 'frame';
  label: string;
  unlocked: boolean;
  requirementText: string;
}

export interface PrestigeTitleDef {
  id: string;
  label: string;
  unlocked: boolean;
  requirementText: string;
}

export interface LifeGoalProgress {
  id: LifeGoalId;
  title: string;
  subtitle: string;
  progressPct: number;
  statusText: string;
  completed: boolean;
  auditShiftNote: string;
}

export type AuditGradeRef = AuditGrade;
