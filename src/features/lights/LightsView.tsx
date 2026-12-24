import { Clapperboard, ImageDown, Pause, Play, Waves } from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import type { DashboardState } from "../../app/dashboardState";
import type { UpdateDashboard } from "../../app/useDashboardState";
import { useMediaQuery } from "../../app/useMediaQuery";
import { ViewLink } from "../../app/ViewLink";
import { getValueAt } from "../../domain/analytics";
import { findCountryByArchiveName, findCountryByCode } from "../../domain/countries";
import type { CovidDataset } from "../../domain/types";
import { formatCompact, formatDate, formatNumber } from "../../lib/format";
import { getTooltipPosition } from "../../lib/tooltipPosition";
import { getFormFrames, type FormFrames, type LightForm } from "../../lights/forms";
import { LightLegend } from "../../lights/LightLegend";
import { pick } from "../../lights/picking";
import { SoundToggle } from "../../lights/SoundToggle";
import { useLights } from "../../lights/useLights";
import { useSound } from "../../lights/useSound";
import { useTurn } from "../../lights/useTurn";
import { CountrySelect } from "../../ui/CountrySelect";
import { PointerTooltip, type PointerTooltipProps } from "../../ui/PointerTooltip";
import { SegmentedControl } from "../../ui/SegmentedControl";
import { FORM_INFO } from "./formInfo";
import { LightLabels } from "./LightLabels";
import { savePicture } from "./savePicture";
import { useLightLoop } from "./useLightLoop";

interface LightsViewProps {
  readonly dataset: CovidDataset | null;
  readonly state: DashboardState;
  readonly update: UpdateDashboard;
  /** The heading of the page. It takes the focus after navigation, so the app owns it. */
  readonly heading: ReactNode;
  /** Shown instead of the lights while there is no data. */
  readonly status: ReactNode;
}

/** The address follows once the slider has come to rest. Browsers limit how often it may change. */
const ADDRESS_DELAY = 350;
/** A click that moves further than this was meant to turn the globe. */
const CLICK_TOLERANCE = 5;
/** The room that `lights.css` leaves between the text and the controls. */
const getFrames = (width: number, height: number): FormFrames => {
  const room =
    width < 768
      ? { left: 14, right: width - 14, top: 168, bottom: height - 300 }
      : { left: 32, right: width - 32, top: height < 700 ? 72 : 88, bottom: height - 204 };
  return getFormFrames(room, { width, height });
};

export default function LightsView({ dataset, state, update, heading, status }: LightsViewProps) {
  const { form, country: code } = state;
  const lastDay = (dataset?.dates.length ?? 1) - 1;
  const linkedDay = useMemo(() => {
    const day = dataset?.dates.findLastIndex((date) => date <= (state.to ?? date)) ?? 0;
    return day < 0 ? lastDay : day;
  }, [dataset, lastDay, state.to]);

  const prefersStillness = useMediaQuery("(prefers-reduced-motion: reduce)");
  const [motionChoice, setMotionChoice] = useState<boolean | null>(null);
  const isMoving = motionChoice ?? !prefersStillness;
  /** The day while it differs from the address: during playing and dragging. */
  const [draftDay, setDraftDay] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [settled, setSettled] = useState<LightForm | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [hovered, setHovered] = useState<PointerTooltipProps | null>(null);
  const pointerRef = useRef({ x: 0, y: 0, isInside: false });
  const pressRef = useRef({ x: 0, y: 0 });

  const { canvasRef, isSupported, lights, draw } = useLights(dataset, getFrames);
  const sound = useSound(lights);
  const country = code === null ? null : (findCountryByCode(code) ?? null);
  const selected = lights?.countries.findIndex((entry) => entry.country.code === code) ?? -1;
  const day = Math.min(draftDay ?? linkedDay, lastDay);
  const date = dataset?.dates[day] ?? "";

  const loopRef = useRef<{ refresh: () => void } | null>(null);
  const onTurn = useCallback(() => {
    loopRef.current?.refresh();
  }, []);
  const { turnRef, handlers } = useTurn(onTurn);
  const loop = useLightLoop({
    target: {
      form,
      day,
      lastDay,
      selected: selected < 0 ? null : selected,
      isPlaying,
      isMoving,
    },
    turnRef,
    pointerRef,
    draw,
    onDay: setDraftDay,
    onEnd: () => {
      setIsPlaying(false);
    },
    onSettled: setSettled,
  });
  const { sceneRef } = loop;
  useEffect(() => {
    loopRef.current = loop;
  });

  const { play } = sound;
  useEffect(() => {
    play(day, isPlaying);
  }, [day, isPlaying, play, sound.isOn]);

  useEffect(() => {
    if (draftDay === null || isPlaying) return undefined;
    const timer = setTimeout(() => {
      update({ to: draftDay >= lastDay ? null : (dataset?.dates[draftDay] ?? null) });
      setDraftDay(null);
    }, ADDRESS_DELAY);
    return () => {
      clearTimeout(timer);
    };
  }, [dataset, draftDay, isPlaying, lastDay, update]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const observer = new ResizeObserver(() => {
      setSize({ width: canvas.clientWidth, height: canvas.clientHeight });
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
    };
  }, [canvasRef]);

  const frames = useMemo(() => getFrames(size.width, size.height), [size]);

  if (!dataset) {
    return (
      <div className="lights">
        <canvas aria-hidden className="light-canvas" ref={canvasRef} />
        <header className="lights-header">{heading}</header>
        <div className="lights-status">{status}</div>
      </div>
    );
  }

  const unit = lights?.unit ?? 1000;
  const cases = getValueAt(dataset, "confirmed", day, country?.archiveName) ?? 0;
  const deaths = getValueAt(dataset, "deaths", day, country?.archiveName) ?? 0;
  const newCases = getValueAt(dataset, "newConfirmed", day, country?.archiveName);
  const count = country
    ? Math.min(Math.floor(cases / unit), lights?.countries[selected]?.total ?? 0)
    : (lights?.countByDay[day] ?? 0);
  const place = country?.label ?? "Weltweit";
  const info = FORM_INFO.find((entry) => entry.form === form);
  const PlayIcon = isPlaying ? Pause : Play;

  const findAt = (event: PointerEvent<HTMLCanvasElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const point = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    const found =
      lights && settled === form ? pick(form, point, frames, sceneRef.current.focus, lights) : null;
    return { point, found };
  };
  const describe = (found: ReturnType<typeof pick>) => {
    if (!found) return null;
    if ("day" in found) {
      const value = getValueAt(dataset, "newConfirmed", found.day);
      return {
        title: formatDate(dataset.dates[found.day] ?? ""),
        detail: `${formatNumber(value)} neue Fälle`,
      };
    }
    const value = getValueAt(dataset, "confirmed", day, found.archiveName);
    return {
      title: findCountryByArchiveName(found.archiveName)?.label ?? found.archiveName,
      detail: `${formatNumber(value)} Fälle`,
    };
  };

  return (
    <div className="lights" data-form={form}>
      <canvas
        className="light-canvas"
        ref={canvasRef}
        {...handlers}
        onPointerDown={(event) => {
          pressRef.current = { x: event.clientX, y: event.clientY };
          if (form === "globe") handlers.onPointerDown(event);
        }}
        onPointerLeave={() => {
          pointerRef.current.isInside = false;
          setHovered(null);
        }}
        onPointerMove={(event) => {
          handlers.onPointerMove(event);
          const { point, found } = findAt(event);
          pointerRef.current = { ...point, isInside: event.pointerType === "mouse" };
          const text = describe(found);
          setHovered(text && { ...text, position: getTooltipPosition(event.currentTarget, event) });
        }}
        onPointerUp={(event) => {
          const { x, y } = pressRef.current;
          if (Math.hypot(event.clientX - x, event.clientY - y) > CLICK_TOLERANCE) return;
          const { found } = findAt(event);
          if (found && "day" in found) {
            setIsPlaying(false);
            setDraftDay(Math.min(found.day, lastDay));
          } else {
            const hit = found && findCountryByArchiveName(found.archiveName)?.code;
            update({ country: hit && hit !== code ? hit : null });
          }
        }}
      />
      {lights && settled && size.width > 0 && (
        <LightLabels dates={dataset.dates} form={settled} frames={frames} lights={lights} />
      )}
      {hovered && <PointerTooltip {...hovered} />}

      <header className="lights-header">
        {heading}
        <div className="page-actions">
          <SoundToggle sound={sound} />
          <button
            aria-label="Bewegung"
            aria-pressed={isMoving}
            className="icon-button"
            onClick={() => {
              setMotionChoice(!isMoving);
            }}
            title={isMoving ? "Bewegung anhalten" : "Bewegung einschalten"}
            type="button"
          >
            <Waves aria-hidden size={20} />
          </button>
          <button
            aria-label="Bild speichern"
            className="icon-button"
            onClick={() => {
              const canvas = canvasRef.current;
              if (!canvas) return;
              // The picture only exists until the browser has shown it, so it is drawn once more.
              draw({ ...sceneRef.current, trail: 0 });
              savePicture(
                canvas,
                `${place}: ${formatNumber(count)} Lichter`,
                `1 Licht = ${formatNumber(unit)} bestätigte Fälle bis ${formatDate(date)}. Daten: Johns Hopkins University. COVID Insights`,
              );
            }}
            title="Bild speichern"
            type="button"
          >
            <ImageDown aria-hidden size={20} />
          </button>
          <ViewLink className="button lights-film" state={state} update={update} view="story">
            <Clapperboard aria-hidden size={18} />
            <span>Zeitreise</span>
          </ViewLink>
        </div>
      </header>

      <div className="lights-summary">
        {lights ? (
          <p className="lights-count">
            <strong>{formatNumber(count)}</strong> {count === 1 ? "Licht" : "Lichter"}
          </p>
        ) : (
          isSupported && <p className="lights-count">Die Lichter werden berechnet …</p>
        )}
        <p>
          {place}: {formatCompact(cases)} bestätigte Fälle und {formatCompact(deaths)} Todesfälle
          bis zum {formatDate(date)}.
        </p>
        {!isSupported && (
          <p className="lights-notice">
            Dein Browser kann die Lichter nicht zeichnen. Alle Zahlen findest du auch in der{" "}
            <ViewLink state={state} update={update} view="overview">
              Übersicht
            </ViewLink>
            .
          </p>
        )}
        {lights && <LightLegend unit={lights.unit} />}
      </div>

      <div className="lights-panel">
        <p className="lights-explanation">{info?.explanation}</p>
        <div className="lights-choices">
          <SegmentedControl
            label="Form der Lichter"
            onChange={(next) => {
              update({ form: next });
            }}
            options={FORM_INFO.map((entry) => ({ value: entry.form, label: entry.label }))}
            value={form}
          />
          <CountrySelect
            isDisabled={false}
            onChange={(next) => {
              update({ country: next });
            }}
            value={code}
          />
        </div>
        <div className="lights-time">
          <button
            aria-label={isPlaying ? "Anhalten" : "Zeit abspielen"}
            className="story-play"
            onClick={() => {
              if (!isPlaying && day >= lastDay) {
                setDraftDay(0);
                sceneRef.current = { ...sceneRef.current, day: 0 };
              }
              setIsPlaying(!isPlaying);
            }}
            type="button"
          >
            <PlayIcon aria-hidden size={22} />
          </button>
          <label>
            <span className="lights-day">
              <strong>{formatDate(date)}</strong>
              <span>{formatNumber(newCases)} neue Fälle an diesem Tag</span>
            </span>
            <input
              aria-label="Tag"
              aria-valuetext={formatDate(date)}
              max={lastDay}
              min={0}
              onChange={({ target }) => {
                setIsPlaying(false);
                setDraftDay(Number(target.value));
              }}
              type="range"
              value={day}
            />
          </label>
        </div>
      </div>
    </div>
  );
}
