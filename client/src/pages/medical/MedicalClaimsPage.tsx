import { PageHeader } from '@/components/common/PageHeader'
import { MedicalClaimTable } from '@/components/medical/MedicalClaimTable'
import { useMedicalClaims } from '@/hooks/useMedical'

// All the medical claims, newest first.
export function MedicalClaimsPage() {
  const claimsQuery = useMedicalClaims()

  return (
    <div>
      <PageHeader
        title="Medical Claims"
        description="Every medical facility that was applied for the employees."
      />

      <MedicalClaimTable
        data={claimsQuery.data || []}
        isLoading={claimsQuery.isLoading}
        isFetching={claimsQuery.isFetching}
      />
    </div>
  )
}
