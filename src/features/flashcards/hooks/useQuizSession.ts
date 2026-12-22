import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';

import { useAppDatabase } from '@/hooks';
import type { Flashcard, FlashcardDeck } from '@/types';

import { toUserErrorMessage } from '../services/errorMessages';
import { getFlashcardPersistenceServices } from '../services/persistence';
import {
  evaluateQuizReadiness,
  generateQuizQuestions,
  type QuizReadiness,
} from '../services/quizQuestionGenerator';
import {
  calculateQuizScore,
  createQuizSession,
  getCurrentQuizQuestion,
  getQuizProgress,
  getQuizSubmissionForCurrentQuestion,
  goToNextQuizQuestion,
  restartQuizSession,
  selectQuizOption,
  submitQuizAnswer,
  type QuizAnswerRecord,
  type QuizDifficultyFilter,
  type QuizProgress,
  type QuizQuestion,
  type QuizScoreSummary,
  type QuizSessionState,
} from '../services/quizSession';

export type QuizLoadStatus =
  | 'loading'
  | 'ready'
  | 'not_found'
  | 'insufficient_data'
  | 'error';

export interface UseQuizSessionResult {
  readonly dbStatus: 'initializing' | 'ready' | 'error';
  readonly dbErrorMessage: string | null;
  readonly retryDatabase: () => void;
  readonly loadStatus: QuizLoadStatus;
  readonly loadErrorMessage: string | null;
  readonly readiness: QuizReadiness | null;
  readonly deck: FlashcardDeck | null;
  readonly session: QuizSessionState | null;
  readonly currentQuestion: QuizQuestion | null;
  readonly submission: QuizAnswerRecord | null;
  readonly progress: QuizProgress | null;
  readonly score: QuizScoreSummary | null;
  readonly selectOption: (optionId: string) => void;
  readonly submitAnswer: () => void;
  readonly nextQuestion: () => void;
  readonly restart: () => void;
  readonly reload: () => Promise<void>;
}

export function useQuizSession(
  deckId: string,
  difficultyFilter: QuizDifficultyFilter
): UseQuizSessionResult {
  const { state: dbState, retry: retryDatabase } = useAppDatabase();
  const [loadStatus, setLoadStatus] = useState<QuizLoadStatus>('loading');
  const [loadErrorMessage, setLoadErrorMessage] = useState<string | null>(null);
  const [readiness, setReadiness] = useState<QuizReadiness | null>(null);
  const [deck, setDeck] = useState<FlashcardDeck | null>(null);
  const [session, setSession] = useState<QuizSessionState | null>(null);
  const cardsRef = useRef<readonly Flashcard[]>([]);
  const loadedKeyRef = useRef<string | null>(null);
  const hasActiveSessionRef = useRef(false);

  const loadQuizData = useCallback(async () => {
    const normalizedDeckId = deckId.trim();
    const key = `${normalizedDeckId}::${difficultyFilter}`;

    if (normalizedDeckId.length === 0) {
      loadedKeyRef.current = null;
      hasActiveSessionRef.current = false;
      cardsRef.current = [];
      setDeck(null);
      setSession(null);
      setReadiness(null);
      setLoadErrorMessage(null);
      setLoadStatus('not_found');
      return;
    }

    // Do not wipe an active quiz if the user merely refocuses the same quiz screen.
    if (loadedKeyRef.current === key && hasActiveSessionRef.current) {
      return;
    }

    setLoadStatus('loading');
    setLoadErrorMessage(null);

    try {
      const services = await getFlashcardPersistenceServices();
      const loadedDeck = await services.deckService.getDeckById(normalizedDeckId);

      if (!loadedDeck) {
        loadedKeyRef.current = null;
        hasActiveSessionRef.current = false;
        cardsRef.current = [];
        setDeck(null);
        setSession(null);
        setReadiness(null);
        setLoadStatus('not_found');
        return;
      }

      const loadedCards = await services.flashcardService.getCardsByDeckId(loadedDeck.id);
      const quizReadiness = evaluateQuizReadiness(loadedCards, difficultyFilter);

      cardsRef.current = loadedCards;
      setDeck(loadedDeck);
      setReadiness(quizReadiness);

      if (!quizReadiness.canStart) {
        loadedKeyRef.current = null;
        hasActiveSessionRef.current = false;
        setSession(null);
        setLoadStatus('insufficient_data');
        return;
      }

      const questions = generateQuizQuestions(loadedCards, difficultyFilter);
      setSession(
        createQuizSession(loadedDeck.id, loadedDeck.title, questions, difficultyFilter)
      );
      loadedKeyRef.current = key;
      hasActiveSessionRef.current = true;
      setLoadStatus('ready');
    } catch (error: unknown) {
      hasActiveSessionRef.current = false;
      setLoadErrorMessage(toUserErrorMessage(error, 'Failed to prepare quiz.'));
      setLoadStatus('error');
    }
  }, [deckId, difficultyFilter]);

  useFocusEffect(
    useCallback(() => {
      if (dbState.status === 'ready') {
        void loadQuizData();
      }
    }, [dbState.status, loadQuizData])
  );

  const selectOption = useCallback((optionId: string) => {
    setSession((current) => (current ? selectQuizOption(current, optionId) : current));
  }, []);

  const submitAnswer = useCallback(() => {
    setSession((current) => (current ? submitQuizAnswer(current) : current));
  }, []);

  const nextQuestion = useCallback(() => {
    setSession((current) => (current ? goToNextQuizQuestion(current) : current));
  }, []);

  const restart = useCallback(() => {
    setSession((current) => {
      if (!current) {
        return current;
      }
      const nextReadiness = evaluateQuizReadiness(cardsRef.current, difficultyFilter);
      if (!nextReadiness.canStart) {
        return current;
      }
      const freshQuestions = generateQuizQuestions(cardsRef.current, difficultyFilter);
      return restartQuizSession(current, freshQuestions);
    });
  }, [difficultyFilter]);

  const currentQuestion = session ? getCurrentQuizQuestion(session) : null;
  const submission = session ? getQuizSubmissionForCurrentQuestion(session) : null;
  const progress = session ? getQuizProgress(session) : null;
  const score = session ? calculateQuizScore(session) : null;

  return {
    dbStatus: dbState.status,
    dbErrorMessage: dbState.errorMessage,
    retryDatabase,
    loadStatus,
    loadErrorMessage,
    readiness,
    deck,
    session,
    currentQuestion,
    submission,
    progress,
    score,
    selectOption,
    submitAnswer,
    nextQuestion,
    restart,
    reload: loadQuizData,
  };
}
