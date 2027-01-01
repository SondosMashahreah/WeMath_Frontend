import { lookup } from "../../seo/pages.js";
import PanelState from '../../shared/ux/PanelState.jsx';
import { Suspense, useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import BeeExperience from "../../components/BeeExperience.jsx";
import { BEE_THEME } from "../../lib/beeConfig.js";
import { HOME_PATHS } from "../../shared/routing/paths.js";
import "../../features/student/presentation/student.css";
import "../../features/platform/platform.css";
export default function AppLayout() {
  const { pathname, search, hash, state } = useLocation(), navigate = useNavigate();
  const href = lookup(pathname)?.href;
  useEffect(() => {
    if (href && href !== pathname) {
      navigate({ pathname: href, search, hash }, { replace: true, state });
    }
  }, [href, pathname, search, hash, state, navigate]);
  const [visitedHome,rememberHome] = useState(false);
  const [skipIntro] = useState(() => pathname !== "/");
  const access = /^\/(student|parent|teachers)\/(login|register|access)$/.test(pathname), atHome = pathname === "/";
  useEffect(()=>{if(atHome || access)rememberHome(true);},[atHome,access]);
  return <div className="student-experience-root" style={{ "--background": BEE_THEME.background, "--ink": BEE_THEME.ink, "--icon": BEE_THEME.icon, "--student-cream": BEE_THEME.cream }}>
{(visitedHome || atHome || access) && <BeeExperience
  active={atHome || access}
  modalOpen={access}
  skipIntro={skipIntro}
  onStudentRequest={() => navigate("/student/login")}
  onParentRequest={() => navigate("/parent/access")}
  onSectionRequest={(id, rect) => {
    if (HOME_PATHS[id]) {
      navigate(HOME_PATHS[id], id === "assistant" && rect ? {
        state: {
          algoOrigin: {
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height
          }
        }
      } : undefined);
    }
  }}
/>}
    <Suspense fallback={<PanelState fullscreen title="جارٍ فتح الصفحة…"/>}><Outlet /></Suspense>
  </div>;
}
