import { Injectable } from '@angular/core';
import {
  ExamAttempt,
  ExamResult,
  QuestionResult,
  ThemePerformance,
  Theme
} from '../models';

@Injectable({ providedIn: 'root' })
export class ScoringService {
  scoreExam(attempt: ExamAttempt, themes: Theme[], submittedAt: Date): ExamResult {
    const themeMap = new Map(themes.map((t) => [t.id, t.title]));
    const questions: QuestionResult[] = attempt.questions.map((q) => {
      const answer = attempt.answers[q.id];
      const selected = answer?.selected ?? null;
      const isUnanswered = selected === null;
      const isCorrect = !isUnanswered && selected === q.correctAnswer;
      const score = isUnanswered ? 0 : isCorrect ? 1 : -1;
      return {
        questionId: q.id,
        themeIds: q.themeIds.slice(),
        difficulty: q.difficulty,
        question: q.question,
        options: { ...q.options },
        optionOrder: q.optionOrder.slice(),
        selected,
        correctAnswer: q.correctAnswer,
        isCorrect,
        isUnanswered,
        score,
        explanation: q.explanation,
        source: q.source
      };
    });

    const correctCount = questions.filter((q) => q.isCorrect).length;
    const incorrectCount = questions.filter((q) => !q.isCorrect && !q.isUnanswered).length;
    const unansweredCount = questions.filter((q) => q.isUnanswered).length;
    const finalScore = correctCount - incorrectCount;
    const maxScore = questions.length;
    const correctPercentage = maxScore > 0 ? (correctCount / maxScore) * 100 : 0;

    const started = new Date(attempt.startedAt).getTime();
    const deadline = new Date(attempt.deadlineAt).getTime();
    const submittedMs = submittedAt.getTime();
    const effectiveEnd = Math.min(submittedMs, deadline);
    const timeUsedSeconds = Math.max(0, Math.round((effectiveEnd - started) / 1000));
    const totalSeconds = Math.max(0, Math.round((deadline - started) / 1000));

    // Per-theme performance. A question may belong to multiple themes; count it in each.
    const perfMap = new Map<string, ThemePerformance>();
    for (const q of questions) {
      for (const tid of q.themeIds) {
        if (!perfMap.has(tid)) {
          perfMap.set(tid, {
            themeId: tid,
            themeTitle: themeMap.get(tid) ?? tid,
            total: 0,
            correct: 0,
            incorrect: 0,
            unanswered: 0,
            score: 0
          });
        }
        const p = perfMap.get(tid)!;
        p.total += 1;
        if (q.isCorrect) p.correct += 1;
        else if (q.isUnanswered) p.unanswered += 1;
        else p.incorrect += 1;
        p.score += q.score;
      }
    }

    // Sort by theme number order as provided by themes list
    const themeOrder = new Map(themes.map((t, i) => [t.id, i]));
    const byTheme = Array.from(perfMap.values()).sort(
      (a, b) => (themeOrder.get(a.themeId) ?? 999) - (themeOrder.get(b.themeId) ?? 999)
    );

    return {
      finalScore,
      maxScore,
      correctCount,
      incorrectCount,
      unansweredCount,
      correctPercentage,
      timeUsedSeconds,
      totalSeconds,
      byTheme,
      questions
    };
  }
}
