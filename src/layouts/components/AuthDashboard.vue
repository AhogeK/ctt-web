<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { computed } from 'vue'
import { useCardTilt } from '@/composables/useCardTilt'

const { t } = useI18n()

const tilt = useCardTilt({
  tilt: true,
  intensity: 6,
  // Resting pose stays flat on purpose — see the entrance fill note in AuthLayout.css.
  depthMultiplier: 1.2,
})

/** The spotlight gradient is an SVG <radialGradient>, whose coordinates must be unitless numbers. */
const rawSheenX = computed(() => Number.parseFloat(tilt.sheenX.value) || 0)
const rawSheenY = computed(() => Number.parseFloat(tilt.sheenY.value) || 0)

/** Generate heatmap level (0-3) from a deterministic pattern */
function heatmapLevel(row: number, col: number): number {
  const pattern = [
    [0, 1, 2, 0, 3, 1, 0],
    [1, 0, 3, 2, 0, 1, 2],
    [2, 3, 1, 0, 2, 3, 1],
    [0, 1, 0, 3, 1, 0, 2],
    [3, 2, 1, 0, 3, 2, 0],
    [1, 0, 2, 1, 0, 3, 1],
    [2, 3, 0, 2, 1, 0, 3],
    [0, 1, 3, 0, 2, 1, 0],
    [1, 2, 0, 3, 0, 2, 1],
    [3, 0, 1, 2, 3, 0, 2],
    [0, 3, 2, 1, 0, 1, 3],
    [2, 1, 0, 3, 1, 2, 0],
    [1, 0, 3, 0, 2, 3, 1],
    [0, 2, 1, 3, 0, 1, 2],
    [3, 1, 2, 0, 1, 0, 3],
    [1, 3, 0, 2, 3, 1, 0],
    [2, 0, 1, 3, 0, 2, 1],
    [0, 2, 3, 1, 2, 0, 3],
    [1, 3, 0, 2, 1, 3, 2],
    [3, 1, 2, 0, 3, 1, 0],
  ]
  return pattern[col]?.[row] ?? 0
}
</script>

<template>
  <div
    :class="{ 'is-tilting': tilt.isHovering.value }"
    class="auth-dashboard"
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
    <svg class="auth-dashboard__spotlight" aria-hidden="true">
      <defs>
        <radialGradient
          id="dashboard-spotlight-grad"
          gradientUnits="userSpaceOnUse"
          :cx="rawSheenX"
          :cy="rawSheenY"
          r="160"
        >
          <stop class="spotlight-stop-0" offset="0%" />
          <stop class="spotlight-stop-1" offset="25%" />
          <stop class="spotlight-stop-2" offset="55%" />
          <stop class="spotlight-stop-3" offset="85%" />
        </radialGradient>
      </defs>
      <rect class="auth-dashboard__spotlight-rect" x="0.75" y="0.75" rx="12" ry="12" />
    </svg>

    <div class="auth-dashboard__sheen" />
    <!-- Browser Chrome -->
    <div class="auth-dashboard__chrome">
      <div class="auth-dashboard__traffic">
        <span class="auth-dashboard__dot auth-dashboard__dot--red" />
        <span class="auth-dashboard__dot auth-dashboard__dot--yellow" />
        <span class="auth-dashboard__dot auth-dashboard__dot--green" />
      </div>
      <div class="auth-dashboard__url">
        <svg class="auth-dashboard__lock" width="10" height="12" viewBox="0 0 10 12" fill="none">
          <rect x="1" y="5" width="8" height="6" rx="1" stroke="currentColor" stroke-width="1.2" />
          <path d="M3 5V3.5C3 2.12 3.9 1 5 1s2 1.12 2 2.5V5" stroke="currentColor" stroke-width="1.2" />
        </svg>
        <span>app.codetime.dev/dashboard</span>
      </div>
    </div>

    <!-- Dashboard Content -->
    <div class="auth-dashboard__content">
      <!-- Dashboard Header -->
      <div class="auth-dashboard__header">
        <div class="auth-dashboard__logo">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <rect width="16" height="16" rx="4" fill="#5e6ad2" />
            <path d="M4 8h8M8 4v8" stroke="#fff" stroke-width="1.5" stroke-linecap="round" />
          </svg>
        </div>
        <span class="auth-dashboard__title">Code Time Tracker</span>
      </div>

      <!-- Heatmap Grid (12 weeks x 7 days) -->
      <div class="auth-dashboard__heatmap">
        <div v-for="col in 12" :key="col" class="auth-dashboard__heatmap-col">
          <div
            v-for="row in 7"
            :key="row"
            class="auth-dashboard__heatmap-cell"
            :class="`level-${heatmapLevel(row - 1, col - 1)}`"
          />
        </div>
      </div>

      <!-- Stats Row -->
      <div class="auth-dashboard__stats">
        <div class="auth-dashboard__stat">
          <span class="auth-dashboard__stat-value">342h</span>
          <span class="auth-dashboard__stat-label">{{ t('auth.showcase.totalTime') }}</span>
        </div>
        <div class="auth-dashboard__stat">
          <span class="auth-dashboard__stat-value auth-dashboard__stat-value--accent">TS 68%</span>
          <span class="auth-dashboard__stat-label">{{ t('auth.showcase.topLanguage') }}</span>
        </div>
        <div class="auth-dashboard__stat">
          <span class="auth-dashboard__stat-value auth-dashboard__stat-value--green">{{
            t('auth.showcase.days', { days: 12 })
          }}</span>
          <span class="auth-dashboard__stat-label">{{ t('auth.showcase.streak') }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
