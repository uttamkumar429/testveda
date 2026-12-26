import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  useDispatch,
  useSelector,
} from "react-redux";

import {
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

import { toast } from "sonner";

import SubmitModal from "../../components/students/exam/SubmitModal";
import QuestionCard from "../../components/students/exam/QuestionCard";
import QuestionPalette from "../../components/students/exam/QuestionPalette";
import ExamNavigation from "../../components/students/exam/ExamNavigation";
import { Maximize2, Send, ShieldCheck, X } from "lucide-react";
import ExamHeader from "../../components/students/exam/ExamHeader";
import AntiCheatWarningModal from "../../components/students/exam/AntiCheatWarningModal";
import studentExamService from "../../services/studentExamService";
import {
  fetchExamQuestions,
  saveAnswer,
  submitExam,
  updateExamProgress,
} from "../../redux/studentExam/examThunk";

import {
  saveSelectedAnswer,
  clearSelectedAnswer,
  setCurrentQuestion,
  markVisited,
  toggleReviewQuestion,
  resetExam,
} from "../../redux/studentExam/examSlice";
const EMPTY_ANSWERS = {};
const MAX_TAB_WARNINGS = 3;
function ExamPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

const selectedLanguage =
  location.state?.language || "english";
  // const { attemptId } = useParams();
  const { attemptId: routeAttemptId } =
    useParams();

  const [isSubmitModalOpen, setIsSubmitModalOpen] =
    useState(false);

  const [isPaletteOpen, setIsPaletteOpen] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const submittingRef = useRef(false);
  const [warningCount, setWarningCount] = useState(0);
  const [isWarningModalOpen, setIsWarningModalOpen] = useState(false);
  const [isAutoSubmittingCheat, setIsAutoSubmittingCheat] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFullscreenPrompt, setShowFullscreenPrompt] = useState(true);

  const warningCountRef = useRef(0);
  const lastViolationTimeRef = useRef(0);
  const lastShortcutToastRef = useRef(0);
  const ignoringBlurUntilRef = useRef(0);
  const handleAutoSubmitRef = useRef(null);
  const isExamHydratedRef = useRef(false);
  const questionStartTimeRef = useRef(null);
  const questionStoredTimeRef = useRef(0);

  // Serialize exam writes because saveAnswer(),
  // saveCurrentQuestionTime(), and updateExamProgress()
  // all update the same attempt progress.
  const serverWriteQueueRef = useRef(
    Promise.resolve()
  );

  const enqueueServerWrite = useCallback(
    (operation) => {
      const next =
        serverWriteQueueRef.current
          .catch(() => undefined)
          .then(operation);

      serverWriteQueueRef.current =
        next.catch(() => undefined);

      return next;
    },
    []
  );
  const [currentQuestionTime, setCurrentQuestionTime] =
  useState(0);
  const [confidenceMap, setConfidenceMap] = useState({});
  const initialTotalTimeRef = useRef(0);
  const [elapsedExamSeconds, setElapsedExamSeconds] = useState(0);
  const getCurrentQuestionTimeSpent =
    useCallback(() => {
      if (!questionStartTimeRef.current) {
        return 0;
      }

      const timeSpent = Math.floor(
        (Date.now() -
          questionStartTimeRef.current) /
          1000
      );

      return Math.max(timeSpent, 0);
    }, []);
  const {

    
    title,
    subject,
    questions,
    currentQuestionIndex,
    selectedAnswers,
    visitedQuestions,
    reviewQuestions,
    remainingTime,
    loading,
    error,
    
  } = useSelector(
    (state) => state.studentExam
  );

  // ======================================
  // ROUTE ATTEMPT ID
  // ======================================
  //
  // Route ID is the source of truth.
  // Redux attemptId is only used as fallback
  // after exam data has been loaded.
  //
  // ======================================

  const activeAttemptId =
    routeAttemptId;

  // ======================================
  // SAFE QUESTIONS ARRAY
  // ======================================

  const examQuestions = useMemo(
    () =>
      Array.isArray(questions)
        ? questions
        : [],
    [questions]
  );

  useEffect(() => {
    if (remainingTime > 0 && initialTotalTimeRef.current === 0) {
      initialTotalTimeRef.current = remainingTime;
    }
  }, [remainingTime]);

  useEffect(() => {
    if (!examQuestions.length) return;
    const intervalId = setInterval(() => {
      setElapsedExamSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(intervalId);
  }, [examQuestions.length]);

  // ======================================
  // SAFE ANSWERS MAP
  // ======================================

const answers =
  selectedAnswers &&
  typeof selectedAnswers === "object"
    ? selectedAnswers
    : EMPTY_ANSWERS;

  // ======================================
  // ANSWERED QUESTIONS
  // ======================================

const answeredQuestions =
  Object.values(answers).filter(
    (answer) => answer !== null && answer !== undefined
  ).length;

  const totalExamSeconds = initialTotalTimeRef.current || remainingTime || 0;
  const idealSecondsPerQuestion =
    examQuestions.length > 0 && totalExamSeconds > 0
      ? totalExamSeconds / examQuestions.length
      : 45;

  const paceInfo = useMemo(() => {
    if (!examQuestions.length || totalExamSeconds <= 0 || elapsedExamSeconds < 15) {
      return {
        label: "On Track",
        sublabel: `Ideal ~${Math.round(idealSecondsPerQuestion)}s/Q`,
        tooltip: `Ideal pace is ~${Math.round(idealSecondsPerQuestion)} seconds per question.`,
        badgeClass: "border-blue-200 bg-blue-50 text-blue-700",
      };
    }

    const expectedAnswered = Math.floor(
      elapsedExamSeconds / Math.max(10, idealSecondsPerQuestion)
    );
    const deltaQ = answeredQuestions - expectedAnswered;
    const deltaMin = Math.max(
      1,
      Math.round((Math.abs(deltaQ) * idealSecondsPerQuestion) / 60)
    );

    if (deltaQ >= 2) {
      return {
        label: `Fast Pace (+${deltaMin}m)`,
        sublabel: `Ahead by ${deltaQ} Qs`,
        tooltip: `Great speed! You are ${deltaQ} questions ahead of ideal pace.`,
        badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
      };
    }
    if (deltaQ <= -2) {
      return {
        label: `Behind (-${deltaMin}m)`,
        sublabel: `Speed up • ${Math.round(idealSecondsPerQuestion)}s/Q`,
        tooltip: `You are ${Math.abs(deltaQ)} questions behind ideal pace. Skip long questions and return later.`,
        badgeClass: "border-rose-200 bg-rose-50 text-rose-700",
      };
    }
    return {
      label: "On Track",
      sublabel: `Ideal ~${Math.round(idealSecondsPerQuestion)}s/Q`,
      tooltip: `Perfect steady pace (~${Math.round(idealSecondsPerQuestion)}s/Q).`,
      badgeClass: "border-blue-200 bg-blue-50 text-blue-700",
    };
  }, [
    examQuestions.length,
    totalExamSeconds,
    elapsedExamSeconds,
    idealSecondsPerQuestion,
    answeredQuestions,
  ]);

  const handleConfidenceChange = (nextLevel) => {
    if (!currentQuestionId) return;
    setConfidenceMap((prev) => ({
      ...prev,
      [currentQuestionId]: nextLevel,
    }));
    const existingOpt = answers[currentQuestionId];
    if (existingOpt && activeAttemptId) {
      enqueueServerWrite(() =>
        dispatch(
          saveAnswer({
            attemptId: activeAttemptId,
            payload: {
              questionId: currentQuestionId,
              selectedAnswer: existingOpt,
              currentQuestionIndex,
              timeSpent: 0,
              confidence: nextLevel,
            },
          })
        ).unwrap()
      ).catch(() => {});
    }
  };

  // ======================================
  // CURRENT QUESTION
  // ======================================

  const currentQuestion =
    examQuestions[
      currentQuestionIndex
    ] || null;

const currentQuestionForCard =
  currentQuestion
    ? {
        ...currentQuestion,

        questionText:
          selectedLanguage === "hindi" &&
          currentQuestion.questionHindi
            ? currentQuestion.questionHindi
            : currentQuestion.questionText,

        options: [
          {
            value: "A",
            text:
              selectedLanguage === "hindi" &&
              currentQuestion.optionAHindi
                ? currentQuestion.optionAHindi
                : currentQuestion.optionA,
          },
          {
            value: "B",
            text:
              selectedLanguage === "hindi" &&
              currentQuestion.optionBHindi
                ? currentQuestion.optionBHindi
                : currentQuestion.optionB,
          },
          {
            value: "C",
            text:
              selectedLanguage === "hindi" &&
              currentQuestion.optionCHindi
                ? currentQuestion.optionCHindi
                : currentQuestion.optionC,
          },
          {
            value: "D",
            text:
              selectedLanguage === "hindi" &&
              currentQuestion.optionDHindi
                ? currentQuestion.optionDHindi
                : currentQuestion.optionD,
          },
        ],
      }
    : null;
  // ======================================
  // QUESTION ID
  // ======================================
  //
  // IMPORTANT:
  // questionId is the only valid
  // question identifier.
  //
  // ======================================

  const currentQuestionId =
    currentQuestion?.questionId || null;
// ======================================
// QUESTION TIME TRACKING
// ======================================
useEffect(() => {
  if (!currentQuestionId || !activeAttemptId) {
    questionStartTimeRef.current = null;
    questionStoredTimeRef.current = 0;
    
    return undefined;
  }

  const storageKey =
    `testveda:question-time:${activeAttemptId}:${currentQuestionId}`;

  const storedTime = Number(
    window.localStorage.getItem(storageKey)
  );

  const baseTime =
    Number.isFinite(storedTime) && storedTime >= 0
      ? Math.floor(storedTime)
      : 0;

  questionStoredTimeRef.current = baseTime;
  questionStartTimeRef.current = Date.now();

  const updateQuestionTime = () => {
    const elapsed = Math.max(
      0,
      Math.floor(
        (Date.now() -
          questionStartTimeRef.current) /
          1000
      )
    );

    const totalTime =
      questionStoredTimeRef.current +
      elapsed;

    setCurrentQuestionTime(totalTime);

    window.localStorage.setItem(
      storageKey,
      String(totalTime)
    );
  };

  // Show saved time immediately.


  // Update every second.
  const interval = setInterval(
    updateQuestionTime,
    1000
  );

  return () => {
    clearInterval(interval);

    // Save the latest value before leaving the question.
    updateQuestionTime();

    questionStartTimeRef.current = null;
  };
}, [
  currentQuestionId,
  activeAttemptId,
]);
  // ======================================
  // FETCH EXAM QUESTIONS
  // ======================================

  useEffect(() => {
  if (!routeAttemptId) {
    toast.error(
      "Invalid exam attempt."
    );

    navigate(
      "/student/exams",
      {
        replace: true,
      }
    );

    return;
  }

  // --------------------------------------
  // Reset hydration state
  // --------------------------------------

  isExamHydratedRef.current = false;

  // --------------------------------------
  // Clear old exam state
  // --------------------------------------

  dispatch(resetExam());

  // --------------------------------------
  // Load current attempt
  // --------------------------------------

  dispatch(
    fetchExamQuestions(
      routeAttemptId
    )
  )
    .unwrap()
    .then(() => {
      // Server state is now hydrated
      isExamHydratedRef.current = true;
    })
    .catch(() => {
      // Keep hydration disabled
      isExamHydratedRef.current = false;
    });
}, [
  dispatch,
  routeAttemptId,
  navigate,
]);

  // ======================================
  // MARK CURRENT QUESTION AS VISITED
  // ======================================

  useEffect(() => {
    if (!currentQuestionId) {
      return;
    }

    dispatch(
      markVisited(
        currentQuestionId
      )
    );
  }, [
    dispatch,
    currentQuestionId,
  ]);
// ======================================
// PERSIST EXAM PROGRESS
// ======================================

useEffect(() => {
  if (!isExamHydratedRef.current) {
    return;
  }

  if (!activeAttemptId) {
    return;
  }

  if (
    !Number.isInteger(
      currentQuestionIndex
    )
  ) {
    return;
  }

  const progressPayload = {
    attemptId: activeAttemptId,

    currentQuestionIndex,

    visitedQuestions:
      Array.isArray(visitedQuestions)
        ? visitedQuestions
        : Object.keys(visitedQuestions || {}),

    reviewQuestions:
      Array.isArray(reviewQuestions)
        ? reviewQuestions
        : Object.keys(reviewQuestions || {}),
  };

  const timer = setTimeout(() => {
    enqueueServerWrite(() =>
      dispatch(
        updateExamProgress(
          progressPayload
        )
      ).unwrap()
    ).catch((error) => {
      console.error(
        "Progress save failed:",
        error
      );
    });
  }, 300);

  return () => {
    clearTimeout(timer);
  };
}, [
  dispatch,
  enqueueServerWrite,
  activeAttemptId,
  currentQuestionIndex,
  visitedQuestions,
  reviewQuestions,
]);
// ======================================
// HANDLE OPTION SELECT
// ======================================

  const handleOptionSelect = useCallback(
    async (selectedOption) => {

      const timeSpent = Math.max(
        0,
        Math.floor(
          (Date.now() -
            questionStartTimeRef.current) /
            1000
        )
      );

      console.log(
        "SELECTED OPTION RECEIVED:",
        selectedOption,
        typeof selectedOption
      );

    if (!currentQuestionId || !activeAttemptId) {
      return;
    }

    // ----------------------------------
    // Validate answer
    // ----------------------------------

    const validAnswers = ["A", "B", "C", "D"];

    if (
      selectedOption !== null &&
      !validAnswers.includes(selectedOption)
    ) {
      toast.error("Invalid answer selected.");
      return;
    }

    // ----------------------------------
    // Instant UI update
    // ----------------------------------

    if (selectedOption === null) {
      dispatch(
        clearSelectedAnswer({
          questionId: currentQuestionId,
        })
      );
    } else {
      dispatch(
        saveSelectedAnswer({
          questionId: currentQuestionId,
          answer: selectedOption,
        })
      );
    }

    // ----------------------------------
    // Persist answer on server
    // IMPORTANT: null must also reach API
    // ----------------------------------

    try {
      console.log(
        "SAVING ANSWER TO SERVER:",
        selectedOption
      );

await enqueueServerWrite(() =>
  dispatch(
    saveAnswer({
      attemptId: activeAttemptId,

      payload: {
        questionId: currentQuestionId,

        selectedAnswer: selectedOption,

        currentQuestionIndex,

        timeSpent,

        confidence: confidenceMap[currentQuestionId] || "SURE",
      },
    })
  ).unwrap()
);

const totalQuestionTime =
  questionStoredTimeRef.current +
  timeSpent;

questionStoredTimeRef.current =
  totalQuestionTime;

window.localStorage.setItem(
  `testveda:question-time:${activeAttemptId}:${currentQuestionId}`,
  String(totalQuestionTime)
);

setCurrentQuestionTime(
  totalQuestionTime
);

questionStartTimeRef.current =
  Date.now();

console.log(
  "ANSWER SAVED SUCCESSFULLY:",
  selectedOption
);
    } catch (error) {
      console.error(
        "Save answer failed:",
        error
      );

      toast.error(
        error || "Failed to save your answer."
      );

      dispatch(
        fetchExamQuestions(
          activeAttemptId
        )
      );
    }
  },
  [
    dispatch,
    enqueueServerWrite,
    currentQuestionId,
    activeAttemptId,
    currentQuestionIndex,
  ]
);
// ======================================
// SAVE CURRENT QUESTION TIME
// ======================================

const saveCurrentQuestionTime =
  useCallback(async () => {
    const currentQuestion =
      examQuestions[currentQuestionIndex];

    if (!currentQuestion || !activeAttemptId) {
      return;
    }

    const questionId =
      currentQuestion.questionId ||
      currentQuestion._id;

    if (!questionId) {
      return;
    }

    const storageKey =
      `testveda:question-time:${activeAttemptId}:${questionId}`;

    const elapsed = Math.max(
      0,
      getCurrentQuestionTimeSpent()
    );

    const timeSpent =
      questionStoredTimeRef.current +
      elapsed;

    try {
      await enqueueServerWrite(() =>
        studentExamService.saveAnswer(
          activeAttemptId,
          {
            questionId,
            selectedAnswer:
              answers[questionId] ?? null,
            currentQuestionIndex,
            timeSpent,
          }
        )
      );

      questionStoredTimeRef.current =
        timeSpent;

      window.localStorage.setItem(
        storageKey,
        String(timeSpent)
      );

      setCurrentQuestionTime(
        timeSpent
      );

      questionStartTimeRef.current =
        Date.now();
    } catch (error) {
      console.error(
        "Failed to save question time:",
        error
      );
    }
  }, [
    activeAttemptId,
    examQuestions,
    currentQuestionIndex,
    answers,
    getCurrentQuestionTimeSpent,
    enqueueServerWrite,
  ]);

  // ======================================
  // PREVIOUS QUESTION
  // ======================================

const handlePrevious =
  useCallback(async () => {
    if (
      currentQuestionIndex <= 0
    ) {
      return;
    }

    await saveCurrentQuestionTime();

    dispatch(
      setCurrentQuestion(
        currentQuestionIndex - 1
      )
    );
  }, [
    dispatch,
    currentQuestionIndex,
    saveCurrentQuestionTime,
  ]);

  // ======================================
  // NEXT QUESTION
  // ======================================

const handleNext =
  useCallback(async () => {
    if (
      currentQuestionIndex >=
      examQuestions.length - 1
    ) {
      return;
    }

    await saveCurrentQuestionTime();

    dispatch(
      setCurrentQuestion(
        currentQuestionIndex + 1
      )
    );
  }, [
    dispatch,
    currentQuestionIndex,
    examQuestions.length,
    saveCurrentQuestionTime,
  ]);

  // ======================================
  // QUESTION PALETTE
  // ======================================

const handleQuestionClick =
  useCallback(
    async (index) => {
      if (
        index < 0 ||
        index >= examQuestions.length ||
        index === currentQuestionIndex
      ) {
        return;
      }

      await saveCurrentQuestionTime();

      dispatch(
        setCurrentQuestion(index)
      );
    },
    [
      dispatch,
      examQuestions.length,
      currentQuestionIndex,
      saveCurrentQuestionTime,
    ]
  );
  // ======================================
  // TOGGLE REVIEW
  // ======================================

  const handleToggleReview =
    useCallback(() => {
      if (!currentQuestionId) {
        return;
      }


      dispatch(
        toggleReviewQuestion(
          currentQuestionId
        )
      );
    }, [
      dispatch,
      currentQuestionId,
    ]);

  // ======================================
  // OPEN SUBMIT MODAL
  // ======================================

  const handleOpenSubmitModal =
    useCallback(() => {
      if (
        submitting ||
        submittingRef.current
      ) {
        return;
      }

      setIsSubmitModalOpen(true);
    }, [submitting]);

  // ======================================
  // CLOSE SUBMIT MODAL
  // ======================================

  const handleCloseSubmitModal =
    useCallback(() => {
      if (submitting) {
        return;
      }

      setIsSubmitModalOpen(false);
    }, [submitting]);

  // ======================================
  // SUBMIT EXAM
  // ======================================

  const handleSubmitExam =
    useCallback(async () => {
      // ----------------------------------
      // Prevent duplicate submission
      // ----------------------------------

      if (
        !activeAttemptId ||
        submittingRef.current
      ) {
        return;
      }

      submittingRef.current = true;
      setSubmitting(true);

      try {
        await dispatch(
          submitExam(
            activeAttemptId
          )
        ).unwrap();

        // --------------------------------
        // Close modal
        // --------------------------------

        setIsSubmitModalOpen(false);
        window.sessionStorage.removeItem(`testveda:exam-warnings:${activeAttemptId}`);
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }

        // --------------------------------
        // Navigate to result
        // --------------------------------

        navigate(
          `/student/result/${activeAttemptId}`,
          {
            replace: true,
          }
        );
      } catch (error) {
        console.error(
          "Submit failed:",
          error
        );

        toast.error(
          error ||
            "Failed to submit exam. Please try again."
        );
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    }, [
      dispatch,
      activeAttemptId,
      navigate,
    ]);

  // ======================================
  // AUTO SUBMIT
  // ======================================

  const handleAutoSubmit =
    useCallback(async () => {
      // ----------------------------------
      // Prevent duplicate submission
      // ----------------------------------

      if (
        !activeAttemptId ||
        submittingRef.current
      ) {
        return;
      }

      submittingRef.current = true;
      setSubmitting(true);

      try {
        // --------------------------------
        // SAVE CURRENT QUESTION TIME
        // --------------------------------

        await saveCurrentQuestionTime();

        // --------------------------------
        // SUBMIT EXAM
        // --------------------------------

        await dispatch(
          submitExam(
            activeAttemptId
          )
        ).unwrap();

        window.sessionStorage.removeItem(`testveda:exam-warnings:${activeAttemptId}`);
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }

        // --------------------------------
        // Navigate to result
        // --------------------------------

        navigate(
          `/student/result/${activeAttemptId}`,
          {
            replace: true,
          }
        );
      } catch (error) {
        console.error(
          "Auto submit failed:",
          error
        );

        toast.error(
          error ||
            "Exam could not be submitted automatically."
        );
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    }, [
      dispatch,
      activeAttemptId,
      navigate,
      saveCurrentQuestionTime,
    ]);

  // ======================================
  // ANTI-CHEAT / PROCTORING PROTECTION
  // ======================================

  useEffect(() => {
    handleAutoSubmitRef.current = handleAutoSubmit;
  }, [handleAutoSubmit]);

  const isExamActive = Boolean(
    !loading &&
      !error &&
      activeAttemptId &&
      examQuestions.length > 0 &&
      !submitting
  );

  // Restore saved warnings for this attempt so page refresh does not reset count
  useEffect(() => {
    if (!activeAttemptId) return;
    const saved = Number(
      window.sessionStorage.getItem(`testveda:exam-warnings:${activeAttemptId}`)
    );
    const validSaved =
      Number.isFinite(saved) && saved > 0
        ? Math.min(Math.floor(saved), MAX_TAB_WARNINGS)
        : 0;
    warningCountRef.current = validSaved;
    setWarningCount(validSaved);
  }, [activeAttemptId]);

  const supportsFullscreen =
    typeof document !== "undefined" &&
    Boolean(
      document.fullscreenEnabled ||
        document.documentElement?.requestFullscreen
    );

  const handleToggleFullscreen = useCallback(() => {
    if (!supportsFullscreen) return;
    ignoringBlurUntilRef.current = Date.now() + 1000;

    if (!document.fullscreenElement) {
      document.documentElement
        .requestFullscreen()
        .then(() => {
          setShowFullscreenPrompt(false);
        })
        .catch(() => {
          toast.info("Fullscreen mode is not supported on this browser.");
        });
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, [supportsFullscreen]);

  const handleReturnToExam = useCallback(() => {
    setIsWarningModalOpen(false);
    if (supportsFullscreen && !document.fullscreenElement) {
      ignoringBlurUntilRef.current = Date.now() + 1000;
      document.documentElement.requestFullscreen().catch(() => {});
    }
  }, [supportsFullscreen]);

  // Track fullscreen state and exit cleanly on unmount
  useEffect(() => {
    const onFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      if (active) {
        setShowFullscreenPrompt(false);
      }
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  // Tab switch / window blur detection + copy/paste/right-click block
  useEffect(() => {
    if (!isExamActive) return undefined;

    let blurTimer = null;

    const recordViolation = () => {
      if (submittingRef.current) return;

      const now = Date.now();
      if (now - lastViolationTimeRef.current < 1500) {
        return;
      }
      lastViolationTimeRef.current = now;

      const nextCount = Math.min(
        warningCountRef.current + 1,
        MAX_TAB_WARNINGS
      );
      warningCountRef.current = nextCount;
      setWarningCount(nextCount);

      if (activeAttemptId) {
        window.sessionStorage.setItem(
          `testveda:exam-warnings:${activeAttemptId}`,
          String(nextCount)
        );
      }

      setIsWarningModalOpen(true);

      if (nextCount >= MAX_TAB_WARNINGS) {
        setIsAutoSubmittingCheat(true);
        toast.error(
          `Maximum warnings (${MAX_TAB_WARNINGS}/${MAX_TAB_WARNINGS}) reached. Auto-submitting your exam...`
        );
        if (typeof handleAutoSubmitRef.current === "function") {
          handleAutoSubmitRef.current();
        }
      } else {
        toast.warning(
          `Warning ${nextCount}/${MAX_TAB_WARNINGS}: Tab switching is not allowed during the exam.`
        );
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        recordViolation();
      }
    };

    const handleWindowBlur = () => {
      if (Date.now() < ignoringBlurUntilRef.current) return;
      blurTimer = setTimeout(() => {
        if (!document.hasFocus() && !document.hidden) {
          recordViolation();
        }
      }, 250);
    };

    const handleWindowFocus = () => {
      if (blurTimer) {
        clearTimeout(blurTimer);
        blurTimer = null;
      }
    };

    const notifyBlockedAction = () => {
      const now = Date.now();
      if (now - lastShortcutToastRef.current > 2500) {
        lastShortcutToastRef.current = now;
        toast.warning("Copy, paste, and right-click are disabled during the exam.");
      }
    };

    const handleContextMenu = (e) => {
      e.preventDefault();
      notifyBlockedAction();
    };

    const handleClipboard = (e) => {
      e.preventDefault();
      notifyBlockedAction();
    };

    const handleKeyDown = (e) => {
      const key = e.key?.toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      const isBlockedShortcut =
        e.key === "F12" ||
        (ctrlOrMeta && ["c", "v", "x", "a", "u", "s", "p"].includes(key)) ||
        (ctrlOrMeta && e.shiftKey && ["i", "j", "c"].includes(key));

      if (isBlockedShortcut) {
        e.preventDefault();
        notifyBlockedAction();
      }
    };

    const handleBeforeUnload = (e) => {
      if (submittingRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);
    window.addEventListener("focus", handleWindowFocus);
    document.addEventListener("contextmenu", handleContextMenu);
    document.addEventListener("copy", handleClipboard);
    document.addEventListener("cut", handleClipboard);
    document.addEventListener("paste", handleClipboard);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      if (blurTimer) clearTimeout(blurTimer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
      window.removeEventListener("focus", handleWindowFocus);
      document.removeEventListener("contextmenu", handleContextMenu);
      document.removeEventListener("copy", handleClipboard);
      document.removeEventListener("cut", handleClipboard);
      document.removeEventListener("paste", handleClipboard);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [isExamActive, activeAttemptId]);

  // ======================================
  // LOADING
  // ======================================

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-6">
        <div
          className="text-center"
          role="status"
          aria-live="polite"
        >
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />

          <h2 className="mt-5 text-xl font-semibold text-slate-700">
            Loading Exam...
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            Please wait while your exam is loaded.
          </p>
        </div>
      </div>
    );
  }

  // ======================================
  // ERROR
  // ======================================

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-6">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">

          <h2 className="text-xl font-bold text-red-600">
            Unable to Load Exam
          </h2>

          <p className="mt-3 text-sm leading-6 text-slate-600">
            {error}
          </p>

          <button
            type="button"
            onClick={() =>
              navigate(
                "/student/exams",
                {
                  replace: true,
                }
              )
            }
            className="mt-6 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Back to Exams
          </button>

        </div>
      </div>
    );
  }

  // ======================================
  // NO QUESTIONS
  // ======================================

  if (!examQuestions.length) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">

          <h2 className="text-xl font-bold text-slate-700">
            No Questions Found
          </h2>

          <p className="mt-3 text-sm leading-6 text-slate-500">
            Questions are not available for this exam.
          </p>

          <button
            type="button"
            onClick={() =>
              navigate(
                "/student/exams",
                {
                  replace: true,
                }
              )
            }
            className="mt-6 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Back to Exams
          </button>

        </div>
      </div>
    );
  }

  // ======================================
  // INVALID CURRENT QUESTION
  // ======================================

  if (!currentQuestion) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-6">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">

          <h2 className="text-xl font-bold text-red-600">
            Invalid Question
          </h2>

          <p className="mt-3 text-sm text-slate-600">
            The current question could not be loaded.
          </p>

          <button
            type="button"
            onClick={() =>
              dispatch(
                fetchExamQuestions(
                  activeAttemptId
                )
              )
            }
            className="mt-6 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Reload Exam
          </button>

        </div>
      </div>
    );
  }

  // ======================================
  // EXAM UI
  // ======================================

  return (
    <div className="min-h-screen select-none bg-gray-100 p-3 sm:p-5 lg:p-6">

      {/* ====================================
          HEADER
      ==================================== */}

      <ExamHeader
        title={title}
        subject={subject}
        remainingTime={
          remainingTime
        }
        answeredQuestions={
          answeredQuestions
        }
        totalQuestions={
          examQuestions.length
        }
        onTimeUp={
          handleAutoSubmit
        }
        onOpenPalette={() =>
          setIsPaletteOpen(true)
        }
        warningCount={warningCount}
        maxWarnings={MAX_TAB_WARNINGS}
        isFullscreen={isFullscreen}
        onToggleFullscreen={
          supportsFullscreen ? handleToggleFullscreen : undefined
        }
        paceInfo={paceInfo}
      />

      {/* ====================================
          FULLSCREEN & PROCTORING BANNER
      ==================================== */}

      {supportsFullscreen && !isFullscreen && showFullscreenPrompt && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-blue-900 sm:text-sm">
          <div className="flex items-center gap-2">
            <ShieldCheck size={16} className="shrink-0 text-blue-600" />
            <span>
              Anti-cheat active: Avoid switching tabs (max {MAX_TAB_WARNINGS} warnings). Use Fullscreen for best exam experience.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
            >
              <Maximize2 size={13} />
              Enter Fullscreen
            </button>
            <button
              type="button"
              onClick={() => setShowFullscreenPrompt(false)}
              aria-label="Dismiss fullscreen banner"
              className="rounded-lg p-1 text-blue-700 transition hover:bg-blue-100"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {/* ====================================
          MAIN EXAM AREA
      ==================================== */}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-4">

        {/* ==================================
            QUESTION
        ================================== */}

        <div className="lg:col-span-3">
          <QuestionCard
            question={
              currentQuestionForCard
            }
            questionNumber={
              currentQuestionIndex + 1
            }
            totalQuestions={
              examQuestions.length
            }
            selectedAnswer={
              answers[
                currentQuestionId
              ]
            }
            questionTime={
              currentQuestionTime
            }
            idealSecondsPerQuestion={
              idealSecondsPerQuestion
            }
            confidence={
              confidenceMap[currentQuestionId] || "SURE"
            }
            onConfidenceChange={
              handleConfidenceChange
            }
            onOptionSelect={
              handleOptionSelect
            }
          />

          {/* Previous / Review / Next placed directly below QuestionCard */}
          <div className="mt-4">
            <ExamNavigation
              currentQuestionIndex={
                currentQuestionIndex
              }
              totalQuestions={
                examQuestions.length
              }
              isFirstQuestion={
                currentQuestionIndex === 0
              }
              isLastQuestion={
                currentQuestionIndex ===
                examQuestions.length - 1
              }
              isMarkedForReview={
                Array.isArray(reviewQuestions)
                  ? reviewQuestions.some(
                      (id) =>
                        id?.toString() ===
                        currentQuestionId?.toString()
                    )
                  : Boolean(
                      reviewQuestions?.[
                        currentQuestionId
                      ]
                    )
              }
              onPrevious={
                handlePrevious
              }
              onNext={handleNext}
              onToggleReview={
                handleToggleReview
              }
              loading={submitting}
            />
          </div>

          {/* Mobile Submit button below navigation */}
          <div className="mt-3 lg:hidden">
            <button
              type="button"
              onClick={handleOpenSubmitModal}
              disabled={submitting}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send size={16} />
              <span>{submitting ? "Submitting..." : "Submit Exam"}</span>
            </button>
          </div>
        </div>

        {/* ==================================
            QUESTION PALETTE (Desktop Sidebar)
        ================================== */}

        <div className="hidden lg:block">
          <QuestionPalette
            questions={
              examQuestions
            }
            currentQuestionIndex={
              currentQuestionIndex
            }
            visitedQuestions={
              visitedQuestions
            }
            selectedAnswers={
              answers
            }
            reviewQuestions={
              reviewQuestions
            }
            onQuestionClick={
              handleQuestionClick
            }
          />

          {/* Submit button safely placed right below Question Palette */}
          <button
            type="button"
            onClick={handleOpenSubmitModal}
            disabled={submitting}
            className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send size={16} />
            <span>{submitting ? "Submitting..." : "Submit Exam"}</span>
          </button>
        </div>

      </div>

      {/* ====================================
          MOBILE QUESTION PALETTE DRAWER
      ==================================== */}

      {isPaletteOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs lg:hidden"
          onClick={() => setIsPaletteOpen(false)}
        >
          <div
            className="h-full w-full max-w-xs overflow-y-auto bg-slate-50 p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <QuestionPalette
              questions={examQuestions}
              currentQuestionIndex={currentQuestionIndex}
              visitedQuestions={visitedQuestions}
              selectedAnswers={answers}
              reviewQuestions={reviewQuestions}
              onQuestionClick={handleQuestionClick}
              onClose={() => setIsPaletteOpen(false)}
            />
            <button
              type="button"
              onClick={() => {
                setIsPaletteOpen(false);
                handleOpenSubmitModal();
              }}
              disabled={submitting}
              className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send size={16} />
              <span>{submitting ? "Submitting..." : "Submit Exam"}</span>
            </button>
          </div>
        </div>
      )}

      {/* ====================================
          SUBMIT MODAL
      ==================================== */}

      <SubmitModal
        isOpen={
          isSubmitModalOpen
        }
        onClose={
          handleCloseSubmitModal
        }
        onConfirm={
          handleSubmitExam
        }
        answeredQuestions={
          answeredQuestions
        }
        totalQuestions={
          examQuestions.length
        }
        loading={submitting}
      />

      {/* ====================================
          ANTI-CHEAT WARNING MODAL
      ==================================== */}

      <AntiCheatWarningModal
        isOpen={isWarningModalOpen}
        warningCount={warningCount}
        maxWarnings={MAX_TAB_WARNINGS}
        isAutoSubmitting={isAutoSubmittingCheat}
        onReturnToExam={handleReturnToExam}
      />

    </div>
  );
}

export default ExamPage;