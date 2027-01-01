import type { PatrolNode } from "./PatrolNode";

const MODULE_ID = "captains-tool-chest";

interface MovementSection {
    waypoints: (PatrolNode & { explicit: boolean })[];
}

interface TokenMovement {
    method: string;
    origin: PatrolNode;
    passed: MovementSection;
    pending: MovementSection;
}

interface PatrolToken {
    uuid: string | null;
    setFlag(scope: string, key: string, value: PatrolNode[]): Promise<unknown>;
}

type MoveHandler = (doc: PatrolToken, move: TokenMovement) => false | void;

export function registerPatrolRecorder() {
    const keybindings = game.keybindings;

    if (!keybindings) {
        throw new Error("CaptainsToolChest | Keybindings unavailable during init.");
    }

    const movementHooks = Hooks as unknown as {
        on(name: "preMoveToken", handler: MoveHandler): number;
        off(name: "preMoveToken", id: number): void;
    };

    let recording: { uuid: string; hookId: number } | undefined;

    function cancel() {
        if (!recording) return;

        movementHooks.off("preMoveToken", recording.hookId);
        window.removeEventListener("keydown", onKey, true);

        recording = undefined;
    }

    function onKey(event: KeyboardEvent) {
        if (event.key !== "Escape") return;

        cancel();

        ui.notifications?.info("Patrol recording canceled.");
    }

    function capture(doc: PatrolToken, move: TokenMovement): false | void {
        if (!recording || doc.uuid !== recording.uuid || move.method !== "dragging") return;

        cancel();

        const points = [
            ...move.passed.waypoints,
            ...move.pending.waypoints
        ];

        const nodes: PatrolNode[] = [
            move.origin,
            ...points.filter(point => point.explicit)
        ].map(({ x, y, elevation, level }) => ({
            x,
            y,
            elevation,
            level
        }));

        if (nodes.length < 2) {
            ui.notifications?.warn("No patrol destination found. Previous route kept.");
            return false;
        }

        void doc.setFlag(MODULE_ID, "patrolNodes", nodes).then(() => {
            ui.notifications?.info(`Saved patrol with ${nodes.length} nodes.`);
            console.table(nodes);
        }).catch(error => {
            console.error("CaptainsToolChest | Patrol save failed", error);
            ui.notifications?.error("Could not save patrol. See console.");
        });

        return false;
    }

    Hooks.on("canvasTearDown", cancel);

    keybindings.register(MODULE_ID, "recordPatrol", {
        name: "Record NPC Patrol",
        restricted: true,
        editable: [{ key: "KeyP", modifiers: ["SHIFT"] }],

        onDown: () => {
            if (!game.user?.isGM || !canvas?.ready) return false;

            cancel();

            const selected = canvas.tokens?.controlled ?? [];
            const token = selected[0];
            const uuid = token?.document.uuid;

            if (selected.length !== 1 || !uuid || String(token?.actor?.type) !== "npc") {
                ui.notifications?.warn("Select exactly one NPC.");
                return true;
            }

            recording = {
                uuid,
                hookId: movementHooks.on("preMoveToken", capture)
            };

            window.addEventListener("keydown", onKey, true);

            ui.notifications?.info(`Recording ${token.name}. Drag to draw, Esc to cancel.`);

            return true;
        }
    });
}
