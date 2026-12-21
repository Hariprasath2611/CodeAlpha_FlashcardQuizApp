export const ROUTES = {
  HOME: '/',
  FLASHCARDS: '/flashcards',
  DECK_DETAIL: '/flashcards/[deckId]',
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];

export function getDeckRoute(deckId: string) {
  return {
    pathname: ROUTES.DECK_DETAIL,
    params: { deckId },
  } as const;
}
