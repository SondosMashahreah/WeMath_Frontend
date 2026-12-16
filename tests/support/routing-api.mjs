// HTTP boundary fixtures. Backend tests verify real API authorization separately.
export const student = { id: 2, username: 'student.one', full_name: 'الطالب الأول', roles: ['student'], grade: 1 };
const parent = { id: 1, username: 'parent.one', full_name: 'ولي الأمر', roles: ['parent'], grade: null };
const teacher = { id: 20, username: 'teacher.one', full_name: 'المعلّم', role: 'teacher', school: '' };
export const books = [1, 2].map(grade => ({ id: `book${grade}`, grade, semester: 1, title: `كتاب ${grade}`, period_label: 'الفصل الأول', source_url: `https://example.org/book${grade}.pdf`, units: [{ id: `unit${grade}`, number_in_book: 1, title: 'وحدة الأعداد', lessons: [1, 2].map(i => ({ id: `lesson${grade}-${i}`, position: i, title: `درس ${grade}-${i}` })) }] }));
const children = [student, { ...student, id: 3, full_name: 'الطالب الثاني', username: 'student.two' }];
const entries = ['workshops', 'competitions', 'initiatives', 'teacher_resources'].flatMap(section => Array.from({ length: 8 }, (_, i) => ({ id: `${section}-${i}`, section, category: section === 'teacher_resources' ? 'activities' : section === 'initiatives' ? 'schools' : 'scientific', title: `مادة ${section} ${i}`, body: 'تفاصيل المادة التجريبية', summary: '', is_demo: true, archived: false, event_date: '2026-11-10', source_url: null })));
const ok = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
export function installRoutingAPI({ studentProfile = student, catalog = books } = {}) {
  const calls = [], documents = new Map(); let capacity = 2;
  const original = globalThis.fetch;
  globalThis.fetch = async (address, options = {}) => {
    options.signal?.throwIfAborted();
    const url = new URL(address), path = url.pathname, method = options.method || 'GET', body = options.body ? JSON.parse(options.body) : null, token = options.headers?.Authorization?.replace('Bearer ', '');
    calls.push({ path, search: url.search, method, body, token });
    if (path==='/api/insights/signal') return ok({ok:true});
    if (path==='/api/insights/presence') return ok({2:{seconds:80,last_signal:'2026-12-12T09:00:00Z'}});
    if (path.startsWith('/api/insights/')) {
      const period={start:'2026-12-06',end:'2026-12-12',submitted:1};
      return ok({weekly:{current:period,previous:{...period,submitted:0}},tips:['خطوة من التقرير'],
        notices:[{key:'test',kind:'today',text:'واجب تجريبي',target:'#task-8',read:body?.keys?.includes('test')||false}]});
    }
    if (path === '/api/curriculum/catalog') return ok({ books: catalog });
    if (path === '/api/learning/activities/dashboard') return ok({
      grade:studentProfile.grade,summary:{completed:1,in_progress:1,lessons_completed:0,active_seconds:90},
      resume:[{title:'تجربة الجمع',activity:'game',lesson_id:'lesson1-1',book_id:'book1',unit_id:'unit1',resource_key:'teacher-game-3',status:'started'}],
      units:[{id:'unit1',book_id:'book1',title:'وحدة الأعداد',published:2,completed:1,lessons_completed:0,lessons:1,items:[{id:'lesson1-1',title:'درس الجمع',status:'started'}]}],
      achievements:[{activity:'worksheet',resource_key:'22',book_id:'book1',unit_id:'unit1',lesson_id:'lesson1-1',title:'ورقة الجمع',status:'completed',result:{kind:'practice',score:2,max_score:3}}],
      topics:[{lesson_title:'درس الجمع',goal:'أجمع عددين',completed:1,total:2}],suggested:[]
    });
    if (path === '/api/auth/me') return ok(token === 'parent-token' ? parent : studentProfile);
    if (path === '/api/auth/login') return ok({ access_token: body.username.startsWith('parent') ? 'parent-token' : 'student-token' });
    if (path === '/api/auth/logout') return ok({ ok: true });
    if (/^\/api\/parents\/children\/\d+\/learning$/.test(path)) {
      const period={start:'2026-12-06',end:'2026-12-12',days:1,starts:2,completions:1,lessons:0};
      const previous={...period,days:0,starts:0,completions:0};
      const last={title:'نشاط الميزان',kind:'finish',activity:'game',unit:'الجبر',lesson:'المعادلات',lesson_id:'lesson1-1',unit_id:'unit1',book_id:'book1',resource_key:'teacher-game-3',at:'2026-12-11T13:20:00Z'};
      return ok({completed:1,published:2,days:1,seconds:45,lessons_completed:0,lessons:2,last,
        history:[last],review:[{...last,score:1,maximum:2}],successful:[],goals:[],units:[],
        periods:{7:{current:period,previous},30:{current:{...period,starts:8},previous}}});
    }
    if (path === '/api/parents/children') return ok({ children: capacity === 2 ? children : Array.from({ length: 5 }, (_, i) => ({ ...student, id: i + 2, full_name: `طفل ${i}` })), max_children: 5 });
    if (/^\/api\/parents\/children\/\d+\/password$/.test(path)) return ok({ ok: true });
    if (/^\/api\/parents\/children\/\d+\/progress$/.test(path)) return ok({ visited: 0, completed: 0, lessons: [] });
    if (/^\/api\/parents\/children\/\d+\/results$/.test(path)) return ok({ results: [] });
    if (path === '/api/platform/teachers/lessons/lesson1-1/resources') return ok({resources:[
      {id:'worksheet',label:'ورقة عمل',items:[{content_id:41,title:'ورقة المعلم'}]},
      {id:'class_activity',label:'نشاط صفي',items:[{content_id:42,title:'نشاط المجموعة'}]}
    ]});
    if (/\/lessons\//.test(path)) {
      if (method === 'PUT') return ok({ status: body.activity === 'completed' ? 'completed' : 'in_progress' });
      return ok({ book: books[0], resources: ['quiz', 'worksheet', 'class_activity', 'film', 'activity', 'game', 'story_video'].map(id => ({ id, label: id, demo: true, text: 'مورد تجريبي', url: ['film', 'story_video'].includes(id) ? 'https://example.org/video.mp4' : null })) });
    }
    if(path.startsWith('/api/studio/')){
      const room={id:9,name:'شعبة الجبر',teacher:'معلم الرياضيات',grade:1,students:1,waiting:0,tasks:1,book:'الجبر',book_id:'book1'};
      const task={id:8,title:'تدريب الجبر',goal:'الجمع',lesson:'lesson1-1',activity:'worksheet',book_id:'book1',unit_id:'unit1',resource_key:'22',available:true,due:'2030-01-01',status:'pending'};
      if(path==='/api/studio/classes')return ok({rooms:[room]});
      if(path==='/api/studio/classes/9/preview')return ok({title:task.title,text:'تعليمات التدريب'});
      if(path==='/api/studio/classes/9')return ok({...room,code:'abcd1234abcd1234',taught:[],goals:[],members:[{id:2,approved:true,eligible:true,name:'الطالب الأول',team:'فريق أ'}],
        lessons:[{id:task.lesson,title:'الجمع',unit:'الأعداد',items:[{...task,revision:'abc'}]}],
        tasks:[{...task,results:[]}]});
      if(path==='/api/studio/mine')return ok({rooms:[],tasks:[{...task,candidate:{score:2,max_score:3},attempt:'saved'}]});
      if(path==='/api/studio/join/preview')return ok(room);
      if(path.includes('/children/'))return ok({tasks:[task]});
      return ok({ok:true});
    }
    if (path === '/api/platform/teachers/me') return ok(teacher);
    if (/\/teachers\/(login|register)$/.test(path)) return ok({ access_token: 'teacher-token', user: teacher });
    if (path === '/api/platform/teachers/logout') return ok({ ok: true });
    if (path === '/api/platform/teachers/documents' && method === 'POST') {
      const doc = { ...body, id: String(documents.size + 1), version: 1, archived: false }; documents.set(doc.id, doc); return ok(doc, 201);
    }
    if (path === '/api/platform/teachers/documents') {
      const rows = [...documents.values()].filter(doc => doc.kind === url.searchParams.get('kind') && doc.archived === (url.searchParams.get('archived') === 'true'));
      return ok({ items: rows, total: rows.length });
    }
    if (path.startsWith('/api/platform/teachers/documents/')) {
      const id = path.split('/')[5], doc = documents.get(id);
      if (!doc) return ok({ detail: 'غير موجود' }, 404);
      if (method !== 'GET') {
        if (body.version !== doc.version) return ok({ detail: 'تغيّر الملف؛ أعد تحميله قبل الحفظ.' }, 409);
        Object.assign(doc, body, { version: doc.version + 1 });
      }
      return ok(doc);
    }
    if (path === '/api/platform/assistant') return ok({ answer: 'الناتج = 4', steps: [], sources: [], is_demo: true });
    if (/^\/api\/platform\/(entries|teachers\/library)(\/|$)/.test(path)) {
      const privateArea = path.includes('/teachers/library');
      if (privateArea && token !== 'teacher-token') return ok({ detail: 'الدخول مطلوب' }, 401);
      const base = privateArea ? '/api/platform/teachers/library' : '/api/platform/entries';
      if (path !== base) { const row = entries.find(entry => entry.id === path.slice(base.length + 1)); return row ? ok(row) : ok({ detail: 'غير موجود' }, 404); }
      const rows = entries.filter(row => row.section === (privateArea ? 'teacher_resources' : url.searchParams.get('section')) && row.category === url.searchParams.get('category') && row.archived === (url.searchParams.get('archived') === 'true') && row.title.includes(url.searchParams.get('q') || ''));
      const offset = Number(url.searchParams.get('offset') || 0), limit = Number(url.searchParams.get('limit') || 6);
      return ok({ items: rows.slice(offset, offset + limit), total: rows.length });
    }
    throw new Error(`Unmocked route: ${method} ${path}`);
  };
  return { calls, documents, setCapacity(value) { capacity = value; }, restore() { globalThis.fetch = original; } };
}
