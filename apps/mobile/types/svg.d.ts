// SVGs importados viram componentes pelo react-native-svg-transformer (metro.config.js)
declare module "*.svg" {
  import type { FC } from "react";
  import type { SvgProps } from "react-native-svg";
  const content: FC<SvgProps>;
  export default content;
}
