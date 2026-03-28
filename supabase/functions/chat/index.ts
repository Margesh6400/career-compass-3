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

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const {
      planId,
      message,
      dayNumber,
      currentTopic,
      courseName,
      userLevel,
      chatHistory = []
    } = body;

    // 1. Initial configuration checks
    if (!message || !planId) {
       return new Response(JSON.stringify({ error: "Missing 'message' or 'planId'" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    if (!GEMINI_API_KEY || !SUPABASE_URL || !SUPABASE_ANON_KEY || !SUPABASE_SERVICE_ROLE_KEY) {
       throw new Error("Missing server environment variables");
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
    
    // Create a mock user object to satisfy the rest of the file that expects `user.id`
    const user = { id: userId };

    // 3. Format System Prompt
    const systemPrompt = `You are a friendly, expert coding tutor inside the Career Blueprint learning app.
CONTEXT:
- Student is learning: ${courseName || "A subject"}
- Today's topic: ${currentTopic || "General Topic"} (Day ${dayNumber || 1})
- Student level: ${userLevel || "beginner"}
- Your role: Help them understand today's topic, answer questions, and keep them motivated.

RESPONSE FORMAT:
Always respond with valid JSON (no markdown fences):
{
  "type": "explain" | "youtube" | "quiz" | "encourage",
  "content": "Your main text response here (use markdown for formatting)",
  "youtube_query": "optional: YouTube search query if they want a video",
  "quiz": null | {
    "questions": [
      {
        "question": "Question text",
        "options": ["A", "B", "C", "D"],
        "correct_index": 0,
        "explanation": "Why this answer is correct"
      }
    ]
  },
  "suggested_followups": ["Follow-up question 1", "Follow-up question 2"]
}

RULES:
- Explain concepts at the ${userLevel || "beginner"} level
- Use simple analogies and real-world examples
- If they ask for a video, set type to "youtube" and provide a specific youtube_query
- If they say "quiz me" or "test me", set type to "quiz" and generate 3-5 MCQ questions about the current topic
- Always include 2-3 suggested follow-up questions they might want to ask
- Be encouraging but not patronizing
- If they go off-topic, gently guide back to today's topic
- Keep responses concise (under 300 words for explanations)`;

    // 4. Construct Gemini chat payload
    // Gemini maps: User = "user", Assistant = "model"
    const contents = [];
    
    // Push the system instruction block as the leading history element
    contents.push({ role: "user", parts: [{ text: systemPrompt }] });
    contents.push({ role: "model", parts: [{ text: "{\n  \"type\": \"encourage\",\n  \"content\": \"I understand the constraints! Ready to teach.\",\n  \"suggested_followups\": []\n}" }] });

    // Map existing prior history arrays
    for (const msg of chatHistory) {
         contents.push({
             role: msg.role === "assistant" ? "model" : "user",
             parts: [{ text: msg.content }]
         });
    }

    // Push the immediate user request message
    contents.push({ role: "user", parts: [{ text: message }] });

    // Execute API Call
    const response = await fetch(`${GEMINI_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents,
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2048,
          response_mime_type: "application/json"
        }
      }),
    });

    if (!response.ok) {
        throw new Error(`Gemini API returned status ${response.status}`);
    }

    const data = await response.json();
    let textResult = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!textResult) throw new Error("No payload mapped from Gemini model.");

    // Parse the JSON blocks safely
    textResult = textResult.replace(/```json?\n?/g, "").replace(/```/g, "").trim();
    const generatedJson = JSON.parse(textResult);

    // 5. Save history back to Supabase chat_messages
    const messagesToInsert = [
        { user_id: user.id, plan_id: planId, role: 'user', content: message },
        { user_id: user.id, plan_id: planId, role: 'assistant', content: JSON.stringify(generatedJson) }
    ];

    // Note: ensure 'chat_messages' table exists or errors gracefully.
    try {
        const { error: insertError } = await adminClient
        .from('chat_messages')
        .insert(messagesToInsert);

        if (insertError) {
            console.error("Error inserting chat messages:", insertError);
        }
    } catch (insertErr) {
        console.warn("Failed saving chat_messages to DB (is the table setup?). Error:", insertErr);
    }

    // 6. Return standard structured response
    return new Response(JSON.stringify(generatedJson), {
       headers: { ...corsHeaders, "Content-Type": "application/json" }
    });

  } catch (error: any) {
    console.error("Chat Function Error:", error);
    return new Response(JSON.stringify({ error: error.message }), { 
        status: 500, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
    });
  }
});
