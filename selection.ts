import { Element, ElementType } from './element';
import { Events } from './events';
import { Scene } from './scene';
import { Splat } from './splat';

const registerSelectionEvents = (events: Events, scene: Scene) => {

    let selection: Splat = null;

    const setSelection = (splat: Splat) => {
        if (splat !== selection && (!splat || splat.visible)) {
            const prev = selection;
            selection = splat;
            events.fire('selection.changed', selection, prev);
        }
    };

    events.on('selection', (splat: Splat) => {
        setSelection(splat);
    });

    events.function('selection', () => {
        return selection;
    });

    events.on('selection.next', () => {
        const splats = scene.getElementsByType(ElementType.splat) as Splat[];
        if (splats.length > 1) {
            const idx = splats.indexOf(selection);
            setSelection(splats[(idx + 1) % splats.length]);
        }
    });

    events.on('scene.elementAdded', (element: Element) => {
        if (element.type === ElementType.splat) {
            setSelection(element as Splat);
        }
    });

    events.on('scene.elementRemoved', (element: Element) => {
        if (element === selection) {
            const splats = scene.getElementsByType(ElementType.splat) as Splat[];
            setSelection(splats.length === 1 ? null : splats.find(v => v !== element));
        }
    });

    events.on('splat.visibility', (splat: Splat) => {
        if (splat === selection && !splat.visible) {
            setSelection(null);
        }
    });

    // ==========================
    // 🔥 OBJECT-ID CLUSTER SELECTION
    // ==========================

    events.on('camera.focalPointPicked', (details: any) => {

        const splat = details.splat as Splat;
        const vertexIndex = details.index;   // <-- picking index

        if (!splat || vertexIndex === undefined) {
            setSelection(splat);
            return;
        }

        // Access internal splat data buffer
        const splatData = (splat as any).data;

        if (!splatData || !splatData.object_id) {
            setSelection(splat);
            return;
        }

        const objectId = splatData.object_id[vertexIndex];

        if (objectId === undefined) {
            setSelection(splat);
            return;
        }

        // Build selection mask for entire cluster
        const clusterIndices: number[] = [];

        for (let i = 0; i < splatData.object_id.length; i++) {
            if (splatData.object_id[i] === objectId) {
                clusterIndices.push(i);
            }
        }

        // Apply cluster selection
        if ((splat as any).setSelectionMask) {
            (splat as any).setSelectionMask(clusterIndices);
        }

        setSelection(splat);
    });
};

export { registerSelectionEvents };