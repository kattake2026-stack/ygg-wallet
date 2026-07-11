'use client'

import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import CountUp from '@/components/student/delight/CountUp'
import RadarChart from '@/components/student/RadarChart'
import type {
  ActivityFact,
  CreditProgress,
  PortfolioData,
  PortfolioEndorsement,
  PortfolioItem,
  PortfolioStudyRecord,
  PortfolioTerm,
  PortfolioTermCourse,
} from '@/lib/portfolio/queries'

const TABS = [
  { id: 'study', label: '学習' },
  { id: 'research', label: '研究' },
  { id: 'activity', label: '活動・実績' },
  { id: 'eval', label: '評価' },
] as const

type TabId = (typeof TABS)[number]['id']

const CURRICULUM_RADAR = [72, 65, 80, 68, 85]
const STRETCH_RADAR = [82, 75, 88, 85, 85]

const RUBRIC_ROWS = [
  {
    axis: '専門知識の深化',
    cells: ['lv4', 'lv4', 'lv3', 'stretch'] as const,
  },
  {
    axis: '研究遂行能力',
    cells: ['lv4', 'lv4', 'lv3', 'stretch'] as const,
  },
  {
    axis: '論理的思考・発信力',
    cells: ['lv4', 'lv4', 'stretch', 'lv0'] as const,
  },
  {
    axis: '社会との接続',
    cells: ['lv4', 'lv3', 'stretch', 'lv0'] as const,
  },
  {
    axis: '倫理観・自律性',
    cells: ['lv4', 'lv4', 'lv3', 'lv0'] as const,
  },
]

const CATEGORY_LABEL: Record<string, { label: string; className: string }> = {
  required: { label: '必修', className: 'bg-[#E6F1FB] text-[#0C447C]' },
  elective_required: { label: '選択必修', className: 'bg-[#FAEEDA] text-[#633806]' },
  elective: { label: '選択', className: 'bg-[#FAEEDA] text-[#633806]' },
  free: { label: '自由', className: 'bg-[#f4f6f9] text-[#566270]' },
  language: { label: '語学', className: 'bg-[#f4f6f9] text-[#566270]' },
  general: { label: '教養', className: 'bg-[#f4f6f9] text-[#566270]' },
}

const PHD_KEYS = [
  { key: 'research_independence' as const, label: '研究\n独立性' },
  { key: 'academic_contribution' as const, label: '学術\n貢献' },
  { key: 'social_implementation' as const, label: '社会\n実装力' },
  { key: 'international' as const, label: '国際性' },
]

function rubricCellClass(kind: string) {
  switch (kind) {
    case 'lv4':
      return 'bg-[#1d4e87] text-white'
    case 'lv3':
      return 'bg-[#2a7a9b] text-white'
    case 'lv2':
      return 'bg-[#B5D4F4] text-[#042C53]'
    case 'lv1':
      return 'bg-[#E6F1FB] text-[#0C447C]'
    case 'stretch':
      return 'bg-[#E6F1FB] text-[#0C447C] outline outline-2 outline-[#5DCAA5] outline-offset-1'
    default:
      return 'bg-[#f4f6f9] text-[#93a0ad]'
  }
}

function rubricCellLabel(kind: string) {
  if (kind === 'stretch') return '+活動'
  if (kind === 'lv0') return '—'
  return '達成'
}

function PfIcon({ icon }: { icon: PortfolioItem['icon'] }) {
  const map = {
    file: 'ti-file-text',
    building: 'ti-building',
    globe: 'ti-world',
  }
  const bg = icon === 'file' ? '#E6F1FB' : icon === 'building' ? '#e8f4ec' : '#EEEDFE'
  const color = icon === 'file' ? '#185FA5' : icon === 'building' ? '#2a9d6f' : '#534AB7'
  return (
    <div
      className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[10px]"
      style={{ backgroundColor: bg, color }}
    >
      <i className={`ti ${map[icon]} text-[17px]`} aria-hidden="true" />
    </div>
  )
}

function PortfolioItemCard({ item }: { item: PortfolioItem }) {
  return (
    <div className="mb-1.5 flex gap-2.5 rounded-[10px] border border-black/5 bg-white px-3 py-2.5">
      <PfIcon icon={item.icon} />
      <div className="min-w-0 flex-1">
        <div className="text-xs font-medium text-[#15202e]">{item.title}</div>
        <div className="mt-0.5 text-[11px] text-[#566270]">{item.meta}</div>
        <div className="mt-1 flex flex-wrap gap-1">
          {item.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-black/5 bg-[#f4f6f9] px-1.5 py-px text-[10px] text-[#566270]"
            >
              {tag}
            </span>
          ))}
          {item.status_badge && (
            <span className="rounded-full bg-[#FAEEDA] px-2 py-px text-[10px] font-semibold text-[#633806]">
              {item.status_badge}
            </span>
          )}
          {item.has_vc && item.status_badge !== '申告' && (
            <span className="inline-flex items-center gap-0.5 rounded-full border border-[#2a9d6f]/20 bg-[#e8f4ec] px-1.5 py-px text-[10px] text-[#085041]">
              <i className="ti ti-check text-[10px]" aria-hidden="true" />
              VC済
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

function factIcon(icon: ActivityFact['icon']) {
  const map = {
    users: 'ti-users',
    chart: 'ti-chart-bar',
    mic: 'ti-microphone',
    code: 'ti-code',
    trend: 'ti-trending-up',
    file: 'ti-file-text',
    map: 'ti-map',
  }
  return map[icon]
}

function SkillTagPill({ tag }: { tag: { label: string; category: string } }) {
  const styles =
    tag.category === 'SK'
      ? 'border border-[#2a9d6f]/30 bg-[#e8f4ec] text-[#085041]'
      : tag.category === 'PH'
        ? 'border border-[#AFA9EC] bg-[#EEEDFE] text-[#3C3489]'
        : 'border border-[#B5D4F4] bg-[#E6F1FB] text-[#0C447C]'
  return (
    <span className={`rounded-full px-2 py-0.5 text-[10px] ${styles}`}>{tag.label}</span>
  )
}

function EndorseCard({ item }: { item: PortfolioEndorsement }) {
  const [open, setOpen] = useState(item.activity_type === 'internship')

  const iconBg =
    item.icon_type === 'globe'
      ? { bg: '#EEEDFE', color: '#534AB7', icon: 'ti-world' }
      : item.icon_type === 'building'
        ? { bg: '#e8f4ec', color: '#2a9d6f', icon: 'ti-building' }
        : { bg: '#FAEEDA', color: '#BA7517', icon: 'ti-star' }

  return (
    <div className="mb-2.5 overflow-hidden rounded-2xl border border-black/5 bg-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-start gap-2.5 px-4 py-3 text-left hover:bg-[#f4f6f9]/60"
      >
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
          style={{ backgroundColor: iconBg.bg, color: iconBg.color }}
        >
          <i className={`ti ${iconBg.icon} text-lg`} aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-medium text-[#15202e]">{item.title}</div>
          <div className="mt-0.5 text-[11px] text-[#566270]">
            {item.meta} — {item.activity_period}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {item.skill_tags.map((tag) => (
              <SkillTagPill key={tag.id} tag={tag} />
            ))}
            {item.free_tags.map((tag) => (
              <span
                key={tag.label}
                className="rounded-full border border-[#B5D4F4] bg-[#E6F1FB] px-2 py-0.5 text-[10px] text-[#0C447C]"
              >
                {tag.label}
              </span>
            ))}
          </div>
        </div>
        <span className="text-xs text-[#93a0ad]">{open ? '▼' : '▶'}</span>
      </button>

      {open && (
        <div className="border-t border-black/5 px-4 py-3">
          {item.activity_facts.length > 0 && (
            <div className="mb-3">
              <div className="mb-2 text-[10px] font-medium uppercase tracking-wide text-[#93a0ad]">
                活動ファクト
              </div>
              <div className="space-y-2">
                {item.activity_facts.map((fact) => (
                  <div key={fact.text} className="flex gap-2">
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
                      style={{ backgroundColor: fact.bg, color: fact.color }}
                    >
                      <i className={`ti ${factIcon(fact.icon)} text-base`} aria-hidden="true" />
                    </div>
                    <div className="text-[11px] leading-relaxed text-[#15202e]">{fact.text}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {item.public_feedbacks.map((fb) => (
            <div key={fb.label} className="mb-3">
              <div className="mb-1.5 flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-[#93a0ad]">
                <i className="ti ti-eye text-xs" aria-hidden="true" />
                観測者フィードバック（公開）
                {item.public_feedbacks.length > 1 && (
                  <span className="normal-case text-[#566270]">— {fb.label}</span>
                )}
              </div>
              <div className="rounded-r-[10px] border-l-[3px] border-[#5DCAA5] bg-[#f4f6f9] px-3 py-2.5 text-[11px] leading-relaxed text-[#15202e] whitespace-pre-line">
                {fb.text}
              </div>
            </div>
          ))}

          {item.private_message && (
            <div className="mb-3">
              <div className="mb-1.5 flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-[#93a0ad]">
                <i className="ti ti-lock text-xs" aria-hidden="true" />
                応援メッセージ（あなただけへ）
              </div>
              <div className="rounded-r-[10px] border-l-[3px] border-[#AFA9EC] bg-[#EEEDFE] px-3 py-2.5">
                <div className="mb-1 text-[10px] font-medium text-[#3C3489]">
                  あなただけへのメッセージ
                </div>
                <div className="text-[11px] leading-relaxed text-[#3C3489]">
                  {item.private_message}
                </div>
                {item.private_hint && (
                  <div className="mt-2 flex gap-1.5 text-[10px] leading-relaxed text-[#633806]">
                    <i className="ti ti-bulb shrink-0 text-sm" aria-hidden="true" />
                    {item.private_hint}
                  </div>
                )}
                <div className="mt-2 flex gap-1 text-[10px] text-[#2a7a9b]">
                  <i className="ti ti-shield text-xs" aria-hidden="true" />
                  このメッセージは共有リンクや企業への開示には含まれません
                </div>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-black/5 pt-3">
            {item.has_vc && item.vc_status === 'valid' && (
              <span className="rounded-full border border-[#2a9d6f]/20 bg-[#e8f4ec] px-2 py-0.5 text-[10px] text-[#085041]">
                ✓ VC化済み
              </span>
            )}
            {item.vc_status === 'pending' && (
              <span className="rounded-full bg-[#FAEEDA] px-2 py-0.5 text-[10px] font-semibold text-[#633806]">
                VC発行待ち
              </span>
            )}
            {item.has_microcredential && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#AFA9EC] bg-[#EEEDFE] px-2 py-0.5 text-[10px] text-[#3C3489]">
                <i className="ti ti-award text-xs" aria-hidden="true" />
                マイクロクレデンシャル取得
              </span>
            )}
            <button
              type="button"
              className="rounded-full border border-black/10 px-2 py-0.5 text-[10px] text-[#566270] hover:bg-[#f4f6f9]"
            >
              共有
            </button>
            {item.private_message && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#AFA9EC] bg-[#EEEDFE] px-2 py-0.5 text-[10px] text-[#3C3489]">
                <i className="ti ti-lock text-xs" aria-hidden="true" />
                応援メッセージあり
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function CourseTable({ courses }: { courses: PortfolioTermCourse[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full table-fixed border-collapse">
        <thead>
          <tr className="border-b border-black/5 text-left text-[10px] uppercase tracking-wide text-[#93a0ad]">
            <th className="w-[42%] px-2 py-1.5 font-medium">科目名</th>
            <th className="w-[16%] px-2 py-1.5 font-medium">区分</th>
            <th className="w-[14%] px-2 py-1.5 font-medium">単位</th>
            <th className="w-[14%] px-2 py-1.5 font-medium">成績</th>
            <th className="w-[14%] px-2 py-1.5 font-medium">VC</th>
          </tr>
        </thead>
        <tbody>
          {courses.map((course) => {
            const cat = CATEGORY_LABEL[course.category] ?? {
              label: course.category,
              className: 'bg-[#f4f6f9] text-[#566270]',
            }
            return (
              <tr key={course.course_name} className="border-b border-black/5">
                <td className="px-2 py-1.5 text-[11px] text-[#15202e]">{course.course_name}</td>
                <td className="px-2 py-1.5">
                  <span
                    className={`rounded-full px-1.5 py-px text-[10px] font-semibold ${cat.className}`}
                  >
                    {cat.label}
                  </span>
                </td>
                <td className="px-2 py-1.5 text-[11px]">{course.credits}</td>
                <td
                  className={`px-2 py-1.5 text-[11px] font-medium ${
                    course.grade === 'S'
                      ? 'text-[#085041]'
                      : course.grade === 'A'
                        ? 'text-[#185FA5]'
                        : course.grade === '認定' || course.grade === '履行中'
                          ? 'text-[#566270]'
                          : 'text-[#BA7517]'
                  }`}
                >
                  {course.grade}
                </td>
                <td className="px-2 py-1.5 text-[11px] text-[#566270]">
                  {course.has_vc ? (
                    <span className="rounded bg-[#e8f4ec] px-1 text-[9px] text-[#085041]">済</span>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function TermBlock({
  term,
  expanded,
  onToggle,
}: {
  term: PortfolioTerm
  expanded: boolean
  onToggle: () => void
}) {
  const gpaDisplay = term.gpa_label ?? (term.gpa != null ? `GPA ${term.gpa}` : null)

  return (
    <div className="mb-1">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between border-b border-black/5 py-2 text-left hover:bg-[#f4f6f9]/50"
      >
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#15202e]">
          <CollapseIcon open={expanded} />
          {term.label}
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[#566270]">
          <span>
            {term.course_count}科目 / {term.credits_earned}単位
          </span>
          {gpaDisplay && (
            <span className="font-medium text-[#2a9d6f]">{gpaDisplay}</span>
          )}
        </div>
      </button>
      {expanded && term.courses.length > 0 && <CourseTable courses={term.courses} />}
    </div>
  )
}

function programSectionLabel(record: PortfolioStudyRecord) {
  if (record.program_key === 'doctor') return '博士課程'
  if (record.program_key === 'master') return '修士課程'
  return '学士課程'
}

function CollapseIcon({ open }: { open: boolean }) {
  return (
    <span className="inline-block w-4 shrink-0 text-center text-xs text-[#566270]">
      {open ? '▽' : '▷'}
    </span>
  )
}

function UnreadBadge({ count }: { count: number }) {
  if (count <= 0) return null
  return (
    <span className="ml-1.5 rounded-full bg-gradient-to-r from-[#ff7a9c] to-[#e63950] px-1.5 py-px text-[9px] font-bold text-white">
      {count}
    </span>
  )
}

function ReqGrid({ items }: { items: CreditProgress[] }) {
  return (
    <div className="mb-2 grid grid-cols-3 gap-2">
      {items.map((item) => {
        const isThesis = item.label.includes('論文')
        const done = !isThesis && item.needed > 0 && item.earned >= item.needed
        const pct =
          !isThesis && item.needed > 0
            ? Math.min(100, (item.earned / item.needed) * 100)
            : isThesis
              ? 20
              : 0
        return (
          <div
            key={item.label}
            className={`rounded-[10px] border px-3 py-2.5 ${
              done ? 'border-[#9FE1CB] bg-[#e8f4ec]' : 'border-black/5 bg-white'
            }`}
          >
            <div className={`text-[10px] ${done ? 'text-[#0F6E56]' : 'text-[#93a0ad]'}`}>
              {item.label}
            </div>
            <div className="mt-1 flex items-baseline gap-1">
              <span className={`text-lg font-medium ${done ? 'text-[#085041]' : 'text-[#15202e]'}`}>
                {isThesis ? '執筆中' : item.earned}
              </span>
              {!isThesis && item.needed > 0 && (
                <span className="text-[11px] text-[#566270]">/ {item.needed} 単位</span>
              )}
            </div>
            {(item.needed > 0 || isThesis) && (
              <div className="mt-1.5 h-1 overflow-hidden rounded bg-black/5">
                <div
                  className="h-full rounded bg-[#2a9d6f]"
                  style={{ width: `${pct}%` }}
                />
              </div>
            )}
            {item.note && (
              <div className={`mt-1 text-[10px] ${done ? 'text-[#085041]' : 'text-[#566270]'}`}>
                {item.note}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

function DegreeBadge({
  title,
  subtitle,
  icon = 'check',
  current,
}: {
  title: string
  subtitle: string
  icon?: 'check' | 'school'
  current?: boolean
}) {
  return (
    <div className="mb-2 flex items-center gap-2 rounded-[10px] border border-[#9FE1CB] bg-[#e8f4ec] px-3.5 py-2.5">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#2a9d6f] text-white">
        <i
          className={`ti ${icon === 'school' ? 'ti-school' : 'ti-check'} text-sm`}
          aria-hidden="true"
        />
      </div>
      <div>
        <div className={`text-xs font-medium ${current ? 'text-[#085041]' : 'text-[#085041]'}`}>
          {title}
        </div>
        <div className="text-[10px] text-[#0F6E56]">{subtitle}</div>
      </div>
    </div>
  )
}

function StudySyncBanner({ orgName }: { orgName: string }) {
  return (
    <div className="mb-3.5 flex items-center gap-2.5 rounded-[10px] border border-[#9FE1CB] bg-[#e8f4ec] px-3.5 py-2.5">
      <i className="ti ti-building text-xl text-[#1d4e87]" aria-hidden="true" />
      <div className="flex-1">
        <div className="text-xs font-medium text-[#085041]">
          {orgName} 学修記録連携 — 同期済み
        </div>
        <div className="text-[10px] text-[#0F6E56]">
          学務システムより取得 / 最終同期：2026年6月25日
        </div>
      </div>
      <button
        type="button"
        disabled
        className="cursor-not-allowed rounded-[10px] border border-[#2a9d6f]/30 bg-[#2a9d6f] px-3 py-1.5 text-[11px] text-white opacity-60"
      >
        同期設定
      </button>
    </div>
  )
}

function FoldSection({
  title,
  subtitle,
  icon,
  defaultOpen = false,
  children,
}: {
  title: string
  subtitle: string
  icon: string
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div className="mb-2.5 overflow-hidden rounded-2xl border border-black/5 bg-white">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-2 px-4 py-3 text-left transition-colors hover:bg-[#f4f6f9]/70"
      >
        <i className={`ti ${icon} text-[#2a9d6f]`} aria-hidden="true" />
        <div className="flex-1 min-w-0">
          <div className="text-[13px] font-medium text-[#15202e]">{title}</div>
          <div className="text-[10px] text-[#566270]">{subtitle}</div>
        </div>
        <CollapseIcon open={open} />
      </button>
      {open && <div className="border-t border-black/5 px-4 pb-4">{children}</div>}
    </div>
  )
}

function RubricPanel({
  stretchOn,
  onToggleStretch,
}: {
  stretchOn: boolean
  onToggleStretch: () => void
}) {
  return (
    <FoldSection
      title="ディプロマポリシー／ルーブリック"
      subtitle="A大学 博士後期課程 — 学修記録連動"
      icon="ti-ruler"
      defaultOpen
    >
      <div className="my-3 flex items-center gap-2 rounded-[10px] bg-[#f4f6f9] px-3 py-2">
        <i className="ti ti-trending-up text-[#2a9d6f]" aria-hidden="true" />
        <span className="flex-1 text-[11px] text-[#566270]">
          インターン・PBL活動によるストレッチ値を表示
        </span>
        <button
          type="button"
          onClick={onToggleStretch}
          className={`relative h-5 w-9 rounded-full transition-colors ${
            stretchOn ? 'bg-[#2a9d6f]' : 'bg-black/15'
          }`}
          aria-pressed={stretchOn}
        >
          <span
            className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${
              stretchOn ? 'left-[18px]' : 'left-0.5'
            }`}
          />
        </button>
      </div>

      <div className="mb-3 flex flex-wrap gap-3 text-[10px] text-[#566270]">
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#185FA5]" />
          カリキュラム（学修記録）
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#2a9d6f]" />
          ストレッチ（活動・体験）
        </span>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(220px,280px)_1fr]">
        <div className="flex justify-start">
          <RadarChart
            curriculum={CURRICULUM_RADAR}
            stretch={STRETCH_RADAR}
            showStretch={stretchOn}
          />
        </div>

        <div>
          <div className="mb-2 text-[11px] font-medium text-[#566270]">ルーブリック達成状況</div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[320px] border-collapse text-[11px]">
              <thead>
                <tr className="border-b border-black/5 text-left text-[10px] uppercase tracking-wide text-[#93a0ad]">
                  <th className="py-1.5 pr-2 font-medium">DP軸</th>
                  <th className="px-1 py-1.5 font-medium">初級</th>
                  <th className="px-1 py-1.5 font-medium">基礎</th>
                  <th className="px-1 py-1.5 font-medium">発展</th>
                  <th className="px-1 py-1.5 font-medium">卓越</th>
                </tr>
              </thead>
              <tbody>
                {RUBRIC_ROWS.map((row) => (
                  <tr key={row.axis} className="border-b border-black/5">
                    <td className="py-1.5 pr-2 text-[#15202e]">{row.axis}</td>
                    {row.cells.map((cell, i) => (
                      <td key={i} className="px-1 py-1.5">
                        <span
                          className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-medium ${rubricCellClass(cell)} ${
                            cell === 'stretch' && !stretchOn ? 'opacity-30' : ''
                          }`}
                        >
                          {rubricCellLabel(cell)}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-2 text-[10px] leading-relaxed text-[#93a0ad]">
            ✓ 通常セル：学修記録・カリキュラム連動値　
            <span className="rounded outline outline-[1.5px] outline-[#5DCAA5] outline-offset-1 px-1">
              +活動
            </span>
            ：インターン・PBLによるストレッチ値
          </div>
        </div>
      </div>
    </FoldSection>
  )
}

function PhdScorePanel({ data }: { data: PortfolioData }) {
  if (!data.phd_score) return null

  return (
    <FoldSection
      title="PhDスコア"
      subtitle="博士課程特有の4指標 — ポートフォリオ実績から算出"
      icon="ti-school"
    >
      <div className="grid grid-cols-4 gap-2.5 py-3.5">
        {PHD_KEYS.map(({ key, label }) => {
          const val = data.phd_score![key]
          return (
            <div key={key} className="flex flex-col items-center gap-1.5">
              <CountUp value={val} className="text-[13px] font-medium text-[#15202e]" />
              <div className="flex h-[120px] w-9 items-end overflow-hidden rounded-[18px] bg-[#f4f6f9]">
                <div
                  className="w-full rounded-[18px] bg-gradient-to-t from-[#e63950] to-[#ff7a9c] transition-all duration-700"
                  style={{ height: `${val}%` }}
                />
              </div>
              <div className="whitespace-pre-line text-center text-[10px] leading-snug text-[#566270]">
                {label}
              </div>
            </div>
          )
        })}
      </div>
      <div className="rounded-[10px] bg-[#f4f6f9] px-3 py-2.5">
        <div className="mb-1.5 text-[10px] uppercase tracking-wide text-[#93a0ad]">
          スコアの根拠
        </div>
        {data.phd_basis.map((item) => (
          <div
            key={item.text}
            className="flex items-center gap-1.5 border-b border-black/5 py-1 text-[11px] text-[#566270] last:border-0"
          >
            <i
              className={`ti ${
                item.icon === 'file'
                  ? 'ti-file-text'
                  : item.icon === 'building'
                    ? 'ti-building'
                    : 'ti-world'
              } text-[#2a9d6f]`}
              aria-hidden="true"
            />
            {item.text}
          </div>
        ))}
      </div>
      <div className="mt-2 text-[10px] text-[#93a0ad]">{data.phd_score.note}</div>
    </FoldSection>
  )
}

function EnrollmentBlock({
  record,
  expanded,
  onToggle,
  expandedTermIds,
  onToggleTerm,
  showVerifiedBadge = false,
}: {
  record: PortfolioStudyRecord & {
    verified?: boolean
    self_claimed?: boolean
    vc_application_pending?: boolean
  }
  expanded: boolean
  onToggle: () => void
  expandedTermIds: Set<string>
  onToggleTerm: (termId: string) => void
  showVerifiedBadge?: boolean
}) {
  const yearRange =
    record.program_key === 'bachelor' && record.completed_year
      ? `2019〜${record.completed_year}年度`
      : record.completed_year
        ? `${record.completed_year}年度修了`
        : null

  const collapsedSummary =
    record.program_key === 'bachelor'
      ? `${record.org_name} ${record.faculty ?? ''} ${record.department ?? ''} — 卒業要件取得済み`
      : (record.degree_badge_title ?? record.program)

  return (
    <div className="mb-3 overflow-hidden rounded-[10px] border border-black/5 bg-white">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full items-start gap-2 px-3.5 py-3 text-left transition-colors hover:bg-[#f4f6f9]/70"
      >
        <CollapseIcon open={expanded} />
        <div className="min-w-0 flex-1">
          <div className="text-xs font-medium text-[#15202e]">{programSectionLabel(record)}</div>
          {!expanded && (
            <div className="mt-0.5 text-[10px] leading-snug text-[#566270]">
              {collapsedSummary}
              {yearRange ? ` / ${yearRange}` : ''}
            </div>
          )}
        </div>
        {showVerifiedBadge && record.vc_application_pending && (
          <span className="shrink-0 rounded-full bg-[#E6F1FB] px-2 py-0.5 text-[10px] font-semibold text-[#0C447C]">
            VC申請中
          </span>
        )}
        {showVerifiedBadge && record.self_claimed && !record.vc_application_pending && (
          <span className="shrink-0 rounded-full bg-[#FAEEDA] px-2 py-0.5 text-[10px] font-semibold text-[#633806]">
            申告
          </span>
        )}
        {showVerifiedBadge && record.verified && !record.self_claimed && (
          <span className="shrink-0 rounded-full bg-[#e8f4ec] px-2 py-0.5 text-[10px] text-[#085041]">
            VC済み
          </span>
        )}
      </button>

      {expanded && (
        <div className="border-t border-black/5 px-3.5 pb-3 pt-2">
          {record.degree_badge_title && record.degree_badge_subtitle && (
            <DegreeBadge
              title={record.degree_badge_title}
              subtitle={record.degree_badge_subtitle}
              icon={record.is_current ? 'school' : 'check'}
              current={record.is_current}
            />
          )}

          {record.credit_progress.length > 0 && <ReqGrid items={record.credit_progress} />}

          {record.cumulative_gpa != null && record.program_key !== 'doctor' && (
            <div className="mb-3 inline-block rounded-[10px] bg-[#f4f6f9] px-3.5 py-3">
              <div className="text-[10px] text-[#566270]">通算 GPA</div>
              <CountUp
                value={record.cumulative_gpa}
                decimals={1}
                className="text-[26px] font-medium text-[#15202e]"
              />
              <div className="text-[11px] text-[#566270]">/ 4.0</div>
            </div>
          )}

          {record.terms.length > 0 && (
            <div className="mt-1">
              {record.terms.map((term) => (
                <TermBlock
                  key={term.id}
                  term={term}
                  expanded={expandedTermIds.has(term.id)}
                  onToggle={() => onToggleTerm(term.id)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

type UniversityBanner = 'verified' | 'self_claimed' | 'empty'

type PortfolioClientProps = {
  holderId: string
  variant?: 'student' | 'alumni-university'
}

export default function StudentPortfolioClient({
  holderId,
  variant = 'student',
}: PortfolioClientProps) {
  const isAlumniUniversity = variant === 'alumni-university'
  const searchParams = useSearchParams()
  const initialTab = (searchParams.get('tab') as TabId | null) ?? 'study'
  const [tab, setTab] = useState<TabId>(
    TABS.some((t) => t.id === initialTab) ? initialTab : 'study'
  )
  const [data, setData] = useState<
    (PortfolioData & { university_banner?: UniversityBanner }) | null
  >(null)
  const [loading, setLoading] = useState(true)
  const [stretchOn, setStretchOn] = useState(true)
  const [expandedProgramIds, setExpandedProgramIds] = useState<Set<string>>(new Set())
  const [expandedTermIds, setExpandedTermIds] = useState<Set<string>>(new Set())
  const [evalUnread, setEvalUnread] = useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const endpoint = isAlumniUniversity
        ? `/api/wallet/${holderId}/university`
        : `/api/wallet/${holderId}/portfolio`
      const res = await fetch(endpoint)
      const json = await res.json()
      if (json.data) {
        setData(json.data)
        setEvalUnread(json.data.eval_unread_count ?? 0)
        const doctor = json.data.study_records?.find(
          (r: PortfolioStudyRecord) => r.program_key === 'doctor'
        )
        if (isAlumniUniversity) {
          const master = json.data.study_records?.find(
            (r: PortfolioStudyRecord) => r.program_key === 'master'
          )
          if (master?.id) setExpandedProgramIds(new Set([master.id]))
        } else if (doctor?.id) {
          setExpandedProgramIds(new Set([doctor.id]))
          const latestDoctorTermId = doctor?.terms?.[doctor.terms.length - 1]?.id
          if (latestDoctorTermId) {
            setExpandedTermIds(new Set([latestDoctorTermId]))
          }
        }
      }
    } finally {
      setLoading(false)
    }
  }, [holderId, isAlumniUniversity])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (initialTab === 'eval') setEvalUnread(0)
  }, [initialTab])

  if (loading) {
    return <div className="py-12 text-center text-sm text-[#93a0ad]">読み込み中...</div>
  }

  if (!data) {
    return (
      <div className="py-12 text-center text-sm text-[#93a0ad]">
        ポートフォリオを読み込めませんでした
      </div>
    )
  }

  const orgName = data.affiliation?.org_name ?? 'A大学'
  const sortedRecords = [...data.study_records].sort((a, b) => {
    const order = { doctor: 0, master: 1, bachelor: 2 }
    return (
      (order[a.program_key as keyof typeof order] ?? 9) -
      (order[b.program_key as keyof typeof order] ?? 9)
    )
  })

  const universityBanner = data.university_banner

  if (isAlumniUniversity) {
    return (
      <div>
        {universityBanner === 'verified' && (
          <div className="mb-3 rounded-[10px] border border-[#2a9d6f]/25 bg-[#e8f4ec] px-3 py-2.5 text-[11px] text-[#566270]">
            ✓ A大学発行のVCとして記録されています。大学時代〜現在の連続したデータが証明可能です。
          </div>
        )}
        {universityBanner === 'self_claimed' && (
          <div className="mb-3 rounded-[10px] border border-[#FAC775] bg-[#FAEEDA] px-3 py-2.5 text-[11px] leading-relaxed text-[#633806]">
            ⚠️ 大学時代のデータは自己申告情報です（verified: false）。A大学に卒業証明書VCを申請中。VC取得後、証明済みに昇格します。
          </div>
        )}

        {sortedRecords.map((record) => (
          <EnrollmentBlock
            key={record.id}
            record={record}
            expanded={expandedProgramIds.has(record.id)}
            onToggle={() =>
              setExpandedProgramIds((prev) => {
                const next = new Set(prev)
                if (next.has(record.id)) next.delete(record.id)
                else next.add(record.id)
                return next
              })
            }
            expandedTermIds={expandedTermIds}
            onToggleTerm={(termId) =>
              setExpandedTermIds((prev) => {
                const next = new Set(prev)
                if (next.has(termId)) next.delete(termId)
                else next.add(termId)
                return next
              })
            }
            showVerifiedBadge
          />
        ))}

        {data.research.length > 0 && (
          <div className="mt-2">
            {data.research.map((item) => (
              <PortfolioItemCard key={item.id} item={item} />
            ))}
          </div>
        )}

        {data.activities.length > 0 && (
          <div className="mt-2">
            {data.activities.map((item) => (
              <PortfolioItemCard key={item.id} item={item} />
            ))}
          </div>
        )}

        {universityBanner === 'self_claimed' && (
          <div className="mt-2.5 rounded-[10px] bg-[#f4f6f9] px-2.5 py-2 text-[10px] leading-relaxed text-[#93a0ad]">
            A大学の卒業証明書VC発行完了後、自己申告データが証明済みデータへ自動昇格します。
          </div>
        )}
      </div>
    )
  }

  return (
    <div>
      <div className="mb-4 flex gap-0.5 border-b border-black/5">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id)
              if (item.id === 'eval') setEvalUnread(0)
            }}
            className={`mb-[-1px] whitespace-nowrap border-b-[2.5px] px-3.5 py-2 text-xs font-medium transition-colors ${
              tab === item.id
                ? 'border-[#2a9d6f] font-bold text-[#2a9d6f]'
                : 'border-transparent text-[#566270] hover:text-[#15202e]'
            }`}
          >
            {item.label}
            {item.id === 'eval' && evalUnread > 0 && tab !== 'eval' && (
              <UnreadBadge count={evalUnread} />
            )}
          </button>
        ))}
      </div>

      {tab === 'study' && (
        <div>
          {data.study_records.length > 0 ? (
            <>
              <StudySyncBanner orgName={orgName} />
              <RubricPanel stretchOn={stretchOn} onToggleStretch={() => setStretchOn((v) => !v)} />
              <PhdScorePanel data={data} />
            </>
          ) : (
            <div className="mb-3.5 rounded-[10px] border border-dashed border-black/10 bg-white px-4 py-8 text-center text-xs text-[#93a0ad]">
              学修記録の同期後に、ディプロマポリシー・PhDスコア・履修科目が表示されます
            </div>
          )}

          {sortedRecords.map((record) => (
            <EnrollmentBlock
              key={record.id}
              record={record}
              expanded={expandedProgramIds.has(record.id)}
              onToggle={() =>
                setExpandedProgramIds((prev) => {
                  const next = new Set(prev)
                  if (next.has(record.id)) next.delete(record.id)
                  else next.add(record.id)
                  return next
                })
              }
              expandedTermIds={expandedTermIds}
              onToggleTerm={(termId) =>
                setExpandedTermIds((prev) => {
                  const next = new Set(prev)
                  if (next.has(termId)) next.delete(termId)
                  else next.add(termId)
                  return next
                })
              }
            />
          ))}
        </div>
      )}

      {tab === 'research' && (
        <div>
          {data.research.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#93a0ad]">
              論文・発表の登録がありません
            </div>
          ) : (
            data.research.map((item) => <PortfolioItemCard key={item.id} item={item} />)
          )}
          <button
            type="button"
            disabled
            className="mt-1 flex w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-[10px] border border-dashed border-black/15 px-3 py-2 text-[11px] text-[#93a0ad]"
          >
            ＋ 論文・発表を追加する
          </button>
        </div>
      )}

      {tab === 'activity' && (
        <div>
          {data.activities.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#93a0ad]">
              活動・実績の登録がありません
            </div>
          ) : (
            data.activities.map((item) => <PortfolioItemCard key={item.id} item={item} />)
          )}
          <button
            type="button"
            disabled
            className="mt-1 flex w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-[10px] border border-dashed border-black/15 px-3 py-2 text-[11px] text-[#93a0ad]"
          >
            ＋ 活動・実績を追加する
          </button>
        </div>
      )}

      {tab === 'eval' && (
        <div>
          <div className="mb-3 text-[11px] leading-relaxed text-[#566270]">
            <i className="ti ti-lock mr-1 text-xs" aria-hidden="true" />
            のある応援メッセージはあなただけに届いており、共有リンクや企業への開示には含まれません。
          </div>
          {data.eval_items.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#93a0ad]">
              エンドースメントがありません
            </div>
          ) : (
            data.eval_items.map((item) => <EndorseCard key={item.id} item={item} />)
          )}

          <div className="mt-4 rounded-2xl border border-black/5 bg-white p-4">
            <div className="mb-2 text-xs font-medium text-[#15202e]">能力タグの凡例</div>
            <div className="mb-2 flex flex-wrap gap-1.5">
              <span className="rounded-full border border-[#2a9d6f]/30 bg-[#e8f4ec] px-2 py-0.5 text-[10px] text-[#085041]">
                社会人基礎力
              </span>
              <span className="rounded-full border border-[#AFA9EC] bg-[#EEEDFE] px-2 py-0.5 text-[10px] text-[#3C3489]">
                PhD・研究能力
              </span>
              <span className="rounded-full border border-[#B5D4F4] bg-[#E6F1FB] px-2 py-0.5 text-[10px] text-[#0C447C]">
                専門性
              </span>
            </div>
            <div className="text-[10px] leading-relaxed text-[#566270]">
              社会人基礎力：主体性・働きかけ力・実行力・課題発見力・計画力・創造力・発信力・傾聴力・柔軟性・情況把握力・規律性・ストレスコントロール力
              <br />
              PhD・研究能力：論理的思考・構造化・仮説設定力・文献収集・考察・言語化力・研究倫理・査読・批判的読解・学際的視野
              <br />
              専門性：データサイエンス・AI/機械学習開発・自然言語処理・情報検索・RAG・ソフトウェア開発 ほか自由記載
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
