import {useDraftGuard} from '../../../shared/ux/useDraftGuard.js';
import {ask} from '../../../shared/feedback/ActionDialog.jsx';
import Notebook,{asPlan} from "./Notebook.jsx";
import ImageDrop from "../../../shared/exams/ImageDrop.jsx";
import QuestionPreview from "../../../shared/exams/QuestionPreview.jsx";
import { useEffect, useRef, useState } from "react";
import { useCurriculum } from "../../student/application/curriculumContext.js";
import { useDocumentDraft } from "../application/useDocumentDraft.js";
import { bookLabel } from "../domain/navigation.js";
import { teacherRepository } from "../infrastructure/teacherRepository.js";
import LoadDialog from "./LoadDialog.jsx";
import PlatformDialog from "./PlatformDialog.jsx";

const emptyQuestion = () => ({ prompt: "", options: ["", "", ""], correct: 0, explanation: "" });

function EditorForm({ catalog, kind, initial, onClose, onSaved }) {
  const { draft, setDraft, content, setContent, version, clear, reset, dirty } = useDocumentDraft(kind, initial);
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const markSaved=useDraftGuard(dirty,busy);
  const controller = useRef(null);
  useEffect(() => () => controller.current?.abort(), []);
  const books = catalog.books.filter(book => book.grade === Number(draft.grade));
  const book = books.find(book => book.id === draft.book_id), lessons = book?.units.flatMap(unit => unit.lessons) || [];
  const change = (key, value) => setDraft(previous => ({ ...previous, [key]: value, ...(key === "grade" ? { book_id: "", lesson_id: "" } : key === "book_id" ? { lesson_id: "" } : {}) }));
  const updateQuestion = (index, key, value) => setContent(previous => ({ ...previous, questions: previous.questions.map((question, i) => i === index ? { ...question, [key]: value } : question) }));
  async function save(event) {
    event.preventDefault(); if (busy) return;
    if(kind==='plan'&&!asPlan(content).rows.some(row=>row.objective.trim()||row.procedures.trim())){
      setError("أضف هدفًا أو إجراءً واحدًا على الأقل قبل حفظ التحضير.");return;
    }
    if (kind === "assessment" && content.questions.some(q => q.options.length < 2 || q.options.length > 6 || q.options.some(option => !option.trim()) || new Set(q.options.map(option => option.trim())).size !== q.options.length || q.correct < 0 || q.correct >= q.options.length)) { setError("كل سؤال يحتاج خيارين إلى ستة خيارات مختلفة، وتحديد الإجابة الصحيحة."); return; }
    const abort = new AbortController(); controller.current = abort; setBusy(true); setError("");
    const payload = { kind, title: draft.title, grade: Number(draft.grade), book_id: draft.book_id || null, lesson_id: draft.lesson_id || null, content:kind==="plan"?asPlan(content):content, ...(initial?.id ? { version } : {}) };
    try {
      const saved = await teacherRepository.save(initial, payload, abort.signal);
      markSaved();
      clear();
      onSaved(saved);
    } catch (failure) { if (failure.name !== "AbortError") setError(failure.message); }
    finally { if (!abort.signal.aborted) setBusy(false); }
  }
  if(kind==="plan"){
    const lesson=lessons.find(l=>l.id===draft.lesson_id);
    if(!lesson)return <PlatformDialog title="الدرس غير متاح" onClose={onClose}>راجعي الدرس المرتبط بالتحضير.</PlatformDialog>;
    return <Notebook book={book} lesson={lesson} title={draft.title} setTitle={v=>change('title',v)}
      value={content} onChange={setContent} onSave={save} onClose={onClose} busy={busy} error={error}/>;
  }
  return <PlatformDialog title={`${initial?.id ? "تعديل" : "إنشاء"} ${kind === "plan" ? "تحضير درس" : "اختبار"}`} onClose={onClose} wide>
    <form className="platform-form" onSubmit={save}>
      <label>العنوان<input required minLength={2} maxLength={180} value={draft.title} onChange={e => change("title", e.target.value)} /></label>
      <label>الصف<select value={draft.grade} onChange={e => change("grade", Number(e.target.value))}>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label>
      <label>الكتاب{kind === "assessment" && " (اختياري)"}<select required={kind === "plan"} value={draft.book_id || ""} onChange={e => change("book_id", e.target.value)}><option value="">اختر الكتاب</option>{books.map(book => <option key={book.id} value={book.id}>{bookLabel(book)}</option>)}</select></label>
      <label>الدرس{kind === "assessment" && " (اختياري)"}<select required={kind === "plan"} disabled={!book} value={draft.lesson_id || ""} onChange={e => change("lesson_id", e.target.value)}><option value="">اختر الدرس</option>{lessons.map(lesson => <option key={lesson.id} value={lesson.id}>{lesson.title}</option>)}</select></label>
      <>
        <label>تعليمات الاختبار<textarea maxLength={2000} value={content.instructions} onChange={e => setContent({ ...content, instructions: e.target.value })} /></label>
        {content.questions.map((question, index) => <fieldset key={index}><legend>السؤال {index + 1}</legend>
          <label>نوع السؤال<select value={question.type || 'mcq'} onChange={e => setContent(previous => ({ ...previous, questions: previous.questions.map((q, i) => i === index ? { ...q, type: e.target.value, options: e.target.value === 'true_false' ? ['صح', 'خطأ'] : ['', '', '', ''], correct: -1 } : q) }))}><option value="mcq">اختيار من متعدد</option><option value="true_false">صح أو خطأ</option></select></label>
          <label>علامة السؤال<input type="number" min={1} max={100} value={question.points ?? 1} onChange={e => updateQuestion(index, 'points', Number(e.target.value))} /></label>
          <p>للصيغ الرياضية استخدم {'$\\frac{1}{2} + x^2$'}.</p>
          <ImageDrop q={question} patch={changes=>setContent(old=>({...old,questions:old.questions.map((q,i)=>index===i?{...q,...changes}:q)}))}/>
          <label>نص السؤال<textarea required maxLength={1500} value={question.prompt} onChange={e => updateQuestion(index, "prompt", e.target.value)} /></label>
          <label>الخيارات — خيار في كل سطر<textarea disabled={question.type === "true_false"} required maxLength={3005} rows={4} value={question.options.join("\n")} onChange={e => updateQuestion(index, "options", e.target.value.split("\n"))} /></label>
          <label>الإجابة الصحيحة<select value={question.correct} onChange={e => updateQuestion(index, "correct", Number(e.target.value))}><option value={-1}>اختر الإجابة الصحيحة</option>{question.options.map((option, i) => <option key={i} value={i}>{i + 1}. {option.slice(0, 50) || "خيار فارغ"}</option>)}</select></label>
          <label>تفسير الإجابة (اختياري)<textarea maxLength={2000} value={question.explanation} onChange={e => updateQuestion(index, "explanation", e.target.value)} /></label>
          <QuestionPreview question={question} />
          {content.questions.length > 1 && <button className="student-secondary-button" type="button" onClick={() => setContent({ ...content, questions: content.questions.filter((_, i) => i !== index) })}>حذف السؤال {index + 1}</button>}
        </fieldset>)}
        <button className="student-secondary-button" type="button" onClick={() => setContent({ ...content, questions: [...content.questions, emptyQuestion()] })}>إضافة سؤال ({content.questions.length})</button>
      </>
      {error && <p role="alert">{error}</p>}<button className="student-primary-button" disabled={busy}>{busy ? "جاري الحفظ…" : "حفظ"}</button>
      <button className="student-secondary-button" type="button" disabled={busy} onClick={async()=>{if(await ask('ستُحذف التغييرات التي لم تحفظها.','تجاهل التغييرات'))reset();}}>تجاهل المسودة والبدء من جديد</button>
    </form>
  </PlatformDialog>;
}

export default function DocumentEditor(props) {
  const state = useCurriculum();
  return state.catalog ? <EditorForm {...props} catalog={state.catalog} /> : <LoadDialog state={state} onClose={props.onClose} />;
}
