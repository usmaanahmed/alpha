import { useState } from 'react'
import { Plus } from 'lucide-react'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { MedicalRequestTable } from '@/components/medical/MedicalRequestTable'
import { ApplyMyMedicalDialog } from '@/components/medical/ApplyMyMedicalDialog'
import { useMyMedical } from '@/hooks/useMedical'
import { formatMoney } from '@/types/salary.types'

// "My Medical": the employee asks for the medical facility and follows every
// request.
export function MyMedicalPage() {
  const medicalQuery = useMyMedical()
  const [isApplyOpen, setIsApplyOpen] = useState(false)

  const data = medicalQuery.data

  let description = 'Ask for the medical facility and follow the answer.'
  let canApply = false

  if (data) {
    if (data.grossSalary === null) {
      description = 'You have no salary yet, so the medical limit cannot be counted.'
    } else {
      canApply = data.remainingAmount > 0
      description =
        'Yearly limit PKR ' +
        formatMoney(data.yearlyLimit) +
        ' - used PKR ' +
        formatMoney(data.usedAmount) +
        ' - left PKR ' +
        formatMoney(data.remainingAmount) +
        ' (' +
        data.year +
        ')'
    }
  }

  return (
    <div>
      <PageHeader
        title="My Medical"
        description={description}
        action={
          <Button disabled={!canApply} onClick={() => setIsApplyOpen(true)}>
            <Plus className="h-4 w-4" />
            Apply for Medical
          </Button>
        }
      />

      <MedicalRequestTable
        data={data ? data.claims : []}
        isLoading={medicalQuery.isLoading}
        isFetching={medicalQuery.isFetching}
        showEmployee={false}
      />

      {data ? (
        <ApplyMyMedicalDialog
          key={isApplyOpen ? 'open' : 'closed'}
          isOpen={isApplyOpen}
          year={data.year}
          remainingAmount={data.remainingAmount}
          onClose={() => setIsApplyOpen(false)}
        />
      ) : null}
    </div>
  )
}
