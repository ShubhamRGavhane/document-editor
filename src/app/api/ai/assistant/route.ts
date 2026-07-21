import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/jwt";
import { generateText } from "ai";
import { google } from "@ai-sdk/google";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { action, prompt, documentText } = await req.json();

    if (!action || !documentText) {
      return NextResponse.json(
        { error: "Action and document text are required" },
        { status: 400 }
      );
    }

    const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY;

    let systemInstruction = "";
    let userPrompt = "";

    switch (action) {
      case "summarize":
        systemInstruction = "You are an expert AI editor. Provide a clear, bulleted executive summary of the document.";
        userPrompt = `Summarize this text:\n\n${documentText}`;
        break;
      case "continue":
        systemInstruction = "You are a creative co-writer. Continue writing the next logical paragraph seamlessly.";
        userPrompt = `Continue writing based on this document context:\n\n${documentText}\n\nAdditional instructions: ${prompt || "Continue the narrative smoothly."}`;
        break;
      case "fix_grammar":
        systemInstruction = "You are a professional copyeditor. Fix spelling, grammar, and improve sentence flow without altering core meaning.";
        userPrompt = `Improve the grammar and readability of this text:\n\n${documentText}`;
        break;
      case "tone_professional":
        systemInstruction = "You are a corporate communication consultant. Rewrite the text into a refined, executive, professional tone.";
        userPrompt = `Rewrite this in an executive professional tone:\n\n${documentText}`;
        break;
      default:
        return NextResponse.json({ error: "Invalid AI action" }, { status: 400 });
    }

    // If API Key is configured, run Vercel AI SDK with Gemini
    if (apiKey) {
      try {
        const { text } = await generateText({
          model: google("gemini-1.5-flash"),
          system: systemInstruction,
          prompt: userPrompt,
        });

        return NextResponse.json({ result: text });
      } catch (aiErr: any) {
        console.warn("AI Generation call failed, falling back:", aiErr.message);
      }
    }

    // Fallback response if API key is not yet set up
    const fallbackText = `[AI Assistant Demo Mode]\n\nBased on your request (${action}), here is the generated output:\n\nKey Insights:\n• ${documentText.slice(0, 150)}...\n\n(To enable live Gemini AI generation, please set GOOGLE_GENERATIVE_AI_API_KEY in your .env.local file).`;

    return NextResponse.json({ result: fallbackText });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
