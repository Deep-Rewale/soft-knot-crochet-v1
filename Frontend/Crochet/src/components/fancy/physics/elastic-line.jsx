import React, { useEffect, useRef, useState } from "react"
import { animate, motion, useAnimationFrame, useMotionValue } from "motion/react";

import { useDimensions } from "@/hooks/use-dimensions"
import { useElasticLineEvents } from "@/hooks/use-elastic-line-events"

const returnTransition = { type: "spring", stiffness: 1000, damping: 10 }
const drawTransition = { duration: 0.6, ease: "easeInOut" }

const ElasticLine = ({
  isVertical = false,
  grabThreshold = 5,
  releaseThreshold = 100,
  strokeWidth = 1,
  transition = returnTransition,
  animateInTransition = drawTransition,
  className,
}) => {
  const containerRef = useRef(null)
  const dimensions = useDimensions(containerRef)
  const { width, height } = dimensions
  const pathRef = useRef(null)
  const [hasAnimatedIn, setHasAnimatedIn] = useState(false)

  // Clamp releaseThreshold to container dimensions
  const clampedReleaseThreshold = Math.min(
    releaseThreshold,
    isVertical ? dimensions.width / 2 : dimensions.height / 2
  )

  const { isGrabbed, controlPoint } = useElasticLineEvents(
    containerRef,
    isVertical,
    grabThreshold,
    clampedReleaseThreshold
  )

  const x = useMotionValue(dimensions.width / 2)
  const y = useMotionValue(dimensions.height / 2)
  const pathLength = useMotionValue(0)

  useEffect(() => {
    if (hasAnimatedIn || width <= 0 || height <= 0) return
    x.set(width / 2)
    y.set(height / 2)
    const animation = animate(pathLength, 1, {
      ...animateInTransition,
      onComplete: () => setHasAnimatedIn(true),
    })
    return () => animation.stop()
  }, [animateInTransition, hasAnimatedIn, height, pathLength, width, x, y])

  useEffect(() => {
    if (isGrabbed || !hasAnimatedIn) return
    const horizontal = animate(x, width / 2, transition)
    const vertical = animate(y, height / 2, transition)
    return () => {
      horizontal.stop()
      vertical.stop()
    }
  }, [hasAnimatedIn, height, isGrabbed, transition, width, x, y])

  useAnimationFrame(() => {
    if (isGrabbed) {
      x.set(controlPoint.x)
      y.set(controlPoint.y)
    }

    const controlX = hasAnimatedIn ? x.get() : dimensions.width / 2
    const controlY = hasAnimatedIn ? y.get() : dimensions.height / 2

    pathRef.current?.setAttribute(
      "d",
      isVertical
        ? `M${dimensions.width / 2} 0Q${controlX} ${controlY} ${
            dimensions.width / 2
          } ${dimensions.height}`
        : `M0 ${dimensions.height / 2}Q${controlX} ${controlY} ${
            dimensions.width
          } ${dimensions.height / 2}`
    )
  })

  return (
    <svg
      ref={containerRef}
      className={`w-full h-full ${className}`}
      viewBox={`0 0 ${dimensions.width} ${dimensions.height}`}
      preserveAspectRatio="none"
    >
      <motion.path
        ref={pathRef}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        initial={{ pathLength: 0 }}
        style={{ pathLength }}
        fill="none"
      />
    </svg>
  )
}

export default ElasticLine
