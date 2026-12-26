export const actions = ['Auto', 'Stand', 'Ask', 'Shrug', 'Reveal', 'Wave', 'Point', 'Cross arms', 'Nod', 'Laugh', 'Surprise', 'Confusion', 'Walk', 'Run', 'Sit', 'Stand up'];
export function speakingActor(lineActor, cue, cast) {
    const actor = cue?.actor ?? lineActor;
    if (!cast.includes(actor))
        throw Error('Invalid body or speaker track');
    return actor;
}
export function direct(l, place, index) {
    if (l.action && l.action !== 'Auto')
        return l.action;
    const rules = [
        [/stand up|எழுந்து/i, 'Stand up'], [/sit down|உட்கார்/i, 'Sit'], [/running|\brun\b|ஓடு/i, 'Run'], [/walk|நடந்து/i, 'Walk'],
        [/fold.*arms|arms crossed|கை கட்டி/i, 'Cross arms'], [/hello|\bhi\b|bye|வணக்கம்/i, 'Wave'],
        [/over there|அங்கே|அங்க பார்/i, 'Point'], [/haha|சிரி|laugh/i, 'Laugh'], [/what happened|புரியல|confused/i, 'Confusion'],
        [/wow|அடடா|surprise/i, 'Surprise'], [/சரி|okay|yes/i, 'Nod'], [/\?|ஏன்|எப்படி/, 'Ask']
    ];
    return rules.find(([re]) => re.test(l.text + ' ' + l.expression))?.[1] ||
        (index === 2 ? 'Reveal' : index === 1 ? 'Shrug' : place === 'Bus stop' ? 'Point' : 'Stand');
}
export const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
export function movement(action, t, amount, side, lead, phase) {
    const run = action === 'Run', stride = run || action === 'Walk';
    const cycle = phase * (run ? 10 : 6);
    const swing = stride ? Math.sin(cycle) * side * amount : 0;
    const step = Math.max(0, swing), lift = step * (run ? 16 : 7);
    const sit = action === 'Sit' ? smooth(phase / 1.1) : action === 'Stand up' ? 1 - smooth(phase / 1.1) : 0;
    const body = sit * 40 + (stride ? amount * (run ? 4 : 2) * Math.cos(2 * cycle) : 0);
    let flex = 0, arm = 0, wrist = 0;
    const main = lead === side;
    switch (action) {
        case 'Wave':
            if (main) {
                arm = -.46;
                flex = -2.27;
                wrist = .31 * Math.sin(phase * 11);
            }
            break;
        case 'Cross arms':
            arm = .14;
            flex = main ? 1.93 : 1.69;
            wrist = -.08;
            break;
        case 'Point':
            if (main) {
                arm = -.46;
                flex = -1.08;
                wrist = -.14;
            }
            break;
        case 'Ask':
            if (main) {
                arm = -.13;
                flex = 1.78;
                wrist = .33;
            }
            break;
        case 'Reveal':
            if (!main) {
                arm = -.12;
                flex = 2.04;
                wrist = .17;
            }
            else {
                arm = -.09;
                flex = -.24;
            }
            break;
        case 'Confusion':
        case 'Shrug':
        case 'Surprise':
            arm = -.13;
            flex = main ? -.58 : -.36;
            wrist = -.2;
            break;
        case 'Laugh':
            if (main) {
                arm = .025;
                flex = 1.84;
                wrist = .12;
            }
            break;
        case 'Run':
        case 'Walk':
            arm = -.08;
            flex = (run ? 1.2 : .37) + .3 * side * Math.sin(cycle);
            break;
    }
    return { arm: arm * amount, flex: flex * amount, wrist: wrist * amount, lift, body, swing, sit };
}
// Two-bone reach solver. Clamp at the annulus before applying the elbow pole.
export function solveIK(x, y, a, b, pole) {
    const d = Math.min(a + b, Math.max(Math.abs(a - b) + 1e-6, Math.hypot(x, y)));
    const bend = pole * Math.acos(Math.min(1, Math.max(-1, (d * d - a * a - b * b) / (2 * a * b))));
    const shoulder = Math.atan2(-x, y) - Math.atan2(b * Math.sin(bend), a + b * Math.cos(bend));
    return { shoulder, bend };
}
