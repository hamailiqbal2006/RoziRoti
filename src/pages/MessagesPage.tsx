import { ArrowLeft, Ban, Flag, ImagePlus, Send, Search, MessageCircle, MoreVertical, X, CheckCheck } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { SiteHeader } from '../components/layout/SiteHeader'
import { useApp } from '../context/useApp'
import { VoiceRecorder } from '../components/chat/VoiceRecorder'
import { VoiceMessage } from '../components/chat/VoiceMessage'
import { Dialog } from '../components/feedback/Dialog'
import { useDialog } from '../components/feedback/useDialog'
import { JobActions } from '../components/jobs/JobActions'
import { getInitials } from '../lib/formatting'

export function MessagesPage() {
  const { t, i18n } = useTranslation()
  const {ask,busy:dialogBusy}=useDialog()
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

  const [filter,setFilter]=useState<'all'|'unread'|'active'>('all')
  const [voiceActive,setVoiceActive]=useState(false)
  const [menuOpen,setMenuOpen]=useState(false)
  const [lightbox,setLightbox]=useState<string|null>(null)
  const [search,setSearch]=useState('')
  const [sending,setSending]=useState(false)
  const [draft, setDraft] = useState('')
  const [attachment, setAttachment] = useState<string | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('Harassment or abusive language')
  const [reportDetails, setReportDetails] = useState('')
  const [reportPending,setReportPending]=useState(false)
  const [reportError,setReportError]=useState('')
  const endRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (activeConversation && currentUser && (conversationId||window.innerWidth>=1024) && threadMessages.some(m=>!m.readBy.includes(currentUser.id))) markConversationRead(activeConversation.id)
  }, [activeConversation, threadMessages, currentUser, markConversationRead,conversationId])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [threadMessages.length,activeConversation?.id])

  useEffect(()=>{const timer=window.setTimeout(()=>{setDraft('');setAttachment(undefined);setError(null);setReportOpen(false);setVoiceActive(false);setMenuOpen(false);setLightbox(null)},0);return ()=>clearTimeout(timer)},[activeConversation?.id])

  const handleAttach = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value=''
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
    if(reportPending)return
    setReportPending(true);setReportError('')
    try{await submitReport(otherId,reportReason,reportDetails,activeConversation.id);setReportOpen(false);setReportDetails('');void ask({title:c('Report sent','رپورٹ بھیج دی گئی'),description:c('Our moderation team will review your report.','ہماری ٹیم آپ کی رپورٹ کا جائزہ لے گی۔'),confirmLabel:c('Got it','ٹھیک ہے'),notice:true})}
    catch(err){setReportError(err instanceof Error?err.message:c('Could not send report.','رپورٹ نہیں بھیجی جا سکی۔'))}
    finally{setReportPending(false)}
  }

  const otherParticipantId =
    activeConversation && currentUser
      ? activeConversation.participantIds.find((id) => id !== currentUser.id) ?? ''
      : ''
  const otherParticipantName =
    activeConversation?.participantNames[otherParticipantId] ?? 'Participant'

  const noticeSeen=useRef(new Set<string>())
  const textFirst=!!activeConversation?.textFirstParticipantIds?.includes(otherParticipantId)
  useEffect(()=>{
    if(!textFirst||!activeConversation||!currentUser||dialogBusy||(!conversationId&&window.innerWidth<1024))return
    const key=currentUser.id+':'+activeConversation.id
    if(noticeSeen.current.has(key))return
    noticeSeen.current.add(key)
    void ask({title:isUrdu?'تحریری بات چیت بہتر ہے':'Text communication preferred',description:'This person prefers written messages because of a hearing-related need. Please communicate clearly and respectfully.',urduDescription:'یہ شخص سماعت میں دشواری کی وجہ سے تحریری پیغامات کو ترجیح دیتا ہے۔ براہ کرم احترام سے واضح الفاظ میں لکھیں۔',confirmLabel:isUrdu?'ٹھیک ہے':'Got it',notice:true})
  },[textFirst,activeConversation,currentUser,dialogBusy,conversationId,ask,isUrdu])
  const filteredConversations=myConversations.filter(conv=>{if(filter==='unread'&&!messages.some(m=>m.conversationId===conv.id&&!m.readBy.includes(currentUser?.id??'')))return false;if(filter==='active'&&(!conv.bookingId||['Completed','Rejected','Cancelled'].includes(bookings.find(b=>b.id===conv.bookingId)?.status??'')))return false;const id=conv.participantIds.find(x=>x!==currentUser?.id)??'';return (conv.participantNames[id]??'').toLowerCase().includes(search.toLowerCase())||conv.lastMessagePreview.toLowerCase().includes(search.toLowerCase())})
  const isBlocked = Boolean(activeConversation && activeConversation.blockedBy.length > 0)
  const ownBlocked=!!currentUser&&!!activeConversation?.blockedBy.includes(currentUser.id)
  const chatClosed=!!linkedBooking&&['Requested','Rejected','Cancelled'].includes(linkedBooking.status)
  const c=(en:string,ur:string)=>isUrdu?ur:en
  const showThreadOnMobile = Boolean(conversationId && activeConversation)

  return (
    <div className="flex h-dvh flex-col bg-[#F6F6F1] text-[#161822]">
      <SiteHeader />

      <main className="mx-auto grid min-h-0 w-full max-w-[1680px] flex-1 grid-cols-1 gap-0 px-2 pt-20 pb-2 sm:px-4 sm:pt-24 sm:pb-4 lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* Conversation List */}
        <aside
          className={`flex min-h-0 flex-col overflow-hidden rounded-[24px] bg-white border border-[#E0E2DC] lg:rounded-e-none lg:border-e-0 lg:self-stretch ${
            showThreadOnMobile ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="px-5 pt-6 pb-3">
            <h1 className="font-display text-3xl font-bold tracking-tight">{t('chat.title')}</h1>
            <div className="relative mt-5"><Search className="absolute start-3 top-3.5 size-4 text-[#777A87]"/><input aria-label={c('Search conversations','پیغامات تلاش کریں')} value={search} onChange={e=>setSearch(e.target.value)} placeholder={c('Search conversations','پیغامات تلاش کریں')} className="min-h-12 w-full rounded-xl bg-[#F3F4F0] ps-10 pe-3 text-sm outline-none focus:ring-2 focus:ring-[#3044EE]/30"/></div>
            <div className="mt-3 flex gap-2">{(['all','unread','active'] as const).map(f=><button key={f} type="button" aria-pressed={filter===f} onClick={()=>setFilter(f)} className={`rounded-full px-3 py-2 text-xs font-bold ${filter===f?'bg-[#DBF86D] text-[#161822]':'bg-[#F3F4F0] text-[#686A73]'}`}>{f==='all'?c('All','تمام'):f==='unread'?c('Unread','نئے پیغامات'):c('Active jobs','جاری کام')}</button>)}</div>
          </div>
          {myConversations.length === 0 ? (
            <div className="p-6 text-sm text-[#757781]">{t('chat.emptyList')}</div>
          ) : (
            <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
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
                    className={`relative flex w-full items-start justify-between gap-3 rounded-2xl px-3 py-4 text-start transition-colors ${
                      selected ? 'bg-[#E9ECFF] text-[#161822]' : 'hover:bg-[#F6F6F1]'
                    }`}
                  >
                    <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#E6E8FF] text-[#3044EE] font-bold">{getInitials(conv.participantNames[otherId]??"?")}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm font-bold">
                        {conv.participantNames[otherId] ?? 'Participant'}
                      </p>
                      <p
                        className={`mt-1 truncate text-xs ${
                          selected ? 'text-[#4C5267]' : 'text-[#757781]'
                        }`}
                      >
                        {(()=>{const m=messages.filter(x=>x.conversationId===conv.id&&!x.eventStatus).sort((a,b)=>b.createdAt.localeCompare(a.createdAt))[0];return m?.audioUrl?c('Voice note','صوتی پیغام'):m?.attachmentUrl?(!m.body||m.body==='Shared an image attachment.'?c('Photo','تصویر'):m.body):m?.body||c('No messages yet','ابھی کوئی پیغام نہیں')})()}
                        {conv.bookingId&&<span className="block mt-1 font-bold">{t('booking.statuses.'+(bookings.find(b=>b.id===conv.bookingId)?.status??'Requested'))}</span>}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2"><span className="text-[10px] text-[#757781]">{new Date(conv.lastMessageAt).toLocaleTimeString(isUrdu?'ur-PK':'en-PK',{hour:'numeric',minute:'2-digit'})}</span>{unread > 0 && (
                      <span className="shrink-0 rounded-full bg-[#DBF86D] px-2.5 py-0.5 text-[10px] font-bold text-[#161822]">
                        {unread}
                      </span>
                    )}</div>
                  </button>
                )
              })}
            </div>
          )}
        </aside>

        {/* Chat and structured work agreement */}
        <section
          className={`relative flex min-h-0 flex-col overflow-hidden rounded-[24px] border border-[#E0E2DC] bg-white lg:rounded-s-none ${
            !showThreadOnMobile && myConversations.length > 0 ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {!activeConversation ? (
            <div className="flex flex-1 items-center justify-center p-8 text-center">
              <div>
                <MessageCircle className="mx-auto mb-4 size-12 text-[#3044EE]"/>
                <p className="font-display text-xl font-bold">{t('chat.selectPrompt')}</p>
                <p className="mt-1 text-sm text-[#757781]">{t('chat.selectSubtitle')}</p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#ECEDE7] bg-white px-3 py-3 sm:px-5">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/messages')}
                    aria-label={isUrdu?"واپس":"Back to conversations"}
                    className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-full border border-[#DCDDD5] lg:hidden"
                  >
                    <ArrowLeft className={`h-4 w-4 ${isUrdu ? 'rotate-180' : ''}`} />
                  </button>
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#E6E8FF] text-[#3044EE] font-bold">{getInitials(otherParticipantName)}</span><div className="min-w-0">
                    <h2 className="font-display text-lg font-bold break-words">{otherParticipantName}</h2>
                    {linkedBooking && (
                      <Link
                        to={`/bookings/${linkedBooking.id}`}
                        className="text-xs font-medium text-[#757781]"
                      >
                        {c('View request','درخواست دیکھیں')} ↗
                      </Link>
                    )}
                  </div>
                </div>

                <div className="relative"><button type="button" aria-label={c('Conversation options','مزید اختیارات')} aria-expanded={menuOpen} onClick={()=>setMenuOpen(v=>!v)} className="grid size-10 place-items-center rounded-full hover:bg-[#F3F4F0]"><MoreVertical className="size-5"/></button>{menuOpen&&<div className="absolute end-0 top-12 z-20 w-44 rounded-2xl border bg-white p-1.5 shadow-lg"><button type="button" onClick={()=>{setMenuOpen(false);void ask({title:ownBlocked?c('Unblock conversation?','چیٹ بحال کریں؟'):c('Block conversation?','چیٹ بلاک کریں؟'),description:ownBlocked?c('Remove your block on this person.','اپنی طرف سے بلاک ختم کریں۔'):c('This person will no longer be able to message you.','یہ شخص آپ کو مزید پیغامات نہیں بھیج سکے گا۔'),confirmLabel:ownBlocked?t('chat.unblock'):t('chat.block'),danger:!ownBlocked}).then(ok=>{if(ok)toggleBlockConversation(activeConversation.id)})}} className="flex w-full items-center gap-2 rounded-xl p-3 text-start text-sm font-semibold hover:bg-[#F3F4F0]"><Ban className="size-4"/>{ownBlocked?t('chat.unblock'):t('chat.block')}</button><button type="button" onClick={()=>{setReportError('');setReportOpen(true);setMenuOpen(false)}} className="flex w-full items-center gap-2 rounded-xl p-3 text-start text-sm font-semibold hover:bg-[#F3F4F0]"><Flag className="size-4"/>{t('chat.report')}</button></div>}</div>
              </div>

              {reportOpen && <Dialog title={t('chat.reportHeading')} description={c('Tell us what happened. Your report goes to our moderation team.','ہمیں بتائیں کیا ہوا۔ آپ کی رپورٹ ہماری ٹیم کو بھیجی جائے گی۔')} icon={<Flag/>} onDismiss={()=>{if(!reportPending)setReportOpen(false)}}>
                 <form onSubmit={e=>void handleReportSubmit(e)} className="mt-5 grid gap-3">
                 <label className="grid gap-2 text-sm font-bold">{c('Reason','وجہ')}<select value={reportReason} onChange={e=>setReportReason(e.target.value)} className="min-h-12 w-full rounded-xl border bg-[#F6F6F1] p-3 text-sm font-normal">
                 <option value="Harassment or abusive language">{c('Harassment or abusive language','ہراسانی یا بدزبانی')}</option>
                 <option value="Misleading pricing or scam attempt">{c('Misleading pricing or scam attempt','دھوکہ دہی یا غلط قیمت')}</option>
                 <option value="Safety concern">{c('Safety concern','حفاظت کا مسئلہ')}</option>
                 </select></label>
                 <label className="grid gap-2 text-sm font-bold">{c('Details (optional)','تفصیل (اختیاری)')}<textarea maxLength={1500} rows={3} value={reportDetails} onChange={e=>setReportDetails(e.target.value)} className="w-full rounded-xl border bg-[#F6F6F1] p-3 font-normal"/></label>
                 {reportError&&<p role="alert" className="text-sm text-red-700">{reportError}</p>}
                 <div className="mt-2 flex gap-3"><button type="button" disabled={reportPending} onClick={()=>setReportOpen(false)} className="min-h-12 flex-1 rounded-2xl border font-bold">{c('Go back','واپس')}</button><button type="submit" disabled={reportPending} className="min-h-12 flex-1 rounded-2xl bg-[#3044EE] px-3 font-bold text-white disabled:opacity-50">{reportPending?c('Sending…','بھیجا جا رہا ہے…'):t('chat.reportSubmit')}</button></div>
                 </form></Dialog>}

              {linkedBooking&&<div className="shrink-0 border-b border-[#E1E4DA] bg-[#F9FAF5]"><JobActions key={linkedBooking.id} booking={linkedBooking} compact/></div>}
              <div className="relative flex min-h-0 flex-1 overflow-hidden">
              {/* Scrollable Messages */}
              <div className="min-h-0 min-w-0 flex-1 space-y-3 overflow-y-auto bg-[#F4F5F0] p-3 sm:p-6 [background-image:radial-gradient(#D9DCD1_0.7px,transparent_0.7px)] [background-size:20px_20px]">
                {threadMessages.length === 0 ? (
                  <p className="text-sm text-[#757781]">{t('chat.selectSubtitle')}</p>
                ) : (
                  threadMessages.map((msg,index) => {
                    const mine=msg.senderId===currentUser?.id, day=new Date(msg.createdAt).toDateString()
                    const newDay=index===0||new Date(threadMessages[index-1].createdAt).toDateString()!==day
                    const dateLabel=new Date(msg.createdAt).toLocaleDateString(isUrdu?'ur-PK':'en-PK',{day:'numeric',month:'short',year:'numeric'})
                    const stamp=new Date(msg.createdAt).toLocaleTimeString(isUrdu?'ur-PK':'en-PK',{hour:'numeric',minute:'2-digit'})
                    const plain=msg.body!=='Voice note'&&msg.body!=='Shared an image attachment.'
                    return <div key={msg.id}>
                    {newDay&&<div className="mx-auto mb-4 w-fit rounded-full bg-white/90 px-3 py-1.5 text-[11px] font-medium text-[#757781]">{dateLabel}</div>}
                    {msg.eventStatus?<div className="mx-auto w-fit rounded-full bg-white/90 px-3 py-2 text-xs font-semibold text-[#686A73]">{t('booking.statuses.'+msg.eventStatus)} · {stamp}</div>:
                    <div className={`flex flex-col ${mine?'items-end':'items-start'}`}>
                    <div className={`max-w-[88%] shadow-[0_2px_6px_#16182208] rounded-[20px] ${mine?'rounded-ee-md bg-[#3044EE] text-white':'rounded-es-md bg-white text-[#161822]'} ${msg.attachmentUrl?'p-1.5':'px-3.5 py-2.5'}`}>
                      {msg.attachmentUrl&&<button type="button" aria-label={c('View full image','تصویر دیکھیں')} onClick={()=>setLightbox(msg.attachmentUrl!)} className="block max-w-full overflow-hidden rounded-[15px]"><img src={msg.attachmentUrl} alt={c('Shared image','تصویر')} loading="lazy" className="max-h-72 max-w-[min(310px,65vw)] w-auto object-contain bg-black/5"/></button>}
                      {plain&&<p dir="auto" className={`whitespace-pre-wrap break-words text-[15px] leading-relaxed ${msg.attachmentUrl?'px-2 pt-2':''}`}>{msg.body}</p>}
                      {msg.audioUrl&&<VoiceMessage src={msg.audioUrl} duration={msg.audioDurationSeconds} mine={mine}/>}
                      <div className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${mine?'text-white/70':'text-[#757781]'} ${msg.attachmentUrl?'px-2 pb-1':''}`}>{stamp}{mine&&<CheckCheck className={`size-3.5 ${msg.readBy.some(id=>id!==currentUser?.id)?'text-[#DBF86D]':'text-white/60'}`}/>}</div>
                    </div></div>}</div>
                  })
                )}
                <div ref={endRef} />
              </div>

              </div>
              {/* Sticky Virtual-Keyboard-Safe Composer */}
              <form
                onSubmit={(e) => void handleSend(e)}
                className="shrink-0 border-t border-[#DCDDD5] bg-[#FFFFFF] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6"
              >
                {error && <p className="mb-2 text-xs font-semibold text-[#C83232]">{error}</p>}
                {attachment && <div className="mb-3 flex items-center gap-3 rounded-2xl bg-[#F3F4F0] p-2"><button type="button" onClick={()=>setLightbox(attachment)} className="shrink-0"><img src={attachment} alt={c('Image preview','تصویر کا پیش منظر')} className="h-20 w-20 rounded-xl object-cover"/></button><div className="min-w-0 flex-1"><p className="font-bold text-sm">{c('Image ready to send','تصویر بھیجنے کے لیے تیار')}</p><p className="text-xs text-[#686A73]">{c('Add an optional caption below.','نیچے اختیاری تفصیل لکھیں۔')}</p></div><button type="button" aria-label={c('Remove image','تصویر ہٹائیں')} onClick={()=>setAttachment(undefined)} className="grid size-10 place-items-center rounded-full bg-white"><X className="size-5"/></button></div>}
                {chatClosed ? <p className="text-sm text-[#757781]">{linkedBooking?.status==='Requested'?c('Chat opens after the worker accepts your request.','درخواست قبول ہونے کے بعد چیٹ کھلے گی۔'):c('This request is closed.','درخواست بند ہے۔')}</p> : isBlocked ? <p className="text-sm text-[#757781]">{t('chat.blockedNotice')}</p> : <div className="flex items-center gap-2">
                {!voiceActive&&<><label aria-label={c('Attach image','تصویر شامل کریں')} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl bg-[#F3F4F0] text-[#3044EE] hover:bg-[#E9ECFF]"><ImagePlus className="size-5"/><input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleAttach} className="sr-only"/></label><label htmlFor="chat-input" className="sr-only">{t('chat.placeholder')}</label><input id="chat-input" value={draft} onChange={e=>setDraft(e.target.value)} placeholder={attachment?c('Add caption…','تفصیل لکھیں…'):t('chat.placeholder')} className="min-h-12 min-w-0 flex-1 rounded-2xl bg-[#F3F4F0] px-4 text-sm outline-none focus:ring-2 focus:ring-[#3044EE]/30"/></>}
                {(!draft.trim()&&!attachment||voiceActive)?<VoiceRecorder key={activeConversation.id} disabled={sending} onActiveChange={setVoiceActive} onSend={async voice=>{await sendMessage(activeConversation.id,'',undefined,voice)}}/>:<button type="submit" disabled={sending} aria-label={t('chat.send')} className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#3044EE] text-white disabled:opacity-40"><Send className="size-5"/></button>}
                </div>}
              </form>
            </>
          )}
        </section>
      </main>
      {lightbox&&<div role="dialog" aria-modal="true" aria-label={c("Image preview","تصویر")} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4" onClick={()=>setLightbox(null)}><button type="button" autoFocus aria-label={c("Close image","تصویر بند کریں")} className="absolute end-5 top-5 grid size-12 place-items-center rounded-full bg-white/15 text-white" onClick={()=>setLightbox(null)} onKeyDown={e=>{if(e.key==="Escape")setLightbox(null)}}><X/></button><img src={lightbox} alt={c("Full size image","مکمل تصویر")} className="max-h-[88dvh] max-w-full rounded-2xl object-contain" onClick={e=>e.stopPropagation()}/></div>}
    </div>
  )
}

