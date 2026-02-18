import type { Transition, Variants } from 'motion/react';

// ---------- Shared easing & timing ----------
const ease = [0.25, 0.1, 0.25, 1] as const; // cubic-bezier – smooth, not springy
const duration = 0.35;

export const defaultTransition: Transition = {
  duration,
  ease,
};

// ---------- Entrance variants ----------

/** Fade in from transparent */
export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.3, ease } },
  exit: { opacity: 0, transition: { duration: 0.2, ease } },
};

/** Slide up 6px and fade in */
export const slideUp: Variants = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0, transition: { duration, ease } },
  exit: { opacity: 0, y: -4, transition: { duration: 0.2, ease } },
};

/** Scale in from 97% and fade */
export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.97 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.25, ease } },
  exit: { opacity: 0, scale: 0.97, transition: { duration: 0.15, ease } },
};

/** Smooth height + opacity reveal for banners / alerts */
export const collapseReveal: Variants = {
  hidden: {
    opacity: 0,
    height: 0,
    marginTop: 0,
    marginBottom: 0,
    paddingTop: 0,
    paddingBottom: 0,
    overflow: 'hidden',
  },
  visible: {
    opacity: 1,
    height: 'auto',
    marginTop: 0,
    marginBottom: 0,
    paddingTop: 12,
    paddingBottom: 12,
    overflow: 'hidden',
    transition: { duration: 0.3, ease },
  },
  exit: {
    opacity: 0,
    height: 0,
    marginTop: 0,
    marginBottom: 0,
    paddingTop: 0,
    paddingBottom: 0,
    overflow: 'hidden',
    transition: { duration: 0.25, ease },
  },
};

// ---------- Stagger container ----------

/** Use on a parent to stagger children */
export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.04,
      delayChildren: 0.02,
    },
  },
};

/** Individual stagger child – slide up */
export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 6 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.3, ease },
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: { duration: 0.2, ease },
  },
};

// ---------- Hover / tap micro-interactions ----------

export const hoverLift = {
  y: -2,
  transition: { duration: 0.2, ease },
};

export const tapScale = {
  scale: 0.985,
  transition: { duration: 0.1, ease },
};
