/** How many 3D scenes are on screen right now. The page's 2D background pauses while any is, so the GPU serves the scene. */
let count = 0;
export const sceneShown = (on: boolean) => { count = Math.max(0, count + (on ? 1 : -1)); };
export const anySceneVisible = () => count > 0;
