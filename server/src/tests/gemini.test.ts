
import { GoogleGenAI } from "@google/genai";
import { GEMINI_API_KEY } from "../config/env.js";

const ai = new GoogleGenAI({
  apiKey: GEMINI_API_KEY,
});

async function testGemini() {
  try {
    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      contents: "Explain Retrieval-Augmented Generation (RAG) in 3 simple sentences.",
    });

    console.log("\nGemini response:\n");
    console.log(response.text);
  } catch (error) {
    console.error("Gemini API test failed:", error);
  }
}

testGemini();
