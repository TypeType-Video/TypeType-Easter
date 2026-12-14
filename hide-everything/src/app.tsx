import { useState } from "react";
import { HideEverythingIntro } from "./hide-everything-intro";
import { HideEverythingScene } from "./hide-everything-scene";
import { PixelDogChase } from "./pixel-dog-chase";
import { useZenAmbient } from "./use-zen-ambient";
import { ZenSoundToggle } from "./zen-sound-toggle";

export function App() {
  const [showScene, setShowScene] = useState(false);
  const { playing, start, toggle } = useZenAmbient();
  return (
    <>
      {showScene ? (
        <>
          <HideEverythingScene />
          <PixelDogChase />
        </>
      ) : (
        <HideEverythingIntro onRelax={start} onDone={() => setShowScene(true)} />
      )}
      <ZenSoundToggle playing={playing} onToggle={toggle} />
    </>
  );
}
