import { useState } from "react";
import { CheckCircle, ClipboardCheck, Handshake, LayoutDashboard, Users } from "lucide-react";
import organizerScreen from "../../assets/landing/organizer.webp";
import participantScreen from "../../assets/landing/participant.webp";
import sponsorScreen from "../../assets/landing/sponsor.webp";
import judgeScreen from "../../assets/landing/judge.webp";

export const LANDING_ROLES = [
  {
    title: "المنظمون",
    subtitle: "صمّم، وأدر، وأطلق هاكاثونك",
    icon: LayoutDashboard,
    color: "#e35654",
    screen: organizerScreen,
    features: ["تخصيص كامل للهاكاثون", "لوحة تحكم موحدة للإدارة", "نظام منظم للتقييم"],
  },
  {
    title: "المشاركون",
    subtitle: "اكتشف وسجّل، وابتكر",
    icon: Users,
    color: "#10b981",
    screen: participantScreen,
    features: ["ملف شخصي موحد", "تكوين فرق بالمطابقة الذكية", "مساحة عمل تعاونية"],
  },
  {
    title: "الرعاة",
    subtitle: "اكتشف فرص دعم الابتكار",
    icon: Handshake,
    color: "#f59e0b",
    screen: sponsorScreen,
    features: ["اكتشاف الهاكاثونات المفتوحة", "عرض باقات الرعاية بوضوح", "عقود رعاية رقمية موثقة"],
  },
  {
    title: "المحكّمون",
    subtitle: "قيّم المشاريع بمعايير واضحة",
    icon: ClipboardCheck,
    color: "#4f46e5",
    screen: judgeScreen,
    features: ["المشاريع المسندة إليك فقط", "معايير وأوزان محددة", "ملاحظات لكل فريق"],
  },
];

interface LandingRolesProps {
  /** Lets the section glow follow the selected role */
  onColorChange: (color: string) => void;
  onDetails: () => void;
}

export function LandingRoles({ onColorChange, onDetails }: LandingRolesProps) {
  const [selected, setSelected] = useState(0);
  const role = LANDING_ROLES[selected];

  const select = (index: number) => {
    setSelected(index);
    onColorChange(LANDING_ROLES[index].color);
  };

  return (
    <>
      <div className="lp-tabs" role="tablist" aria-label="أدوار المنصة">
        {LANDING_ROLES.map((item, i) => (
          <button
            key={item.title}
            id={`role-tab-${i}`}
            role="tab"
            aria-selected={i === selected}
            aria-controls="role-panel"
            onClick={() => select(i)}
            style={{ "--c": item.color } as React.CSSProperties}
          >
            <item.icon size={19} />
            {item.title}
          </button>
        ))}
      </div>

      <div
        id="role-panel"
        role="tabpanel"
        aria-labelledby={`role-tab-${selected}`}
        className="lp-panel"
        style={{ "--c": role.color } as React.CSSProperties}
      >
        <div className="lp-panel-text">
          <div className="lp-panel-icon">
            <role.icon size={28} />
          </div>
          <h3>{role.title}</h3>
          <p>{role.subtitle}</p>
          <ul>
            {role.features.map((feature) => (
              <li key={feature}>
                <CheckCircle size={20} />
                {feature}
              </li>
            ))}
          </ul>
          <button onClick={onDetails}>المزيد من التفاصيل</button>
        </div>

        <div className="lp-tablet">
          <div className="lp-tablet-screen">
            {LANDING_ROLES.map((item, i) => (
              <img
                key={item.title}
                src={item.screen}
                alt={i === selected ? `واجهة ${item.title} في مُمكّن` : ""}
                loading="lazy"
                className={i === selected ? "is-on" : ""}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
