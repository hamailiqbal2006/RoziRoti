import { ArrowLeft, Ban, Flag, ImagePlus, Send } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { SiteHeader } from '../components/layout/SiteHeader'
import { useApp } from '../context/useApp'
import { VoiceRecorder } from '../components/chat/VoiceRecorder'
import { JobActions } from '../components/jobs/JobActions'
import { formatDateTime, getInitials } from '../lib/formatting'

export function MessagesPage() {
  const { t, i18n } = useTranslation()
  const { conversationId } = useParams<{ conversationId?: string }>()
  const navigate = useNavigate()
  const {
    currentUser,
    conversations,
    messages,
    bookings,
    sendMessage,
    markConversationRead,
    toggleBlockConversation,
    submitReport,
  } = useApp()

  const isUrdu = i18n.language === 'ur'

  const myConversations = useMemo(
    () =>
      conversations
        .filter((c) => (currentUser ? c.participantIds.includes(currentUser.id) : false))
        .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt)),
    [conversations, currentUser],
  )

  const activeConversation = useMemo(() => {
    if (conversationId) {
      return myConversations.find((c) => c.id === conversationId) ?? null
    }
    return myConversations[0] ?? null
  }, [conversationId, myConversations])

  const threadMessages = useMemo(
    () =>
      activeConversation
        ? messages.filter((m) => m.conversationId === activeConversation.id)
        : [],
    [activeConversation, messages],
  )

  const linkedBooking = activeConversation?.bookingId
    ? bookings.find((b) => b.id === activeConversation.bookingId)
    : undefined

  const [detailsOpen,setDetailsOpen]=useState(false)
  const [search,setSearch]=useState('')
  const [sending,setSending]=useState(false)
  const [draft, setDraft] = useState('')
  const [attachment, setAttachment] = useState<string | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('Harassment or abusive language')
  const [reportDetails, setReportDetails] = useState('')
  const [reportSuccess, setReportSuccess] = useState(false)
  const endRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (activeConversation && currentUser && threadMessages.some(m=>!m.readBy.includes(currentUser.id))) markConversationRead(activeConversation.id)
  }, [activeConversation, threadMessages, currentUser, markConversationRead])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [threadMessages.length])

  useEffect(()=>{const timer=window.setTimeout(()=>{setDraft('');setAttachment(undefined);setError(null);setReportOpen(false)},0);return ()=>clearTimeout(timer)},[activeConversation?.id])

  const handleAttach = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Only JPG, PNG, or WebP images can be sent.')
      return
    }
    if (file.size > 1_500_000) {
      setError('Image attachment must be under 1.5 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachment(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSend = async (e: FormEvent) => {
    e.preventDefault()
    if (!activeConversation||sending||(!draft.trim()&&!attachment)) return
    setError(null);setSending(true)
    try {
      await sendMessage(activeConversation.id, draft, attachment)
      setDraft('')
      setAttachment(undefined)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.')
    } finally {setSending(false)}
  }

  const handleReportSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!activeConversation || !currentUser) return
    const otherId = activeConversation.participantIds.find((id) => id !== currentUser.id)
    if (!otherId) return
    await submitReport(otherId, reportReason, reportDetails, activeConversation.id)
    setReportSuccess(true)
    setReportDetails('')
    setTimeout(() => {
      setReportOpen(false)
      setReportSuccess(false)
    }, 1200)
  }

  const otherParticipantId =
    activeConversation && currentUser
      ? activeConversation.participantIds.find((id) => id !== currentUser.id) ?? ''
      : ''
  const otherParticipantName =
    activeConversation?.participantNames[otherParticipantId] ?? 'Participant'

  const filteredConversations=myConversations.filter(conv=>{const id=conv.participantIds.find(x=>x!==currentUser?.id)??'';return (conv.participantNames[id]??'').toLowerCase().includes(search.toLowerCase())||conv.lastMessagePreview.toLowerCase().includes(search.toLowerCase())})
  const isBlocked = Boolean(activeConversation && activeConversation.blockedBy.length > 0)
  const chatClosed=!!linkedBooking&&['Requested','Rejected','Cancelled'].includes(linkedBooking.status)
  const showThreadOnMobile = Boolean(conversationId && activeConversation)

  return (
    <div className="flex h-dvh flex-col bg-[#F6F6F1] text-[#161822]">
      <SiteHeader />

      <main className="mx-auto grid min-h-0 w-full max-w-[1600px] flex-1 grid-cols-1 gap-3 px-3 pt-22 pb-3 sm:px-6 sm:pt-24 lg:grid-cols-12">
        {/* Conversation List */}
        <aside
          className={`rr-card flex min-h-0 flex-col overflow-hidden lg:col-span-3 lg:self-stretch ${
            showThreadOnMobile ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="border-b border-[#DCDDD5] p-5">
            <h1 className="font-display text-2xl font-bold">{t('chat.title')}</h1>
            <input aria-label={isUrdu?"پیغامات تلاش کریں":"Search conversations"} value={search} onChange={e=>setSearch(e.target.value)} placeholder={isUrdu?"پیغامات تلاش کریں":"Search conversations"} className="mt-3 min-h-11 w-full rounded-xl border border-[#DCDDD5] bg-[#F6F6F1] px-3 text-sm"/>
          </div>

          {myConversations.length === 0 ? (
            <div className="p-6 text-sm text-[#757781]">{t('chat.emptyList')}</div>
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto divide-y divide-[#DCDDD5]">
              {filteredConversations.length===0&&<p className="p-5 text-sm text-[#757781]">{isUrdu?"کوئی بات چیت نہیں ملی۔":"No matching conversations."}</p>}
              {filteredConversations.map((conv) => {
                const otherId =
                  conv.participantIds.find((id) => id !== currentUser?.id) ?? ''
                const unread = messages.filter(
                  (m) =>
                    m.conversationId === conv.id &&
                    currentUser &&
                    !m.readBy.includes(currentUser.id),
                ).length
                const selected = activeConversation?.id === conv.id
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => navigate(`/messages/${conv.id}`)}
                    className={`flex w-full items-start justify-between gap-3 p-4 text-start transition-colors ${
                      selected ? 'bg-[#3044EE] text-[#FFFFFF]' : 'hover:bg-[#F6F6F1]'
                    }`}
                  >
                    <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#E6E8FF] text-[#3044EE] font-bold">{getInitials(conv.participantNames[otherId]??"?")}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-base font-bold">
                        {conv.participantNames[otherId] ?? 'Participant'}
                      </p>
                      <p
                        className={`mt-1 truncate text-xs ${
                          selected ? 'text-[#FFFFFF]/80' : 'text-[#757781]'
                        }`}
                      >
                        {conv.lastMessagePreview.startsWith('Work status: ')?t('booking.statuses.'+conv.lastMessagePreview.slice(13),{defaultValue:conv.lastMessagePreview}):conv.lastMessagePreview==='Voice note'?(isUrdu?'صوتی پیغام':'Voice note'):conv.lastMessagePreview}
                        {conv.bookingId&&<span className="block mt-1 font-bold">{t('booking.statuses.'+(bookings.find(b=>b.id===conv.bookingId)?.status??'Requested'))}</span>}
                      </p>
                    </div>
                    {unread > 0 && (
                      <span className="shrink-0 rounded-full bg-[#DBF86D] px-2.5 py-0.5 text-[10px] font-bold text-[#161822]">
                        {unread}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </aside>

        {/* Chat and structured work agreement */}
        <section
          className={`rr-card relative flex min-h-0 flex-col overflow-hidden lg:col-span-9 ${
            !showThreadOnMobile && myConversations.length > 0 ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {!activeConversation ? (
            <div className="flex flex-1 items-center justify-center p-8 text-center">
              <div>
                <p className="font-display text-xl font-bold">{t('chat.selectPrompt')}</p>
                <p className="mt-1 text-sm text-[#757781]">{t('chat.selectSubtitle')}</p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#DCDDD5] bg-[#FFFFFF] px-4 py-3.5 sm:px-6">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/messages')}
                    aria-label={isUrdu?"واپس":"Back to conversations"}
                    className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-full border border-[#DCDDD5] lg:hidden"
                  >
                    <ArrowLeft className={`h-4 w-4 ${isUrdu ? 'rotate-180' : ''}`} />
                  </button>
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#E6E8FF] text-[#3044EE] font-bold">{getInitials(otherParticipantName)}</span><div className="min-w-0">
                    <h2 className="font-display text-lg font-bold break-words">{otherParticipantName}</h2>
                    {linkedBooking && (
                      <Link
                        to={`/bookings/${linkedBooking.id}`}
                        className="text-xs font-bold text-[#3044EE] underline underline-offset-4"
                      >
                        {linkedBooking.title} (
                        {t(`booking.statuses.${linkedBooking.status}`, {
                          defaultValue: linkedBooking.status,
                        })}
                        )
                      </Link>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleBlockConversation(activeConversation.id)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#DCDDD5] px-3.5 text-xs font-bold hover:border-[#3044EE]"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    <span>{isBlocked ? t('chat.unblock') : t('chat.block')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReportOpen((prev) => !prev)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#DCDDD5] px-3.5 text-xs font-bold hover:border-[#3044EE]"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span>{t('chat.report')}</span>
                  </button>
                </div>
              </div>

              {reportOpen && (
                <form
                  onSubmit={(e) => void handleReportSubmit(e)}
                  className="shrink-0 border-b border-[#DCDDD5] bg-[#F6F6F1] p-4 sm:px-6"
                >
                  <p className="text-xs font-bold uppercase text-[#161822]">
                    {t('chat.reportHeading')}
                  </p>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <select
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="min-h-10 rounded-2xl border border-[#DCDDD5] bg-[#FFFFFF] px-3 text-xs"
                    >
                      <option value="Harassment or abusive language">{isUrdu?"ہراسانی یا بدزبانی":"Harassment or abusive language"}</option>
                      <option value="Misleading pricing or scam attempt">{isUrdu?"دھوکہ دہی یا غلط قیمت":"Misleading pricing or scam attempt"}</option>
                      <option value="Safety concern">{isUrdu?"حفاظت کا مسئلہ":"Safety concern"}</option>
                    </select>
                    <input
                      type="text"
                      value={reportDetails}
                      onChange={(e) => setReportDetails(e.target.value)}
                      placeholder={isUrdu?"تفصیل":"Details"}
                      className="min-h-10 rounded-2xl border border-[#DCDDD5] bg-[#FFFFFF] px-3 text-xs"
                    />
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <button
                      type="submit"
                      className="min-h-9 rounded-full bg-[#3044EE] px-4 text-xs font-bold text-[#FFFFFF]"
                    >
                      {t('chat.reportSubmit')}
                    </button>
                    {reportSuccess && (
                      <span className="text-xs font-bold text-[#3044EE]">
                        {t('chat.reportSent')}
                      </span>
                    )}
                  </div>
                </form>
              )}

              {linkedBooking&&<div className="shrink-0 border-b bg-white px-4 py-2"><button type="button" aria-expanded={detailsOpen||linkedBooking.status==='Requested'} onClick={()=>setDetailsOpen(v=>!v)} className="w-full flex justify-between items-center text-start rounded-xl bg-[#F6F6F1] px-4 py-3 text-sm font-bold"><span>{t('booking.statuses.'+linkedBooking.status)}</span><span className="text-[#3044EE]">{isUrdu?'کام کی تفصیل':'Work details'} ↗</span></button></div>}
              <div className="relative flex min-h-0 flex-1 overflow-hidden">
              {/* Scrollable Messages */}
              <div className="min-h-0 min-w-0 flex-1 space-y-3 overflow-y-auto bg-[#F6F6F1] p-4 sm:p-6">
                {threadMessages.length === 0 ? (
                  <p className="text-sm text-[#757781]">{t('chat.selectSubtitle')}</p>
                ) : (
                  threadMessages.map((msg) => {
                    if(msg.eventStatus)return <div key={msg.id} className="mx-auto max-w-fit rounded-full bg-white border border-[#DCDDD5] px-3 py-2 text-center text-xs font-semibold text-[#686A73]">{t('booking.statuses.'+msg.eventStatus)} · {formatDateTime(msg.createdAt)}</div>
                    const isMine = msg.senderId === currentUser?.id
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[75%] ${
                            isMine
                              ? 'bg-[#3044EE] text-[#FFFFFF]'
                              : 'border border-[#DCDDD5] bg-[#FFFFFF] text-[#161822]'
                          }`}
                        >
                          <p dir="auto" className="whitespace-pre-wrap break-words text-base leading-relaxed">{msg.body}</p>
                          {msg.audioUrl && <audio controls preload="metadata" src={msg.audioUrl} className="mt-2 h-10 max-w-full w-56"/>}
                          {msg.attachmentUrl && (
                            <img
                              src={msg.attachmentUrl}
                              alt="Shared attachment"
                              className="mt-2 max-h-56 w-auto rounded-2xl object-cover"
                            />
                          )}
                        </div>
                        <span className="mt-1 text-[10px] text-[#757781]">
                          {formatDateTime(msg.createdAt)}
                        </span>
                      </div>
                    )
                  })
                )}

                <div ref={endRef} />
              </div>

              {linkedBooking&&<aside className={`min-h-0 overflow-y-auto border-s bg-white p-3 w-full lg:w-[340px] shrink-0 ${detailsOpen||linkedBooking.status==='Requested'||linkedBooking.status==='Confirmed'||linkedBooking.status==='Completed'?'block':'hidden lg:block'} ${detailsOpen||linkedBooking.status==='Requested'?'max-lg:absolute max-lg:inset-x-0 max-lg:top-0 max-lg:bottom-0 max-lg:z-10':'max-lg:hidden'}`}><button type="button" onClick={()=>setDetailsOpen(false)} className={`mb-2 w-full text-end text-sm font-bold text-[#3044EE] lg:hidden ${linkedBooking.status==='Requested'?'hidden':'block'}`}>{isUrdu?'بند کریں':'Back to chat'}</button><JobActions key={linkedBooking.id} booking={linkedBooking} compact/></aside>}
              </div>
              {/* Sticky Virtual-Keyboard-Safe Composer */}
              <form
                onSubmit={(e) => void handleSend(e)}
                className="shrink-0 border-t border-[#DCDDD5] bg-[#FFFFFF] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6"
              >
                {error && <p className="mb-2 text-xs font-semibold text-[#C83232]">{error}</p>}
                {attachment && (
                  <div className="mb-2 flex items-center gap-3">
                    <img src={attachment} alt="Preview" className="h-14 w-14 rounded-2xl object-cover" />
                    <button
                      type="button"
                      onClick={() => setAttachment(undefined)}
                      className="text-xs font-bold text-[#C83232]"
                    >
                      {isUrdu?"تصویر ہٹائیں":"Remove image"}
                    </button>
                  </div>
                )}
                {chatClosed ? <p className="text-sm text-[#757781]">{isUrdu?"درخواست قبول ہونے کے بعد چیٹ کھلے گی۔":"Chat opens after the worker accepts your request."}</p> : isBlocked ? (
                  <p className="text-xs font-semibold text-[#757781]">{t('chat.blockedNotice')}</p>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <VoiceRecorder key={activeConversation.id} disabled={sending} onSend={async voice=>{await sendMessage(activeConversation.id,"",undefined,voice)}}/>
                    <label
                      aria-label={isUrdu?"تصویر شامل کریں":"Attach image"}
                      className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-full border border-[#DCDDD5] hover:border-[#3044EE]"
                    >
                      <ImagePlus className="h-4 w-4 text-[#3044EE]" />
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleAttach}
                        className="sr-only"
                      />
                    </label>
                    <label htmlFor="chat-input" className="sr-only">
                      {t('chat.placeholder')}
                    </label>
                    <input
                      id="chat-input"
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={t('chat.placeholder')}
                      className="min-h-11 min-w-0 flex-1 rounded-full border border-[#DCDDD5] bg-[#F6F6F1] px-4 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={sending||(!draft.trim()&&!attachment)}
                      aria-label={t('chat.send')}
                      className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-[#3044EE] px-4 text-xs font-bold text-[#FFFFFF] hover:bg-[#161822] disabled:opacity-40"
                    >
                      <Send className="h-4 w-4" />
                      <span className="hidden sm:inline">{t('chat.send')}</span>
                    </button>
                  </div>
                )}
              </form>
            </>
          )}
        </section>
      </main>
    </div>
  )
}

