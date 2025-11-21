import { differenceInCalendarDays, parseISO } from 'date-fns';

type ValidationResult = {
  valid: boolean;
  errors: string[];
  warnings?: string[];
};

/**
 * Quota validation service
 * - Validates common IRCTC quota rules before a booking is created
 * - Returns a ValidationResult with errors if the booking should be rejected
 */
export class QuotaService {
  static validateBookingQuota(bookingData: any, passengerDetails: any[]): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      const quotaCode = (bookingData.quotaCode || 'GN').toString().toUpperCase();
      const journeyDateStr = bookingData.journeyDate || bookingData.date || null;
      const now = new Date();

      // Helper to parse journey date to Date
      let journeyDate: Date | null = null;
      if (journeyDateStr) {
        journeyDate = typeof journeyDateStr === 'string' ? parseISO(journeyDateStr) : new Date(journeyDateStr);
      }

      // GN: General - no special validation
      if (quotaCode === 'GN') {
        return { valid: true, errors: [] };
      }

      // TQ / Tatkal: booking opens 1 day prior at specific times per class
      if (quotaCode === 'TQ' || quotaCode === 'TATKAL') {
        if (!journeyDate) {
          errors.push('Journey date is required for Tatkal bookings');
        } else {
          const days = differenceInCalendarDays(journeyDate, now);
          if (days > 1) {
            errors.push('Tatkal bookings can only be made 1 day before the journey');
          }
          // Note: class/time-of-day checks are frontend-level and depend on user's timezone.
        }
        // Tatkal allowed for anyone but limited seats and extra charges - no further eligibility checks here
      }

      // Premium Tatkal (PT) - similar constraints, dynamic pricing handled elsewhere
      if (quotaCode === 'PT' || quotaCode === 'PREMIUM_TATKAL') {
        if (!journeyDate) errors.push('Journey date required for Premium Tatkal');
      }

      // Ladies Quota (LD)
      if (quotaCode === 'LD' || quotaCode === 'LADIES') {
        // Validate at least one passenger is female or female with child
        const hasEligible = passengerDetails.some((p: any) => {
          const gender = (p.gender || '').toString().toLowerCase();
          const age = parseInt(p.age || '0', 10) || 0;
          if (gender === 'female') return true;
          // women with child below 12: check if passenger is female and traveling with child
          return false;
        });
        if (!hasEligible) {
          errors.push('Ladies quota requires at least one female passenger (or eligible female with a child)');
        }
      }

      // Senior Citizen / Lower Berth Quota (SS / LBQ)
      if (quotaCode === 'SS' || quotaCode === 'LBQ' || quotaCode === 'SR') {
        const invalid = passengerDetails.filter((p: any) => {
          const age = parseInt(p.age || '0', 10) || 0;
          const gender = (p.gender || '').toString().toLowerCase();
          if (gender === 'male') return age < 60;
          if (gender === 'female') return age < 58;
          return true;
        });
        if (invalid.length > 0) {
          errors.push('Senior citizen quota requires passengers to meet age criteria (men >=60, women >=58)');
        }
      }

      // PWD / HPQ
      if (quotaCode === 'PWD' || quotaCode === 'HPQ' || quotaCode === 'DIVYANG') {
        const hasDoc = passengerDetails.some((p: any) => p.disabilityCertificateProvided === true || !!p.disabilityCertificateNumber);
        if (!hasDoc) {
          errors.push('PWD quota requires a valid disability certificate or proof for at least one passenger');
        }
      }

      // Defence / DF
      if (quotaCode === 'DF' || quotaCode === 'DEFENCE') {
        const hasAuth = passengerDetails.some((p: any) => p.defenceAuthorization === true || !!p.defenceIdNumber);
        if (!hasAuth) {
          errors.push('Defence quota requires authorization letter or defence ID details');
        }
      }

      // Foreign Tourist Quota (FTQ)
      if (quotaCode === 'FTQ' || quotaCode === 'FOREIGN_TOURIST') {
        const hasPassport = passengerDetails.some((p: any) => !!p.passportNumber && !!p.nationality && p.nationality !== 'IN');
        if (!hasPassport) {
          errors.push('Foreign Tourist quota requires passport and nationality details for at least one passenger');
        }
      }

      // Duty Pass / DP
      if (quotaCode === 'DP' || quotaCode === 'DUTY_PASS') {
        const hasPass = passengerDetails.some((p: any) => p.isRailwayEmployee === true || !!p.employeePassNumber);
        if (!hasPass) {
          errors.push('Duty Pass quota requires employee pass or railway employee flag');
        }
      }

      // Generic validation: ensure passenger count matches totalPassengers
      if (bookingData.totalPassengers) {
        const expected = parseInt(bookingData.totalPassengers as any, 10) || 0;
        if (expected !== passengerDetails.length) {
          warnings.push('`totalPassengers` does not match number of passenger details provided');
        }
      }

      return { valid: errors.length === 0, errors, warnings };
    } catch (err: any) {
      return { valid: false, errors: ['Quota validation failed: ' + (err?.message || 'unknown error')] };
    }
  }
}

export default QuotaService;
