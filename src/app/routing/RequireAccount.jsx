import PanelState from '../../shared/ux/PanelState.jsx';
import { StudentSignal } from '../../features/insights/Presence.jsx';
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAccount } from "../../features/account/application/accountContext.js";
import { canEnterPortal } from "../../features/account/domain/portalAccess.js";
import { useTeacher } from "../../features/platform/application/teacherContext.js";
import RoleAlgo from "../../features/platform/presentation/RoleAlgo.jsx";
import RouteFeedback from "../../shared/presentation/RouteFeedback.jsx";
export default function RequireAccount({ role }) {
  const account = useAccount(), teacher = useTeacher(), location = useLocation();
  const session = role === "teacher" ? teacher : account, profile = role === "teacher" ? teacher.user : account.profile;
  const root = role === "teacher" ? "/teachers" : `/${role}`;
  if (session.loading) return <PanelState fullscreen title="جارٍ استعادة الجلسة…"/>;
  if (session.error) return <RouteFeedback title="حسابك" message={session.error?.message || "جاري استعادة الجلسة…"} retry={session.error ? session.restore : undefined} />;
  if (role === "teacher" ? !profile : !canEnterPortal(profile, role)) return <Navigate replace to={`${root}/${role === "parent" ? "access" : "login"}?next=${encodeURIComponent(location.pathname + location.search)}`} />;
  return <>{role==="student"&&<StudentSignal key={profile.id}/>}<Outlet />{!(role==="parent"&&location.pathname.startsWith("/parent/children/"))&&<RoleAlgo key={`${role}:${profile.id}`} role={role} accountName={profile.full_name} />}</>;
}
