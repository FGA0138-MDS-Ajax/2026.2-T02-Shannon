import LogoSvg from "@/assets/images/logo.svg";
import LogoCreamSvg from "@/assets/images/logo-cream.svg";

export interface LogoProps {
  size?: number;
  /** "cream" é a versão clara, para ficar sobre o fundo laranja */
  variant?: "orange" | "cream";
}

/** Ícone do Habbit. O desenho ocupa o meio do quadrado, com respiro em volta. */
export default function Logo({ size = 64, variant = "orange" }: LogoProps) {
  const Svg = variant === "cream" ? LogoCreamSvg : LogoSvg;
  return (
    <Svg
      width={size}
      height={size}
      accessibilityRole="image"
      accessibilityLabel="Habbit"
    />
  );
}
