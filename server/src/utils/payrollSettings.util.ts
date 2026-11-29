// Reads the payroll settings of one organization.
//
// Both the salary module and the payroll module need the allowance
// percentages, so the reading lives here and not inside one of them.
import { PayrollSetting } from "../modules/payroll/payrollSetting.model.js";
import type { PayrollSettingsValues } from "../types/payroll.types.js";

// What an organization gets before its admin changed anything.
export const DEFAULT_PAYROLL_SETTINGS: PayrollSettingsValues = {
  houseRentPercent: 45,
  utilitiesPercent: 10,
  medicalPercent: 10,
  eidBonusPercent: 100,
  lateDaysPerDayOff: 3,
  annualLeaveType: null,
};

// An organization that never opened the settings has no row yet, and then
// the defaults above are used. We do not create the row here, because a
// simple read should never write to the database.
export async function readPayrollSettings(organizationId: string): Promise<PayrollSettingsValues> {
  const saved = await PayrollSetting.findOne({ organization: organizationId });

  if (!saved) {
    return { ...DEFAULT_PAYROLL_SETTINGS };
  }

  let annualLeaveType: string | null = null;

  if (saved.annualLeaveType) {
    annualLeaveType = String(saved.annualLeaveType);
  }

  return {
    houseRentPercent: saved.houseRentPercent,
    utilitiesPercent: saved.utilitiesPercent,
    medicalPercent: saved.medicalPercent,
    eidBonusPercent: saved.eidBonusPercent,
    lateDaysPerDayOff: saved.lateDaysPerDayOff,
    annualLeaveType: annualLeaveType,
  };
}
