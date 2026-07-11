export type VerificationSteps = {
  eseal: boolean
  issuer: boolean
  tamper: boolean
  badge: boolean | null
}

type VcForVerify = {
  id: string
  vc_type: string
  proof_type: string | null
  e_sealed: boolean
  issuer_name: string | null
  proof_hash: string | null
}

export function verifyVcSteps(vcs: VcForVerify[]): VerificationSteps {
  if (vcs.length === 0) {
    return { eseal: true, issuer: true, tamper: true, badge: null }
  }

  const jpkiVcs = vcs.filter((v) => v.proof_type === 'JPKI')
  const badgeVcs = vcs.filter((v) => v.vc_type === 'badge')

  const eseal =
    jpkiVcs.length === 0 || jpkiVcs.every((v) => v.e_sealed === true)
  const issuer = vcs.every((v) => Boolean(v.issuer_name?.trim()))
  const tamper = vcs.every(
    (v) =>
      typeof v.proof_hash === 'string' && v.proof_hash.trim().startsWith('sig:')
  )
  const badge =
    badgeVcs.length === 0
      ? null
      : badgeVcs.every((v) => v.proof_type === 'OpenBadgesV3')

  return { eseal, issuer, tamper, badge }
}

export function allStepsPassed(steps: VerificationSteps): boolean {
  return (
    steps.eseal &&
    steps.issuer &&
    steps.tamper &&
    (steps.badge === null || steps.badge)
  )
}

export function pickPrimaryVcId(vcs: VcForVerify[]): string | null {
  const jpki = vcs.find((v) => v.proof_type === 'JPKI')
  return jpki?.id ?? vcs[0]?.id ?? null
}
