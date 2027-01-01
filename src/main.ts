import { registerPatrolRecorder } from "./tools/movement/PatrolRecorder";

Hooks.once("init", () => {
    console.log("CaptainsToolChest | Initializing...");

    registerPatrolRecorder();
});

Hooks.once("ready", () => {
    console.log("CaptainsToolChest | Ready!");
});
