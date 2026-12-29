import brand3 from "../assets/hive/mmm.webp";
import brand2 from "../assets/hive/we-steam.webp";
import brand1 from "../assets/hive/alqudsuni.webp";
import brand0 from "../assets/hive/parp.webp";
import {
  FaRobot, FaScrewdriverWrench, FaUserGraduate, FaChalkboardUser,
  FaPeopleRoof, FaTrophy, FaSeedling,
} from "react-icons/fa6";

const BRAND_LOGOS = {
  research: brand0, steam: brand2,
  museum: brand3, alquds: brand1,
};
const ICONS = {
  assistant: FaRobot, workshops: FaScrewdriverWrench, students: FaUserGraduate,
  teachers: FaChalkboardUser, parents: FaPeopleRoof, competitions: FaTrophy, initiatives: FaSeedling,
};

export default function HiveIcon({ name }) {
  if (BRAND_LOGOS[name]) return <img decoding="async" className={`bee-cell-icon bee-cell-brand-logo bee-cell-brand-logo-${name}`} src={BRAND_LOGOS[name]} alt="" aria-hidden="true" />;
  const Icon = ICONS[name];
  return Icon ? <Icon className="bee-cell-icon" aria-hidden="true" focusable="false" /> : null;
}
