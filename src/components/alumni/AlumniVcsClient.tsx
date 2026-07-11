'use client'

import { useCallback, useEffect, useState } from 'react'
import { isUniversityAcademicVc } from '@/lib/vc/utils'
import StudentVcsClient from '@/components/student/StudentVcsClient'

type RequestStatus = {
  id: string
  status: string
  status_label: string
  declared?: {
    student_id: string
    graduated_at: string
    faculty: string
    degree_name?: string
  } | null
} | null

type MynumberStatus = {
  linked: boolean
}

const DEFAULT_FORM = {
  student_id: '',
  graduated_year: '2019',
  graduated_month: '3',
  faculty: '情報理工学系研究科 修士課程',
  degree_name: '修士（情報理工学）',
}

export default function AlumniVcsClient({ holderId }: { holderId: string }) {
  const [requestStatus, setRequestStatus] = useState<RequestStatus>(null)
  const [mynumber, setMynumber] = useState<MynumberStatus | null>(null)
  const [hasDegreeVc, setHasDegreeVc] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(DEFAULT_FORM)
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const load = useCallback(async () => {
    const [reqRes, mnRes, vcRes] = await Promise.all([
      fetch('/api/alumni/graduation-request'),
      fetch('/api/alumni/mynumber/link'),
      fetch(`/api/wallet/${holderId}/vcs?status=valid`),
    ])
    const reqJson = await reqRes.json()
    const mnJson = await mnRes.json()
    const vcJson = await vcRes.json()

    setRequestStatus(reqJson.data ?? null)
    setMynumber(mnJson.data ?? null)

    const vcs = vcJson.data?.vcs ?? []
    const academic = vcs.some((v: { vc_type: string; status: string; verified?: boolean; e_sealed?: boolean; issuer_name?: string }) =>
      isUniversityAcademicVc(v)
    )
    setHasDegreeVc(academic)
  }, [holderId])

  useEffect(() => {
    load()
  }, [load, refreshKey])

  const submitApplication = async () => {
    setLoading(true)
    const res = await fetch('/api/alumni/graduation-request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    const json = await res.json()
    setLoading(false)
    setShowModal(false)
    if (json.error) {
      setToast(json.error)
    } else {
      setRequestStatus({
        id: json.data.request_id,
        status: json.data.status,
        status_label: json.data.status_label,
        declared: {
          student_id: form.student_id,
          graduated_at: `${form.graduated_year}-${String(form.graduated_month).padStart(2, '0')}`,
          faculty: form.faculty,
          degree_name: form.degree_name,
        },
      })
      setToast('卒業証明書の申請を送信しました')
      setRefreshKey((k) => k + 1)
    }
    setTimeout(() => setToast(null), 4000)
  }

  const pendingRequest =
    requestStatus &&
    ['pending_match', 'pending', 'matched', 'partial_match'].includes(requestStatus.status)

  const showApplyBanner = !hasDegreeVc && !pendingRequest

  return (
    <div>
      {toast ? (
        <div className="fixed right-4 top-4 z-50 rounded-[10px] border border-black/10 bg-white px-4 py-3 text-xs shadow-lg">
          {toast}
        </div>
      ) : null}

      {showApplyBanner ? (
        <div className="mb-4 rounded-2xl border border-[#FAC775] bg-[#FAEEDA] p-4">
          <div className="text-xs font-medium text-[#633806]">
            大学発行の卒業証明書VCをお持ちではありません
          </div>
          <div className="mt-1 text-[11px] leading-relaxed text-[#566270]">
            学生時代にこのウォレットを利用していない場合、在籍証明や学位証明は自動連携されません。
            マイナンバー本人確認（Lv.3）のうえ、卒業年月・学籍番号・学部学科を申告して大学に証明依頼できます。
          </div>
          <button
            type="button"
            onClick={() => {
              if (!mynumber?.linked) {
                setToast('先に設定画面でマイナンバー連携（Lv.3）を行ってください')
                setTimeout(() => setToast(null), 4000)
                return
              }
              setShowModal(true)
            }}
            className="mt-3 rounded-[10px] bg-gradient-to-br from-[#534AB7] to-[#2a3a6b] px-4 py-2 text-xs font-medium text-white"
          >
            デジタル卒業証を大学に申請する
          </button>
          {!mynumber?.linked ? (
            <div className="mt-2 text-[10px] text-[#854F0B]">
              ※ 申請には
              <a href="/alumni/wallet/settings" className="mx-0.5 underline">
                マイナンバー連携
              </a>
              が必要です
            </div>
          ) : null}
        </div>
      ) : null}

      {!showApplyBanner && !mynumber?.linked && !hasDegreeVc ? (
        <div className="mb-4 rounded-2xl border border-[#B5D4F4] bg-[#E6F1FB] p-4 text-[11px] leading-relaxed text-[#185FA5]">
          証明依頼には本人確認Lv.3（マイナンバー連携）が必要です。
          <a href="/alumni/wallet/settings" className="ml-1 font-medium underline">
            設定画面で連携する →
          </a>
        </div>
      ) : null}

      {pendingRequest && requestStatus ? (
        <div className="mb-4 rounded-2xl border border-[#B5D4F4] bg-[#E6F1FB] p-3 text-xs text-[#0C447C]">
          <div className="font-medium">申請ステータス：{requestStatus.status_label}</div>
          {requestStatus.declared ? (
            <div className="mt-1 text-[10px] text-[#185FA5]">
              申告内容 — 学籍番号: {requestStatus.declared.student_id} / 卒業:{' '}
              {requestStatus.declared.graduated_at.replace('-', '年')}月 /{' '}
              {requestStatus.declared.faculty}
            </div>
          ) : null}
        </div>
      ) : null}

      <StudentVcsClient key={refreshKey} holderId={holderId} variant="alumni" gakuNinDisabled />

      {showModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(15,30,55,0.5)] backdrop-blur-sm p-4">
          <div className="w-full max-w-[440px] rounded-2xl border border-black/10 bg-white p-6 shadow-xl">
            <div className="mb-1 text-[15px] font-bold text-[#15202e]">デジタル卒業証の申請</div>
            <div className="mb-4 text-xs leading-relaxed text-[#566270]">
              大学在籍時の情報を申告してください。A大学のローカルDBと突合後、eシール付きVCが発行されます。
            </div>

            <div className="space-y-3">
              <label className="block">
                <span className="mb-1 block text-[11px] font-medium text-[#566270]">学籍番号</span>
                <input
                  type="text"
                  value={form.student_id}
                  onChange={(e) => setForm((f) => ({ ...f, student_id: e.target.value }))}
                  placeholder="例：A2019042"
                  className="w-full rounded-[10px] border border-black/10 px-3 py-2 text-xs outline-none focus:border-[#2a7a9b]"
                />
              </label>

              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium text-[#566270]">卒業年</span>
                  <input
                    type="text"
                    value={form.graduated_year}
                    onChange={(e) => setForm((f) => ({ ...f, graduated_year: e.target.value }))}
                    placeholder="2019"
                    className="w-full rounded-[10px] border border-black/10 px-3 py-2 text-xs outline-none focus:border-[#2a7a9b]"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium text-[#566270]">卒業月</span>
                  <input
                    type="text"
                    value={form.graduated_month}
                    onChange={(e) => setForm((f) => ({ ...f, graduated_month: e.target.value }))}
                    placeholder="3"
                    className="w-full rounded-[10px] border border-black/10 px-3 py-2 text-xs outline-none focus:border-[#2a7a9b]"
                  />
                </label>
              </div>

              <label className="block">
                <span className="mb-1 block text-[11px] font-medium text-[#566270]">
                  学部・学科 / 研究科
                </span>
                <input
                  type="text"
                  value={form.faculty}
                  onChange={(e) => setForm((f) => ({ ...f, faculty: e.target.value }))}
                  placeholder="情報理工学系研究科 修士課程"
                  className="w-full rounded-[10px] border border-black/10 px-3 py-2 text-xs outline-none focus:border-[#2a7a9b]"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-[11px] font-medium text-[#566270]">学位（任意）</span>
                <input
                  type="text"
                  value={form.degree_name}
                  onChange={(e) => setForm((f) => ({ ...f, degree_name: e.target.value }))}
                  placeholder="修士（情報理工学）"
                  className="w-full rounded-[10px] border border-black/10 px-3 py-2 text-xs outline-none focus:border-[#2a7a9b]"
                />
              </label>
            </div>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={submitApplication}
                className="flex-1 rounded-[10px] bg-gradient-to-br from-[#1f6fb2] to-[#2a9d6f] py-2.5 text-xs font-bold text-white disabled:opacity-50"
              >
                {loading ? '送信中...' : '申請する'}
              </button>
              <button
                type="button"
                onClick={() => setShowModal(false)}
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
