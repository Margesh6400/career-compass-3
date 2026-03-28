import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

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
      planId, 
      weekNumber, 
      courseName, 
      weekTitle, 
      weekTheme, 
      days, 
      userLevel, 
      hoursPerDay 
    } = await req.json();

    if (!planId || !weekNumber || !courseName || !days) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!GEMINI_API_KEY || !SUPABASE_URL || !SUPABASE_ANON_KEY) {
      throw new Error("Missing server environment variables");
    }

    // 1. Prepare Prompt for Deep Enrichment
    const prompt = `You are an expert curriculum designer. Enrich this week's learning schedule with detailed content.
Course: ${courseName}
Week: ${weekNumber} - ${weekTitle}
Theme: ${weekTheme}
User Level: ${userLevel}
Daily study time: ${hoursPerDay} hours
Days to enrich:
${JSON.stringify(days)}

For EACH day, add:
1. description: 2-3 sentence learning objective (what they'll understand after this day)
2. resources: 2-3 resources array [{type: "article"|"docs"|"video", title: "Resource Title", url: "URL"}]
3. youtube_search_query: specific YouTube search query to find the best tutorial for this topic
4. practice: specific hands-on exercise or mini-project (1-2 sentences)
5. key_concepts: 3-5 bullet points of the most important things to remember
6. estimated_minutes: realistic time estimate for this day's content

Return ONLY valid JSON:
{
  "enriched_days": [
    {
      "day": 1,
      "description": "...",
      "resources": [...],
      "youtube_search_query": "...",
      "practice": "...",
      "key_concepts": ["...", "..."],
      "estimated_minutes": 180
    }
  ],
  "week_summary": "Summary of the week",
  "week_project": "Optional project idea"
}`;

    // 2. Call Gemini
    let enrichedData;
    try {
        enrichedData = await callGemini(prompt, false);
    } catch (err) {
        console.warn("First attempt failed, retrying...");
        enrichedData = await callGemini(prompt, true);
    }

    // Standard Auth setup (matched with generate-skeleton)
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing authorization header" }), { status: 401, headers: corsHeaders });
    }

    const userClient = createClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
      global: { headers: { Authorization: authHeader } }
    });
    
    const adminClient = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    const token = authHeader.replace("Bearer ", "");
    let userId: string | null = null;
    
    try {
      const { data: { user }, error: authError } = await userClient.auth.getUser();
      if (user) userId = user.id;
      if (authError) console.warn("[Auth] userClient.getUser failed:", authError.message);
    } catch (e: any) {
      console.warn("[Auth] userClient.getUser threw:", e.message);
    }

    // Fallback to adminClient verification if needed
    if (!userId) {
      try {
        const { data, error: adminAuthError } = await adminClient.auth.getUser(token);
        if (data?.user) userId = data.user.id;
        if (adminAuthError) console.warn("[Auth] adminClient.getUser failed:", adminAuthError.message);
      } catch (e: any) {
        console.warn("[Auth] adminClient.getUser threw:", e.message);
      }
    }

    if (!userId) {
      return new Response(JSON.stringify({ error: "Unauthorized: User verification failed" }), { status: 401, headers: corsHeaders });
    }

    // 4. Update each daily_schedule row
    for (const enriched of enrichedData.enriched_days || []) {
       await adminClient
         .from('daily_schedules')
         .update({
            description: enriched.description,
            resources: enriched.resources || [],
            youtube_links: [{ query: enriched.youtube_search_query }],
            duration_mins: enriched.estimated_minutes || (hoursPerDay * 60),
            metadata: { 
                key_concepts: enriched.key_concepts || [], 
                practice: enriched.practice || '' 
            }
         })
         .eq('plan_id', planId)
         .eq('week_number', weekNumber)
         .eq('day_number', enriched.day);
    }

    // 5. Update learning_plan: track enriched_weeks in ai_schedule
    // We fetch current ai_schedule first to ensure we don't overwrite other data
    const { data: planData } = await adminClient
      .from('learning_plans')
      .select('ai_schedule')
      .eq('id', planId)
      .single();

    if (planData) {
        const schedule = planData.ai_schedule || {};
        const enrichedWeeks = schedule.enriched_weeks || [];
        if (!enrichedWeeks.includes(weekNumber)) {
            enrichedWeeks.push(weekNumber);
            await adminClient
              .from('learning_plans')
              .update({ 
                  ai_schedule: { ...schedule, enriched_weeks: enrichedWeeks },
                  enrichment_status: 'partial' // Mark as partially enriched
              })
              .eq('id', planId);
        }
    }

    return new Response(JSON.stringify({ 
        success: true, 
        weekNumber, 
        enriched: true,
        summary: enrichedData.week_summary 
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error: any) {
    console.error("Enrich Week Error:", error.message);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
