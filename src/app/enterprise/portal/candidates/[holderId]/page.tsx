import EnterpriseCandidateDetailClient from '@/components/enterprise/EnterpriseCandidateDetailClient'

export default function EnterpriseCandidateDetailPage({
  params,
}: {
  params: { holderId: string }
}) {
  return <EnterpriseCandidateDetailClient holderId={params.holderId} />
}
