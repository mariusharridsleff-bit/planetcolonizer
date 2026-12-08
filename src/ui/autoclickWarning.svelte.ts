/** The warning shown each time the autoclicker shield catches one (Marius, 08.12). UI only. */
export const autoclickWarning = $state<{ count: number; until: number }>({ count: 0, until: 0 });

export const AUTOCLICK_WARNING_MS = 8000;
