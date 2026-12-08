/** True on Apple devices, where shortcuts use ⌘ instead of Ctrl. */
export const isMac =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform || '');

/** The name of the shortcut modifier key: ⌘ or Ctrl. */
export const MOD = isMac ? '⌘' : 'Ctrl';
