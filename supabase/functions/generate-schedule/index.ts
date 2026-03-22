import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function callGemini(prompt: string, isRetry = false): Promise<any> {
    const finalPrompt = isRetry ? `${prompt}\n\nERROR: The previous response was not valid JSON. Fix the JSON format and return ONLY valid JSON.` : prompt;
    
    const response = await fetch(`${GEMINI_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: finalPrompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 8192,
        }
      }),
    });

    if (!response.ok) {
        throw new Error(`Gemini API returned status ${response.status}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!text) {
        throw new Error("No text response received from Gemini");
    }

    // Clean potential markdown fences
    const cleaned = text.replace(/```json?\n?/g, "").replace(/```/g, "").trim();
    
    return JSON.parse(cleaned);
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { 
      currentStatus, 
      educationLevel, 
      goalType, 
      courseName, 
      hoursPerDay, 
      daysPerWeek, 
      totalWeeks, 
      testFrequency, 
      difficultyLevel 
    } = await req.json();

    if (!courseName || !totalWeeks) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!GEMINI_API_KEY || !SUPABASE_URL || !SUPABASE_ANON_KEY) {
      throw new Error("Missing server environment variables");
    }

    // 1. Build prompt - Optimize for speed and token efficiency
    // Limit detailed schedule to 12 weeks to prevent timeouts
    const effectiveWeeks = Math.min(totalWeeks, 12);
    const isCondensed = totalWeeks > 12;

    const prompt = `You are a curriculum expert. Create a detailed learning plan.
Student Profile: ${currentStatus} (${educationLevel}). Goal: ${courseName}.
Constraints: ${hoursPerDay}h/day, ${daysPerWeek}d/week, ${totalWeeks}w total.
Detail Scope: Generate daily topics for the first ${effectiveWeeks} weeks. ${isCondensed ? "Summarize remaining weeks as high-level milestones." : ""}

Return ONLY valid JSON:
{
  "courseName": "${courseName}",
  "totalWeeks": ${totalWeeks},
  "schedule": [
    {
      "week": 1,
      "weekTitle": "Foundation",
      "days": [
        {
          "day": 1,
          "topic": "Topic Name",
          "subtopics": ["Sub1", "Sub2"],
          "duration_mins": ${hoursPerDay * 60},
          "youtube_search_query": "search query",
          "is_test_day": false
        }
      ]
    }
  ],
  "milestones": [{"week": 4, "title": "Midpoint Check"}]
}
Rules:
- NO markdown, NO text outside JSON.
- Every day must have a specific topic and 2 subtopics.
- Total days per week = ${daysPerWeek}.`;

    // 2. Call Gemini
    let scheduleData;
    try {
        scheduleData = await callGemini(prompt, false);
    } catch (err) {
        console.warn("First attempt failed, retrying...");
        scheduleData = await callGemini(prompt, true);
    }

    // 3. Connect Supabase Client
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        global: { headers: { Authorization: req.headers.get("Authorization")! } }
    });

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        throw new Error("Unauthorized: User not found");
    }

    // Deactivate previous active plans implicitly
    await supabase
      .from('learning_plans')
      .update({ is_active: false })
      .eq('user_id', user.id);

    // 4. Create learning_plan row
    const targetField = goalType === 'role' ? { target_role: courseName } : { target_role: `${goalType} - ${courseName}` };
    const { data: planData, error: planError } = await supabase
        .from('learning_plans')
        .insert({
            user_id: user.id,
            is_active: true,
            status: 'in_progress',
            ai_schedule: scheduleData,
            ...targetField
        })
        .select('id')
        .single();

    if (planError) throw new Error(`Plan creation failed: ${planError.message}`);
    const planId = planData.id;

    // 5. Loop through and insert daily_schedules
    const dailyRows: any[] = [];
    let globalDayNumber = 1;

    for (const week of scheduleData.schedule || []) {
        for (const day of week.days || []) {
            dailyRows.push({
                plan_id: planId,
                day_number: globalDayNumber++,
                week_number: week.week,
                topic: day.topic,
                subtopics: day.subtopics || [],
                description: day.description || '',
                resources: day.resources || [],
                youtube_links: [day.youtube_search_query], // Map query into array format if needed or adjust schema
                youtube_search_query: day.youtube_search_query || '',
                duration_mins: day.duration_mins || (hoursPerDay * 60),
                is_completed: false,
                is_test_day: day.is_test_day || false,
                practice: day.practice || ''
            });
        }
    }

    if (dailyRows.length > 0) {
        const { error: daysError } = await supabase
            .from('daily_schedules')
            .insert(dailyRows);

        if (daysError) throw new Error(`Daily schedules insert failed: ${daysError.message}`);
    }

    return new Response(JSON.stringify({ success: true, planId: planId, schedule: scheduleData }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error: any) {
    console.error("Generate Schedule Error:", error.message);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
