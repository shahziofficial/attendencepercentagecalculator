/**
 * Pure Mathematical Attendance Calculation Engine
 * Separated from UI logic for accuracy and testability.
 * Never uses eval().
 */
(function (root) {
  'use strict';

  var EPSILON = 1e-9;

  function roundTo(value, decimals) {
    var factor = Math.pow(10, decimals);
    return Math.round((value + Number.EPSILON) * factor) / factor;
  }

  /**
   * Core attendance calculation.
   * @param {number} conducted - Total classes conducted (>= 0)
   * @param {number} attended - Total classes attended (0 <= attended <= conducted)
   * @param {number} targetPct - Target attendance percentage (0 < targetPct <= 100)
   */
  function calculateAttendance(conducted, attended, targetPct) {
    var target = typeof targetPct === 'number' ? targetPct : 75;
    var missed = Math.max(0, conducted - attended);

    if (conducted === 0) {
      return {
        conducted: 0,
        attended: 0,
        missed: 0,
        target: target,
        percentage: 0,
        percentageFormatted: '0.00%',
        status: 'neutral',
        statusLabel: 'No classes yet',
        classesNeeded: 0,
        impossibleTarget: false,
        canMiss: 0,
        shortageClasses: 0,
        shortagePct: 0,
        requiredForCurrent: 0
      };
    }

    var ratio = attended / conducted;
    var targetRatio = target / 100;
    var percentage = roundTo(ratio * 100, 2);

    var status = 'at';
    var statusLabel = 'At Requirement';
    if (ratio > targetRatio + EPSILON) {
      status = 'above';
      statusLabel = 'Above Requirement';
    } else if (ratio < targetRatio - EPSILON) {
      status = 'below';
      statusLabel = 'Below Requirement';
    }

    // Consecutive classes needed to reach target%
    var classesNeeded = 0;
    var impossibleTarget = false;
    if (status === 'below') {
      if (target >= 100) {
        impossibleTarget = true;
        classesNeeded = Infinity;
      } else {
        var numerator = target * conducted - 100 * attended;
        var denominator = 100 - target;
        classesNeeded = Math.max(0, Math.ceil((numerator - EPSILON) / denominator));
      }
    }

    // Maximum additional classes that can be missed while staying >= target%
    var canMiss = 0;
    if (status === 'above' || status === 'at') {
      var missNumerator = 100 * attended - target * conducted;
      canMiss = Math.max(0, Math.floor((missNumerator + EPSILON) / target));
    }

    // Shortage relative to current total conducted
    var requiredForCurrent = Math.ceil((target * conducted) / 100 - EPSILON);
    var shortageClasses = Math.max(0, requiredForCurrent - attended);
    var shortagePct = status === 'below' ? roundTo(Math.max(0, target - percentage), 2) : 0;

    return {
      conducted: conducted,
      attended: attended,
      missed: missed,
      target: target,
      percentage: percentage,
      percentageFormatted: percentage.toFixed(2) + '%',
      status: status,
      statusLabel: statusLabel,
      classesNeeded: classesNeeded,
      impossibleTarget: impossibleTarget,
      canMiss: canMiss,
      shortageClasses: shortageClasses,
      shortagePct: shortagePct,
      requiredForCurrent: requiredForCurrent
    };
  }

  /**
   * Semester projection calculation including remaining scheduled classes.
   */
  function calculateSemesterProjection(conducted, attended, remaining, targetPct) {
    var base = calculateAttendance(conducted, attended, targetPct);
    var totalSemester = conducted + remaining;
    var maxPossibleAttended = attended + remaining;
    var maxPossiblePct = totalSemester > 0 ? roundTo((maxPossibleAttended / totalSemester) * 100, 2) : 0;

    var minRequiredTotalAttended = Math.ceil((base.target * totalSemester) / 100 - EPSILON);
    var minNeededFromRemaining = Math.max(0, minRequiredTotalAttended - attended);
    var achievable = minNeededFromRemaining <= remaining;
    var maxCanMissInRemaining = achievable ? Math.max(0, remaining - minNeededFromRemaining) : 0;

    return {
      base: base,
      remaining: remaining,
      totalSemester: totalSemester,
      maxPossibleAttended: maxPossibleAttended,
      maxPossiblePct: maxPossiblePct,
      minRequiredTotalAttended: minRequiredTotalAttended,
      minNeededFromRemaining: minNeededFromRemaining,
      achievable: achievable,
      maxCanMissInRemaining: maxCanMissInRemaining
    };
  }

  /**
   * Multi-subject / course aggregation.
   * @param {Array<{name: string, conducted: number, attended: number}>} subjects
   * @param {number} targetPct
   */
  function calculateMultiSubject(subjects, targetPct) {
    var totalConducted = 0;
    var totalAttended = 0;
    var items = subjects.map(function (sub) {
      totalConducted += sub.conducted;
      totalAttended += sub.attended;
      return {
        name: sub.name,
        result: calculateAttendance(sub.conducted, sub.attended, targetPct)
      };
    });

    return {
      overall: calculateAttendance(totalConducted, totalAttended, targetPct),
      subjects: items
    };
  }

  var api = {
    roundTo: roundTo,
    calculateAttendance: calculateAttendance,
    calculateSemesterProjection: calculateSemesterProjection,
    calculateMultiSubject: calculateMultiSubject
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.AttendanceCalculator = api;
})(typeof window !== 'undefined' ? window : globalThis);

