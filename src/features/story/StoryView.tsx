import { ArrowRight, Pause, Play, RotateCcw, SkipBack, SkipForward, Sparkles } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, type ReactNode } from "react";
import type { DashboardState } from "../../app/dashboardState";
import type { UpdateDashboard } from "../../app/useDashboardState";
import { useMediaQuery } from "../../app/useMediaQuery";
import { ViewLink } from "../../app/ViewLink";
import type { CovidDataset } from "../../domain/types";
import { formatDate, formatNumber } from "../../lib/format";
import { getStoryFrames } from "../../lights/forms";
import { LightLegend } from "../../lights/LightLegend";
import { SoundToggle } from "../../lights/SoundToggle";
import { useLights } from "../../lights/useLights";
import { useSound } from "../../lights/useSound";
import { useTurn } from "../../lights/useTurn";
import { CHAPTERS } from "./chapters";
import { createStoryData, interpolateDay } from "./storyData";
import { StoryScrubber } from "./StoryScrubber";
import { createStoryTimeline, type StoryFrame, type StoryStop } from "./storyTimeline";
import { useGlobe } from "./useGlobe";
import { useStoryPlayer } from "./useStoryPlayer";

interface StoryViewProps {
  readonly dataset: CovidDataset | null;
  readonly state: DashboardState;
  readonly update: UpdateDashboard;
  /** The heading of the page. It takes the focus after navigation, so the app owns it. */
  readonly heading: ReactNode;
  /** Shown instead of the story while there is no data. */
  readonly status: ReactNode;
}

const INITIAL_FRAME: StoryFrame = {
  day: 0,
  stop: 0,
  focus: CHAPTERS[0].focus,
  from: "stars",
  to: CHAPTERS[0].form,
  morph: 0,
  motion: 0,
};
/** How much of a turn by hand is left after each picture of the film. */
const RETURN_RATE = 0.985;
/** Tails behind the lights while they fly, and only a hint of them otherwise. */
const TRAIL = { flying: 0.8, resting: 0.3 };

function createStory(dataset: CovidDataset) {
  const toDay = (date: string) =>
    Math.max(
      0,
      dataset.dates.findLastIndex((entry) => entry <= date),
    );
  const toStop = ({ date, ...rest }: (typeof CHAPTERS)[number]): StoryStop => ({
    ...rest,
    day: toDay(date),
  });
  const [first, ...others] = CHAPTERS;
  const stops = [toStop(first), ...others.map(toStop)] as const;
  return { data: createStoryData(dataset), stops, timeline: createStoryTimeline(stops) };
}

export default function StoryView({ dataset, state, update, heading, status }: StoryViewProps) {
  const story = useMemo(() => (dataset ? createStory(dataset) : null), [dataset]);
  const stageRef = useRef<HTMLDivElement>(null);
  const dateRef = useRef<HTMLElement>(null);
  const confirmedRef = useRef<HTMLElement>(null);
  const deathsRef = useRef<HTMLElement>(null);
  const countriesRef = useRef<HTMLElement>(null);
  const sliderRef = useRef<HTMLInputElement>(null);
  const prefersStillness = useMediaQuery("(prefers-reduced-motion: reduce)");
  const {
    canvasRef: lightCanvasRef,
    isSupported: hasLights,
    lights,
    draw: drawLights,
  } = useLights(dataset, getStoryFrames);
  const { canvasRef: globeCanvasRef, drawGlobe } = useGlobe(
    hasLights ? null : (story?.data ?? null),
    INITIAL_FRAME,
  );
  const sound = useSound(lights);
  const { play: playSound } = sound;
  const pictureRef = useRef({ frame: INITIAL_FRAME, seconds: -1 });
  const repaintRef = useRef<() => void>(() => undefined);
  const { turnRef, handlers } = useTurn(
    useCallback(() => {
      repaintRef.current();
    }, []),
  );

  const paint = useCallback(
    (frame: StoryFrame, seconds: number) => {
      const isMoving = seconds !== pictureRef.current.seconds;
      pictureRef.current = { frame, seconds };
      const turn = turnRef.current;
      if (isMoving) {
        turn.longitude *= RETURN_RATE;
        turn.latitude *= RETURN_RATE;
      }
      if (!hasLights) {
        drawGlobe(frame, seconds, turn);
        return;
      }
      const isOpening = frame.from === "stars";
      // Who prefers stillness sees the forms, but not the flight between them.
      const morph = prefersStillness ? (isOpening ? 1 : Math.round(frame.morph)) : frame.morph;
      const trail = morph < 1 ? TRAIL.flying : TRAIL.resting;
      drawLights({
        day: frame.day,
        motion: prefersStillness ? 0 : frame.motion,
        from: frame.from,
        to: frame.to,
        morph,
        focus: [frame.focus[0] + turn.longitude, frame.focus[1] + turn.latitude],
        selected: null,
        pointer: null,
        trail: isMoving && !prefersStillness ? trail : 0,
      });
    },
    [drawGlobe, drawLights, hasLights, prefersStillness, turnRef],
  );
  useEffect(() => {
    repaintRef.current = () => {
      paint(pictureRef.current.frame, pictureRef.current.seconds);
    };
  }, [paint]);

  const onFrame = useCallback(
    (frame: StoryFrame, seconds: number) => {
      const isPassing = seconds !== pictureRef.current.seconds;
      paint(frame, seconds);
      playSound(frame.day, isPassing);
      if (!story || !dataset) return;
      const { data } = story;
      const day = Math.floor(frame.day);
      const date = formatDate(dataset.dates[day] ?? "");
      const setText = (element: HTMLElement | null, text: string) => {
        if (element && element.textContent !== text) element.textContent = text;
      };
      setText(dateRef.current, date);
      setText(confirmedRef.current, formatNumber(interpolateDay(data.worldConfirmed, frame.day)));
      setText(deathsRef.current, formatNumber(interpolateDay(data.worldDeaths, frame.day)));
      setText(countriesRef.current, formatNumber(data.affectedCountries[day] ?? 0));
      if (sliderRef.current) {
        sliderRef.current.value = String(day);
        sliderRef.current.setAttribute("aria-valuetext", date);
      }
      stageRef.current?.style.setProperty("--progress", String(frame.day / (data.dayCount - 1)));
    },
    [dataset, paint, playSound, story],
  );

  const player = useStoryPlayer(story?.timeline ?? null, !prefersStillness, onFrame);
  const chapter = CHAPTERS[player.stop] ?? CHAPTERS[0];
  const chapterDay = story?.stops[player.stop]?.day ?? 0;
  const PlayIcon = player.isPlaying ? Pause : player.isFinished ? RotateCcw : Play;

  useEffect(() => {
    if (!player.isPlaying) playSound(pictureRef.current.frame.day, false);
  }, [player.isPlaying, playSound]);

  const goToStop = (stop: number) => {
    if (story) player.seek(story.timeline.getSecondsAtStop(stop));
  };

  return (
    <div className="story" data-form={hasLights ? chapter.form : "globe"} ref={stageRef}>
      {hasLights ? (
        <canvas className="light-canvas" ref={lightCanvasRef} {...handlers}>
          Bild aus Lichtern. Jedes steht für dieselbe Zahl bestätigter Fälle und leuchtet auf, wenn
          sie gemeldet werden.
        </canvas>
      ) : (
        <canvas className="story-globe" ref={globeCanvasRef} {...handlers}>
          Weltkugel. Helle Lichter zeigen, wo gerade viele neue Fälle gemeldet werden.
        </canvas>
      )}

      <header className="story-header">
        {heading}
        {hasLights && (
          <div className="page-actions">
            <SoundToggle sound={sound} />
            <ViewLink className="button story-lights" state={state} update={update} view="lights">
              <Sparkles aria-hidden size={18} />
              <span>Lichter formen</span>
            </ViewLink>
          </div>
        )}
      </header>

      {story && dataset ? (
        <>
          <div aria-live={player.isPlaying ? "off" : "polite"} className="story-chapter">
            <div className="story-text" key={player.stop}>
              {/* The day this text is about. Time passes below, together with the figures. */}
              <p className="story-date">{formatDate(chapter.date)}</p>
              <h2>{chapter.title}</h2>
              <p>{chapter.getText(story.data.getFacts(chapterDay))}</p>
              {hasLights && chapter.lightText && (
                <p className="story-light-text">
                  {chapter.lightText}{" "}
                  {player.stop === CHAPTERS.length - 1 && (
                    <ViewLink state={state} update={update} view="lights">
                      Lichter selbst formen
                    </ViewLink>
                  )}
                </p>
              )}
              {chapter.source && (
                <p className="story-source">
                  Quelle zum Ereignis: <a href={chapter.source.url}>{chapter.source.label}</a>
                </p>
              )}
            </div>
          </div>

          <div className="story-status">
            <div className="story-stand">
              <p>
                Stand <strong ref={dateRef} />
              </p>
              {lights && <LightLegend unit={lights.unit} />}
            </div>
            <dl className="story-figures">
              <div>
                <dt>Bestätigte Fälle</dt>
                <dd ref={confirmedRef} />
              </div>
              <div>
                <dt>Todesfälle</dt>
                <dd ref={deathsRef} />
              </div>
              <div>
                <dt>Betroffene Länder</dt>
                <dd ref={countriesRef} />
              </div>
            </dl>
          </div>

          <div className="story-player">
            <StoryScrubber
              chapterDays={story.stops.map(({ day }) => day)}
              dates={dataset.dates}
              onSeek={(day) => {
                player.seek(story.timeline.getSecondsAtDay(day));
              }}
              sliderRef={sliderRef}
              worldAverages={story.data.worldAverages}
            />
            <div className="story-controls">
              <button
                aria-disabled={player.stop === 0}
                aria-label="Vorheriges Kapitel"
                className="icon-button"
                onClick={() => {
                  goToStop(player.stop - 1);
                }}
                type="button"
              >
                <SkipBack aria-hidden size={20} />
              </button>
              <button
                aria-label={
                  player.isPlaying
                    ? "Anhalten"
                    : player.isFinished
                      ? "Noch einmal ansehen"
                      : "Abspielen"
                }
                className="story-play"
                onClick={player.toggle}
                type="button"
              >
                <PlayIcon aria-hidden size={22} />
              </button>
              <button
                aria-disabled={player.stop === CHAPTERS.length - 1}
                aria-label="Nächstes Kapitel"
                className="icon-button"
                onClick={() => {
                  goToStop(player.stop + 1);
                }}
                type="button"
              >
                <SkipForward aria-hidden size={20} />
              </button>
              <span className="story-position">
                Kapitel {player.stop + 1} von {CHAPTERS.length}
              </span>
              <ViewLink
                className="button button-primary story-explore"
                state={state}
                update={update}
                view="overview"
              >
                Selbst erkunden
                <ArrowRight aria-hidden size={18} />
              </ViewLink>
            </div>
          </div>
        </>
      ) : (
        <div className="story-chapter">{status}</div>
      )}
    </div>
  );
}
