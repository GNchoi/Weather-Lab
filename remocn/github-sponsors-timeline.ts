// 출처: Remocn (https://remocn.dev) - github-sponsors, brighten 광고에 맞게 고침
import { defineTimeline, type TimelineElement } from "./timeline";

// The heart drawing itself and pulsing, docking up into the header, the
// sponsors' avatars blurring in one after another, then the thank-you, the
// sponsor count and the call to action. Frames on the 30 fps scene
// timeline, after `speed`. The ids are public: a saved `timing` prop refers
// to them.

export type GitHubSponsorsElementId =
  | "heart"
  | "dock"
  | `avatar:${number}`
  | "thanks"
  | "count"
  | "cta";

export interface SponsorEntry {
  /** 카드 안에서 사진의 가로 위치 */
  position?: string;
  login: string;
  avatarUrl: string;
}

export interface GitHubSponsorsTimingProps {
  sponsors?: readonly SponsorEntry[];
}

export const DEFAULT_SPONSORS: SponsorEntry[] = [];

const DRAW_END = 40;
const PULSE_END = 62;
const HEART_DOCK_START = 52;
const HEART_DOCK_END = 84;
const AVATAR_START = 70;
const AVATAR_STEP = 3;
const AVATAR_DUR = 22;
/** The avatars all start within this many frames, however many there are. */
const AVATAR_WINDOW = 56;
const THANK_START = 150;
const SUB_START = 166;
const CTA_START = 182;
const CTA_DUR = 22;

// `heart` draws its outline; its fill fades in from `fillAt` to `fillEnd`
// and it pulses through `pulseAt`, `squeeze`, `bounce` and `pulseEnd`.
// `dock` carries it up into the header. `avatar:<i>` is sponsor `i`; the list
// is a chain. `thanks` and `count` start the thank-you line and the sponsor
// count; `cta` brings in the button and, `account` later, the account link.
export const gitHubSponsorsTimeline = defineTimeline<
  GitHubSponsorsElementId,
  GitHubSponsorsTimingProps
>(({ sponsors = DEFAULT_SPONSORS }) => {
  const count = sponsors.length;
  const avatarStep =
    count > 1 ? Math.min(AVATAR_STEP, AVATAR_WINDOW / (count - 1)) : 0;
  const elements: TimelineElement<GitHubSponsorsElementId>[] = [
    {
      id: "heart",
      lane: "Heart",
      label: "heart",
      start: 0,
      length: DRAW_END,
      beats: {
        fillAt: DRAW_END - 8,
        fillEnd: PULSE_END,
        pulseAt: DRAW_END - 2,
        squeeze: DRAW_END + 6,
        bounce: DRAW_END + 17,
        pulseEnd: PULSE_END,
      },
    },
    {
      id: "dock",
      lane: "Heart",
      label: "dock",
      start: HEART_DOCK_START,
      length: HEART_DOCK_END - HEART_DOCK_START,
      follows: "heart",
    },
  ];
  sponsors.forEach((sponsor, i) => {
    elements.push({
      id: `avatar:${i}`,
      lane: "Avatars",
      label: sponsor.login,
      start: AVATAR_START + i * avatarStep,
      length: AVATAR_DUR,
      follows: i > 0 ? `avatar:${i - 1}` : "heart",
    });
  });
  elements.push(
    {
      id: "thanks",
      lane: "Copy",
      label: "Thank you",
      start: THANK_START,
      length: SUB_START - THANK_START,
      follows: count > 0 ? `avatar:${count - 1}` : "dock",
    },
    {
      id: "count",
      lane: "Copy",
      label: "sponsor count",
      start: SUB_START,
      length: CTA_START - SUB_START,
      follows: "thanks",
    },
    {
      id: "cta",
      lane: "Copy",
      label: "Become a sponsor",
      start: CTA_START,
      length: CTA_DUR,
      follows: "count",
      beats: { account: 8 },
    },
  );
  return elements;
});
