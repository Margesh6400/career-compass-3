import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type PositionType = 'school' | 'college' | 'graduate' | 'working' | null;
export type GoalType = 'language' | 'course' | 'role' | null;

export interface WizardState {
  currentStep: number;
  
  // Step 1: Current Position
  position: PositionType;
  grade?: string;
  collegeName?: string;
  semester?: number;
  gradYear?: number;
  gradSituation?: string;
  jobTitle?: string;
  experienceYears?: number;

  // Step 2: Learning Goal
  goalType: GoalType;
  goalSlug?: string;
  
  // Step 3: Time Commitment
  hoursPerDay: number;
  daysPerWeek: number;
  totalWeeks: number;
  
  // Step 4: Testing Preference
  testFrequency?: string;
  
  // Actions
  setStep: (step: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  updatePosition: (data: Partial<WizardState>) => void;
  updateGoal: (type: GoalType, slug?: string) => void;
  updateTime: (hours: number, days: number, weeks: number) => void;
  setTestFrequency: (freq: string) => void;
  resetWizard: () => void;
}

export const useWizardStore = create<WizardState>()(
  persist(
    (set) => ({
      currentStep: 1,
      
      position: null,
      goalType: null,
      
      hoursPerDay: 2,
      daysPerWeek: 5,
      totalWeeks: 8,
      
      setStep: (step) => set({ currentStep: step }),
      nextStep: () => set((state) => ({ currentStep: Math.min(state.currentStep + 1, 4) })),
      prevStep: () => set((state) => ({ currentStep: Math.max(state.currentStep - 1, 1) })),
      
      updatePosition: (data) => set((state) => ({ ...state, ...data })),
      updateGoal: (type, slug) => set({ goalType: type, goalSlug: slug }),
      updateTime: (h, d, w) => set({ hoursPerDay: h, daysPerWeek: d, totalWeeks: w }),
      setTestFrequency: (freq) => set({ testFrequency: freq }),
      
      resetWizard: () => set({
        currentStep: 1,
        position: null,
        grade: undefined,
        collegeName: undefined,
        semester: undefined,
        gradYear: undefined,
        gradSituation: undefined,
        jobTitle: undefined,
        experienceYears: undefined,
        goalType: null,
        goalSlug: undefined,
        hoursPerDay: 2,
        daysPerWeek: 5,
        totalWeeks: 8,
        testFrequency: undefined,
      }),
    }),
    {
      name: 'career-blueprint-wizard',
    }
  )
);
