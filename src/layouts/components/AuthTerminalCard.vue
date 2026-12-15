<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { computed } from 'vue'
import { useCardTilt } from '@/composables/useCardTilt'

const { t } = useI18n()

const tilt = useCardTilt({
  tilt: true,
  intensity: 8,
  // Resting pose stays flat on purpose — see the entrance fill note in AuthLayout.css.
  // 0.5 halved the response against its sibling: on a 448x170 card the same pointer offset produces
  // a larger normalised radius, so a reduced multiplier made the short card read as the "dead" one.
  depthMultiplier: 0.8,
})

/** The spotlight gradient is an SVG <radialGradient>, whose coordinates must be unitless numbers. */
const rawSheenX = computed(() => Number.parseFloat(tilt.sheenX.value) || 0)
const rawSheenY = computed(() => Number.parseFloat(tilt.sheenY.value) || 0)
</script>

<template>
  <div
    :class="{ 'is-tilting': tilt.isHovering.value }"
    class="auth-card-3d auth-card-3d--terminal"
    @mousemove="tilt.handleMouseMove"
    @mouseenter="tilt.handleMouseEnter"
    @mouseleave="tilt.handleMouseLeave"
    :style="{
      transform: tilt.transform.value,
      '--sheen-x': tilt.sheenX.value,
      '--sheen-y': tilt.sheenY.value,
    }"
  >
    <!-- Spotlight border: a vector stroke, so it survives the panel's transform. -->
    <svg class="auth-card-3d__spotlight" aria-hidden="true">
      <defs>
        <radialGradient
          id="terminal-spotlight-grad"
          gradientUnits="userSpaceOnUse"
          :cx="rawSheenX"
          :cy="rawSheenY"
          r="130"
        >
          <stop class="spotlight-stop-0" offset="0%" />
          <stop class="spotlight-stop-1" offset="25%" />
          <stop class="spotlight-stop-2" offset="55%" />
          <stop class="spotlight-stop-3" offset="85%" />
        </radialGradient>
      </defs>
      <rect
        class="auth-card-3d__spotlight-rect"
        x="0.75"
        y="0.75"
        rx="12"
        ry="12"
        stroke="url(#terminal-spotlight-grad)"
      />
    </svg>

    <div class="auth-card-3d__sheen" />
    <div class="auth-card-3d__inner auth-card-3d__terminal-inner">
      <div class="auth-terminal__header">
        <div class="auth-terminal__dots">
          <span class="auth-terminal__dot auth-terminal__dot--red" />
          <span class="auth-terminal__dot auth-terminal__dot--yellow" />
          <span class="auth-terminal__dot auth-terminal__dot--green" />
        </div>
        <span class="auth-terminal__title">ctt-stats</span>
      </div>
      <div class="auth-terminal__body">
        <div class="auth-terminal__line">
          <span class="auth-terminal__prompt">&gt;</span>
          <span class="auth-terminal__text"
            >{{ t('auth.showcase.terminalTotalTime') }} <span class="auth-terminal__value">342h 15m</span></span
          >
        </div>
        <div class="auth-terminal__line">
          <span class="auth-terminal__prompt">&gt;</span>
          <span class="auth-terminal__text"
            >{{ t('auth.showcase.terminalTopLanguage') }}
            <span class="auth-terminal__value--accent">TypeScript (68%)</span></span
          >
        </div>
        <div class="auth-terminal__line">
          <span class="auth-terminal__prompt">&gt;</span>
          <span class="auth-terminal__text"
            >{{ t('auth.showcase.terminalLongestSession') }} <span class="auth-terminal__value">4h 23m</span></span
          >
        </div>
        <div class="auth-terminal__line">
          <span class="auth-terminal__prompt">&gt;</span>
          <span class="auth-terminal__text"
            >{{ t('auth.showcase.terminalActiveDays') }} <span class="auth-terminal__value">89/90</span></span
          >
        </div>
        <div class="auth-terminal__line">
          <span class="auth-terminal__prompt">&gt;</span>
          <span class="auth-terminal__text"
            >{{ t('auth.showcase.terminalCurrentStreak') }}
            <span class="auth-terminal__streak">{{ t('auth.showcase.days', { days: 12 }) }}</span></span
          >
          <span class="auth-terminal__cursor" />
        </div>
      </div>
    </div>
  </div>
</template>
