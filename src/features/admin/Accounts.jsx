import PanelState from '../../shared/ux/PanelState.jsx';
import IssueRecovery from './IssueRecovery.jsx';
import { Feedback, ask } from '../../shared/feedback/ActionDialog.jsx';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { cmsRequest } from './api.js';
import { useCmsData } from './useCmsData.js';
import { Pager } from './Team.jsx';

const roles={student:'طالب',parent:'ولي أمر',teacher:'معلّم',admin:'مدير',content_editor:'مدخل بيانات',supervisor:'مشرف'};
const label=a=>a.name+' (@'+a.username+')';

function ParentPicker({row,save,busy}){
  const current=row.family.find(link=>link.relation==='parent');
  const [q,setQ]=useState(''), [offset,setOffset]=useState(0);
  const {data,error}=useCmsData('/api/cms/accounts?role=parent&active=true&q='+encodeURIComponent(q)+'&offset='+offset);
  async function transfer(next){
    const message=next?'سيتمكن ولي الأمر الجديد من متابعة النتائج وتعديل بيانات الطالب وكلمة مروره.':'سيفقد ولي الأمر صلاحية متابعة الطالب.';
    if(await ask('تغيير ربط '+label(row)+'\nمن '+(current?label(current):'بدون ربط')+' إلى '+(next?label(next):'بدون ربط')+'\n'+message+' تأكّدي من هوية ولي الأمر قبل المتابعة.'))
      save('/parent','PUT',{previous:current?.id??null,parent:next?.id??null});
  }
  return <section><h3>ربط ولي الأمر</h3>
    {current?<p>{label(current)} <button disabled={busy} onClick={()=>transfer(null)}>فك الربط</button></p>:<p>غير مرتبط حاليًا</p>}
    <label>ابحث عن ولي أمر بالاسم أو اسم المستخدم<input maxLength={100} value={q} onChange={e=>{setQ(e.target.value);setOffset(0);}}/></label>
    {error&&<Feedback message={error}/>}
    {data?.items.filter(p=>p.id!==row.id&&p.id!==current?.id).map(p=><div className="wm-line" key={p.id}><span>{label(p)}</span>
      <button disabled={busy||p.family.filter(f=>f.relation==='child').length>=5} onClick={()=>transfer(p)}>{current?'نقل':'ربط'} · {p.family.filter(f=>f.relation==='child').length}/5</button></div>)}
    {data&&<Pager offset={offset} total={data.total} setOffset={setOffset}/>}</section>;
}

function AccountEditor({row,close,done,find}){
  const {data,error}=useCmsData('/api/cms/accounts/'+row.id+'/classes');
  const [busy,setBusy]=useState(false),[failure,setFailure]=useState('');
  async function save(path,method,body){
    if(busy)return;
    setBusy(true);setFailure('');
    try{await cmsRequest('/api/cms/accounts/'+row.id+path,{method,body});done();}
    catch(e){setFailure(e.message);setBusy(false);}
  }
  async function submit(e){
    e.preventDefault();
    const form=new FormData(e.currentTarget);
    if(await ask('حفظ تعديلات '+label(row)+'؟ عند التغيير تنتهي جلسات الحساب الحالية.'))
      save('','PATCH',{name:form.get('name'),email:form.get('email').trim()||null,active:form.has('active'),version:row.version});
  }
  return <section className="cms-panel wm-edit">
    <div className="wm-line"><h2>{label(row)}</h2><button disabled={busy} onClick={close}>إغلاق</button></div>
    <p>رقم الحساب {row.id} · تاريخ الإنشاء {new Date(row.created).toLocaleDateString('ar-MA-u-nu-latn')}</p>
    {row.roles.some(r=>['admin','supervisor'].includes(r))?<p>حساب إدارة محمي</p>:<form onSubmit={submit} className="cms-editor">
      <label>الاسم الكامل<input name="name" required minLength={2} maxLength={150} defaultValue={row.name}/></label>
      <label>البريد الإلكتروني<input dir="ltr" name="email" type="email" maxLength={255} defaultValue={row.email||''}/></label>
      <label className="cms-inline-check"><input type="checkbox" name="active" defaultChecked={row.active}/> حساب مفعّل</label>
      <button className="cms-primary" disabled={busy}>حفظ بيانات الحساب</button></form>}
    {row.active && row.roles.length > 0 && row.roles.every(role => ['student','teacher','parent'].includes(role)) &&
      <IssueRecovery key={row.id+':'+row.version} row={row}/>}
    {failure&&<Feedback message={failure} clear={setFailure} tone="error"/>}
    {row.roles.includes('parent')&&<><h3>الأبناء المرتبطون</h3>{row.family.filter(l=>l.relation==='child').map(c=><button key={c.id} onClick={()=>find(c.username)}>{label(c)} ←</button>)}</>}
    {error&&<Feedback message={error}/>}
    {!!data?.length&&<><h3>الشعب المرتبطة</h3>{data.map(r=><p key={r.id}>{r.name} · {r.teacher} · {r.archived?'مؤرشفة':r.approved===null?'مالك الشعبة':r.approved?'عضوية مقبولة':'طلب معلّق'}</p>)}</>}
    {row.roles.includes('student')&&row.roles.length===1&&<ParentPicker row={row} save={save} busy={busy}/>}
  </section>;
}

function AccountSearch({initial, commit}) {
  const [draft, setDraft] = useState(initial);
  const latest = useRef(commit);
  useEffect(() => { setDraft(initial); }, [initial]);
  useEffect(() => { latest.current = commit; }, [commit]);
  useEffect(() => {
    if (draft === initial) return;
    const timer = setTimeout(() => latest.current(draft), 250);
    return () => clearTimeout(timer);
  }, [draft, initial]);
  return <input aria-label="بحث الحسابات" placeholder="اسم، اسم مستخدم، بريد…" value={draft} maxLength={100} onChange={e=>setDraft(e.target.value)}/>;
}

export default function Accounts(){
  const [params,setParams]=useSearchParams();
  const [selected,select]=useState(null),[version,refresh]=useState(0),[notice,setNotice]=useState('');
  const {data,error,loading}=useCmsData('/api/cms/accounts?'+params,version,0);
  const update=(key,value)=>{
    const next=new URLSearchParams(params);
    if(key!=='offset')next.delete('offset');
    if(value)next.set(key,value);else next.delete(key);
    select(null);setNotice('');setParams(next,{replace:true});
  };
  return <><h1>المستخدمون والحسابات</h1>
    {notice&&<Feedback message={notice} clear={setNotice} tone="success"/>}
    {selected?<AccountEditor row={selected} close={()=>select(null)} find={q=>{select(null);setParams({q});}} done={()=>{select(null);refresh(version+1);setNotice('تم حفظ التغيير وتسجيل العملية.');}}/>:<section className="cms-panel">
    <div className="cms-filters">
      <AccountSearch initial={params.get('q')||''} commit={value=>update('q',value)}/>
      <select aria-label="الدور" value={params.get('role')||''} onChange={e=>update('role',e.target.value)}><option value="">جميع الأدوار</option>{(data?.roles||Object.keys(roles)).map(r=><option key={r} value={r}>{roles[r]||r}</option>)}</select>
      <select aria-label="حالة الحساب" value={params.get('active')||''} onChange={e=>update('active',e.target.value)}><option value="">كل الحالات</option><option value="true">مفعّل</option><option value="false">موقوف</option></select>
    </div>
    {loading&&<PanelState title="جاري التحميل…"/>}{error&&<PanelState kind="error" title={error} retry={()=>refresh(v=>v+1)}/>}
    {data && !data.items.length && <PanelState kind="empty" title="لا توجد حسابات مطابقة">
      {params.size>0 && <button type="button" onClick={()=>setParams({})}>إزالة الفلاتر</button>}</PanelState>}
    {!!data?.items.length && <div className="cms-table-wrap" tabIndex={0} role="region" aria-label="الحسابات"><table><thead><tr><th>الحساب</th><th>الدور</th><th>العائلة</th><th>الحالة</th><th>إجراء</th></tr></thead><tbody>
    {data?.items.map(u=><tr key={u.id}><td>{u.name}<small dir="ltr">@{u.username}</small></td><td>{u.roles.map(r=>roles[r]||r).join('، ')}</td>
      <td>{u.family.map(f=><div key={f.id}>{f.relation==='parent'?'ولي الأمر':'الطالب'} · {f.name}</div>)}{!u.family.length&&'—'}</td>
      <td>{u.active?'مفعّل':'موقوف'}</td><td><button onClick={()=>{setNotice('');select(u);}}>إدارة</button></td></tr>)}
    </tbody></table></div>}{data&&<Pager offset={Number(params.get('offset'))||0} total={data.total} setOffset={n=>update('offset',n)}/>}</section>}</>;
}
