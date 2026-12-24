import { MAP_REACH } from "./discs";

/** What the lights can become. Always the same lights, only their places change. */
export const LIGHT_FORMS = ["globe", "map", "wave", "countries", "sea"] as const;
export type LightForm = (typeof LIGHT_FORMS)[number];
/** The film begins with scattered stars, which gather to become the earth. */
export type SceneForm = LightForm | "stars";
export const SCENE_FORMS: readonly SceneForm[] = [...LIGHT_FORMS, "stars"];

/** Where a form lies on the stage and how large it is, in CSS pixels. */
export interface FormFrame {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}
export type FormFrames = Readonly<Record<SceneForm, FormFrame>>;

/** The part of the stage that no text or button covers. */
export interface Room {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** How far the discs reach, measured with the real archive and a little air around them. */
const DISC_REACH = { x: 2.72, top: 1.82, bottom: 1.44 };

const fit = (room: Room, reachX: number, reachY: number) =>
  Math.min((room.right - room.left) / 2 / reachX, (room.bottom - room.top) / 2 / reachY);

/**
 * `x` and `y` are the centre of globe, map and countries, the lower left corner of the wave and the
 * middle of the horizon. `width` and `height` are the length of one unit of the form.
 */
export function getFormFrames(room: Room, stage: { width: number; height: number }): FormFrames {
  const middleX = (room.left + room.right) / 2;
  const middleY = (room.top + room.bottom) / 2;
  const radius = Math.min(room.right - room.left, room.bottom - room.top) * 0.46;
  const mapScale = fit(room, MAP_REACH.x, MAP_REACH.y);
  const discScale = fit(room, DISC_REACH.x, (DISC_REACH.top + DISC_REACH.bottom) / 2);
  const horizon = room.top + (room.bottom - room.top) * 0.52;
  return {
    globe: { x: middleX, y: middleY, width: radius, height: radius },
    map: { x: middleX, y: middleY, width: mapScale, height: mapScale },
    wave: {
      x: room.left,
      y: room.bottom - (room.bottom - room.top) * 0.06,
      width: room.right - room.left,
      height: (room.bottom - room.top) * 0.74,
    },
    countries: {
      x: middleX,
      y: middleY + ((DISC_REACH.top - DISC_REACH.bottom) / 2) * discScale,
      width: discScale,
      height: discScale,
    },
    sea: { x: stage.width / 2, y: horizon, width: stage.width, height: stage.height - horizon },
    stars: {
      x: stage.width / 2,
      y: stage.height / 2,
      width: stage.width,
      height: stage.height,
    },
  };
}

/** The room beside or above the text of the film. The numbers match `story.css`. */
export function getStoryFrames(width: number, height: number): FormFrames {
  const stage = { width, height };
  if (width < 768) {
    const size =
      width < 576 ? Math.min(width * 1.18, height * 0.56) : Math.min(width * 1.1, height * 0.66);
    const frames = getFormFrames(
      { left: width * 0.03, right: width * 0.97, top: 40, bottom: size * 0.94 },
      stage,
    );
    const globe = { x: width / 2, y: size / 2, width: size * 0.42, height: size * 0.42 };
    return { ...frames, globe };
  }
  const size = Math.min(height * 1.16, width * 0.76);
  const globe = {
    x: width * 1.09 - size / 2,
    y: height * 0.46,
    width: size * 0.42,
    height: size * 0.42,
  };
  const room = {
    left: Math.max(width * 0.4, Math.min(width * 0.5, 500)),
    right: width - 24,
    top: height * 0.06,
    bottom: height * 0.7,
  };
  return { ...getFormFrames(room, stage), globe };
}
