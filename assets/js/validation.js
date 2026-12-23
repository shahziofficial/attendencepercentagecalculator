/**
 * Input Validation Module for Attendance Calculators
 * Validates numeric inputs, prevents negative values, prevents attended > conducted,
 * and handles decimal attendance thresholds safely.
 */
(function (root) {
  'use strict';

  function parseNumber(value) {
    if (value === '' || value === null || value === undefined) {
      return null;
    }
    var num = Number(value);
    if (!Number.isFinite(num)) {
      return NaN;
    }
    return num;
  }

  function validateAttendanceInputs(conductedRaw, attendedRaw, targetRaw) {
    var conducted = parseNumber(conductedRaw);
    var attended = parseNumber(attendedRaw);
    var target = targetRaw === undefined ? 75 : parseNumber(targetRaw);

    if (conducted === null || attended === null) {
      return {
        valid: false,
        empty: true,
        error: ''
      };
    }

    if (Number.isNaN(conducted) || Number.isNaN(attended) || Number.isNaN(target)) {
      return {
        valid: false,
        empty: false,
        error: 'Please enter valid numbers only.'
      };
    }

    if (!Number.isInteger(conducted) || !Number.isInteger(attended)) {
      return {
        valid: false,
        empty: false,
        error: 'Total classes conducted and classes attended must be whole numbers.'
      };
    }

    if (conducted < 0 || attended < 0) {
      return {
        valid: false,
        empty: false,
        error: 'Class counts cannot be negative.'
      };
    }

    if (attended > conducted) {
      return {
        valid: false,
        empty: false,
        error: 'Classes attended cannot exceed total classes conducted.'
      };
    }

    if (target === null || target <= 0 || target > 100) {
      return {
        valid: false,
        empty: false,
        error: 'Target attendance percentage must be greater than 0 and at most 100.'
      };
    }

    return {
      valid: true,
      empty: false,
      error: '',
      values: {
        conducted: conducted,
        attended: attended,
        target: target
      }
    };
  }

  function validateSemesterRemaining(conductedRaw, attendedRaw, remainingRaw, targetRaw) {
    var base = validateAttendanceInputs(conductedRaw, attendedRaw, targetRaw);
    if (!base.valid) return base;

    var remaining = parseNumber(remainingRaw);
    if (remaining === null) {
      remaining = 0;
    }

    if (Number.isNaN(remaining) || !Number.isInteger(remaining) || remaining < 0) {
      return {
        valid: false,
        empty: false,
        error: 'Remaining scheduled classes must be a non-negative whole number.'
      };
    }

    base.values.remaining = remaining;
    return base;
  }

  var api = {
    parseNumber: parseNumber,
    validateAttendanceInputs: validateAttendanceInputs,
    validateSemesterRemaining: validateSemesterRemaining
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.AttendanceValidator = api;
})(typeof window !== 'undefined' ? window : globalThis);

