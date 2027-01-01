import logo from "../../assets/logo/mumkin.png";
import whiteLogo from "../../assets/logo/mumkin-white.png";

interface MumkinLogoProps {
  /** Sets the height; the width follows */
  className?: string;
  /** White version for colored backgrounds */
  white?: boolean;
}

export function MumkinLogo({ className = "h-[42px]", white = false }: MumkinLogoProps) {
  return <img src={white ? whiteLogo : logo} alt="مُمكّن" className={`${className} w-auto`} />;
}
