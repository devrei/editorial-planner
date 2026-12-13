import { useEffect, useMemo, useRef, useState } from 'react'
import { categoryLabel, type EditorialDraft, type EditorialStatus } from '../data'
import { getDrafts, saveDraft } from '../storage'
import { useTranslation } from '../localization'
import { ToolHeader } from './ToolHeader'

export function SchedulePage() {
  const { t, localeTag } = useTranslation()
  const [drafts, setDrafts] = useState<EditorialDraft[]>([])
  const [minimumScheduleDate] = useState(() => dateInputValue(new Date()))
  const [running, setRunning] = useState(false)
  const [message, setMessage] = useState('')
  const draftsRef = useRef(drafts)
  const needsScheduling = useMemo(
    () => drafts.filter((draft) => draft.status === 'approved' || (draft.status === 'scheduled' && !draft.scheduledAt)),
    [drafts],
  )
  const scheduledDrafts = useMemo(
    () => drafts
      .filter((draft) => (draft.status === 'scheduled' || draft.status === 'published') && Boolean(draft.scheduledAt))
      .sort((left, right) => (left.scheduledAt ?? '').localeCompare(right.scheduledAt ?? '')),
    [drafts],
  )
  const suggestedDates = useMemo(() => {
    const reservedDates = new Set(
      scheduledDrafts.map((draft) => draft.scheduledAt).filter((date): date is string => Boolean(date)),
    )
    return new Map(needsScheduling.map((draft) => {
      const date = nextAvailablePublicationDate(reservedDates)
      const value = dateInputValue(date)
      reservedDates.add(value)
      return [draft.id, value]
    }))
  }, [needsScheduling, scheduledDrafts])
  const publishedWithoutDate = useMemo(
    () => drafts.filter((draft) => draft.status === 'published' && !draft.scheduledAt),
    [drafts],
  )

  useEffect(() => {
    draftsRef.current = drafts
  }, [drafts])

  useEffect(() => {
    let active = true
    getDrafts().then((items) => {
      if (active) setDrafts(items)
    }).catch((reason: unknown) => {
      if (active) setMessage(`${t('Could not load the local schedule.')} ${reason instanceof Error ? reason.message : String(reason)}`)
    })
    return () => { active = false }
  }, [t])

  useEffect(() => {
    if (!running) return
    let publishing = false
    const timer = window.setInterval(async () => {
      if (publishing) return
      publishing = true
      const nextDraft = draftsRef.current
        .filter((draft) => draft.status === 'scheduled' && Boolean(draft.scheduledAt))
        .sort((left, right) => (left.scheduledAt ?? '').localeCompare(right.scheduledAt ?? ''))[0]
      if (!nextDraft) {
        setRunning(false)
        setMessage(t('No scheduled drafts remain in the demo queue.'))
        publishing = false
        return
      }
      const published = { ...nextDraft, status: 'published' as EditorialStatus }
      try {
        const saved = await saveDraft(published)
        const nextDrafts = draftsRef.current.map((draft) => draft.id === published.id ? saved : draft)
        draftsRef.current = nextDrafts
        setDrafts(nextDrafts)
        setMessage(t('Demo published: “{title}”', { title: published.title }))
      } catch (reason) {
        setRunning(false)
        setMessage(`${t('The published status could not be saved locally; the post remains scheduled.')} ${reason instanceof Error ? reason.message : String(reason)}`)
      } finally {
        publishing = false
      }
    }, 60_000)
    return () => window.clearInterval(timer)
  }, [running, t])

  async function assignSchedule(draft: EditorialDraft, dateValue: string) {
    const date = parseScheduleDate(dateValue)
    if (!date) {
      setMessage(t('Choose a valid publication date.'))
      return
    }
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (date < today) {
      setMessage(t('Choose a future publication date.'))
      return
    }
    if (date.getDay() !== 2 && date.getDay() !== 4) {
      setMessage(t('Choose a Tuesday or Thursday publication date.'))
      return
    }
    const scheduled = { ...draft, status: 'scheduled' as const, scheduledAt: dateValue }
    try {
      const saved = await saveDraft(scheduled)
      const nextDrafts = draftsRef.current.map((current) => current.id === draft.id ? saved : current)
      draftsRef.current = nextDrafts
      setDrafts(nextDrafts)
      const formattedDate = date.toLocaleDateString(localeTag, { weekday: 'long', month: 'short', day: 'numeric' })
      setMessage(t('Scheduled “{title}” for {date}.', { title: draft.title, date: formattedDate }))
    } catch (reason) {
      setMessage(`${t('The schedule could not be saved.')} ${reason instanceof Error ? reason.message : String(reason)}`)
    }
  }

  async function removeSchedule(draft: EditorialDraft) {
    const approved = { ...draft, status: 'approved' as const, scheduledAt: undefined }
    try {
      const saved = await saveDraft(approved)
      const nextDrafts = draftsRef.current.map((current) => current.id === draft.id ? saved : current)
      draftsRef.current = nextDrafts
      setDrafts(nextDrafts)
      setMessage(t('Removed the date for “{title}”. It is back in the approved queue.', { title: draft.title }))
    } catch (reason) {
      setMessage(`${t('The schedule could not be changed.')} ${reason instanceof Error ? reason.message : String(reason)}`)
    }
  }

  return (
    <div className="demo-page">
      <ToolHeader title={t('Schedule')} copy={t('Assign approved drafts to a Tuesday or Thursday and scan the queue by week. The accelerated demo is local only.')} />
      <section className="schedule-toolbar">
        <div>
          <p className="eyebrow">{t('WEEKLY EDITORIAL QUEUE')}</p>
          <h2>{t('{scheduled} scheduled or published · {pending} need a date', { scheduled: scheduledDrafts.length + publishedWithoutDate.length, pending: needsScheduling.length })}</h2>
        </div>
        <div className="schedule-controls">
          <button className={`button ${running ? 'button-quiet' : 'button-primary'}`} disabled={!running && !drafts.some((draft) => draft.status === 'scheduled' && draft.scheduledAt)} onClick={() => setRunning((current) => !current)} type="button">
            {running ? t('Pause demo') : t('Run 1-minute demo')}
          </button>
        </div>
      </section>
      <p className="simulation-note"><span aria-hidden="true">●</span> {t('Simulation only · One scheduled post changes to published each minute while this page is open. Nothing is sent externally.')}</p>
      {message && <p className="notice-inline" role="status">{message}</p>}

      {needsScheduling.length > 0 && (
        <section className="schedule-section schedule-pending">
          <h2>{t('Approved · needs a date')}</h2>
          {needsScheduling.map((draft) => (
            <ScheduleDraftRow
              draft={draft}
              initialDate={suggestedDates.get(draft.id) ?? minimumScheduleDate}
              key={draft.id}
              minimumDate={minimumScheduleDate}
              onSchedule={(date) => void assignSchedule(draft, date)}
            />
          ))}
        </section>
      )}
      <WeeklySchedule
        drafts={scheduledDrafts}
        minimumDate={minimumScheduleDate}
        onSchedule={(draft, date) => void assignSchedule(draft, date)}
        onUnschedule={(draft) => void removeSchedule(draft)}
      />
      {publishedWithoutDate.length > 0 && (
        <section className="schedule-section schedule-pending">
          <h2>{t('Published · date not recorded')}</h2>
          {publishedWithoutDate.map((draft) => <ScheduleRow draft={draft} key={draft.id} />)}
        </section>
      )}
    </div>
  )
}

// These helpers use local dates so scheduled weekdays do not shift with UTC conversion.
function dateInputValue(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function parseScheduleDate(value: string): Date | null {
  const parts = value.split('-').map(Number)
  if (parts.length !== 3 || parts.some((part) => !Number.isInteger(part))) return null
  const [year, month, day] = parts
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null
  return date
}

function nextPublicationDate(): Date {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const daysUntilTuesday = (2 - today.getDay() + 7) % 7 || 7
  const date = new Date(today)
  date.setDate(today.getDate() + daysUntilTuesday)
  return date
}

function nextAvailablePublicationDate(reservedDates: Set<string>): Date {
  const date = nextPublicationDate()
  while (reservedDates.has(dateInputValue(date))) {
    date.setDate(date.getDate() + (date.getDay() === 2 ? 2 : 5))
  }
  return date
}

function ScheduleDraftRow({
  draft,
  initialDate,
  minimumDate,
  onSchedule,
  onUnschedule,
}: {
  draft: EditorialDraft
  initialDate: string
  minimumDate: string
  onSchedule: (date: string) => void
  onUnschedule?: () => void
}) {
  const { t } = useTranslation()
  const [date, setDate] = useState(initialDate)

  return (
    <article className="schedule-item schedule-edit-item">
      <div className="schedule-copy">
        <div className="schedule-copy-meta">
          <span>{t(categoryLabel(draft.category))}</span>
          <span className={`status-pill status-${draft.status}`}>{t(draft.status.replace('-', ' '))}</span>
        </div>
        <h3>{draft.title}</h3>
        <p>{draft.summary}</p>
        <ScheduleTags tags={draft.tags} />
      </div>
      <div className="schedule-edit-controls">
        <label>
          <span>{t('Publish on (Tuesday or Thursday)')}</span>
          <input aria-label={t('Schedule date for {title}', { title: draft.title })} min={minimumDate} onChange={(event) => setDate(event.target.value)} type="date" value={date} />
        </label>
        <div className="schedule-edit-buttons">
          <button className="button button-primary" onClick={() => onSchedule(date)} type="button">
            {draft.status === 'scheduled' ? t('Update date') : t('Schedule draft')}
          </button>
          {onUnschedule && <button className="button button-quiet" onClick={onUnschedule} type="button">{t('Remove date')}</button>}
        </div>
      </div>
    </article>
  )
}

function ScheduleRow({ draft }: { draft: EditorialDraft }) {
  const { t, localeTag } = useTranslation()
  const publishDate = draft.scheduledAt ? parseScheduleDate(draft.scheduledAt) : null
  return (
    <article className={`schedule-item ${draft.status === 'published' ? 'published' : ''}`}>
      <div className="schedule-date">
        {publishDate
          ? <><span>{publishDate.toLocaleDateString(localeTag, { weekday: 'short' })}</span><strong>{publishDate.getDate()}</strong></>
          : <span>{t('Date not recorded')}</span>}
      </div>
      <div className="schedule-copy">
        <div className="schedule-copy-meta">
          <span>{t(categoryLabel(draft.category))}</span>
          <span className={`status-pill status-${draft.status}`}>{t(draft.status.replace('-', ' '))}</span>
        </div>
        <h3>{draft.title}</h3>
        <p>{draft.summary}</p>
        <ScheduleTags tags={draft.tags} />
      </div>
    </article>
  )
}

function ScheduleTags({ tags }: { tags: string[] }) {
  const { t } = useTranslation()
  if (tags.length === 0) return null
  return (
    <div className="schedule-tags" aria-label={t('Article tags')}>
      {tags.map((tag) => <span key={tag}>{tag}</span>)}
    </div>
  )
}

function WeeklySchedule({
  drafts,
  minimumDate,
  onSchedule,
  onUnschedule,
}: {
  drafts: EditorialDraft[]
  minimumDate: string
  onSchedule: (draft: EditorialDraft, date: string) => void
  onUnschedule: (draft: EditorialDraft) => void
}) {
  const { t, localeTag } = useTranslation()
  const weeks = new Map<string, { start: Date; days: Map<string, { date: Date; drafts: EditorialDraft[] }> }>()
  drafts.forEach((draft) => {
    if (!draft.scheduledAt) return
    const date = parseScheduleDate(draft.scheduledAt)
    if (!date) return
    const weekStart = new Date(date)
    weekStart.setDate(date.getDate() - ((date.getDay() + 6) % 7))
    const weekKey = dateInputValue(weekStart)
    const week = weeks.get(weekKey) ?? { start: weekStart, days: new Map() }
    const dayKey = dateInputValue(date)
    const day = week.days.get(dayKey) ?? { date, drafts: [] }
    day.drafts.push(draft)
    week.days.set(dayKey, day)
    weeks.set(weekKey, week)
  })

  return (
    <div className="weekly-schedule" aria-label={t('Weekly editorial schedule')}>
      {Array.from(weeks.entries()).map(([key, week]) => (
        <section className="week-group" key={key}>
          <header className="week-heading">
            <p className="eyebrow">{t('WEEK OF')}</p>
            <h2>{week.start.toLocaleDateString(localeTag, { month: 'long', day: 'numeric', year: 'numeric' })}</h2>
          </header>
          {Array.from(week.days.entries()).map(([dayKey, day]) => (
            <section className="week-day" key={dayKey}>
              <header className="week-day-heading">
                <strong>{day.date.toLocaleDateString(localeTag, { weekday: 'long' })}</strong>
                <span>{day.date.toLocaleDateString(localeTag, { month: 'short', day: 'numeric' })}</span>
              </header>
              <div className="week-day-results">
                {day.drafts.map((draft) => draft.status === 'scheduled'
                  ? (
                    <ScheduleDraftRow
                      draft={draft}
                      initialDate={draft.scheduledAt ?? ''}
                      key={draft.id}
                      minimumDate={minimumDate}
                      onSchedule={(date) => onSchedule(draft, date)}
                      onUnschedule={() => onUnschedule(draft)}
                    />
                  )
                  : <ScheduleRow draft={draft} key={draft.id} />)}
              </div>
            </section>
          ))}
        </section>
      ))}
      {weeks.size === 0 && <div className="empty-panel">{t('Schedule an approved draft to see it in this weekly view.')}</div>}
    </div>
  )
}
