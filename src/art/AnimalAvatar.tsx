import { useId } from 'react';
import type { Animal } from '../game/types';

export type Mood = 'idle' | 'happy' | 'sad' | 'focused';

type Props = {
  animal: Animal;
  mood?: Mood;
  className?: string;
  label?: string;
};

const MOOD_LABEL: Record<Mood, string> = {
  idle: 'ready',
  happy: 'celebrating',
  sad: 'disappointed',
  focused: 'focused',
};

export function AnimalAvatar({ animal, mood = 'idle', className, label }: Props) {
  const uid = useId().replace(/:/g, '');
  const background =
    animal === 'giraffe'
      ? '#FFEBC2'
      : animal === 'camel'
        ? '#FBE3CD'
        : animal === 'snake'
          ? '#D9F4E7'
          : '#E5E8F5';

  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label ? `${label}, ${MOOD_LABEL[mood]}` : undefined}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <defs>
        <radialGradient id={`bg-${uid}`} cx="34%" cy="24%" r="82%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="62%" stopColor={background} />
          <stop offset="100%" stopColor={background} />
        </radialGradient>
        <linearGradient id={`fur-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFD780" />
          <stop offset="100%" stopColor="#EBA83E" />
        </linearGradient>
        <linearGradient id={`camel-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E8B27F" />
          <stop offset="100%" stopColor="#C98B55" />
        </linearGradient>
        <linearGradient id={`snake-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#65C99B" />
          <stop offset="100%" stopColor="#2E9E79" />
        </linearGradient>
        <linearGradient id={`raccoon-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#B7BFCC" />
          <stop offset="100%" stopColor="#8C96A8" />
        </linearGradient>
      </defs>

      <circle cx="100" cy="100" r="96" fill={`url(#bg-${uid})`} />
      <g opacity="0.5">
        <circle cx="35" cy="44" r="4" fill="#FFFFFF" />
        <circle cx="166" cy="52" r="3" fill="#FFFFFF" />
        <circle cx="28" cy="142" r="3" fill="#FFFFFF" />
        <circle cx="172" cy="134" r="4" fill="#FFFFFF" />
        <path
          d="M152 162c3-6 11-6 14 0"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>

      {animal === 'giraffe' && (
        <Giraffe uid={uid} mood={mood} />
      )}
      {animal === 'camel' && <Camel uid={uid} mood={mood} />}
      {animal === 'snake' && <Snake uid={uid} mood={mood} />}
      {animal === 'raccoon' && <Raccoon uid={uid} mood={mood} />}
    </svg>
  );
}

function Giraffe({ uid, mood }: { uid: string; mood: Mood }) {
  return (
    <g>
      <path
        d="M74 198c-2-35 1-59 8-76h36c8 18 10 42 9 76z"
        fill={`url(#fur-${uid})`}
      />
      <path
        d="M84 152c0-7 6-12 13-10 8 2 11 8 10 15l-3 24c-9 3-19 2-27-1z"
        fill="#D98E2B"
        opacity="0.85"
      />
      <path
        d="M64 80c-8-4-14-14-6-21 8-6 17 2 18 12zM136 80c8-4 14-14 6-21-8-6-17 2-18 12z"
        fill="#E8A23C"
      />
      <path
        d="M87 56 82 36c-1-5 3-8 7-5l7 7zM113 56l5-20c1-5-3-8-7-5l-7 7z"
        fill="#B97422"
      />
      <circle cx="80" cy="33" r="8" fill="#F4C367" />
      <circle cx="120" cy="33" r="8" fill="#F4C367" />
      <circle cx="78" cy="31" r="2.5" fill="#B97422" />
      <circle cx="122" cy="31" r="2.5" fill="#B97422" />

      <ellipse cx="100" cy="90" rx="46" ry="40" fill={`url(#fur-${uid})`} />
      <path
        d="M58 82c-4-2-8-9-3-13 4-3 9 0 11 5zM142 82c4-2 8-9 3-13-4-3-9 0-11 5z"
        fill="#F7C66B"
      />
      <ellipse cx="100" cy="108" rx="27" ry="19" fill="#FFE4B5" />
      <ellipse cx="91" cy="106" rx="3.4" ry="2.4" fill="#B97422" />
      <ellipse cx="109" cy="106" rx="3.4" ry="2.4" fill="#B97422" />
      <path
        d="M93 114c4 4 10 4 14 0"
        fill="none"
        stroke="#8A5014"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <g>
        <circle cx="80" cy="87" r="4.5" fill="#7A4A12" />
        <circle cx="120" cy="87" r="4.5" fill="#7A4A12" />
        <circle cx="81.5" cy="85.5" r="1.5" fill="#FFFFFF" />
        <circle cx="121.5" cy="85.5" r="1.5" fill="#FFFFFF" />
      </g>
      <MoodDetails mood={mood} eyeY={87} leftEyeX={80} rightEyeX={120} />
      <g fill="#D98E2B" opacity="0.85">
        <circle cx="73" cy="76" r="5" />
        <circle cx="127" cy="72" r="4" />
        <circle cx="64" cy="93" r="3.5" />
        <circle cx="137" cy="92" r="3" />
        <circle cx="92" cy="62" r="3" />
        <circle cx="111" cy="59" r="2.6" />
      </g>
      <path
        d="M148 104c7-5 15-3 18 3-7 4-14 4-18-3z"
        fill="#4FA55E"
        opacity={mood === 'happy' ? 1 : 0.85}
      />
      <path d="M148 107c4 2 9 3 14 1" fill="none" stroke="#2F7A41" strokeWidth="1.6" />
      <g opacity="0.35" fill="#FF8A8A">
        <ellipse cx="67" cy="103" rx="7" ry="4" />
        <ellipse cx="133" cy="103" rx="7" ry="4" />
      </g>
    </g>
  );
}

function Camel({ uid, mood }: { uid: string; mood: Mood }) {
  return (
    <g>
      <path
        d="M48 200c-2-26 4-45 19-55 10-7 18-10 33-10s23 3 33 10c15 10 21 29 19 55z"
        fill={`url(#camel-${uid})`}
      />
      <path
        d="M75 151c8-10 17-14 25-14s17 4 25 14c-8 12-17 18-25 18s-17-6-25-18z"
        fill="#B97A44"
        opacity="0.45"
      />
      <path
        d="M74 198c-1-22 3-36 11-44l30-1c9 9 13 23 12 45z"
        fill="#F1C79B"
      />
      <path
        d="M65 84c-11-7-17-22-7-29 10-6 20 6 21 19zM135 84c11-7 17-22 7-29-10-6-20 6-21 19z"
        fill="#C98B55"
      />
      <ellipse cx="100" cy="91" rx="43" ry="38" fill={`url(#camel-${uid})`} />
      <path
        d="M62 86c-6-8-5-16 2-18 6-2 11 3 12 10zM138 86c6-8 5-16-2-18-6-2-11 3-12 10z"
        fill="#E8B27F"
      />
      <ellipse cx="100" cy="110" rx="30" ry="23" fill="#F6D7B0" />
      <ellipse cx="90" cy="108" rx="3.2" ry="2.4" fill="#A66A37" />
      <ellipse cx="110" cy="108" rx="3.2" ry="2.4" fill="#A66A37" />
      <path
        d="M88 118c4 5 8 7 12 7s8-2 12-7"
        fill="none"
        stroke="#8B5628"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M91 123c3 3 6 4 9 4s6-1 9-4"
        fill="#E39B7C"
        opacity={mood === 'happy' ? 1 : 0}
      />
      <g>
        <ellipse cx="81" cy="87" rx="5" ry="6" fill="#6E431D" />
        <ellipse cx="119" cy="87" rx="5" ry="6" fill="#6E431D" />
        <circle cx="82.5" cy="85" r="1.7" fill="#FFFFFF" />
        <circle cx="120.5" cy="85" r="1.7" fill="#FFFFFF" />
      </g>
      <path
        d="M72 80c4-6 10-8 14-7M114 73c4-1 10 1 14 7"
        fill="none"
        stroke="#7A4A22"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <MoodDetails mood={mood} eyeY={87} leftEyeX={81} rightEyeX={119} />
      <g opacity="0.5" stroke="#8B5628" strokeWidth="1.6" strokeLinecap="round">
        <path d="M64 109h9M63 115h8M136 109h-9M137 115h-8" />
      </g>
      <path
        d="M70 135c8-4 15-3 20 2l-4 8c-6-4-11-4-16-2z"
        fill="#FF6B6B"
      />
      <path
        d="M130 139c-6-4-13-4-18 0l3 8c5-3 10-3 15-1z"
        fill="#FF6B6B"
      />
      <circle cx="100" cy="144" r="5" fill="#FFC83D" />
    </g>
  );
}

function Snake({ uid, mood }: { uid: string; mood: Mood }) {
  return (
    <g>
      <path
        d="M100 196c-32 0-52-16-52-36 0-16 12-28 28-28 12 0 21 8 21 19 0 9-6 15-14 15-6 0-10-4-10-9 0-4 3-7 7-7"
        fill="none"
        stroke="#2E9E79"
        strokeWidth="22"
        strokeLinecap="round"
      />
      <path
        d="M100 196c-32 0-52-16-52-36 0-16 12-28 28-28 12 0 21 8 21 19 0 9-6 15-14 15-6 0-10-4-10-9 0-4 3-7 7-7"
        fill="none"
        stroke="#7BD6AC"
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray="2 14"
      />
      <path
        d="M100 145c-4-18-2-35 4-48h-8c-6 13-8 30-4 48z"
        fill="#2E9E79"
      />
      <ellipse cx="100" cy="82" rx="44" ry="34" fill={`url(#snake-${uid})`} />
      <path
        d="M63 68c-8-8-8-18 0-22 7-4 15 2 17 11zM137 68c8-8 8-18 0-22-7-4-15 2-17 11z"
        fill="#2E9E79"
      />
      <ellipse cx="100" cy="96" rx="27" ry="15" fill="#D6F5E5" />
      <path
        d="M95 108c0 8 10 8 10 0"
        fill="none"
        stroke="#125441"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M100 111v9m0 0-8 6m8-6 8 6"
        fill="none"
        stroke="#E8546B"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <g>
        <ellipse cx="80" cy="82" rx="7" ry="8" fill="#FFFFFF" />
        <ellipse cx="120" cy="82" rx="7" ry="8" fill="#FFFFFF" />
        <circle cx="80" cy="83" r="4.4" fill="#173F34" />
        <circle cx="120" cy="83" r="4.4" fill="#173F34" />
        <circle cx="81.5" cy="81" r="1.6" fill="#FFFFFF" />
        <circle cx="121.5" cy="81" r="1.6" fill="#FFFFFF" />
      </g>
      <MoodDetails mood={mood} eyeY={83} leftEyeX={80} rightEyeX={120} />
      <g fill="#1E7A5C" opacity="0.6">
        <circle cx="68" cy="88" r="3" />
        <circle cx="132" cy="88" r="3" />
        <circle cx="76" cy="62" r="2.4" />
        <circle cx="124" cy="62" r="2.4" />
      </g>
      <g opacity="0.45" fill="#FF8A8A">
        <ellipse cx="68" cy="98" rx="6" ry="3.5" />
        <ellipse cx="132" cy="98" rx="6" ry="3.5" />
      </g>
      <path
        d="M119 54c8-6 17-4 21 2-7 5-15 6-21-2z"
        fill="#4FA55E"
      />
      <circle cx="127" cy="49" r="4" fill="#FFC83D" />
    </g>
  );
}

function Raccoon({ uid, mood }: { uid: string; mood: Mood }) {
  return (
    <g>
      <path
        d="M44 200c-3-28 3-48 17-58 10-8 23-11 39-11s29 3 39 11c14 10 20 30 17 58z"
        fill="#7F8A9C"
      />
      <path
        d="M143 181c17-2 28-13 26-28-2-12-13-18-25-14 7 7 7 16 1 22-5 5-11 7-18 6z"
        fill="#8C96A8"
      />
      <path
        d="M154 148c8-2 14 2 16 8-5 4-11 4-16 0zM158 160c7-1 12 3 13 8-5 3-10 2-14-1z"
        fill="#3C4354"
        opacity="0.85"
      />
      <path
        d="M60 66 50 31c-1-6 4-10 10-7l28 16zM140 66l10-35c1-6-4-10-10-7l-28 16z"
        fill="#8C96A8"
      />
      <path
        d="M63 58 57 37c-1-4 2-6 5-4l18 11zM137 58l6-21c1-4-2-6-5-4l-18 11z"
        fill="#F0B9B9"
      />
      <path
        d="M57 88c-5-4-8-12-2-16 6-4 12 0 13 7zM143 88c5-4 8-12 2-16-6-4-12 0-13 7z"
        fill="#B7BFCC"
      />
      <ellipse cx="100" cy="88" rx="45" ry="40" fill={`url(#raccoon-${uid})`} />
      <path
        d="M57 82c8-11 22-16 43-16s35 5 43 16c-3 17-16 26-43 26S60 99 57 82z"
        fill="#3C4354"
      />
      <path
        d="M55 76c7-7 15-9 23-6-3 5-8 9-14 11zM145 76c-7-7-15-9-23-6 3 5 8 9 14 11z"
        fill="#2E3441"
      />
      <ellipse cx="100" cy="108" rx="31" ry="22" fill="#F6EFE4" />
      <path
        d="M100 102c5 0 8 3 8 6s-3 6-8 6-8-3-8-6 3-6 8-6z"
        fill="#2E3441"
      />
      <path
        d="M92 117c5 4 11 4 16 0"
        fill="none"
        stroke="#2E3441"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M92 118c2 4 5 6 8 6s6-2 8-6"
        fill="#E06B6B"
        opacity={mood === 'happy' ? 1 : 0}
      />
      <g>
        <ellipse cx="80" cy="83" rx="5.5" ry="6.5" fill="#FFF8E9" />
        <ellipse cx="120" cy="83" rx="5.5" ry="6.5" fill="#FFF8E9" />
        <circle cx="80" cy="84" r="3.4" fill="#1F242D" />
        <circle cx="120" cy="84" r="3.4" fill="#1F242D" />
        <circle cx="81.2" cy="82.5" r="1.2" fill="#FFFFFF" />
        <circle cx="121.2" cy="82.5" r="1.2" fill="#FFFFFF" />
      </g>
      <MoodDetails mood={mood} eyeY={84} leftEyeX={80} rightEyeX={120} dark />
      <g opacity="0.55" stroke="#6B7280" strokeWidth="1.6" strokeLinecap="round">
        <path d="M62 110h10M61 116h9M138 110h-10M139 116h-9" />
      </g>
      <g opacity="0.4" fill="#FF8A8A">
        <ellipse cx="68" cy="100" rx="6" ry="3.5" />
        <ellipse cx="132" cy="100" rx="6" ry="3.5" />
      </g>
      <path
        d="M67 143c10-5 19-4 25 2l-4 9c-7-5-14-5-21-2z"
        fill="#FF6B6B"
      />
      <path
        d="M133 143c-10-5-19-4-25 2l4 9c7-5 14-5 21-2z"
        fill="#FF6B6B"
      />
      <circle cx="100" cy="153" r="5" fill="#FFC83D" />
    </g>
  );
}

function MoodDetails({
  mood,
  eyeY,
  leftEyeX,
  rightEyeX,
  dark = false,
}: {
  mood: Mood;
  eyeY: number;
  leftEyeX: number;
  rightEyeX: number;
  dark?: boolean;
}) {
  const stroke = dark ? '#1F242D' : '#5A3512';
  if (mood === 'happy') {
    return (
      <g>
        <path
          d={`M${leftEyeX - 7} ${eyeY} q7-8 14 0`}
          fill="none"
          stroke={stroke}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <path
          d={`M${rightEyeX - 7} ${eyeY} q7-8 14 0`}
          fill="none"
          stroke={stroke}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
      </g>
    );
  }
  if (mood === 'sad') {
    return (
      <g>
        <path
          d={`M${leftEyeX - 8} ${eyeY - 9} l14 4M${rightEyeX + 8} ${eyeY - 9} l-14 4`}
          fill="none"
          stroke={stroke}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d={`M${leftEyeX + 12} ${eyeY + 10} q3 7 0 10 q-4-3 0-10z`}
          fill="#7CC7E8"
          opacity="0.85"
        />
      </g>
    );
  }
  if (mood === 'focused') {
    return (
      <g>
        <path
          d={`M${leftEyeX - 8} ${eyeY - 6} l15 4M${rightEyeX + 8} ${eyeY - 6} l-15 4`}
          fill="none"
          stroke={stroke}
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>
    );
  }
  return null;
}
