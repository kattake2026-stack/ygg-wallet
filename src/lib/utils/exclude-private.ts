export function sanitizeVC(vc: Record<string, unknown>) {
  if (vc.data && typeof vc.data === 'object') {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { private_message, ...rest } = vc.data as Record<string, unknown>
    return { ...vc, data: rest }
  }
  return vc
}
