/**
 * Trims a pet's animation before its GLB is compressed, without changing
 * anything the app draws.
 *
 * Blender exports every bone's position, rotation and scale in every clip.
 * The app plays the mood, action, reaction and idle clips on top of a pose,
 * made additive against `pose_stand`'s first frame (`LAYERED` in
 * src/components/avatar/pet-model.ts). In those clips most bones sit
 * exactly at that frame the whole time, so their channels add nothing, yet
 * each one costs a channel, a sampler and two accessors in the file.
 */

/** The clips the app layers on a pose (moods, actions, reactions, idles). */
export const LAYERED_CLIPS = [
  "idle_happy",
  "idle_neutral",
  "idle_worried",
  "idle_unwell",
  "low_energy",
  "examined",
  "still",
  "celebrate",
  "eat",
  "wave",
  "pat_head",
  "glance_left",
  "glance_right",
  "pant",
  "head_tilt",
  "sniff",
  "yawn",
  "ear_flick",
];

// Exported values are floats; an untouched bone repeats them exactly.
const EPSILON = 1e-6;

function sameKey(values, offset, reference, rotation) {
  let same = true;
  let negated = rotation;
  for (let i = 0; i < reference.length; i++) {
    const value = values[offset + i];
    if (Math.abs(value - reference[i]) > EPSILON) same = false;
    // q and -q are the same rotation.
    if (Math.abs(value + reference[i]) > EPSILON) negated = false;
  }
  return same || negated;
}

function keys(sampler) {
  const output = sampler.getOutput()?.getArray();
  const count = sampler.getInput()?.getCount() ?? 0;
  if (!output || count === 0) return null;
  return { output, count, stride: output.length / count };
}

/**
 * Drops each channel of a layered clip whose every keyframe equals
 * `pose_stand`'s first keyframe for the same node and property. Played
 * additively against that frame, such a channel adds exactly zero.
 * Whole-body clips (poses, movement) are left alone: a constant channel
 * there still sets the pose. Each clip keeps at least one channel, as
 * glTF requires. Unused samplers go too; prune their accessors after.
 *
 * @param document - A glTF-Transform document of an uncompressed pet.
 * @param layered - The clips the app plays additively.
 * @returns How many channels were dropped.
 */
export function dropSilentLayers(document, layered = LAYERED_CLIPS) {
  const animations = document.getRoot().listAnimations();
  const stand = animations.find((clip) => clip.getName() === "pose_stand");
  if (!stand) return 0;

  // The first keyframe of every pose_stand channel, by node and property.
  const reference = new Map();
  for (const channel of stand.listChannels()) {
    const node = channel.getTargetNode();
    const sampler = channel.getSampler();
    const read = sampler && keys(sampler);
    if (!node || !read) continue;
    if (!reference.has(node)) reference.set(node, new Map());
    reference
      .get(node)
      .set(
        channel.getTargetPath(),
        Array.from(read.output.slice(0, read.stride)),
      );
  }

  let dropped = 0;
  for (const clip of animations) {
    if (!layered.includes(clip.getName())) continue;
    for (const channel of clip.listChannels()) {
      if (clip.listChannels().length === 1) break;
      const path = channel.getTargetPath();
      const ref = reference.get(channel.getTargetNode())?.get(path);
      const sampler = channel.getSampler();
      const read = sampler && keys(sampler);
      if (!ref || !read || read.stride !== ref.length) continue;
      if (sampler.getInterpolation() === "CUBICSPLINE") continue;
      let silent = true;
      for (let key = 0; key < read.count && silent; key++) {
        silent = sameKey(
          read.output,
          key * read.stride,
          ref,
          path === "rotation",
        );
      }
      if (!silent) continue;
      channel.dispose();
      dropped++;
    }
    const used = new Set(clip.listChannels().map((c) => c.getSampler()));
    for (const sampler of clip.listSamplers()) {
      if (!used.has(sampler)) sampler.dispose();
    }
  }
  return dropped;
}
