/**
 * The autoclicker shield's warning (Marius, 08.12, bigger 09.12). UI only. While `open` the game
 * is paused until the player presses "I understand".
 */
export const autoclickWarning = $state<{ count: number; open: boolean }>({ count: 0, open: false });
