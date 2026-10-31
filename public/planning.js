/* Shared, deterministic plan validation. No medical diagnosis or model calls. */
(function(root) {
  'use strict';
  const MAX_MINUTES = 60;
  const SOURCES = ['WHO 2020', 'WCRF/AICR 2018', 'ACSM 2019 Campbell', 'CHALLENGE NEJM 2025'];
  const ACTIVITIES = ['걷기', '빠르게 걷기', '가벼운 걷기', '근력운동', '휴식'];
  const number = (v, low, high, fallback) => {
    if (v === null || v === '' || typeof v === 'boolean') return fallback;
    const n = Number(v);
    return Number.isFinite(n) && n >= low && n <= high ? n : fallback;
  };
  function weeklyPlan(value) {
    if (!value || !Array.isArray(value.days)) return null;
    const days = [...new Set(value.days.filter(d => Number.isInteger(d) && d >= 0 && d <= 6))].sort();
    const minutes = number(value.minutes, 5, MAX_MINUTES, null);
    return days.length && minutes !== null ? {days, minutes: Math.floor(minutes)} : null;
  }
  function dailyPlan({plannedMinutes=20, availableMinutes=null, condition='good', activity=null}={}) {
    if (condition === 'bad') return {activity:'휴식', minutes:0, disposition:'rest', reason:'오늘은 운동을 쉬고 몸 상태를 먼저 살펴주세요. 증상이 지속되면 담당 의료진과 상의하세요.'};
    const limit = number(availableMinutes, 5, MAX_MINUTES, MAX_MINUTES);
    const minutes = Math.floor(Math.min(number(plannedMinutes, 5, 600, 20), MAX_MINUTES, limit, condition === 'tired' ? 10 : MAX_MINUTES));
    const chosen = ACTIVITIES.includes(activity) && activity !== '휴식' ? activity : '빠르게 걷기';
    return {activity:condition === 'tired' ? '가벼운 걷기' : chosen, minutes, disposition:'exercise',
      reason:condition === 'tired' ? '오늘은 편안한 속도로 줄여서 움직여요. 힘들면 쉬어도 괜찮아요.' : '오늘 계획과 가능한 시간에 맞췄어요. 못한 운동을 한꺼번에 채우지 않아도 돼요.'};
  }
  function guide(workout) {
    const minutes = Math.floor(number(workout && workout.minutes, 0, MAX_MINUTES, 0));
    if (!minutes || workout.activity === '휴식') return [];
    const edge = Math.min(3, Math.floor(minutes / 4));
    const light = workout.activity === '가벼운 걷기';
    const strength = workout.activity === '근력운동';
    const walking = ['걷기','빠르게 걷기','가벼운 걷기'].includes(workout.activity);
    return [
      {name:'준비', minutes:edge, how:walking ? '천천히 걸으며 몸을 풀어요.' : '편안하게 관절을 움직이며 준비하세요.'},
      {name:'본 운동', minutes:minutes - 2 * edge, how:strength ? '배운 동작을 통증 없이, 숨을 참지 않고 수행하세요.' : light ? '편안하게 대화할 수 있는 속도로 걸어요.' : '말은 가능하지만 노래는 어려운 정도로 움직여요. 속도보다 호흡과 느낌을 확인해요.'},
      {name:'마무리', minutes:edge, how:'속도를 낮추고 호흡을 천천히 정리해요.'}
    ].filter(s => s.minutes > 0);
  }
  function normalizeProposal(raw, context={}) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Invalid proposal');
    const t = raw.today;
    if (!t || typeof t !== 'object' || !ACTIVITIES.includes(t.activity)) throw new Error('Invalid activity');
    const disposition = ['exercise','rest','medical_review'].includes(raw.disposition) ? raw.disposition : t.activity === '휴식' ? 'rest' : 'exercise';
    const stopped = context.condition === 'bad' || disposition !== 'exercise' || t.activity === '휴식';
    const available = number(context.availableMinutes, 5, MAX_MINUTES, MAX_MINUTES);
    const pace = number(t.paceMinPerKm, 5, 30, number(context.pace, 5, 30, 10));
    const requested = number(t.minutes, 1, 600, null);
    if (!stopped && requested === null) throw new Error('Invalid duration');
    const minutes = stopped ? 0 : Math.max(5, Math.floor(Math.min(requested, MAX_MINUTES, available, context.condition === 'tired' ? 10 : MAX_MINUTES)));
    const activity = stopped ? '휴식' : context.condition === 'tired' ? '가벼운 걷기' : t.activity;
    const walking = ['걷기','빠르게 걷기','가벼운 걷기'].includes(activity);
    const plan = stopped ? null : weeklyPlan(raw.plan);
    const sources = Array.isArray(raw.sources) ? [...new Set(raw.sources.filter(s => SOURCES.includes(s)))].slice(0,4) : [];
    return {disposition:stopped ? disposition === 'medical_review' ? 'medical_review' : 'rest' : 'exercise',
      today:{activity, minutes, distanceKm:walking ? Math.round(minutes / pace * 10) / 10 : null, paceMinPerKm:walking ? pace : null},
      plan, message:typeof raw.message === 'string' ? raw.message.slice(0,800) : '',
      safety:typeof raw.safety === 'string' ? raw.safety.slice(0,300) : null, sources,
      adjusted:!stopped && requested !== minutes};
  }
  const api = {MAX_MINUTES, SOURCES, number, weeklyPlan, dailyPlan, guide, normalizeProposal};
  root.ColonPlan = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
