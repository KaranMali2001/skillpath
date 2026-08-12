import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
// The one trick that makes this repo a faithful source of truth for Framer:
// `CoursesSection.tsx` imports `addPropertyControls`/`ControlType` from "framer".
// That package only exists inside Framer, so locally we alias it to a no-op shim.
// Same file, zero edits, runs here AND when pasted into a Framer code component.
export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            framer: fileURLToPath(new URL("./src/framer-shim.ts", import.meta.url)),
        },
    },
});
