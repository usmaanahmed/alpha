// One employee row of the "Apply Medical" page, as the server sends it.
// grossSalary is null when the employee has no salary structure yet.
export interface MedicalEmployee {
  _id: string
  name: string
  email: string
  designation: string
  photo: string
  roleName: string
  grossSalary: number | null
  // The most the employee can claim in one year (gross salary x 1.5).
  yearlyLimit: number
  // What was already claimed this year.
  usedAmount: number
  remainingAmount: number
}

export interface MedicalEmployeesResponse {
  // The year the used and remaining amounts are counted for.
  year: number
  employees: MedicalEmployee[]
}

// One claim on the "Medical Claims" page.
export interface MedicalClaim {
  _id: string
  employee: {
    _id: string
    name: string
    designation: string
    photo: string
  } | null
  amount: number
  claimDate: string
  year: number
  note: string
}
