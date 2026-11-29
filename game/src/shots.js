// The screenshot scenes behind ?shot=start|play|end|phone. Each one
// builds the yard with the real presets, then plays the real rules
// forward for a fixed number of steps, so the frame is what a short
// session really looks like and the same seed always gives the same
// frame. start: a tower, a bridge and a house standing, ready to
// build on. play: a car driving over a bridge while a tower falls.
// end: a pyramid and a tower blown apart, the pile still settling.
// phone: the play scene, framed for a narrow screen.
import { STEP } from './config.js';
import { buildBridge, buildCar, buildDominoes, buildHouse, buildPyramid, buildTower } from './presets.js';

export function stageShot(name, world, random) {
  world.clear();
  if (name === 'end') {
    buildPyramid(world, random);
    buildTower(world, random, 240);
    buildDominoes(world, random);
    for (let i = 0; i < 2 * 60; i += 1) world.step(STEP);
    world.explode(760, 520, 100, 500);
    for (let i = 0; i < 2 * 60; i += 1) world.step(STEP);
    return { title: 'Collapsed!  The pyramid came down in pieces.', text: 'The right half gave way — the left half is still standing.', broken: world.state.broken };
  }
  if (name === 'play' || name === 'phone') {
    buildBridge(world, random);
    buildTower(world, random, 180);
    buildHouse(world, random, 1060);
    buildCar(world, random, 360, 400);
    buildDominoes(world, random);
    world.state.driving = true;
    for (let i = 0; i < 4 * 60; i += 1) world.step(STEP);
    world.explode(180, 300, 100, 500);
    for (let i = 0; i < 1 * 60; i += 1) world.step(STEP);
    return { title: 'The car is crossing the bridge.', text: 'The tower on the left just took a hit — watch the beams.', broken: world.state.broken };
  }
  // start
  buildTower(world, random, 200);
  buildBridge(world, random);
  buildHouse(world, random, 1060);
  for (let i = 0; i < 1 * 60; i += 1) world.step(STEP);
  return { title: 'Build something. Then break it.', text: 'Drag with the Beam tool to span a bridge, drop a Tower preset, then press Play and drop a ball on it.', broken: 0 };
}
