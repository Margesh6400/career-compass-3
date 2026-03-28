import { supabase } from './supabase';

export async function triggerWeekEnrichment(
  planId: string, 
  weekNumber: number, 
  courseName: string,
  days: any[],
  userLevel: string = 'beginner',
  hoursPerDay: number = 3
) {
  try {
    // 1. Fetch Plan to check if already enriched
    const { data: planData } = await supabase
      .from('learning_plans')
      .select('ai_schedule')
      .eq('id', planId)
      .single();

    const schedule = planData?.ai_schedule || {};
    const enrichedWeeks = schedule.enriched_weeks || [];

    if (enrichedWeeks.includes(weekNumber)) {
      console.log(`Week ${weekNumber} is already enriched.`);
      return { success: true, alreadyEnriched: true };
    }

    // 2. Trigger Edge Function
    const { data, error } = await supabase.functions.invoke('enrich-week', {
      body: {
        planId,
        weekNumber,
        courseName,
        weekTitle: `Week ${weekNumber}`,
        weekTheme: schedule.weeks?.find((w: any) => w.week === weekNumber)?.theme || 'Learning Path',
        days: days.map(d => ({
            day: d.day_number,
            topic: d.topic,
            subtopics: d.subtopics
        })),
        userLevel,
        hoursPerDay
      }
    });

    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Enrichment Trigger Error:', error);
    return { success: false, error };
  }
}
