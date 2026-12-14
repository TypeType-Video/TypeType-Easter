import { m } from "./i18n/messages";

const CARDS = Array.from({ length: 24 }, (_, i) => `card-${i}`);

type Props = { onOpen: () => void };

export function PageBehind({ onOpen }: Props) {
  return (
    <div className="h-screen overflow-hidden bg-zinc-200 p-6">
      <button
        type="button"
        onClick={onOpen}
        className="rounded-md bg-zinc-900 px-3.5 py-1.5 text-sm text-zinc-100"
      >
        {m.halloween_mode()}
      </button>
      <div
        aria-hidden="true"
        className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 xl:grid-cols-5"
      >
        {CARDS.map((card) => (
          <div key={card}>
            <div className="aspect-video rounded-xl bg-zinc-400" />
            <div className="mt-3 h-3.5 w-4/5 rounded bg-zinc-400" />
            <div className="mt-2 h-3 w-1/2 rounded bg-zinc-300" />
          </div>
        ))}
      </div>
    </div>
  );
}
