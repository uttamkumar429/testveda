import {
  useEffect,
  useRef,
} from "react";

import { useDispatch } from "react-redux";

import {
  updateRemainingTime,
} from "../../../redux/studentExam/examSlice";

const CountdownTimer = ({
  remainingTime,
  onTimeUp,
}) => {
  const dispatch = useDispatch();

  const intervalRef = useRef(null);
  const timeRef = useRef(remainingTime);
  const onTimeUpRef = useRef(onTimeUp);
  const submittedRef = useRef(false);

  useEffect(() => {
    timeRef.current = Math.max(Number(remainingTime) || 0, 0);
  }, [remainingTime]);

  useEffect(() => {
    onTimeUpRef.current = onTimeUp;
  }, [onTimeUp]);

  useEffect(() => {
    submittedRef.current = false;

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (timeRef.current <= 0) {
      if (!submittedRef.current) {
        submittedRef.current = true;
        onTimeUpRef.current?.();
      }
      return;
    }

    intervalRef.current = setInterval(() => {
      const currentTime = timeRef.current;

      if (currentTime <= 0) {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }

        if (!submittedRef.current) {
          submittedRef.current = true;
          onTimeUpRef.current?.();
        }
        return;
      }

      const nextTime = Math.max(currentTime - 1, 0);
      timeRef.current = nextTime;
      dispatch(updateRemainingTime(nextTime));

      if (nextTime === 0) {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }

        if (!submittedRef.current) {
          submittedRef.current = true;
          onTimeUpRef.current?.();
        }
      }
    }, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [dispatch]);

  const safeTime = Math.max(Number(remainingTime) || 0, 0);
  const hours = Math.floor(safeTime / 3600);
  const minutes = Math.floor((safeTime % 3600) / 60);
  const seconds = safeTime % 60;

  const format = (time) => String(time).padStart(2, "0");

  const timerColor =
    safeTime <= 60
      ? "border-red-500 bg-red-100 text-red-700 animate-pulse"
      : safeTime <= 300
      ? "border-orange-400 bg-orange-100 text-orange-700"
      : safeTime <= 600
      ? "border-yellow-400 bg-yellow-100 text-yellow-700"
      : "border-green-400 bg-green-100 text-green-700";

  return (
    <div
      role="timer"
      aria-live="polite"
      aria-label={`Time remaining ${format(hours)}:${format(minutes)}:${format(seconds)}`}
      className={`shrink-0 rounded-xl border px-3 py-1.5 shadow-xs sm:px-4 sm:py-2 lg:px-5 lg:py-2.5 ${timerColor}`}
    >
      <p className="hidden text-[11px] font-medium uppercase tracking-wide opacity-80 sm:block">
        Time Remaining
      </p>

      <h2 className="font-mono text-base font-bold leading-tight sm:mt-0.5 sm:text-xl lg:text-2xl">
        {format(hours)}:{format(minutes)}:{format(seconds)}
      </h2>
    </div>
  );
};

export default CountdownTimer;