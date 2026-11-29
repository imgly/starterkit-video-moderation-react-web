/**
 * CE.SDK Engine Utilities
 */

import type { CreativeEngine } from '@cesdk/cesdk-js';

import type { ModerationState } from './types';

/**
 * Converts a confidence percentage to a moderation state.
 */
export function percentageToState(percentage: number): ModerationState {
  if (percentage > 0.8) {
    return 'failed';
  } else if (percentage > 0.4) {
    return 'warning';
  } else {
    return 'success';
  }
}

/**
 * Gets the image URL from a block's fill.
 */
export function getImageUrl(
  engine: CreativeEngine,
  blockId: number
): string | null {
  const imageFill = engine.block.getFill(blockId);
  if (imageFill == null) return null;
  const fillImageURI = engine.block.getString(
    imageFill,
    'fill/image/imageFileURI'
  );
  if (fillImageURI) {
    return fillImageURI;
  }

  // Check source set
  const sourceSet = engine.block.getSourceSet(
    imageFill,
    'fill/image/sourceSet'
  );
  if (sourceSet && sourceSet.length) {
    return sourceSet[0].uri;
  }
  return null;
}

/** Formats seconds as `m:ss`, the way the timeline shows them. */
export function formatTime(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/**
 * The time at which a block starts to play on its page, after the tracks and
 * groups around it. A group with `group/composition` set plays its children
 * on its own clock, which has no single page time, so a clip in such a group
 * counts from where the group starts.
 */
export function pageTimeOffsetOf(
  engine: CreativeEngine,
  blockId: number
): number {
  let block = blockId;
  for (
    let parent = engine.block.getParent(block);
    parent != null && engine.block.getType(parent) === '//ly.img.ubq/group';
    parent = engine.block.getParent(parent)
  ) {
    if (engine.block.getBool(parent, 'group/composition')) block = parent;
  }
  return engine.block.getPlayedTimeOffset(block);
}

/**
 * Selects the block and moves the playhead to `clipTime` seconds after its
 * start. The sidebar stays open while the user edits, so the block may be
 * gone by the time its row is clicked. A destroyed block is skipped.
 */
export function selectAt(
  engine: CreativeEngine,
  blockId: number,
  clipTime = 0
): void {
  if (!engine.block.isValid(blockId)) return;
  if (engine.block.isAllowedByScope(blockId, 'editor/select')) {
    engine.block.select(blockId);
  }
  const page = engine.scene.getCurrentPage();
  if (page == null) return;
  engine.block.setPlaybackTime(
    page,
    pageTimeOffsetOf(engine, blockId) + clipTime
  );
}
