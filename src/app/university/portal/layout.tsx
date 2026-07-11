import { Noto_Sans_JP } from 'next/font/google'
import { redirect } from 'next/navigation'
import UniversityShell from '@/components/university/UniversityShell'
import { getUniversityContext } from '@/lib/university/get-university-context'

const noto = Noto_Sans_JP({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
  variable: '--font-noto',
})

export default async function UniversityPortalLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const ctx = await getUniversityContext()
  if (!ctx) redirect('/')

  return (
    <div className={noto.variable}>
      <UniversityShell
        user={{
          name: ctx.name,
          department: ctx.department,
          position: ctx.position,
          avatar_color: ctx.avatar_color,
          avatar_initial: ctx.avatar_initial,
        }}
      >
        {children}
      </UniversityShell>
    </div>
  )
}
