import { Link } from "react-router-dom";
import { activeNavigation } from "../domain/agentActions.js";
import "./navigation-action.css";

export default function NavigationAction({ turn, role, contextPath, onOpen }) {
  if (!turn.navigation) return null;
  const action = activeNavigation(turn, role, contextPath);
  if (!action) return <small className="algo-navigation-expired">اطلب فتح الصفحة مرّة ثانية من مكانك الحالي.</small>;
  return <Link className="algo-navigation-link" to={action.path} onClick={onOpen}>
    <span>{action.label}</span><span aria-hidden="true">←</span>
  </Link>;
}
