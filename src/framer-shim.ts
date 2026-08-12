// Local no-op stand-in for Framer's runtime module.
// In Framer, `import { addPropertyControls, ControlType } from "framer"` resolves to
// the real thing and wires up the properties panel. Here (via the Vite alias in
// vite.config.ts) it resolves to this file so the same component code compiles and
// runs with zero changes — the property-control calls simply do nothing locally.

export function addPropertyControls(_component: unknown, _controls: unknown): void {
  /* no-op outside Framer */
}

export const ControlType = {
  String: "string",
  Number: "number",
  Boolean: "boolean",
  Color: "color",
  Enum: "enum",
} as const
