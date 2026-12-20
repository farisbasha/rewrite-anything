// providers/conference.service.ts: the bundled data.json (unchanged copy), speakers linked to sessions, and the timeline
// filter (query words, excluded tracks, favourites only). Same mutation-in-place shape as the original: getTimeline sets
// `hide` on the cached day's groups and sessions.
import { hasFavorite } from './user';

const raw = require('../assets/data/data.json');

let data = null;

function processData(d) {
  // deep copy so a reload starts from the file again (the original loads it over HTTP once per app start)
  data = JSON.parse(JSON.stringify(d));
  data.schedule.forEach((day) => {
    day.groups.forEach((group) => {
      group.sessions.forEach((session) => {
        const sessionSpeakers = [];
        session.speakers = sessionSpeakers;
        if (session.speakerNames) {
          session.speakerNames.forEach((speakerName) => {
            const speaker = data.speakers.find((s) => s.name === speakerName);
            if (speaker) {
              sessionSpeakers.push(speaker);
              const speakerSessions = speaker.sessions ?? [];
              speakerSessions.push(session);
              speaker.sessions = speakerSessions;
            }
          });
        }
      });
    });
  });
  return data;
}

export const load = () => data ?? processData(raw);

// `new Date('1970/01/01 ' + timeStart)` of the original, parsed by hand ("8:00 am") so the sort does not depend on the
// date parser of the JavaScript engine
export function timeValue(t) {
  const m = /^(\d{1,2}):(\d{2})\s*(am|pm)$/i.exec(String(t).trim());
  if (!m) return NaN;
  let hours = Number(m[1]) % 12;
  if (m[3].toLowerCase() === 'pm') hours += 12;
  return hours * 60 + Number(m[2]);
}

function filterSession(session, queryWords, excludeTracks, favoritesOnly) {
  let matchesQueryText = false;
  if (queryWords.length) {
    queryWords.forEach((queryWord) => {
      if (session.name.toLowerCase().indexOf(queryWord) > -1) matchesQueryText = true;
    });
  } else {
    matchesQueryText = true;
  }
  let matchesTracks = false;
  session.tracks.forEach((trackName) => {
    if (excludeTracks.indexOf(trackName) === -1) matchesTracks = true;
  });
  const matchesFavorites = !favoritesOnly || hasFavorite(session.name);
  session.hide = !(matchesQueryText && matchesTracks && matchesFavorites);
}

export function getTimeline(dayIndex, queryText = '', excludeTracks = [], favoritesOnly = false) {
  const day = load().schedule[dayIndex];
  let shownSessions = 0;
  queryText = queryText.toLowerCase().replace(/,|\.|-/g, ' ');
  const queryWords = queryText.split(' ').filter((w) => !!w.trim().length);
  day.groups.forEach((group) => {
    group.hide = true;
    // a stable sort on start time, as Array.prototype.sort is in the original's engine
    group.sessions.sort((a, b) => timeValue(a.timeStart) - timeValue(b.timeStart));
    group.sessions.forEach((session) => {
      filterSession(session, queryWords, excludeTracks, favoritesOnly);
      if (!session.hide) {
        group.hide = false;
        shownSessions++;
      }
    });
  });
  day.shownSessions = shownSessions;
  return day;
}

export const getSpeakers = () => load().speakers;
export const getTracks = () => load().tracks;
export const getMap = () => load().map;

export function findSession(id) {
  for (const group of load().schedule[0].groups) {
    for (const session of group.sessions) if (session.id === id) return session;
  }
  return undefined;
}

export const findSpeaker = (id) => load().speakers.find((s) => s.id === id);

// Angular DatePipe in the en-US locale (the original registers no other): 'mediumDate' is 'MMM d, y', 'y' the year.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function mediumDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}
export const yearOf = (iso) => String(Number(iso.split('-')[0]));
