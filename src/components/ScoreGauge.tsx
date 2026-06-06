import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Path, Text as SvgText } from 'react-native-svg';
import { RATING_COLORS } from '../services/ScoreEngine';
import { safetyRating } from '../types';

interface Props {
    score: number;
    rating: safetyRating;
    size?: number;
}

const RADIUS = 90;
const STROKE = 14;
const CENTER = 110;
const START_ANGLE = -220;  // degrees — arc starts bottom-left
const END_ANGLE = 40;   // degrees — arc ends bottom-right
const TOTAL_SWEEP = END_ANGLE - START_ANGLE; // 260°

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
    const rad = (angleDeg * Math.PI) / 180;
    return {
        x: cx + r * Math.cos(rad),
        y: cy + r * Math.sin(rad),
    };
}

function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
    const s = polarToCartesian(cx, cy, r, startDeg);
    const e = polarToCartesian(cx, cy, r, endDeg);
    const largeArc = endDeg - startDeg > 180 ? 1 : 0;
    return `M ${s.x} ${s.y} A ${r} ${r} 0 ${largeArc} 1 ${e.x} ${e.y}`;
}

export function ScoreGauge({ score, rating, size = 220 }: Props) {
    const animatedScore = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        Animated.timing(animatedScore, {
            toValue: score,
            duration: 900,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: false,
        }).start();
    }, [score]);

    // Background track — full 260° arc
    const trackPath = arcPath(CENTER, CENTER, RADIUS, START_ANGLE, END_ANGLE);

    return (
        <View style={{ width: size, height: size * 0.85, alignSelf: 'center' }}>
            <AnimatedGauge
                animatedScore={animatedScore}
                score={score}
                rating={rating}
                size={size}
                trackPath={trackPath}
            />
        </View>
    );
}

// Separate component so we can use Animated.Value inside SVG via listener
function AnimatedGauge({ animatedScore, score, rating, size, trackPath }: any) {
    const [displayScore, setDisplayScore] = React.useState(0);
    const [fillEnd, setFillEnd] = React.useState(START_ANGLE);

    useEffect(() => {
        const id = animatedScore.addListener(({ value }: { value: number }) => {
            const rounded = Math.round(value);
            setDisplayScore(rounded);
            const sweepFraction = rounded / 100;
            setFillEnd(START_ANGLE + TOTAL_SWEEP * sweepFraction);
        });
        return () => animatedScore.removeListener(id);
    }, [animatedScore]);

    const fillPath = fillEnd > START_ANGLE
        ? arcPath(CENTER, CENTER, RADIUS, START_ANGLE, fillEnd)
        : null;

    const color = RATING_COLORS[score >= 90 ? 'Excellent'
        : score >= 75 ? 'Good'
            : score >= 55 ? 'Fair'
                : score >= 35 ? 'Poor'
                    : 'Dangerous'];

    return (
        <Svg width={size} height={size * 0.85} viewBox="0 0 220 190">
            {/* Track */}
            <Path
                d={trackPath}
                fill="none"
                stroke="#E8E8E8"
                strokeWidth={STROKE}
                strokeLinecap="round"
            />
            {/* Filled arc */}
            {fillPath && (
                <Path
                    d={fillPath}
                    fill="none"
                    stroke={color}
                    strokeWidth={STROKE}
                    strokeLinecap="round"
                />
            )}
            {/* Score number */}
            <SvgText
                x={CENTER}
                y={CENTER + 10}
                textAnchor="middle"
                fontSize={52}
                fontWeight="700"
                fill={color}
            >
                {displayScore}
            </SvgText>
            {/* Rating label */}
            <SvgText
                x={CENTER}
                y={CENTER + 38}
                textAnchor="middle"
                fontSize={15}
                fontWeight="500"
                fill={color}
                opacity={0.85}
            >
                {score >= 90 ? 'Excellent'
                    : score >= 75 ? 'Good'
                        : score >= 55 ? 'Fair'
                            : score >= 35 ? 'Poor'
                                : 'Dangerous'}
            </SvgText>
            {/* Min/max labels */}
            <SvgText x={28} y={178} fontSize={11} fill="#BBBBBB" textAnchor="middle">0</SvgText>
            <SvgText x={192} y={178} fontSize={11} fill="#BBBBBB" textAnchor="middle">100</SvgText>
        </Svg>
    );
}