import type { RequestStatus } from '@/types/request.types'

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
  documents: MedicalDocument[]
  status: RequestStatus
  decisionNote: string
  decidedAt: string | null
  decidedByName: string
  createdAt: string
}

// What the employee sees on My Medical: the limit and every claim sent.
export interface MyMedicalResponse {
  year: number
  grossSalary: number | null
  yearlyLimit: number
  usedAmount: number
  remainingAmount: number
  claims: MedicalClaim[]
}

// One bill or report attached to a claim.
export interface MedicalDocument {
  _id: string
  fileName: string
  originalName: string
  mimeType: string
  size: number
}

// The same rules as the server, so the person is told before the upload.
export const MAX_MEDICAL_FILES = 5
export const MAX_MEDICAL_FILE_SIZE = 10 * 1024 * 1024
export const MEDICAL_FILE_ACCEPT = '.jpg,.jpeg,.png,.pdf,.doc,.docx,.xls,.xlsx,.csv'

const MEDICAL_FILE_EXTENSIONS = MEDICAL_FILE_ACCEPT.split(',')

// Answers with an error message, or '' when all the files are fine.
export function checkMedicalFiles(files: File[]): string {
  if (files.length > MAX_MEDICAL_FILES) {
    return 'You can attach at most ' + MAX_MEDICAL_FILES + ' files'
  }

  for (const file of files) {
    const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase()

    if (!MEDICAL_FILE_EXTENSIONS.includes(extension)) {
      return '"' + file.name + '" is not allowed. Use JPG, PNG, PDF, Word or Excel / CSV'
    }

    if (file.size > MAX_MEDICAL_FILE_SIZE) {
      return '"' + file.name + '" is bigger than 10 MB'
    }
  }

  return ''
}

// The address of a saved document, for opening it in the browser.
export function getMedicalDocumentUrl(fileName: string): string {
  const apiUrl = import.meta.env.VITE_API_URL || '/api'
  const serverUrl = apiUrl.replace(/\/api\/?$/, '')

  return serverUrl + '/uploads/medical/' + fileName
}
