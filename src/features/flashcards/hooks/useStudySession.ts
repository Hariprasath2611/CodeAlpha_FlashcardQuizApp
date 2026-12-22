import { useCallback, useEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { useAppDatabase } from '@/hooks';
import type { Flashcard, FlashcardDeck } from '@/types';

import { toUserErrorMessage } from '../services/errorMessages';
import { getFlashcardPersistenceServices } from '../services/persistence';
import {
  completeStudySession,
  createStudySession,
  getCurrentStudyCard,
  getStudyProgress,
  goToNextStudyCard,
  goToPreviousStudyCard,
  hideStudyAnswer,
  restartStudySession,
  showStudyAnswer,
  syncStudySessionCards,
  toggleStudyCardSide,
  type StudyProgress,
  type StudySessionState,
} from '../services/studySession';

export type StudyLoadStatus = 'loading' | 'ready' | 'not_found' | 'error';

export interface UseStudySessionResult {
  readonly dbStatus: 'initializing' | 'ready' | 'error';
  readonly dbErrorMessage: string | null;
  readonly retryDatabase: () => void;
  readonly loadStatus: StudyLoadStatus;
  readonly loadErrorMessage: string | null;
  readonly deck: FlashcardDeck | null;
  readonly session: StudySessionState | null;
  readonly currentCard: Flashcard | null;
  readonly progress: StudyProgress | null;
  readonly showAnswer: () => void;
  readonly hideAnswer: () => void;
  readonly toggleSide: () => void;
  readonly nextCard: () => void;
  readonly previousCard: () => void;
  readonly completeSession: () => void;
  readonly restart: () => void;
  readonly reload: () => Promise<void>;
}

export function useStudySession(deckId: string): UseStudySessionResult {
  const { state: dbState, retry: retryDatabase } = useAppDatabase();
  const [loadStatus, setLoadStatus] = useState<StudyLoadStatus>('loading');
  const [loadErrorMessage, setLoadErrorMessage] = useState<string | null>(null);
  const [deck, setDeck] = useState<FlashcardDeck | null>(null);
  const [session, setSession] = useState<StudySessionState | null>(null);
  const loadedDeckIdRef = useRef<string | null>(null);
  const requestIdRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadStudyData = useCallback(async () => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    const normalizedDeckId = deckId.trim();

    if (normalizedDeckId.length === 0) {
      if (mountedRef.current && requestId === requestIdRef.current) {
        loadedDeckIdRef.current = null;
        setDeck(null);
        setSession(null);
        setLoadErrorMessage(null);
        setLoadStatus('not_found');
      }
      return;
    }

    const isSameDeckRefresh = loadedDeckIdRef.current === normalizedDeckId;
    if (!isSameDeckRefresh) {
      setLoadStatus('loading');
    }
    setLoadErrorMessage(null);

    try {
      const services = await getFlashcardPersistenceServices();
      const loadedDeck = await services.deckService.getDeckById(normalizedDeckId);

      if (!mountedRef.current || requestId !== requestIdRef.current) {
        return;
      }

      if (!loadedDeck) {
        loadedDeckIdRef.current = null;
        setDeck(null);
        setSession(null);
        setLoadStatus('not_found');
        return;
      }

      const loadedCards: readonly Flashcard[] =
        await services.flashcardService.getCardsByDeckId(loadedDeck.id);

      if (!mountedRef.current || requestId !== requestIdRef.current) {
        return;
      }

      setDeck(loadedDeck);
      setSession((currentSession) => {
        if (currentSession && currentSession.deckId === loadedDeck.id) {
          return syncStudySessionCards(currentSession, loadedDeck.title, loadedCards);
        }
        return createStudySession(loadedDeck.id, loadedDeck.title, loadedCards);
      });
      loadedDeckIdRef.current = loadedDeck.id;
      setLoadStatus('ready');
    } catch (error: unknown) {
      if (mountedRef.current && requestId === requestIdRef.current) {
        loadedDeckIdRef.current = null;
        setLoadErrorMessage(toUserErrorMessage(error, 'Failed to load study session.'));
        setLoadStatus('error');
      }
    }
  }, [deckId]);

  useFocusEffect(
    useCallback(() => {
      if (dbState.status === 'ready') {
        void loadStudyData();
      }
    }, [dbState.status, loadStudyData])
  );

  const showAnswer = useCallback(() => {
    setSession((current) => (current ? showStudyAnswer(current) : current));
  }, []);

  const hideAnswer = useCallback(() => {
    setSession((current) => (current ? hideStudyAnswer(current) : current));
  }, []);

  const toggleSide = useCallback(() => {
    setSession((current) => (current ? toggleStudyCardSide(current) : current));
  }, []);

  const nextCard = useCallback(() => {
    setSession((current) => (current ? goToNextStudyCard(current) : current));
  }, []);

  const previousCard = useCallback(() => {
    setSession((current) => (current ? goToPreviousStudyCard(current) : current));
  }, []);

  const completeSession = useCallback(() => {
    setSession((current) => (current ? completeStudySession(current) : current));
  }, []);

  const restart = useCallback(() => {
    setSession((current) => (current ? restartStudySession(current) : current));
  }, []);

  const currentCard = session ? getCurrentStudyCard(session) : null;
  const progress = session ? getStudyProgress(session) : null;

  return {
    dbStatus: dbState.status,
    dbErrorMessage: dbState.errorMessage,
    retryDatabase,
    loadStatus,
    loadErrorMessage,
    deck,
    session,
    currentCard,
    progress,
    showAnswer,
    hideAnswer,
    toggleSide,
    nextCard,
    previousCard,
    completeSession,
    restart,
    reload: loadStudyData,
  };
}
