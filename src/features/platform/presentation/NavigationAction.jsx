import { Link } from "react-router-dom";
import { activeNavigation, catalogOptions } from "../domain/agentActions.js";
import "./navigation-action.css";

export default function NavigationAction({ turn, role, contextPath, onOpen }) {
  if (turn.navigationOptions) {
    const options = catalogOptions(turn, role, contextPath);
    if (!options.length) return null;
    return <div className="algo-navigation-options">
      {options.map(option => <Link key={option.path} className="algo-navigation-link" to={option.path} onClick={onOpen}>
        <span>{option.label}{option.detail && <small className="algo-navigation-detail">{option.detail}</small>}</span>
        <span aria-hidden="true">←</span>
      </Link>)}
    </div>;
  }
  if (!turn.navigation) return null;
  const action = activeNavigation(turn, role, contextPath);
  if (!action) return <small className="algo-navigation-expired">اطلب فتح الصفحة مرّة ثانية من مكانك الحالي.</small>;
  return <Link className="algo-navigation-link" to={action.path} onClick={onOpen}>
    <span>{action.label}</span><span aria-hidden="true">←</span>
  </Link>;
}
