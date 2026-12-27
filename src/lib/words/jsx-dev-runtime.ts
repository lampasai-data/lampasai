import type { ElementType, Key } from "react";
import { Fragment, jsx, jsxs } from "./jsx-runtime";

// Same as jsx-runtime, under the name `npm run dev` asks for.
type Props = Record<string, unknown>;
export const jsxDEV = (type: ElementType, props: Props, key?: Key, several?: boolean) => (several ? jsxs : jsx)(type, props, key);
export { Fragment };
export type { JSX } from "react/jsx-runtime";
