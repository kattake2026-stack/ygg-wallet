'use client'

import { useCallback, useEffect, useState } from 'react'

type StudentRow = {
  holder_id: string
  name: string
  avatar_color: string | null
  avatar_initial: string | null
  program_label: string
  lab_label: string
  wallet_opened: boolean
  vc_count: number
  endorsement_count: number
  link_level_label: string
  student_id: string | null
}

type StudentsData = {
  students: StudentRow[]
  total: number
  wallet_open_rate: number
  wallet_opened_count: number
}

export default function UniversityStudentsClient() {
  const [data, setData] = useState<StudentsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [grade, setGrade] = useState('all')
  const [wallet, setWallet] = useState('all')
  const [modal, setModal] = useState<{ name: string; holderId: string } | null>(null)
  const [confirm, setConfirm] = useState<StudentRow | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const load = useCallback(() => {
    setLoading(true)
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (grade !== 'all') params.set('grade', grade)
    if (wallet !== 'all') params.set('wallet', wallet)
    fetch(`/api/university/students?${params}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.data) setData(json.data)
      })
      .finally(() => setLoading(false))
  }, [q, grade, wallet])

  useEffect(() => {
    load()
  }, [load])

  const sendInvite = async () => {
    if (!modal) return
    const res = await fetch(`/api/university/students/${modal.holderId}/invite`, {
      method: 'POST',
    })
    const json = await res.json()
    setModal(null)
    setToast(json.error ? json.error : `${modal.name}さんに案内を送信しました`)
    setTimeout(() => setToast(null), 4000)
  }

  if (loading && !data) {
    return <div className="py-20 text-center text-sm text-[#93a0ad]">読み込み中...</div>
  }

  return (
    <div>
      {toast ? (
        <div className="fixed right-4 top-4 z-50 rounded-[10px] border border-black/10 bg-white px-4 py-3 text-xs shadow-lg">
          {toast}
        </div>
      ) : null}

      <div className="mb-3.5 flex flex-wrap gap-2">
        <input
          type="text"
          placeholder="学生氏名・学籍番号で検索"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="min-w-[200px] flex-1 rounded-[10px] border border-black/10 px-3 py-2 text-xs"
        />
        <select
          value={grade}
          onChange={(e) => setGrade(e.target.value)}
          className="rounded-[10px] border border-black/10 px-3 py-2 text-xs"
        >
          <option value="all">すべての学年</option>
          <option value="D1">D1</option>
          <option value="M2">M2</option>
          <option value="M1">M1</option>
          <option value="B4">B4</option>
          <option value="B3">B3</option>
        </select>
        <select
          value={wallet}
          onChange={(e) => setWallet(e.target.value)}
          className="rounded-[10px] border border-black/10 px-3 py-2 text-xs"
        >
          <option value="all">ウォレット状況：全て</option>
          <option value="opened">開設済み</option>
          <option value="not_opened">未開設</option>
        </select>
      </div>

      <div className="rounded-2xl border border-black/5 bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-[10px] text-[#566270]">ウォレット開設率：</span>
          <div className="h-1.5 min-w-[100px] flex-1 overflow-hidden rounded bg-black/5">
            <div
              className="h-full rounded bg-[#2a9d6f]"
              style={{ width: `${data?.wallet_open_rate ?? 67}%` }}
            />
          </div>
          <span className="text-[10px] font-medium text-[#2a9d6f]">
            {data?.wallet_open_rate ?? 67}% ({data?.wallet_opened_count ?? 834}/{data?.total ?? 1247}名)
          </span>
        </div>

        {data?.students.map((s) => (
          <div
            key={s.holder_id}
            className="flex items-center gap-3 border-b border-black/5 py-3 last:border-0"
          >
            <div
              className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
              style={{ backgroundColor: s.avatar_color ?? '#2a7a9b' }}
            >
              {s.avatar_initial ?? s.name.slice(0, 1)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-bold text-[#15202e]">{s.name}</div>
              <div className="mt-px text-[10px] text-[#566270]">
                {s.program_label} / {s.lab_label}
              </div>
              <div className="mt-1 flex flex-wrap gap-1">
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    s.wallet_opened
                      ? 'bg-[#e8f4ec] text-[#085041]'
                      : 'bg-[#f4f6f9] text-[#566270]'
                  }`}
                >
                  {s.wallet_opened ? 'ウォレット開設済み' : 'ウォレット未開設'}
                </span>
                {s.wallet_opened ? (
                  <>
                    <span className="rounded-full bg-[#e8f4ec] px-2 py-0.5 text-[10px] font-semibold text-[#085041]">
                      VC取得済み {s.vc_count}件
                    </span>
                    {s.endorsement_count > 0 ? (
                      <span className="rounded-full bg-[#E6F1FB] px-2 py-0.5 text-[10px] font-semibold text-[#0C447C]">
                        エンドース {s.endorsement_count}件
                      </span>
                    ) : (
                      <span className="rounded-full bg-[#FAEEDA] px-2 py-0.5 text-[10px] font-semibold text-[#633806]">
                        エンドース未取得
                      </span>
                    )}
                    <span className="rounded-full bg-[#e8f4ec] px-2 py-0.5 text-[10px] font-semibold text-[#085041]">
                      {s.link_level_label}
                    </span>
                  </>
                ) : null}
              </div>
            </div>
            {s.wallet_opened ? (
              <button
                type="button"
                className="shrink-0 rounded-[10px] border border-black/10 px-3 py-1.5 text-[11px] text-[#566270] hover:bg-[#f4f6f9]"
                onClick={() => setConfirm(s)}
              >
                <i className="ti ti-eye mr-1" aria-hidden="true" />
                確認
              </button>
            ) : (
              <button
                type="button"
                className="shrink-0 rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] px-3 py-1.5 text-[11px] font-medium text-white"
                onClick={() => setModal({ name: s.name, holderId: s.holder_id })}
              >
                <i className="ti ti-mail mr-1" aria-hidden="true" />
                案内送信
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="mt-2 rounded-[10px] bg-[#f4f6f9] px-3 py-2.5 text-[11px] leading-relaxed text-[#566270]">
        <i className="ti ti-info-circle mr-1 text-[13px]" aria-hidden="true" />
        表示されるのは学生が「大学への開示を許可」している情報のみです。大学はウォレットの全内容を閲覧できません。
      </div>

      {confirm ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(15,30,55,0.5)] backdrop-blur-sm">
          <div className="w-[420px] rounded-2xl border border-black/10 bg-white p-6 shadow-xl">
            <div className="mb-1 text-[15px] font-bold">ウォレット公開情報の確認</div>
            <div className="mb-4 text-[11px] text-[#566270]">
              {confirm.name}さんが大学への開示を許可している情報のみ表示されます。
            </div>
            <dl className="mb-4 space-y-2 rounded-[10px] bg-[#f4f6f9] px-3 py-3 text-xs">
              <div className="flex justify-between gap-4">
                <dt className="text-[#566270]">氏名</dt>
                <dd className="font-medium text-[#15202e]">{confirm.name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#566270]">学籍番号</dt>
                <dd className="font-medium text-[#15202e]">{confirm.student_id ?? '——'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#566270]">所属</dt>
                <dd className="text-right font-medium text-[#15202e]">{confirm.program_label}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#566270]">VC取得数</dt>
                <dd className="font-medium text-[#15202e]">{confirm.vc_count}件</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#566270]">連携レベル</dt>
                <dd className="font-medium text-[#15202e]">{confirm.link_level_label}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => setConfirm(null)}
              className="w-full rounded-[10px] border border-black/10 py-2.5 text-xs font-medium"
            >
              閉じる
            </button>
          </div>
        </div>
      ) : null}

      {modal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(15,30,55,0.5)] backdrop-blur-sm">
          <div className="w-[400px] rounded-2xl border border-black/10 bg-white p-6 shadow-xl">
            <div className="mb-2 text-[15px] font-bold">ウォレット開設案内を送信</div>
            <div className="mb-4 text-xs leading-relaxed text-[#566270]">
              {modal.name}さんに Ygg Wallet 開設案内メールを送信します。よろしいですか？
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={sendInvite}
                className="flex-1 rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] py-2.5 text-xs font-bold text-white"
              >
                送信する
              </button>
              <button
                type="button"
                onClick={() => setModal(null)}
                className="flex-1 rounded-[10px] border border-black/10 py-2.5 text-xs"
              >
                キャンセル
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
