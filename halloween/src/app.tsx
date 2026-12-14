import { type ComponentType, useCallback, useState } from "react";
import { HalloweenIntro } from "./halloween-intro";
import { PageBehind } from "./page-behind";

type Runtime = ComponentType<{ onFinished: () => void }>;

const loading = import("./halloween-runtime");

export function App() {
  const [runtime, setRuntime] = useState<Runtime | null>(null);
  const [running, setRunning] = useState(false);
  const [intro, setIntro] = useState(true);
  const finish = useCallback((): void => setRunning(false), []);
  const close = useCallback((): void => setIntro(false), []);
  const open = (): void => setIntro(true);
  if (!runtime) void loading.then((module) => setRuntime(() => module.HalloweenRuntime));

  const enter = (): void => {
    setIntro(false);
    setRunning(true);
  };
  const Active = running ? runtime : null;

  return (
    <>
      <PageBehind onOpen={open} />
      {intro && <HalloweenIntro ready={runtime !== null} onEnter={enter} onClose={close} />}
      {Active && <Active onFinished={finish} />}
    </>
  );
}
