"use client";

// The V tag types in order, dragged up or down by their handle (mouse or touch); the new order saves on drop.
import { useEffect, useRef, useState } from "react";
import { saveVTagOrder } from "@/app/actions";
import { VTagMark } from "./VTagMark";

type Tag = { key: string; label: string; color: string };

export function VTagOrder({ tags }: { tags: Tag[] }) {
  const [list, setList] = useState(tags);
  const [dragging, setDragging] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const rows = useRef<Map<string, HTMLLIElement>>(new Map());
  const before = useRef<Tag[]>(tags);

  // Moving the pointer: the dragged row goes below every other row whose middle is above the pointer.
  const move = (y: number) => {
    if (!dragging) return;
    setList((cur) => {
      const from = cur.findIndex((t) => t.key === dragging);
      const rest = cur.filter((t) => t.key !== dragging);
      const to = rest.filter((t) => {
        const r = rows.current.get(t.key)?.getBoundingClientRect();
        return r ? y > r.top + r.height / 2 : false;
      }).length;
      if (to === from) return cur;
      rest.splice(to, 0, cur[from]!);
      return rest;
    });
  };

  const drop = async () => {
    if (!dragging) return;
    setDragging(null);
    const ids = list.map((t) => t.key);
    if (ids.join() === before.current.map((t) => t.key).join()) return;
    setNote("Saving…");
    const error = await saveVTagOrder(ids);
    if (error) {
      setList(before.current);
      setNote(error);
    } else {
      before.current = list;
      setNote("Order saved");
    }
  };

  // While dragging, follow the pointer anywhere on the page, so letting go outside the list still drops.
  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: PointerEvent) => move(e.clientY);
    addEventListener("pointermove", onMove);
    addEventListener("pointerup", drop);
    addEventListener("pointercancel", drop);
    return () => {
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", drop);
      removeEventListener("pointercancel", drop);
    };
  });

  return (
    <div>
      <ol className="space-y-2">
        {list.map((t, i) => (
          <li
            key={t.key}
            ref={(el) => {
              if (el) rows.current.set(t.key, el);
              else rows.current.delete(t.key);
            }}
            className={`flex items-center gap-3 rounded-xl border bg-surface p-3 ${dragging === t.key ? "border-primary shadow-lg" : "border-line"}`}
          >
            <button
              type="button"
              aria-label={`Drag ${t.label}`}
              className="cursor-grab touch-none select-none px-1 text-lg leading-none text-muted active:cursor-grabbing"
              onPointerDown={(e) => {
                e.currentTarget.releasePointerCapture?.(e.pointerId); // let the list see the moves
                setNote("");
                setDragging(t.key);
              }}
            >
              ⠿
            </button>
            <span className="w-5 text-right text-xs font-semibold text-muted">{i + 1}</span>
            <VTagMark color={t.color} size={22} />
            <span className="text-sm font-bold" style={{ color: t.color }}>
              {t.label}
            </span>
          </li>
        ))}
      </ol>
      {note && (
        <p role="status" className="mt-2 text-sm text-muted">
          {note}
        </p>
      )}
    </div>
  );
}
