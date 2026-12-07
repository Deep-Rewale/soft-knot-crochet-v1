import { useEffect, useRef } from "react";
import { FiArrowDown, FiArrowRight, FiArrowUpRight } from "react-icons/fi";
import { Link } from "react-router-dom";
import coverPhoto from "../../assets/images/BrandStory/sunflower-in-hand.webp";
import heartPhoto from "../../assets/images/BrandStory/blue-heart-keychain.webp";
import daisyPhoto from "../../assets/images/BrandStory/daisy-keychain.webp";
import portraitPhoto from "../../assets/images/BrandStory/crochet-bunny.webp";
import "./ourStory.css";

const offerings = ["Keychains", "Crochet pots", "Flowers & bouquets", "Hair accessories"];
const limit = (value) => Math.min(1, Math.max(0, value));

function StoryHeading({ lines, label, id, as: Heading = "h3" }) {
  let order = 0;

  return (
    <Heading id={id} className="stitch-story__display">
      <span className="sr-only">{label}</span>
      <span className="stitch-story__lines" aria-hidden="true">
        {lines.map((line, lineIndex) => (
          <span className="stitch-story__line" key={lineIndex}>
            {line.map((part, index) => typeof part === "string" ? (
              <span className="stitch-story__word" key={index}>
                {[...part].map((letter, letterIndex) => (
                  <span className="stitch-story__letter" style={{ "--letter-order": order++ }} key={letterIndex}>{letter}</span>
                ))}
              </span>
            ) : (
              <span className="stitch-story__medallion" style={{ "--letter-order": order++ }} key={index}>
                <img src={part.photo} alt="" width="360" height="360" loading="lazy" decoding="async" />
              </span>
            ))}
          </span>
        ))}
      </span>
    </Heading>
  );
}

function YarnEmblem() {
  return (
    <svg className="stitch-story__emblem" viewBox="0 0 72 72" fill="none" aria-hidden="true">
      <circle cx="36" cy="36" r="34" />
      <circle cx="36" cy="36" r="29" />
      <circle cx="35" cy="32" r="14" />
      <path d="M23 26c6 0 17 7 21 16M26 22c7 0 17 7 21 16M31 19c6 0 15 7 18 14M22 32c3 0 14 6 17 13M29 44c-3 4-2 8 3 10 8 3 14-9 22-5" strokeLinecap="round" />
    </svg>
  );
}

function readStory(event) {
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  event.preventDefault();
  const statement = document.getElementById("story-statement");
  statement.focus({ preventScroll: true });
  statement.scrollIntoView({ block: "start", behavior: "instant" });
}

function useStoryMotion(root, sequence, portrait) {
  useEffect(() => {
    const story = root.current;
    const film = sequence.current;
    const [photoStage, statement, editorial] = film.children;
    const portraitFrame = portrait.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const record = new URLSearchParams(window.location.search).get("rec") === "1";
    const target = !record && {
      "#our-story": story,
      "#story-statement": statement,
    }[window.location.hash];
    // The router's initial scroll reset runs before the story is ready to receive a fragment.
    const anchorFrame = target && requestAnimationFrame(() => {
      target.scrollIntoView({ block: "start", behavior: "instant" });
    });
    let disposeMotion;

    function configure() {
      disposeMotion?.();
      if (reduced.matches) return;
      story.dataset.motion = "";
      let frame = 0;
      let recording;
      let disposed = false;

      function paint() {
        const height = photoStage.offsetHeight;
        const bounds = portraitFrame.getBoundingClientRect();
        const fade = limit(-photoStage.getBoundingClientRect().top / (height * 0.6));
        const progress = limit((window.innerHeight - bounds.top) / (window.innerHeight + bounds.height));
        photoStage.style.setProperty("--cover-drift", `${fade * height * 0.6 * 0.32}px`);
        photoStage.style.setProperty("--cover-fade", fade);
        photoStage.style.setProperty("--cover-blur", `${fade * 6}px`);
        portraitFrame.style.setProperty("--portrait-drift", `${(0.5 - progress) * 14}%`);
      }

      function update() {
        frame = 0;
        paint();
        if (recording?.playState === "running") schedule();
      }

      function schedule() {
        if (!frame) frame = requestAnimationFrame(update);
      }

      async function startRecording() {
        const images = [...film.querySelectorAll("img")];
        images.forEach((image) => { image.loading = "eager"; });
        await Promise.allSettled([document.fonts.ready, ...images.map((image) => image.decode())]);
        if (disposed) return;

        story.dataset.recording = "";
        const first = statement.offsetTop;
        const last = editorial.offsetTop;
        recording = film.animate([
          { transform: "none" },
          { transform: "none", offset: 1.95 / 6.5, easing: "cubic-bezier(.65, 0, .35, 1)" },
          { transform: `translateY(-${first}px)`, offset: 3.35 / 6.5 },
          { transform: `translateY(-${first}px)`, offset: 4.25 / 6.5, easing: "cubic-bezier(.65, 0, .35, 1)" },
          { transform: `translateY(-${last}px)`, offset: 5.55 / 6.5 },
          { transform: `translateY(-${last}px)` },
        ], { duration: 6500, fill: "both" });

        // Use the film clock for the chapter animations as well as the camera position.
        const reveals = story.getAnimations({ subtree: true }).filter((animation) => animation !== recording);
        await recording.ready.catch(() => {});
        if (disposed) return;
        reveals.forEach((animation) => { animation.startTime = recording.startTime; });
        schedule();
      }

      const reveal = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.dataset.revealed = "";
          reveal.unobserve(entry.target);
        }
      }, { rootMargin: "0px 0px -35% 0px" });
      let inView = false;
      const observeStory = new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (inView) schedule();
      });
      const onScroll = () => { if (inView) schedule(); };

      if (record) {
        story.dataset.recordable = "";
        void startRecording();
      } else {
        for (const chapter of [photoStage, statement, editorial, portraitFrame]) {
          if (!chapter.hasAttribute("data-revealed")) reveal.observe(chapter);
        }
        observeStory.observe(story);
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll);
      }

      disposeMotion = () => {
        disposed = true;
        reveal.disconnect();
        observeStory.disconnect();
        cancelAnimationFrame(frame);
        recording?.cancel();
        window.removeEventListener("scroll", onScroll);
        window.removeEventListener("resize", onScroll);
        delete story.dataset.motion;
        delete story.dataset.recording;
        delete story.dataset.recordable;
        photoStage.style.removeProperty("--cover-drift");
        photoStage.style.removeProperty("--cover-fade");
        photoStage.style.removeProperty("--cover-blur");
        portraitFrame.style.removeProperty("--portrait-drift");
        disposeMotion = undefined;
      };
    }

    configure();
    reduced.addEventListener("change", configure);
    return () => {
      if (anchorFrame) cancelAnimationFrame(anchorFrame);
      reduced.removeEventListener("change", configure);
      disposeMotion?.();
    };
  }, [root, sequence, portrait]);
}

export default function OurStory() {
  const root = useRef(null);
  const sequence = useRef(null);
  const portrait = useRef(null);
  useStoryMotion(root, sequence, portrait);

  return (
    <section id="our-story" className="stitch-story" ref={root} aria-labelledby="story-title">
      <div className="stitch-story__sequence" ref={sequence}>
        <div className="stitch-story__cover">
          <div className="stitch-story__stage">
            <header className="stitch-story__cover-title">
              <p className="stitch-story__label">Soft Knot Crochet</p>
              <StoryHeading as="h2" id="story-title" label="Handmade" lines={[["Handmade"]]} />
            </header>
            <img
              className="stitch-story__cutout"
              src={coverPhoto}
              alt="A hand holding a yellow crochet sunflower in a stitched pot"
              width="1950"
              height="1102"
              loading="lazy"
              decoding="async"
            />
          </div>
          <a className="stitch-story__read brand-button" href="#story-statement" onClick={readStory}>
            <FiArrowDown aria-hidden="true" /> Read our story
            <FiArrowRight aria-hidden="true" />
          </a>
          <div className="stitch-story__dissolve" aria-hidden="true" />
        </div>

        <section className="stitch-story__statement" id="story-statement" aria-labelledby="story-statement-title" tabIndex={-1}>
          <p className="stitch-story__label">Our story</p>
          <StoryHeading id="story-statement-title" label="A little love in every stitch" lines={[
            ["A", "little", { photo: heartPhoto }, "love"],
            ["In", { photo: daisyPhoto }, "every"],
            ["stitch"],
          ]} />
          <YarnEmblem />
        </section>

        <section className="stitch-story__editorial" aria-labelledby="story-editorial-title">
          <div className="stitch-story__spread">
            <header className="stitch-story__intro">
              <p className="stitch-story__label">Soft Knot Crochet</p>
              <StoryHeading id="story-editorial-title" label="Smallest things. Biggest feelings." lines={[
                ["Smallest"], ["things."], ["Biggest"], ["feelings."],
              ]} />
              <Link to="/products" className="stitch-story__explore">
                <span className="stitch-story__ticks" aria-hidden="true">
                  <svg viewBox="0 0 84 84" fill="none">
                    <circle cx="42" cy="42" r="37" strokeDasharray="1 1" pathLength="96" strokeWidth="4" />
                  </svg>
                  <FiArrowUpRight />
                </span>
                <span className="stitch-story__label">Explore products</span>
              </Link>
            </header>

            <div className="stitch-story__copy">
              <p>At Soft Knot Crochet, every creation is made with love, care, and creativity. From cute keychains and charming crochet pots to beautiful flowers, bouquets, and hair accessories, each piece is thoughtfully handmade to bring a little happiness into your everyday life.</p>
              <p>We believe the smallest things can carry the biggest feelings. Whether you're treating yourself or surprising someone special, our handmade creations are made to make every moment a little more meaningful.</p>
              <ul className="stitch-story__offerings" aria-label="Handmade pieces">
                {offerings.map((item, index) => (
                  <li key={item} style={{ "--row-order": index }}><span aria-hidden="true">0{index + 1}</span>{item}</li>
                ))}
              </ul>
              <p className="stitch-story__signoff">Handmade with love, just for you.</p>
            </div>

            <figure className="stitch-story__portrait" ref={portrait}>
              <img src={portraitPhoto} alt="Crocheted bunny wearing an olive-green hat and overalls" width="800" height="1200" loading="lazy" decoding="async" />
            </figure>
          </div>
        </section>
      </div>
    </section>
  );
}
