import { useCallback, useState } from 'react';
import { AIFeedbackResult, getAIFeedback } from '../services/AIFeedback';
import { DriveSession } from '../types';

type Status = 'idle' | 'loading' | 'success' | 'error';

export function useAIFeedback(apiKey: string) {
    const [status, setStatus] = useState<Status>('idle');
    const [error, setError] = useState<string | null>(null);
    const [result, setResult] = useState<AIFeedbackResult | null>(null);

    const fetch = useCallback(async (session: DriveSession) => {
        setStatus('loading');
        setError(null);
        try {
            const feedback = await getAIFeedback(session, apiKey);
            if (feedback) {
                setResult(feedback);
                setStatus('success');
            } else {
                setError('No response from AI — check your API key');
                setStatus('error');
            }
        } catch (e: any) {
            console.error('useAIFeedback:', e);
            setError(e?.message ?? 'Unknown error');
            setStatus('error');
        }
    }, [apiKey]);

    const reset = useCallback(() => {
        setStatus('idle');
        setResult(null);
        setError(null);
    }, []);

    return { status, result, error, fetch, reset };
}