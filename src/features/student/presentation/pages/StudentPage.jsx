import AccountDialog from "../../../account/presentation/AccountDialog.jsx";
import StudentDashboard from '../dashboard/StudentDashboard.jsx';
import { Navigate, useLocation } from "react-router-dom";
import { useAccount } from "../../../account/application/accountContext.js";
import { useCurriculum } from "../../application/curriculumContext.js";
import Activities from "../Activities.jsx";
import StudentPortal from "../StudentPortal.jsx";
import RouteFeedback from "../../../../shared/presentation/RouteFeedback.jsx";
import { usePageNavigation } from "../../../../shared/routing/usePageNavigation.js";
export default function StudentPage({ account = false }) {
  const { profile, clear } = useAccount(), curriculum = useCurriculum(), location = useLocation(), { go } = usePageNavigation();
  const profileIncomplete = !profile.grade || [11, 12].includes(Number(profile.grade)) && !profile.track;
  if (profileIncomplete) return <Navigate replace to={`/student/profile?next=${encodeURIComponent(location.pathname + location.search)}`} />;
  if (!account && new URLSearchParams(location.search).get("panel") === "activities") return <Activities key={profile.id} studentId={profile.id}/>;
  const panel = new URLSearchParams(location.search).get("panel") ||
    (location.hash.startsWith("#sd-") ? location.hash.slice(4) : location.hash.startsWith("#task-") ? "stats" : "");
  if (!account && ["units","achievements","resume","stats","notices","topics","lessons"].includes(panel))
    return <StudentDashboard key={panel} panel={panel} profile={profile} />;
  function logout() {
    go("/", { replace: true, flushSync: true });
    clear();
  }
  if (account && !curriculum.repository) return <AccountDialog profile={profile} onClose={()=>go("/student",{replace:true})} onLogout={logout}/>;
  if (!curriculum.repository) return <RouteFeedback title="المنهاج" message={curriculum.error?.message || "جاري تحميل المنهاج…"} retry={curriculum.error ? curriculum.retry : undefined} />;
  return <StudentPortal key={`${profile.id}-${profile.grade}-${profile.track || "common"}`} profile={profile} curriculum={curriculum.repository} accountOpen={account} onHome={() => go("/")} onLogout={logout} />;
}
