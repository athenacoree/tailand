export type NeedKey = 'hunger' | 'sleep' | 'fatigue' | 'energy' | 'motivation' | 'happiness' | 'health';
export interface LifeNeeds {
  hunger: number;
  sleep: number;
  fatigue: number;
  energy: number;
  motivation: number;
  happiness: number;
  health: number;
}
export type LifeAction =
  | { type: 'meal'; quality: 'basic' | 'balanced' | 'excellent' }
  | { type: 'sleep'; hours: number }
  | { type: 'rest'; minutes: number }
  | { type: 'work'; hours: number }
  | { type: 'study'; hours: number }
  | { type: 'social'; positive: boolean }
  | { type: 'exercise'; minutes: number };
export interface NeedOutcome { needs: LifeNeeds; warnings: string[]; hospitalRequired: boolean; }
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
// hunger, sleep and fatigue are accumulated deficits (0 = rested/fed, 100 = severe).
// energy, motivation, happiness and health are positive reserves (100 = best).
export const INITIAL_NEEDS: LifeNeeds = {
  hunger: 22, sleep: 18, fatigue: 8, energy: 88, motivation: 72, happiness: 70, health: 95,
};
export function applyLifeAction(current: LifeNeeds, action: LifeAction): NeedOutcome {
  const next = { ...current };
  const warnings: string[] = [];
  switch (action.type) {
    case 'meal': {
      const gain = action.quality === 'excellent' ? 42 : action.quality === 'balanced' ? 32 : 22;
      next.hunger -= gain; next.energy += action.quality === 'excellent' ? 18 : 12;
      if (action.quality !== 'basic') next.health += 3;
      next.fatigue -= 2; break;
    }
    case 'sleep': {
      const hours = Math.max(0, Math.min(12, action.hours));
      next.sleep -= hours * 9; next.energy += hours * 7;
      next.fatigue -= hours * 8; next.hunger += hours * 2; break;
    }
    case 'rest': next.energy += action.minutes * 0.22; next.fatigue -= action.minutes * 0.18; break;
    case 'work': next.energy -= action.hours * 13; next.sleep += action.hours * 7;
      next.fatigue += action.hours * 12; next.hunger += action.hours * 8;
      next.motivation -= Math.max(0, action.hours - 5) * 3; break;
    case 'study': next.energy -= action.hours * 8; next.sleep += action.hours * 5;
      next.fatigue += action.hours * 7; next.hunger += action.hours * 5;
      next.motivation += action.hours <= 3 ? 2 : -4; break;
    case 'social': next.happiness += action.positive ? 10 : -8; next.motivation += action.positive ? 4 : -5; break;
    case 'exercise': next.energy -= action.minutes * 0.18; next.fatigue += action.minutes * 0.12;
      next.health += action.minutes <= 60 ? 4 : 1; next.happiness += 4; break;
  }
  (Object.keys(next) as NeedKey[]).forEach((key) => { next[key] = clamp(next[key]); });
  if (next.hunger > 75) warnings.push('Tienes mucha hambre: busca comida pronto.');
  if (next.sleep > 75 || next.fatigue > 82) warnings.push('Necesitas dormir y recuperarte.');
  if (next.energy < 12) warnings.push('Tu energía está en un nivel crítico.');
  if (next.hunger > 92 && next.sleep > 92) next.health = clamp(next.health - 12);
  if (next.health < 25) warnings.push('Tu salud necesita atención médica.');
  return { needs: next, warnings, hospitalRequired: next.health <= 8 };
}
export type PropertyShare = { ownerId: string; sharePercent: number; contributionBaht: number };
export interface PrenuptialContract {
  id: string;
  parties: [string, string];
  propertyShares: Record<string, PropertyShare[]>;
  assetTreatment: 'separate' | 'shared' | 'listed';
  supportBaht?: number;
  signedBy: string[];
  status: 'draft' | 'pending' | 'active' | 'disputed' | 'void';
  createdAt: string;
}
export type DivorceStatus = 'filed' | 'negotiation' | 'court_review' | 'resolved' | 'withdrawn';
export interface DivorceCase {
  id: string;
  contractId: string | null;
  parties: [string, string];
  disputedPropertyIds: string[];
  claims: Record<string, string>;
  status: DivorceStatus;
  ruling: Record<string, number> | null;
  filedAt: string;
}
export function signPrenuptial(contract: PrenuptialContract, playerId: string): PrenuptialContract {
  if (!contract.parties.includes(playerId)) throw new Error('Solo las partes del contrato pueden firmarlo.');
  const signedBy = Array.from(new Set([...contract.signedBy, playerId]));
  return { ...contract, signedBy, status: signedBy.length === 2 ? 'active' : 'pending' };
}
export function validatePropertyShares(shares: PropertyShare[]): boolean {
  return shares.length > 0 && shares.every(s => s.sharePercent >= 0 && s.sharePercent <= 100) &&
    Math.abs(shares.reduce((sum, s) => sum + s.sharePercent, 0) - 100) < 0.01;
}
export function createDivorceCase(input: Omit<DivorceCase, 'status' | 'ruling' | 'filedAt'>): DivorceCase {
  return { ...input, status: 'filed', ruling: null, filedAt: new Date().toISOString() };
}
export function resolvePropertyDispute(
  caseFile: DivorceCase,
  contract: PrenuptialContract | null,
  propertyId: string,
): Record<string, number> {
  if (contract?.status === 'active' && contract.propertyShares[propertyId]) {
    return Object.fromEntries(contract.propertyShares[propertyId].map(s => [s.ownerId, s.sharePercent]));
  }
  const parties = caseFile.parties;
  return { [parties[0]]: 50, [parties[1]]: 50 };
}
