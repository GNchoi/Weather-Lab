// 출처: Remocn (https://remocn.dev) - github-stars, brighten 광고에 맞게 고침
"use client";

import { memo, useMemo, useState } from "react";
import { AbsoluteFill, Easing, Img, interpolate } from "remotion";
import { Odometer } from "./number-wheel";
import { useSceneConfig, useSceneFrame } from "./frame-rate";
import { useGlide } from "./glide";
import { type Timing, useTimeline } from "./timeline";
import {
  COUNT_PORTION,
  type GitHubStarsElementId,
  gitHubStarsTimeline,
} from "./github-stars-timeline";

export interface Stargazer {
  login: string;
  avatarUrl: string;
  /** ISO date string, e.g. "2021-03-04" */
  starredAt: string;
}

export interface GitHubStarsProps {
  repo?: string;
  totalStars?: number;
  stargazers?: Stargazer[];
  orientation?: "horizontal" | "vertical";
  accentColor?: string;
  speed?: number;
  theme?: "light" | "dark";
  repoAvatarUrl?: string;
  /** 숫자 아래에 작게 나오는 안내 문구 */
  note?: string;
  /**
   * Moves, trims or stretches the count, the scroll and the newest row's
   * highlight, by the ids in `./timeline`. Frames on the scene timeline,
   * after `speed`.
   */
  timing?: Timing<GitHubStarsElementId>;
}

/** Where a ramp runs, in frames of the scene timeline. */
export interface GitHubStarsSpan {
  start: number;
  end: number;
}

/**
 * Built-in mock stargazers so the composition renders immediately from defaults
 * (own-your-code: no external data needed after `shadcn add`). Real low-id GitHub
 * avatar URLs are CORS-ok, so the docs preview shows round photos.
 */
export const SAMPLE_STARGAZERS: Stargazer[] = [];

// Load fonts INSIDE the composition (via @remotion/google-fonts, which waits for
// the font with delayRender before rendering frames). Server renders run in a
// bare headless Chromium with no app CSS / `--font-*` vars, so without this the
// MP4 falls back to the default sans-serif. Manrope for UI text, JetBrains Mono
// for the numeric star counter (odometer).
const FONT_FAMILY = "'Noto Sans KR', sans-serif";
const MONO_FAMILY = FONT_FAMILY;

interface Theme {
  bg: string;
  bgSubtle: string;
  fg: string;
  fgMuted: string;
  border: string;
}

const THEMES: Record<"light" | "dark", Theme> = {
  light: {
    bg: "#FFFDF9",
    bgSubtle: "#F7ECDC",
    fg: "#3A281B",
    fgMuted: "#7A6654",
    border: "#EADCC8",
  },
  dark: {
    bg: "#0a0a0a",
    bgSubtle: "#111113",
    fg: "#fafafa",
    fgMuted: "#a1a1aa",
    border: "#262626",
  },
};

// --- Pure helpers (unit-tested) -------------------------------------------

/**
 * Clamp a stargazer list to at most `max` evenly-sampled keyframe rows while
 * always preserving the first and last entry. Safety net for callers that pass
 * a huge array straight into the composition.
 */
export function downsampleStargazers(
  stargazers: Stargazer[],
  max = 60,
): Stargazer[] {
  const len = stargazers.length;
  if (len <= max) return stargazers;
  if (max <= 1) return len ? [stargazers[0]] : [];
  const out: Stargazer[] = [];
  for (let i = 0; i < max; i++) {
    out.push(stargazers[Math.round((i * (len - 1)) / (max - 1))]);
  }
  return out;
}

const MAX_ELASTIC_OVERSHOOT = 0.0658; // Easing.elastic(1) peak−1 (true ≈0.0657267), rounded UP for use as a safety bound
const SCROLL_OVERSHOOT = 1 + MAX_ELASTIC_OVERSHOOT; // ≈1.0658
const MASK_SOLID_FRACTION = 0.88; // bottom fade mask is solid until 88% of viewport height

/** Monotonic counter ramp — mirrors the reference StarCount easing. Drives the
 *  odometer, which must stay monotonic or the digit wheels roll backward. */
export function computeCounterProgress(
  {
    frame,
    speed = 1,
    durationInFrames,
  }: {
    frame: number;
    speed?: number;
    durationInFrames: number;
  },
  span: GitHubStarsSpan = {
    start: 0,
    end: durationInFrames * COUNT_PORTION,
  },
): number {
  return interpolate(frame * speed, [span.start, span.end], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.5, 1, 0.5, 1),
  });
}

/** Elastic scroll ramp — mirrors the reference avatar slide. NON-monotonic:
 *  overshoots to ~SCROLL_OVERSHOOT near t≈0.63 and settles to exactly 1 at t=1.
 *  Drives only scrollY (never the odometer). */
export function computeScrollProgress(
  {
    frame,
    speed = 1,
    durationInFrames,
  }: {
    frame: number;
    speed?: number;
    durationInFrames: number;
  },
  span: GitHubStarsSpan = { start: 0, end: durationInFrames },
): number {
  return interpolate(frame * speed, [span.start, span.end], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.elastic(0.8),
  });
}

/** Empty rows appended below the last stargazer so the elastic recoil never
 *  lifts real content off the mask-solid zone, revealing a void. Single source
 *  of truth shared with isScrollContained so the two cannot drift. */
export function computeSpacerRows({
  N,
  rowH,
  viewportH,
  visibleRows,
}: {
  N: number;
  rowH: number;
  viewportH: number;
  visibleRows: number;
}): number {
  const D = Math.max(0, (N - visibleRows + 1) * rowH);
  const needPx =
    MASK_SOLID_FRACTION * viewportH - N * rowH + SCROLL_OVERSHOOT * D;
  return Math.max(0, Math.ceil(needPx / rowH));
}

/** True when, at the elastic overshoot peak, content still fills the mask-solid
 *  zone (no void revealed). True by construction given computeSpacerRows. */
export function isScrollContained({
  N,
  rowH,
  viewportH,
  visibleRows,
}: {
  N: number;
  rowH: number;
  viewportH: number;
  visibleRows: number;
}): boolean {
  const D = Math.max(0, (N - visibleRows + 1) * rowH);
  const spacerPx =
    computeSpacerRows({ N, rowH, viewportH, visibleRows }) * rowH;
  return (
    N * rowH + spacerPx - SCROLL_OVERSHOOT * D >=
    MASK_SOLID_FRACTION * viewportH
  );
}

/** The running counter value for a given scroll progress. Locks at totalStars. */
export function getStarCount(
  scrollProgress: number,
  totalStars: number,
): number {
  return Math.round(scrollProgress * totalStars);
}

// --- Sub-components --------------------------------------------------------

function StarGlyph({ size, fill }: { size: number; fill: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      color={fill}
      fill={fill}
      stroke={fill}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <title>좋아요</title><path d="M12 4.5C14.3 2.2 18 2.2 20.3 4.5C22.6 6.9 22.6 10.7 20.3 13L12 21.3L3.7 13C1.4 10.7 1.4 6.9 3.7 4.5C6 2.2 9.7 2.2 12 4.5Z" />
    </svg>
  );
}

function Avatar({
  login,
  avatarUrl,
  size,
  theme,
}: {
  login: string;
  avatarUrl: string;
  size: number;
  theme: Theme;
}) {
  const [errored, setErrored] = useState(false);
  const ringStyle = {
    width: size,
    height: size,
    borderRadius: 9999,
    border: `1px solid ${theme.border}`,
    flexShrink: 0,
  } as const;

  if (errored || !avatarUrl) {
    return (
      <div
        style={{
          ...ringStyle,
          background: theme.bgSubtle,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: theme.fgMuted,
          fontSize: size * 0.42,
          fontWeight: 600,
        }}
      >
        {login.charAt(0).toUpperCase()}
      </div>
    );
  }

  return (
    <Img
      src={avatarUrl}
      crossOrigin="anonymous"
      onError={() => setErrored(true)}
      style={{ ...ringStyle, objectFit: "cover" }}
    />
  );
}

interface RowProps {
  stargazer: Stargazer;
  index: number;
  rowH: number;
  avatarSize: number;
  loginSize: number;
  dateLabel: string;
  accent: string;
  theme: Theme;
  isActive: boolean;
  settle: number;
  showSeparator: boolean;
  opacity: number;
}

const Row = memo(function Row({
  stargazer,
  index,
  rowH,
  avatarSize,
  loginSize,
  dateLabel,
  accent,
  theme,
  isActive,
  settle,
  showSeparator,
  opacity,
}: RowProps) {
  return (
    <div
      style={{
        position: "relative",
        height: rowH,
        display: "flex",
        alignItems: "center",
        paddingLeft: 24,
        paddingRight: 24,
        background: "transparent",
        opacity,
        boxSizing: "border-box",
        borderBottom:
          showSeparator && !isActive ? `1px solid ${theme.border}` : "none",
      }}
    >
      {isActive && (
        <>
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: theme.bgSubtle,
              opacity: settle,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              bottom: 0,
              width: 2,
              background: accent,
              opacity: settle,
            }}
          />
        </>
      )}
      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          width: "100%",
        }}
      >
        <Avatar
          login={stargazer.login}
          avatarUrl={stargazer.avatarUrl}
          size={avatarSize}
          theme={theme}
        />
        <div style={{ marginLeft: 20, minWidth: 0, flex: 1 }}>
          <div
            style={{
              fontSize: loginSize,
              fontWeight: 600,
              color: theme.fg,
              fontFamily: FONT_FAMILY,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              lineHeight: 1.2,
            }}
          >
            {stargazer.login}
          </div>
          <div
            style={{
              fontSize: 18,
              fontWeight: 400,
              color: theme.fgMuted,
              fontFamily: FONT_FAMILY,
              lineHeight: 1.3,
            }}
          >
            {dateLabel}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            color: theme.fgMuted,
            fontFamily: MONO_FAMILY,
            fontSize: 18,
            fontVariantNumeric: "tabular-nums",
            flexShrink: 0,
          }}
        >
          <StarGlyph size={20} fill={accent} />
          <span>좋아요</span>
        </div>
      </div>
    </div>
  );
});

// --- Main composition ------------------------------------------------------

export function GitHubStars(props: GitHubStarsProps) {
  const {
    repo = "remotion-dev/remotion",
    totalStars = 24813,
    stargazers = SAMPLE_STARGAZERS,
    orientation = "horizontal",
    accentColor = "#ffbb00",
    speed = 1,
    theme = "light",
    repoAvatarUrl,
    note,
    timing,
  } = props;
  const glide = useGlide();
  const frame = useSceneFrame();
  const { durationInFrames, width, height } = useSceneConfig();
  // The ramps span `durationInFrames` of the sped-up timeline, so the
  // animation ends early at speed > 1 and the schedule is fitted to that.
  const tl = useTimeline(gitHubStarsTimeline, props, durationInFrames, timing);
  const counterEl = tl.get("counter");
  const scrollEl = tl.get("scroll");
  const settleEl = tl.get("settle");
  const t = THEMES[theme] ?? THEMES.light;
  const isVertical = orientation === "vertical";

  // Render at the native reference size for the orientation, then scale to fit
  // the actual canvas — keeps proportions at any resolution and letterboxes a
  // vertical layout cleanly inside a horizontal preview canvas.
  const refW = isVertical ? 720 : 1280;
  const refH = isVertical ? 1280 : 720;
  const stageScale = Math.min(width / refW, height / refH);

  const rows = useMemo(() => downsampleStargazers(stargazers), [stargazers]);
  const N = rows.length;

  // Progress drivers: monotonic counter ramp + non-monotonic elastic scroll.
  const counterProgress = computeCounterProgress(
    { frame, speed, durationInFrames },
    counterEl,
  );
  const pScroll = computeScrollProgress(
    { frame, speed, durationInFrames },
    scrollEl,
  );
  const scrollAt = (f: number) =>
    computeScrollProgress({ frame: f, speed, durationInFrames }, scrollEl);

  const current = counterProgress * totalStars;

  // List viewport geometry (in reference px).
  const rowH = isVertical ? 96 : 88;
  const avatarSize = isVertical ? 60 : 56;
  const loginSize = isVertical ? 30 : 28;
  const formattedRows = useMemo(
    () =>
      rows.map((sg) => {
        return { sg, dateLabel: sg.starredAt };
      }),
    [rows],
  );

  const viewport = isVertical
    ? { x: 48, y: 320, w: 624, h: 888, radius: 28 }
    : { x: 560, y: 60, w: 640, h: 600, radius: 24 };

  const D = Math.max(0, N * rowH + 40 - viewport.h);
  const scrollY = -pScroll * D;
  // The elastic ramp has no clean progress to test, so the list counts as
  // moving while its offset differs from a neighbouring frame.
  const scrolling =
    Math.abs(scrollAt(frame + 1) - pScroll) * D > 1e-3 ||
    Math.abs(pScroll - scrollAt(frame - 1)) * D > 1e-3;

  const spacerPx = 40;

  const settle = interpolate(
    frame * speed,
    [settleEl.start, settleEl.end],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );

  // Counter zone type scale.
  const counterSize = isVertical ? 96 : 120;
  const starSize = isVertical ? 56 : 64;
  const underlineMax = isVertical ? 200 : 240;
  const underlineWidth = counterProgress * underlineMax;

  const fadeH = Math.round(viewport.h * 0.12);

  const listViewport = (
    <div
      style={{
        position: "absolute",
        left: viewport.x,
        top: viewport.y,
        width: viewport.w,
        height: viewport.h,
        overflow: "hidden",
        borderRadius: viewport.radius,
        border: `1px solid ${t.border}`,
        background: t.bg,
      }}
    >
      <div
        style={{
          // `transform` rather than `translate`: the mark that leans the rows
          // while the list scrolls rides on `transform` only.
          transform: `translateY(${scrollY}px)${glide(scrolling)}`,
        }}
      >
        {formattedRows.map(({ sg, dateLabel }, i) => (
          <Row
            key={`${sg.login}-${i}`}
            stargazer={sg}
            index={i}
            rowH={rowH}
            avatarSize={avatarSize}
            loginSize={loginSize}
            dateLabel={dateLabel}
            accent={accentColor}
            theme={t}
            isActive={i === N - 1}
            settle={i === N - 1 ? settle : 0}
            showSeparator={i < N - 1}
            opacity={1}
          />
        ))}
        {spacerPx > 0 && (
          <div style={{ height: spacerPx }} aria-hidden="true" />
        )}
      </div>
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: fadeH,
          background: `linear-gradient(to bottom, ${t.bg}, transparent)`,
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: fadeH,
          background: `linear-gradient(to top, ${t.bg}, transparent)`,
          pointerEvents: "none",
        }}
      />
    </div>
  );

  const underline = (
    <div
      style={{
        height: 4,
        width: underlineWidth,
        background: accentColor,
        borderRadius: 2,
      }}
    />
  );

  const repoOwner = repo.split("/")[0] || repo;
  const repoAvatarSize = isVertical ? 28 : 32;
  const repoAvatarSrc =
    repoAvatarUrl ?? `https://unavatar.io/github/${repoOwner}`;

  const repoSlug = (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        maxWidth: isVertical ? 600 : 392,
      }}
    >
      <Avatar
        login={repoOwner}
        avatarUrl={repoAvatarSrc}
        size={repoAvatarSize}
        theme={t}
      />
      <div
        style={{
          fontSize: isVertical ? 20 : 24,
          fontWeight: 700,
          color: t.fgMuted,
          fontFamily: FONT_FAMILY,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {repo}
      </div>
    </div>
  );

  const counterZone = isVertical ? (
    <div
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: refW,
        height: 300,
        paddingTop: 72,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 14,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <StarGlyph size={starSize} fill={accentColor} />
        <Odometer current={current} fontSize={counterSize} color={t.fg} />
      </div>
      {underline}
      {repoSlug}
    </div>
  ) : (
    <div
      style={{
        position: "absolute",
        left: 80,
        top: 0,
        width: 392,
        height: refH,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "flex-start",
      }}
    >
      <StarGlyph size={starSize} fill={accentColor} />
      <div style={{ height: 20 }} />
      <Odometer current={current} fontSize={counterSize} color={t.fg} />
      <div style={{ height: 16 }} />
      {underline}
      <div style={{ height: 20 }} />

      {repoSlug}
      {note ? <div style={{ marginTop: 14, fontSize: 18, fontWeight: 700, color: t.fgMuted, fontFamily: FONT_FAMILY }}>{note}</div> : null}
    </div>
  );

  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: refW,
          height: refH,
          translate: "-50% -50%",
          scale: `${stageScale}`,
        }}
      >
        {counterZone}
        {listViewport}
      </div>
    </AbsoluteFill>
  );
}
