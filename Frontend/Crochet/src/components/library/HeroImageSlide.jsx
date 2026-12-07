import CoolSlideGallery from "../lightswind/cool-slide-gallery"
import CrochetSunflowerBouquetOnBeige from "../../assets/images/HeroSliderImg/CrochetSunflowerBouquetonBeige.png"
import CrochetedChicksSharingFlowers from "../../assets/images/HeroSliderImg/CrochetedChicksSharingFlowers.png"
import CrochetedFlowerPrincessDolls from "../../assets/images/HeroSliderImg/CrochetedFlowerPrincessDolls.png"
import CrochetedGaneshaInAPalm from "../../assets/images/HeroSliderImg/CrochetedGaneshainaPalm.png"
import CrochetedPinkSunflowerInHand from "../../assets/images/HeroSliderImg/CrochetedPinkSunflowerinHand.png"
import React from 'react'
const slides = [
    {
    src: CrochetedPinkSunflowerInHand,
    title: "Pink Petal",
    subtitle: "A little flower that lasts forever",
    badge: "Handcrafted",
  },
  {
    src: CrochetSunflowerBouquetOnBeige,
    title: "Golden Bloom",
    subtitle: "A sunflower bouquet made with love",
    badge: "Bestseller",
  },
  {
    src: CrochetedChicksSharingFlowers,
    title: "Sunny Companions",
    subtitle: "Tiny chicks, endless joy",
    badge: "Cute & Cozy",
  },
  {
    src: CrochetedGaneshaInAPalm,
    title: "Little Ganesha",
    subtitle: "A blessing stitched with devotion",
    badge: "Special Creation",
  },
  {
    src: CrochetedFlowerPrincessDolls,
    title: "Flower Princesses",
    subtitle: "Whimsical dolls dressed in blooms",
    badge: "Unique",
  },
];
const HeroImageSlide = () => {
  return (
    <div className="w-full h-[560px] flex items-center justify-center">
      <CoolSlideGallery
        slides={slides}
        cardWidth={300}
        cardHeight={350}
        showTitle
        showArrows
        showDots
        draggable
        autoplay={false}
        easing="smooth"
        onSlideChange={(i, slide) => console.log("Active:", slide.title)}
      />
    </div>
  )
}

export default HeroImageSlide