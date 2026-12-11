import { useLayoutEffect, useRef } from "react";

export default function CartNumber({ text, value, reduced }) {
  const previous = useRef({ text, value });
  const digits = useRef(null);

  useLayoutEffect(() => {
    const old = previous.current;
    previous.current = { text, value };
    if (reduced || old.value === value) return;

    // Match digits from the ones column so grouping changes don't roll unchanged places.
    const compare = old.text.match(/\d/g)?.reverse() ?? [];
    const direction = Math.sign(value - old.value);
    const animations = [...digits.current.querySelectorAll("[data-digit]")].reverse()
      .flatMap((digit, index) => {
        const current = digit.lastElementChild;
        const prior = compare[index];
        if (prior === current.textContent) return [];
        const outgoing = digit.firstElementChild;
        outgoing.textContent = prior ?? "";
        const options = { duration: 235, easing: "cubic-bezier(.22, 1, .36, 1)" };
        return [
          outgoing.animate([{ transform: "translateY(0)", opacity: 1 }, {
            transform: `translateY(${-direction * 100}%)`, opacity: 0,
          }], options),
          current.animate([{ transform: `translateY(${direction * 100}%)`, opacity: 0 }, {
            transform: "translateY(0)", opacity: 1,
          }], options),
        ];
      });
    return () => animations.forEach((animation) => animation.cancel());
  }, [reduced, text, value]);

  return (
    <span className="cart-number">
      <span className="sr-only">{text}</span>
      <span ref={digits} aria-hidden="true" className="cart-number__digits">
        {Array.from(text, (character, index) => /\d/.test(character)
          ? <span key={index} data-digit><span /><span>{character}</span></span>
          : <span key={index}>{character}</span>)}
      </span>
    </span>
  );
}
