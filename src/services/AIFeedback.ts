import { EVENT_LABELS } from '../constants/eventLabels';
import { DriveSession, EventType } from '../types';

const API_URL = 'https://openrouter.ai/api/v1/chat/completions';

export interface AIFeedbackResult {
    headline: string;
    positives: string[];
    improvements: string[];
    focus: string;
}

function buildPrompt(session: DriveSession): string {
    const duration = Math.round(session.durationMs / 60000);
    const eventSummary = Object.entries(
        session.events.reduce((acc, e) => {
            acc[e.type] = (acc[e.type] ?? 0) + 1;
            return acc;
        }, {} as Record<EventType, number>)
    )
        .map(([type, count]) => `- ${EVENT_LABELS[type as EventType].full}: ${count}x`)
        .join('\n');

    return `You are a professional driving coach. Analyse this driving session and give concise, actionable feedback.

SESSION DATA:
- Duration: ${duration} minute${duration !== 1 ? 's' : ''}
- Safety score: ${session.score}/100 (${session.rating})
- Total events: ${session.events.length}
- Points deducted: ${100 - session.score}

EVENT BREAKDOWN:
${eventSummary || '- No events detected (clean drive!)'}

Respond in exactly this JSON structure — no markdown, no extra keys, no code fences:
{
  "headline": "one sentence summary of the drive (max 12 words)",
  "positives": ["up to 2 things the driver did well"],
  "improvements": ["up to 3 specific, actionable tips"],
  "focus": "the single most important thing to work on next drive"
}`;
}

function parseResponse(raw: string): AIFeedbackResult {
    // Strip markdown code fences if model wraps response in ```json ... ```
    const stripped = raw
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```\s*$/i, '')
        .trim();

    const parsed = JSON.parse(stripped);

    if (
        typeof parsed.headline !== 'string' ||
        !Array.isArray(parsed.positives) ||
        !Array.isArray(parsed.improvements) ||
        typeof parsed.focus !== 'string'
    ) {
        throw new Error('AI response missing required fields');
    }

    return parsed as AIFeedbackResult;
}

export async function getAIFeedback(
    session: DriveSession,
    apiKey: string,
): Promise<AIFeedbackResult | null> {
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: 'nvidia/nemotron-3-super-120b-a12b:free',
                messages: [
                    { role: 'user', content: buildPrompt(session) },
                ],
            }),
        });

        if (!response.ok) {
            const errBody = await response.json().catch(() => ({}));
            throw new Error(errBody?.error?.message ?? `HTTP ${response.status}`);
        }

        const data = await response.json();
        const raw: string = data.choices?.[0]?.message?.content ?? '';

        if (!raw) throw new Error('Empty response from AI');

        return parseResponse(raw);

    } catch (error) {
        console.error('AIFeedback error:', error);
        return null;
    }
}