// J-JK server/comedyEngine.ts at 039fb93, adapted for audio-first timing
export function clampStr(value, maxLen, fallback = '') {
    const s = typeof value === 'string' ? value.trim() : value != null ? String(value).trim() : '';
    return (s || fallback).slice(0, maxLen);
}
export function clampNum(value, min, max, fallback) {
    const n = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(n))
        return fallback;
    return Math.min(max, Math.max(min, Math.round(n)));
}
export function buildLanguageDirective(language) {
    if (language === 'Tamil') {
        return [
            'LANGUAGE RULE (STRICT TAMIL):',
            '- Write ALL dialogue, story titles, beat descriptions, punchlines, and spoken lines in natural, conversational Tamil script (தமிழ் எழுத்துக்கள்) — Chennai/everyday spoken style.',
            '- Do NOT write Romanized Tanglish for dialogue. Do NOT use stiff textbook Tamil.',
            '- Use natural contractions, playful spoken rhythm, and real Tamil comedic timing.',
            '- Technical camera directions, visual prompts, environment specs, and JSON keys stay in English.',
        ].join('\n');
    }
    return [
        'LANGUAGE RULE (ENGLISH):',
        '- Write ALL dialogue in crisp, natural, speakable everyday English with playful young-adult cartoon timing.',
    ].join('\n');
}

export function normalizeBeats(raw) {
    const b = (raw && typeof raw === 'object' ? raw : {});
    return {
        hook: clampStr(b.hook, 500),
        setup: clampStr(b.setup, 700),
        interaction: clampStr(b.interaction, 700),
        conflict: clampStr(b.conflict, 700),
        escalation: clampStr(b.escalation, 900),
        twist: clampStr(b.twist, 700),
        punchline: clampStr(b.punchline, 600),
        ending: clampStr(b.ending, 600),
    };
}

export function resolveAspectRatioForFormat(format, requestedAspect) {
    if (format === 'youtube_shorts' || format === 'instagram_reels')
        return '9:16';
    if (format === 'short_episode' || format === 'long_episode' || format === 'travel_episode')
        return '16:9';
    return requestedAspect || '9:16';
}
