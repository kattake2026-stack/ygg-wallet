/** Demo local DB records for alumni match (A大学 卒業生リスト) */
export type UniversityLocalDbRecord = {
  holder_id: string
  student_id: string
  former_name: string | null
  current_name: string
  birth_date: string
  graduated_at: string
  degree: string
  faculty: string
}

export const UNIVERSITY_LOCAL_DB: UniversityLocalDbRecord[] = [
  {
    holder_id: 'U003',
    student_id: 'A2019042',
    former_name: '田中 美咲',
    current_name: '田村 美咲',
    birth_date: '1996-08-14',
    graduated_at: '2019-03',
    degree: '修士（情報理工学）',
    faculty: '情報理工学系研究科 修士課程',
  },
  {
    holder_id: 'U014',
    student_id: 'A2017044',
    former_name: null,
    current_name: '中川 誠一',
    birth_date: '1994-03-02',
    graduated_at: '2017-03',
    degree: '修士（工学）',
    faculty: '工学研究科 修士課程',
  },
]

export function findLocalDbRecord(holderId: string) {
  return UNIVERSITY_LOCAL_DB.find((r) => r.holder_id === holderId) ?? null
}

export function findLocalDbByBirthAndName(
  birthDate: string,
  name: string
): UniversityLocalDbRecord[] {
  return UNIVERSITY_LOCAL_DB.filter(
    (r) => r.birth_date === birthDate && (r.current_name === name || r.former_name === name)
  )
}
