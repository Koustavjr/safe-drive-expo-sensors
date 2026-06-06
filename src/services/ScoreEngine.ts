import { SCORE_CEILING, SCORE_FLOOR } from '../constants/thresholds';
import { DriveEvent, safetyRating } from '../types';

export function calculateScore(events: DriveEvent[]): number {

    let totalDeductions = events.reduce((sum, e) => sum + e.deduction, 0);
    let finalScore = Math.max(SCORE_FLOOR, Math.min(SCORE_CEILING, 100 - totalDeductions))
    return finalScore

}

export function getRating(score: number): safetyRating {
    if (score >= 90) return 'Excellent'
    if (score >= 75) return 'Good'
    if (score >= 55) return 'Fair'
    if (score >= 40) return 'Poor'
    return 'Dangerous'

}

export const RATING_COLORS: Record<safetyRating, string> = {
    Excellent: '#1D9E75',
    Good: '#639922',
    Fair: '#BA7517',
    Poor: '#D85A30',
    Dangerous: '#E24B4A',
};
