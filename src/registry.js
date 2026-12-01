/**
 * Unified Page Registry (Phase 2 — L01..L05 Built)
 *
 * Phase 2 Protocol:
 * Add `ID: () => import('./lessons/<ID>/index.js')` (or `./gates/<ID>/index.js`)
 * to BUILT_LOADERS below as each page is built.
 */

import { PLAN_ITEMS } from './roadmap/plan.js';

const BUILT_LOADERS = {
  L01: () => import('./lessons/L01/index.js'),
  L02: () => import('./lessons/L02/index.js'),
  L03: () => import('./lessons/L03/index.js'),
  L04: () => import('./lessons/L04/index.js'),
  L05: () => import('./lessons/L05/index.js'),
};

function getRoutePath(item) {
  if (item.type === 'lesson') {
    return `/lesson/${item.id}`;
  }
  if (item.type === 'capstone') {
    return `/capstone/${item.id}`;
  }
  return `/gate/${item.id}`;
}

export const REGISTRY = Object.fromEntries(
  PLAN_ITEMS.map((item) => {
    const loader = BUILT_LOADERS[item.id] || null;
    return [
      item.id,
      {
        id: item.id,
        type: item.type,
        routePath: getRoutePath(item),
        built: Boolean(loader),
        loadModule: loader,
      },
    ];
  })
);

export function getRegistryEntry(id) {
  return REGISTRY[id] || null;
}

export function isPageBuilt(id) {
  return Boolean(REGISTRY[id] && REGISTRY[id].built);
}

export function getAllRegistryEntries() {
  return PLAN_ITEMS.map((item) => REGISTRY[item.id]);
}
