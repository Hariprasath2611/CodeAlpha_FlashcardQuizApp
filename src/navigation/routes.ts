export const ROUTES = {
  HOME: '/',
  FLASHCARDS: '/flashcards',
  DECK_DETAIL: '/flashcards/[deckId]',
  STUDY_DECK: '/flashcards/study/[deckId]',
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];

export function getDeckRoute(deckId: string) {
  return {
    pathname: ROUTES.DECK_DETAIL,
    params: { deckId },
  } as const;
}

export function getStudyDeckRoute(deckId: string) {
  return {
    pathname: ROUTES.STUDY_DECK,
    params: { deckId },
  } as const;
}
