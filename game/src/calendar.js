// calendar.js — the season: ten days, each with weather and a market demand,
// printed on the calendar so the player can plan around them.

import { DEMAND_SCHEDULE, SEASON_DAYS, WEATHER_SCHEDULE } from './config.js';
import { demandCropForDay } from './crops.js';

export function createCalendar() {
  return { day: 1, days: SEASON_DAYS };
}

export function weatherForDay(day) {
  return WEATHER_SCHEDULE[(day - 1) % WEATHER_SCHEDULE.length];
}

export function demandForDay(day) {
  return demandCropForDay(day);
}

export function isLastDay(calendar) {
  return calendar.day >= calendar.days;
}

export function advanceDay(calendar) {
  calendar.day = Math.min(calendar.day + 1, calendar.days);
  return calendar.day;
}

/** Weather label + icon word for the top bar and calendar cells. */
export function weatherLabel(weather) {
  if (weather === 'rain') return { icon: '☂', word: 'Rain' };
  if (weather === 'cloudy') return { icon: '☁', word: 'Cloudy' };
  return { icon: '☀', word: 'Sunny' };
}

/** The demand schedule as calendar data: one entry per day. */
export function calendarDays(calendar) {
  const out = [];
  for (let day = 1; day <= calendar.days; day++) {
    out.push({
      day,
      weather: weatherForDay(day),
      demand: DEMAND_SCHEDULE[day - 1],
      current: day === calendar.day,
      past: day < calendar.day,
    });
  }
  return out;
}
