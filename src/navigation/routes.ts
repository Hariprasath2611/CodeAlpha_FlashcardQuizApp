export const ROUTES = {
  HOME: '/',
  FLASHCARDS: '/flashcards',
} as const;

export type AppRoute = (typeof ROUTES)[keyof typeof ROUTES];
