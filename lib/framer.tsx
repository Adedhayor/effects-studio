/**
 * Local shim for the "framer" module.
 *
 * In Framer, `addPropertyControls` and `ControlType` come from the real
 * "framer" runtime. This shim lets the *exact same* component file run in a
 * plain React/Next preview without changes — next.config.js aliases the
 * "framer" import to this file. The controls are inert here; defaults come
 * from the component's own destructured prop defaults.
 */

export function addPropertyControls(_component: unknown, _controls: unknown) {
    // no-op in preview
}

export const ControlType = {
    Enum: "enum",
    Color: "color",
    Number: "number",
    Boolean: "boolean",
    String: "string",
    Object: "object",
    Image: "image",
} as const
