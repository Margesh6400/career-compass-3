import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight request
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { courseName, userLevel, goalType } = await req.json();

    if (!courseName || !userLevel || !goalType) {
      return new Response(
        JSON.stringify({ error: "Missing required fields: courseName, userLevel, goalType" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!GEMINI_API_KEY) {
      throw new Error("GEMINI_API_KEY is not set in environment variables");
    }

    const prompt = `You are a learning advisor. Given this context:
- Course/Topic: ${courseName}
- User Level: ${userLevel} (school/college/graduate/working)
- Goal: ${goalType} (language/course/role)

Suggest 3 learning pace options. Each option should be realistic.
Return ONLY valid JSON, no markdown, no explanation:
{
  "beginner": {
    "label": "Comfortable Pace",
    "weeks": 12,
    "hours_per_day": 2,
    "days_per_week": 4,
    "description": "Perfect for balancing with school/work."
  },
  "intermediate": {
    "label": "Balanced",
    "weeks": 8,
    "hours_per_day": 3,
    "days_per_week": 5,
    "description": "Steady progress without burnout."
  },
  "crash": {
    "label": "Intensive",
    "weeks": 4,
    "hours_per_day": 5,
    "days_per_week": 6,
    "description": "Fast-track your learning, highest commitment."
  }
}
Adjust the "weeks", "hours_per_day", and "days_per_week" mathematically to be realistic for a ${userLevel} pursuing a ${goalType} in ${courseName}.`;

    const response = await fetch(`${GEMINI_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: prompt }]
          }
        ],
        generationConfig: {
          response_mime_type: "application/json",
        }
      }),
    });

    if (!response.ok) {
        const errBody = await response.text();
        console.error("Gemini API Error:", errBody);
        throw new Error(`Gemini API returned status ${response.status}`);
    }

    const dat = await response.json();
    let text = dat.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!text) {
        throw new Error("No text response received from Gemini");
    }

    // Attempt to clean markdown if Gemini still included it
    text = text.trim();
    if (text.startsWith("```json")) {
        text = text.slice(7, -3).trim();
    } else if (text.startsWith("```")) {
        text = text.slice(3, -3).trim();
    }

    let parsedOptions;
    try {
        parsedOptions = JSON.parse(text);
    } catch (e) {
        console.error("Failed to parse Gemini JSON:", text);
        // Fallback realistic defaults matching new schema
        parsedOptions = {
          beginner: { label: "Comfortable Pace", weeks: 12, hours_per_day: 2, days_per_week: 4, description: `Manageable pace for a ${userLevel}.` },
          intermediate: { label: "Balanced", weeks: 8, hours_per_day: 3, days_per_week: 5, description: "Consistent study hours." },
          crash: { label: "Intensive", weeks: 4, hours_per_day: Math.max(4, userLevel === 'working' ? 3 : 5), days_per_week: 6, description: "Fastest path to completion." }
        };
    }

    return new Response(JSON.stringify(parsedOptions), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error: any) {
    console.error("Function Error:", error.message);
    return new Response(
      JSON.stringify({ error: "An internal server error occurred while processing the request." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
