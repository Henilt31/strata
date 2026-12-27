import { z } from 'zod';
import { isDay } from './dates';

/**
 * The ledger is a list of these events and nothing else. Points, rhythm, levels, the
 * schedule and every chart are computed from it, so none of them can drift out of sync.
 */
export const EFFORTS = ['light', 'steady', 'deep'] as const;
export type Effort = (typeof EFFORTS)[number];
export const GRADES = ['forgot', 'hard', 'good', 'easy'] as const;
export type Grade = (typeof GRADES)[number];
export const OUTCOMES = ['solo', 'hint', 'looked-up'] as const;
export type Outcome = (typeof OUTCOMES)[number];
export const BADGES = ['core', 'rhythm', 'depth', 'progress'] as const;
export type BadgeKind = (typeof BADGES)[number];
