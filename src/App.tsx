import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AtmosphericBackground } from '@/components/AtmosphericBackground';
import { ClockDisplay } from '@/components/ClockDisplay';
import { ControlBar } from '@/components/ControlBar';
import {
  FloatingMiniClock,
  PiPStatusNotice,
} from '@/components/FloatingMiniClock';
import { HourglassCanvas } from '@/components/HourglassCanvas';
import { MainStage } from '@/components/MainStage';
import { TodoSidebar } from '@/components/todo/TodoSidebar';
import { useClock } from '@/hooks/useClock';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { usePictureInPicture } from '@/hooks/usePictureInPicture';
import { usePreferences } from '@/hooks/usePreferences';
import { useTasks } from '@/hooks/useTasks';
import { useTheme } from '@/hooks/useTheme';
import {
  playHourlyFlipChime,
  playTaskCompleteChime,
} from '@/services/audio';
import { ThemeProvider } from '@/themes/ThemeProvider';
import type { ClockFormat, ClockSnapshot } from '@/types/clock';
import { computeTaskProgress } from '@/utils/taskSelectors';
import { formatLocalDateKey } from '@/utils/taskValidation';

interface HourTaskWorkspaceProps {
  clock: ClockSnapshot;
  clockFormat: ClockFormat;
  showSeconds: boolean;
  audioEnabled: boolean;
  onClockFormatChange: (format: ClockFormat) => void;
  onShowSecondsChange: (showSeconds: boolean) => void;
  onAudioEnabledChange: (audioEnabled: boolean) => void;
}

function HourTaskWorkspace({
  clock,
  clockFormat,
  showSeconds,
  audioEnabled,
  onClockFormatChange,
  onShowSecondsChange,
  onAudioEnabledChange,
}: HourTaskWorkspaceProps) {
  const { theme, reducedMotion } = useTheme();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const quickAddInputRef = useRef<HTMLInputElement>(null);
  const pendingQuickAddFocusRef = useRef(false);

  const pip = usePictureInPicture({
    clockFormat,
    showSeconds,
    theme,
    reducedMotion,
  });

  const handleTaskCompleted = useCallback(() => {
    playTaskCompleteChime(audioEnabled);
  }, [audioEnabled]);

  const handleHourglassFlipStart = useCallback(() => {
    playHourlyFlipChime(audioEnabled);
  }, [audioEnabled]);

  const {
    tasks,
    createTask,
    updateTask,
    toggleTaskCompletion,
    deleteTask,
    clearCompleted,
  } = useTasks({ onTaskCompleted: handleTaskCompleted });

  const handleQuickAddTask = useCallback(() => {
    if (isSidebarOpen) {
      quickAddInputRef.current?.focus();
    } else {
      pendingQuickAddFocusRef.current = true;
      setIsSidebarOpen(true);
    }
  }, [isSidebarOpen]);

  useEffect(() => {
    if (isSidebarOpen && pendingQuickAddFocusRef.current) {
      pendingQuickAddFocusRef.current = false;
      quickAddInputRef.current?.focus();
    }
  }, [isSidebarOpen]);

  useKeyboardShortcuts({
    onToggleSidebar: () => setIsSidebarOpen((prev) => !prev),
    onTogglePiP: () => {
      void pip.togglePiP();
    },
    onQuickAddTask: handleQuickAddTask,
  });

  const todayKey = formatLocalDateKey(clock.now);
  const progress = useMemo(
    () => computeTaskProgress(tasks, todayKey),
    [tasks, todayKey],
  );

  return (
    <>
      <AtmosphericBackground />
      <MainStage
        topBar={
          <ControlBar
            clockFormat={clockFormat}
            showSeconds={showSeconds}
            audioEnabled={audioEnabled}
            onClockFormatChange={onClockFormatChange}
            onShowSecondsChange={onShowSecondsChange}
            onAudioEnabledChange={onAudioEnabledChange}
            onTogglePiP={() => {
              void pip.togglePiP();
            }}
            isPiPActive={pip.isActive}
            onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
            isSidebarOpen={isSidebarOpen}
            pendingTaskCount={progress.pending}
          />
        }
        hourglassSlot={
          <HourglassCanvas
            hourlyProgress={clock.hourlyProgress}
            rolloverCount={clock.rolloverCount}
            onFlipStart={handleHourglassFlipStart}
          />
        }
        clock={
          <ClockDisplay
            snapshot={clock}
            clockFormat={clockFormat}
            showSeconds={showSeconds}
          />
        }
        overlay={
          <TodoSidebar
            isOpen={isSidebarOpen}
            onClose={() => setIsSidebarOpen(false)}
            tasks={tasks}
            todayKey={todayKey}
            onCreateTask={createTask}
            onUpdateTask={updateTask}
            onToggleTask={toggleTaskCompletion}
            onDeleteTask={deleteTask}
            onClearCompleted={clearCompleted}
            quickAddInputRef={quickAddInputRef}
          />
        }
      />

      {pip.mode === 'fallback' ? (
        <FloatingMiniClock
          snapshot={clock}
          clockFormat={clockFormat}
          showSeconds={showSeconds}
          onClose={() => {
            void pip.exitPiP();
          }}
        />
      ) : null}

      {pip.notice ? (
        <PiPStatusNotice message={pip.notice} onDismiss={pip.dismissNotice} />
      ) : null}
    </>
  );
}

export default function App() {
  const clock = useClock();
  const {
    preferences,
    setClockFormat,
    setShowSeconds,
    setThemeOverride,
    setAudioEnabled,
  } = usePreferences();

  return (
    <ThemeProvider
      hour={clock.hours}
      themeOverride={preferences.themeOverride}
      setThemeOverride={setThemeOverride}
    >
      <HourTaskWorkspace
        clock={clock}
        clockFormat={preferences.clockFormat}
        showSeconds={preferences.showSeconds}
        audioEnabled={preferences.audioEnabled}
        onClockFormatChange={setClockFormat}
        onShowSecondsChange={setShowSeconds}
        onAudioEnabledChange={setAudioEnabled}
      />
    </ThemeProvider>
  );
}
