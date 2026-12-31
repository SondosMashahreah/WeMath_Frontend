import {describe,it,expect} from 'vitest';
import {accessPayload,validateAccess,normalizeDigits} from '../../src/features/student/domain/accessValidation.js';
import {initialJourney,journeyReducer,selectJourneyItem} from '../../src/features/student/domain/journey.js';
import {restoredPortalRole,canEnterPortal} from '../../src/features/account/domain/portalAccess.js';
import {studentPath,safeReturnPath,readListQuery} from '../../src/shared/routing/paths.js';

describe('Arabic account forms',()=>{
  const valid={username:' Test_User ',full_name:'طالب اختبار',password:' 12345678 ',grade:'1'};
  it.each(['٠١٢٣٤٥٦٧٨٩','۰۱۲۳۴۵۶۷۸۹','01٢٣45۶۷٨9'])('normalizes %s for API',input=>{
    expect(normalizeDigits(input)).toBe('0123456789');
  });
  it('retains password whitespace and leading zeroes',()=>{
    const input={...valid,phone:'٠٥٩-١٢٣ ٤٥٦٧',identity_number:'٠٠١٢٣٤٥٦٧'};
    expect(validateAccess('register',input)).toEqual({});
    expect(accessPayload('register',input)).toMatchObject({
      username:'test_user',password:valid.password,grade:1,role:'student',
      identity_number:'001234567',phone:'0591234567'
    });
  });
  it.each(['0','13','1.5',''])('invalid grade %s',grade=>{
    expect(validateAccess('register',{...valid,grade}).grade).toBeTruthy();
  });
  it.each([11,12])('grade %i requires a track',grade=>{
    expect(validateAccess('register',{...valid,grade}).track).toBeTruthy();
    expect(validateAccess('register',{...valid,grade,track:'علمي'})).toEqual({});
  });
  it('parent registration omits student-specific fields',()=>{
    const body=accessPayload('register',valid,'parent');
    expect(body.role).toBe('parent');
    expect(body).not.toHaveProperty('grade');
  });
});

describe('curriculum and roles',()=>{
  const current={grade:1,semester:'a',unit:'b',lesson:'c'};
  it.each(['grade','semester','unit'])('changing %s clears deeper levels',type=>{
    const state=journeyReducer(current,{type,value:type==='grade'?2:'new'});
    expect(state.lesson).toBeNull();
    if(type!=='unit') expect(state.unit).toBeNull();
    if(type==='grade') expect(state.semester).toBeNull();
  });
  it('navigates back one level at a time',()=>{
    let state=current;
    for(const key of ['lesson','unit','semester','grade']){
      state=journeyReducer(state,{type:'back'});
      expect(state[key]).toBeNull();
    }
    expect(state).toEqual(initialJourney);
  });
  it('rejects a lesson outside the selected unit',()=>{
    const state={...current,lesson:null};
    expect(selectJourneyItem(state,'other',{listLessons:()=>[{id:'c'}]})).toEqual(state);
  });
  it('does not silently choose a portal for a dual-role account',()=>{
    expect(restoredPortalRole({roles:['parent','student']})).toBeNull();
    expect(canEnterPortal({roles:['parent']},'student')).toBe(false);
  });
  it.each(['/parent','/student/login','/student/register','/student/access','/teachers'])('skips invalid return page %s',path=>{
    expect(safeReturnPath(path,'/student')).toBe('/student');
  });
  it('restores the exact activity URL',()=>{
    const path=studentPath({...current,activity:'worksheet'});
    expect(safeReturnPath(path,'/student')).toBe('/student/books/a/units/b/lessons/c/activities/worksheet');
  });
  it.each(['0','2.2','10001'])('invalid list page %s',page=>{
    expect(readListQuery('?page='+page).page).toBe(1);
  });
});
