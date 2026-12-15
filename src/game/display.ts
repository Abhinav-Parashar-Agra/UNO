import { KIND_LABEL } from './constants';
import type { CardFace } from './types';

export function titleCase(text: string) {
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

export function faceName(face?: CardFace | null): string {
  if (!face) return 'a card';
  if (face.kind === 'number') return `${titleCase(face.color || '')} ${face.value}`;
  const label = KIND_LABEL[face.kind] || face.label || face.kind;
  if (face.color) return `${titleCase(face.color)} ${label}`;
  return label;
}

export function secondsLeft(deadline: number | null | undefined, now: number): number {
  if (!deadline) return 0;
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `0:${String(s).padStart(2, '0')}`;
}

export function animalLabel(animal: string): string {
  return animal ? titleCase(animal) : '';
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}
