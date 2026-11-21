import * as SecureStore from 'expo-secure-store';
import {CalendarPreferencesStore61} from './calendarPreferences61.ts';
import type {CalendarPreferences61} from './calendarPreferences61.ts';

/** One serialized owner-scoped store for the active Expo Go process.
 * No dates, activity details, names, tokens, or message content saved.
 */
const store61=new CalendarPreferencesStore61(SecureStore);
export function loadCalendarSettings61(accountId:string):Promise<CalendarPreferences61>{
  return Promise.resolve().then(()=>store61.load(accountId));
}
export function saveCalendarSettings61(
  accountId:string,value:CalendarPreferences61,
):Promise<void>{
  return Promise.resolve().then(()=>store61.save(accountId,value));
}
