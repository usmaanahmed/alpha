import { useState } from 'react'
import { PageHeader } from '@/components/common/PageHeader'
import { MedicalEmployeeTable } from '@/components/medical/MedicalEmployeeTable'
import { ApplyMedicalDialog } from '@/components/medical/ApplyMedicalDialog'
import { useMedicalEmployees } from '@/hooks/useMedical'
import type { MedicalEmployee } from '@/types/medical.types'

// The "Apply Medical" page of the Medical Facility group: every employee with
// the medical amount left for this year.
export function ApplyMedicalPage() {
  const medicalQuery = useMedicalEmployees()
  const [employeeToApply, setEmployeeToApply] = useState<MedicalEmployee | null>(null)

  const employees = medicalQuery.data ? medicalQuery.data.employees : []
  const year = medicalQuery.data ? medicalQuery.data.year : new Date().getFullYear()

  return (
    <div>
      <PageHeader
        title="Apply Medical"
        description={
          'Every employee can claim up to 1.5 x their gross salary in one year. The amounts below are for ' +
          year +
          '.'
        }
      />

      <MedicalEmployeeTable
        data={employees}
        isLoading={medicalQuery.isLoading}
        isFetching={medicalQuery.isFetching}
        onApply={setEmployeeToApply}
      />

      <ApplyMedicalDialog
        key={employeeToApply ? employeeToApply._id : 'closed'}
        employee={employeeToApply}
        year={year}
        onClose={() => setEmployeeToApply(null)}
      />
    </div>
  )
}
