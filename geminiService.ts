
import { GoogleGenAI } from "@google/genai";
import type { ReviewFeedback, Severity } from "../types";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable not set.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const parseFeedbackLine = (line: string): ReviewFeedback | null => {
    const match = line.match(/LINE: (\d+), SEVERITY: (Critical|Warning|Suggestion), COMMENT: (.*)/);
    if (!match) return null;

    const [, lineNumber, severity, comment] = match;

    return {
        lineNumber: parseInt(lineNumber, 10),
        severity: severity as Severity,
        comment: comment.trim(),
    };
};

export async function* reviewCode(code: string): AsyncGenerator<ReviewFeedback, void, undefined> {
    const prompt = `
You are an expert Senior Software Engineer providing a code review. Your tone should be constructive, helpful, and professional.
Analyze the following code snippet for issues related to quality, correctness, performance, style, and security.
Provide your feedback line by line using the following exact format: "LINE: <line_number>, SEVERITY: <Critical|Warning|Suggestion>, COMMENT: <comment_text>".
Each piece of feedback must be on a new line.
Use 0 for the line number for general feedback about the whole snippet.
If the code is perfect, do not return any feedback lines. Do not add any extra text, introductions, or summaries.

Code to review:
\`\`\`
${code}
\`\`\`
`;

    try {
        const responseStream = await ai.models.generateContentStream({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                temperature: 0.2,
            }
        });

        let buffer = '';
        for await (const chunk of responseStream) {
            buffer += chunk.text;
            let EOL_index;

            while ((EOL_index = buffer.indexOf('\n')) >= 0) {
                const line = buffer.slice(0, EOL_index).trim();
                buffer = buffer.slice(EOL_index + 1);

                if (line) {
                    const feedbackItem = parseFeedbackLine(line);
                    if (feedbackItem) {
                        yield feedbackItem;
                    }
                }
            }
        }
        
        // Process any remaining text in the buffer after the stream ends
        if (buffer.trim()) {
            const feedbackItem = parseFeedbackLine(buffer.trim());
            if (feedbackItem) {
                yield feedbackItem;
            }
        }

    } catch (error) {
        console.error("Error calling Gemini API:", error);
        if (error instanceof Error) {
            throw new Error(`Failed to get review from Gemini: ${error.message}`);
        }
        throw new Error("An unexpected error occurred while fetching the code review.");
    }
}
