import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateKhatmaStats,
  calculateSmartReschedulePlan,
  evaluateAppLockTimer,
  evaluateReadingGate,
  getNextSequentialVerses,
  searchVersesAndTafsir
} from './quraniLogic';
import { SEQUENTIAL_QURAN_VERSES, TOTAL_QURAN_VERSES, buildEveryAyahAudioUrls } from '../data/quranData';

test('Khatma tracking starts at zero and increments accurately with each read verse', () => {
  const initialStats = calculateKhatmaStats({
    readVersesCount: 0,
    activeDaysCount: 1,
    todayVersesRead: 0,
    targetKhatmaDays: 7,
    expectedDailyUnlocks: 25,
    postponedVersesCount: 0
  });

  assert.equal(initialStats.readVersesCount, 0);
  assert.equal(initialStats.remainingVerses, TOTAL_QURAN_VERSES);
  assert.equal(initialStats.completionPercentage, 0);
  assert.equal(initialStats.targetKhatmaDays, 7);

  // After reading 2 verses in a lock session
  const afterSessionStats = calculateKhatmaStats({
    readVersesCount: 2,
    activeDaysCount: 1,
    todayVersesRead: 2,
    targetKhatmaDays: 7,
    expectedDailyUnlocks: 25,
    postponedVersesCount: 0
  });

  assert.equal(afterSessionStats.readVersesCount, 2);
  assert.equal(afterSessionStats.remainingVerses, TOTAL_QURAN_VERSES - 2);
  assert.ok(afterSessionStats.completionPercentage > 0);
});

test('Automated skip tracker reschedules skipped verses across same day or next days', () => {
  const sameDayPlan = calculateSmartReschedulePlan({
    skippedSessionsCount: 2,
    postponedVersesCount: 4,
    strategy: 'same_day',
    baseRecommendedPerDay: 891,
    baseVersesPerLock: 2,
    remainingUnlocksToday: 8,
    remainingPlanDays: 7
  });

  assert.equal(sameDayPlan.skippedSessionsCount, 2);
  assert.equal(sameDayPlan.sameDayExtraVerses, 4);
  assert.equal(sameDayPlan.nextDaysExtraTotal, 0);
  assert.ok(sameDayPlan.adjustedLockBatchSize > 2);

  const nextDaysPlan = calculateSmartReschedulePlan({
    skippedSessionsCount: 3,
    postponedVersesCount: 6,
    strategy: 'next_days',
    baseRecommendedPerDay: 891,
    baseVersesPerLock: 2,
    remainingUnlocksToday: 8,
    remainingPlanDays: 7
  });

  assert.equal(nextDaysPlan.sameDayExtraVerses, 0);
  assert.equal(nextDaysPlan.nextDaysExtraTotal, 6);
  assert.equal(nextDaysPlan.nextDaysExtraPerDay, 1);
});

test('App Lock timer triggers 1-minute pre-lock warning at 14:00 and locks at 15:00', () => {
  const normalState = evaluateAppLockTimer(10 * 60, 15);
  assert.equal(normalState.isPreLockWarningActive, false);
  assert.equal(normalState.shouldTriggerLock, false);
  assert.equal(normalState.formattedRemaining, '05:00');

  const oneMinWarningState = evaluateAppLockTimer(14 * 60 + 15, 15);
  assert.equal(oneMinWarningState.isPreLockWarningActive, true);
  assert.equal(oneMinWarningState.shouldTriggerLock, false);
  assert.equal(oneMinWarningState.remainingSeconds, 45);

  const lockedState = evaluateAppLockTimer(15 * 60, 15);
  assert.equal(lockedState.shouldTriggerLock, true);
  assert.equal(lockedState.remainingSeconds, 0);
});

test('Reading Gate blocks unlock until 15s or 30s countdown completes', () => {
  const lockedAt5s = evaluateReadingGate(5, 15);
  assert.equal(lockedAt5s.canUnlockReadingGate, false);
  assert.equal(lockedAt5s.remainingLockSeconds, 10);

  const unlockedAt15s = evaluateReadingGate(15, 15);
  assert.equal(unlockedAt15s.canUnlockReadingGate, true);
  assert.equal(unlockedAt15s.remainingLockSeconds, 0);
  assert.equal(unlockedAt15s.progressPercent, 100);
});

test('Arabic keyword search finds verses by topic, ruling, or word without diacritics', () => {
  const sabrResults = searchVersesAndTafsir(SEQUENTIAL_QURAN_VERSES, 'الصبر');
  assert.ok(sabrResults.length >= 1);
  assert.ok(sabrResults.some((v) => v.surahNumber === 2 && v.ayahNumber === 152));

  const kursiResults = searchVersesAndTafsir(SEQUENTIAL_QURAN_VERSES, 'الكرسي');
  assert.equal(kursiResults.length, 1);
  assert.equal(kursiResults[0].ayahNumber, 255);
});

test('Sequential verse selector returns 1 or 2 verses in order', () => {
  const batch = getNextSequentialVerses(0, 2);
  assert.equal(batch.length, 2);
  assert.equal(batch[0].id, 1);
  assert.equal(batch[1].id, 2);
});

test('EveryAyah audio URL builder generates valid MP3 URLs for selected reciter', () => {
  const urls = buildEveryAyahAudioUrls(1, [1, 2], 'alafasy');
  assert.equal(urls.length, 2);
  assert.equal(urls[0], 'https://everyayah.com/data/Alafasy_128kbps/001001.mp3');
  assert.equal(urls[1], 'https://everyayah.com/data/Alafasy_128kbps/001002.mp3');
});
