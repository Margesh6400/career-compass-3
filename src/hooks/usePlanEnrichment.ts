import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';

interface SkeletonWeek {
  week: number;
  title: string;
  theme: string;
  days: any[];
}

interface Skeleton {
  courseName: string;
  totalWeeks: number;
  weeks: SkeletonWeek[];
}

export function usePlanEnrichment(
  planId: string | undefined, 
  skeleton: Skeleton | null, 
  onWeekEnriched: (weekNum: number) => Promise<void>
) {
  const [enrichedWeeks, setEnrichedWeeks] = useState<Set<number>>(new Set());
  const [enrichingWeek, setEnrichingWeek] = useState<number | null>(null);
  const enrichingWeekRef = useRef<number | null>(null);
  const [failedWeeks, setFailedWeeks] = useState<Record<number, number>>({});
  const failedWeeksRef = useRef<Record<number, number>>({});

  // Sync enriched weeks from plan on load
  useEffect(() => {
    if (!planId) return;
    
    const syncEnrichedWeeks = async () => {
      const { data } = await supabase
        .from('learning_plans')
        .select('ai_schedule')
        .eq('id', planId)
        .single();
      
      if (data?.ai_schedule?.enriched_weeks) {
        setEnrichedWeeks(new Set(data.ai_schedule.enriched_weeks));
      }
    };
    
    syncEnrichedWeeks();
  }, [planId]);

  const enrichWeek = useCallback(async (weekNum: number) => {
    if (!planId || !skeleton || enrichedWeeks.has(weekNum) || enrichingWeekRef.current === weekNum) return;
    if ((failedWeeksRef.current[weekNum] || 0) >= 3) return; // Stop after 3 failures

    setEnrichingWeek(weekNum);
    enrichingWeekRef.current = weekNum;
    try {
      const weekData = skeleton.weeks.find(w => w.week === weekNum);
      if (!weekData) throw new Error(`Week ${weekNum} not found in skeleton`);

      const { data, error } = await supabase.functions.invoke('enrich-week', {
        body: { 
          planId, 
          weekNumber: weekNum, 
          ...weekData, 
          courseName: skeleton.courseName,
          userLevel: 'beginner', // Should ideally come from profile/store
          hoursPerDay: 3 // Should ideally come from plan/store
        }
      });

      if (data?.success) {
        setEnrichedWeeks(prev => new Set([...prev, weekNum]));
        await onWeekEnriched(weekNum);
      } else if (error) {
        throw error;
      }
    } catch (err) {
      console.error(`Enrichment failed for week ${weekNum}:`, err);
      // update ref and state
      failedWeeksRef.current[weekNum] = (failedWeeksRef.current[weekNum] || 0) + 1;
      setFailedWeeks({ ...failedWeeksRef.current });
    } finally {
      if (enrichingWeekRef.current === weekNum) {
        setEnrichingWeek(null);
        enrichingWeekRef.current = null;
      }
    }
  }, [planId, skeleton, enrichedWeeks, onWeekEnriched]);

  // Auto-enrich Week 1 immediately
  useEffect(() => {
    if (planId && skeleton && !enrichedWeeks.has(1)) {
      enrichWeek(1);
    }
  }, [planId, skeleton, enrichedWeeks, enrichWeek]);

  // Proactive enrichment of the next unenriched week
  useEffect(() => {
    if (!planId || !skeleton || enrichingWeek) return;

    const findNextToEnrich = () => {
        for (let w = 1; w <= skeleton.totalWeeks; w++) {
            if (!enrichedWeeks.has(w) && (failedWeeks[w] || 0) < 3) return w;
        }
        return null;
    };

    const nextWeek = findNextToEnrich();
    if (nextWeek) {
        // Debounce slightly to prevent rapid firing
        const timer = setTimeout(() => enrichWeek(nextWeek), 2000);
        return () => clearTimeout(timer);
    }
  }, [enrichedWeeks, planId, skeleton, enrichingWeek, enrichWeek, failedWeeks]);

  const onWeekViewed = useCallback((weekNum: number) => {
    if (!enrichedWeeks.has(weekNum)) {
      enrichWeek(weekNum);
    }
    // Also pre-enrich next week if not already done
    if (skeleton && weekNum < skeleton.totalWeeks && !enrichedWeeks.has(weekNum + 1)) {
      enrichWeek(weekNum + 1);
    }
  }, [enrichedWeeks, enrichWeek, skeleton]);

  return { 
    enrichedWeeks, 
    enrichingWeek, 
    onWeekViewed, 
    enrichWeek 
  };
}
