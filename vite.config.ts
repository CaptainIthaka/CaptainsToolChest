import { defineConfig, loadEnv } from "vite";
import { existsSync } from "node:fs";
import path from "node:path";

const MODULE_ID = "captains-tool-chest";

export default defineConfig(({ mode }) => {
    const isDevelopment = mode === "development";
    const env = loadEnv(mode, process.cwd(), "FOUNDRY_");

    let outputDirectory = path.resolve("dist");

    if (isDevelopment) {
        const foundryDataPath = env.FOUNDRY_DATA_PATH;

        if (!foundryDataPath || !path.isAbsolute(foundryDataPath)) {
            throw new Error("A valid FOUNDRY_DATA_PATH is required in .env.local.");
        }

        const modulesDirectory = path.join(foundryDataPath, "Data", "modules");

        if (!existsSync(modulesDirectory)) {
            throw new Error(`Foundry modules directory not found: ${modulesDirectory}`);
        }

        outputDirectory = path.join(modulesDirectory, MODULE_ID);
    }

    return {
        publicDir: "public",

        build: {
            target: "es2022",
            outDir: outputDirectory,
            emptyOutDir: !isDevelopment,
            sourcemap: isDevelopment,
            minify: !isDevelopment,

            lib: {
                entry: path.resolve("src/main.ts"),
                formats: ["es"],
                fileName: () => "main.js"
            }
        }
    };
});