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
    const finalPrompt = isRetry 
      ? `${prompt}\n\nERROR: The previous response was not valid JSON. Fix the JSON format and return ONLY valid JSON matching the requested schema.` 
      : prompt;
    
    const response = await fetch(`${GEMINI_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: finalPrompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 4096,
          response_mime_type: "application/json"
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
      topic, 
      weekNumber, 
      numQuestions, 
      difficulty, 
      coveredTopics 
    } = await req.json();

    if (!topic || !numQuestions) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: topic, numQuestions" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Standard Auth setup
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
    
    // Create a mock user object to satisfy the rest of the file that expects `user.id`
    const user = { id: userId };

    // Fetch the learning plan using adminClient
    const { data: plan, error: planError } = await adminClient
        .from('learning_plans')
        .select('*')
        .eq('id', planId)
        .single();

    if (planError || !plan) {
        return new Response(JSON.stringify({ error: `Failed to fetch learning plan: ${planError?.message || 'Plan not found'}` }), { status: 404, headers: corsHeaders });
    }

    // Ensure the user owns the plan
    if (plan.user_id !== user.id) {
        return new Response(JSON.stringify({ error: "Unauthorized: User does not own this plan" }), { status: 403, headers: corsHeaders });
    }

    if (!GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is not set");
    }

    const prompt = `Generate a quiz for a ${difficulty || 'beginner'}-level student.
Topic: ${topic}
Covered subtopics: ${(coveredTopics || []).join(", ")}
Number of questions: ${numQuestions}

Return ONLY valid JSON matching this schema:
{
  "title": "Quiz: ${topic}",
  "questions": [
    {
      "id": 1,
      "question": "Clear, specific question text",
      "code_snippet": "optional code block if relevant, use markdown for highlighting",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correct_index": 0,
      "explanation": "Detailed explanation of why this is correct and what the concept is",
      "difficulty": "easy" | "medium" | "hard"
    }
  ]
}

Rules:
- Mix difficulties: 40% easy, 40% medium, 20% hard
- Include code snippets for programming topics using markdown fences
- Explanations should teach, not just state the answer. Keep them under 3 sentences.
- Options should be plausible (no obviously wrong answers)
- Questions should test understanding, not just memorization`;

    let quizData;
    try {
        quizData = await callGemini(prompt, false);
    } catch (err) {
        console.warn("Quiz generation failed, retrying...");
        quizData = await callGemini(prompt, true);
    }

    return new Response(JSON.stringify(quizData), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error: any) {
    console.error("Run Quiz Error:", error.message);
    return new Response(
      JSON.stringify({ error: error.message || "Failed to generate quiz" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
