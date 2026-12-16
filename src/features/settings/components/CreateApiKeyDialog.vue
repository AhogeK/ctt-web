<script setup lang="ts">
/**
 * Create API Key dialog.
 *
 * Collects name, scopes and optional expiration via a vee-validate + Zod form,
 * then calls POST /api/v1/auth/api-keys. On success emits `success` with the
 * create response so the parent can open the RawKeyDialog (raw key shown once).
 *
 * Two-factor authentication:
 * - When the account has 2FA enabled, a verification code field is shown and its
 *   trimmed value is sent as `code`.
 * - 403 AUTH_030 (code missing/expired session) reveals the field with an inline
 *   prompt; 401 AUTH_027 (wrong/expired code) shows an inline error and clears it
 *   for retry. Both keep the rest of the form intact.
 *
 * Error handling:
 * - 409 AUTH_024 (per-user limit of 20 reached) shows an inline banner and
 *   keeps the form values intact.
 * - 429 RATE_LIMIT_001 and other failures surface as a toast.
 */
import { computed, nextTick, onUnmounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { toTypedSchema } from '@vee-validate/zod'
import { useForm } from 'vee-validate'
import { toast } from 'vue-sonner'
import { AlertTriangle, Loader2, Plus } from '@lucide/vue'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form'
import { cn } from '@/lib/utils'
import {
  CreateApiKeyRequestSchema,
  ApiKeyScopeEnum,
  type ApiKeyScope,
  type CreateApiKeyResponse,
} from '@/lib/schemas/api-key.schema'
import { extractErrorCode, getErrorMessage, getRetryAfterSeconds } from '@/lib/utils/api-error'
import { useCreateApiKey } from '@/composables/useApiKeys'
import { fetchTwoFactorStatus } from '@/lib/api/two-factor'
import { markFailureReported } from '@/lib/utils/operation-failure'

const props = defineProps<{
  /** Whether the dialog is open */
  open: boolean
}>()

const emit = defineEmits<{
  /** Emitted when dialog open state changes */
  'update:open': [value: boolean]
  /** Emitted with the create response when a key is created successfully */
  success: [response: CreateApiKeyResponse]
}>()

const { mutation } = useCreateApiKey()
const { t } = useI18n()

const API_KEY_LIMIT_REACHED = 'AUTH_024'

/** The preset the dialog opens on: long enough for a plugin install, short enough to be revisited. */
const DEFAULT_EXPIRY_DAYS = 90

const form = useForm<{ name: string; scopes: ApiKeyScope[]; expiresAt?: string }>({
  validationSchema: toTypedSchema(CreateApiKeyRequestSchema),
  // An expiry is the default: a key with none survives long after the machine that needed it, and
  // nothing prompts anyone to look again. Ninety days matches the middle preset.
  initialValues: {
    name: '',
    scopes: ['READ', 'SYNC'],
    expiresAt: new Date(Date.now() + DEFAULT_EXPIRY_DAYS * 86_400_000).toISOString(),
  },
  // The scopes FormField only exists in Custom mode; switching back to
  // Recommended unmounts it, and vee-validate unregisters the field on
  // unmount — leaving form.values.scopes undefined and crashing the
  // submit-button binding (scopes.length). Keep the value across unmounts.
  keepValuesOnUnmount: true,
})

/** Scope selection mode: preset JetBrains recommendation or manual pick */
const scopeMode = ref<'recommended' | 'custom'>('recommended')
/** Expiration input mode: preset durations or a custom date */
const expiresMode = ref<'preset' | 'custom'>('preset')
/** Currently selected preset duration in days (null when custom or never) */
const selectedPresetDays = ref<number | null>(DEFAULT_EXPIRY_DAYS)
/** Custom expiration date in YYYY-MM-DD (native date input) */
const customExpiresDate = ref('')
/**
 * Simulated focus feedback for the date field.
 *
 * mousedown preventDefault blocks real focus (real focus makes Chrome select
 * the first segment "mm"), so focus styling is faked while the picker is open
 * and cleared when a date is chosen or a click lands outside the field.
 */
const dateFieldActive = ref(false)
/** Inline banner for the per-user key limit error */
const limitError = ref<string | null>(null)
/** Whether the account has 2FA enabled and creation therefore needs a code */
const requiresTwoFactor = ref(false)
/** TOTP or recovery code; kept local and sent only when non-empty */
const verificationCode = ref('')
/** Inline error for the verification code field */
const codeError = ref<string | null>(null)
/** Guards the async 2FA status lookup against a dialog that closed or reopened meanwhile */
let twoFactorLookupId = 0

function clearTwoFactorState() {
  twoFactorLookupId += 1
  requiresTwoFactor.value = false
  verificationCode.value = ''
  codeError.value = null
}

async function loadTwoFactorRequirement() {
  const lookupId = ++twoFactorLookupId
  try {
    const status = await fetchTwoFactorStatus()
    if (lookupId !== twoFactorLookupId) return
    if (status.enabled) requiresTwoFactor.value = true
  } catch {
    // Status is advisory: if it cannot be read, keep the plain flow and let the
    // server's 403 AUTH_030 reveal the code field instead of blocking creation.
    // Never lower a field already revealed by AUTH_030/AUTH_027.
  }
}

// Ask whether this account needs a second factor when the dialog opens.
watch(
  () => props.open,
  (isOpen) => {
    clearTwoFactorState()
    if (isOpen) void loadTwoFactorRequirement()
  },
  { immediate: true },
)

const presetExpirationDays = computed(() => [
  { days: 30, label: t('settings.apiKeys.createDialog.days30') },
  { days: 90, label: t('settings.apiKeys.createDialog.days90') },
  { days: 365, label: t('settings.apiKeys.createDialog.year1') },
])

const ALL_SCOPES = ApiKeyScopeEnum.options

/**
 * Human-readable one-line purpose per scope, aligned with the ctt-server
 * ApiKeyScope semantics (READ = read-only queries, WRITE = managing API keys
 * and devices, SYNC = bidirectional sync engine, ADMIN = superset).
 */
const scopeDescriptions = computed<Record<ApiKeyScope, string>>(() => ({
  READ: t('settings.apiKeys.scopeDescriptions.read'),
  WRITE: t('settings.apiKeys.scopeDescriptions.write'),
  SYNC: t('settings.apiKeys.scopeDescriptions.sync'),
  ADMIN: t('settings.apiKeys.scopeDescriptions.admin'),
}))

function scopeLabel(scope: ApiKeyScope): string {
  return t(`settings.apiKeys.scopes.${scope.toLowerCase()}`)
}

function selectScopeMode(mode: 'recommended' | 'custom') {
  scopeMode.value = mode
  form.setFieldValue('scopes', ['READ', 'SYNC'])
}

function selectPresetExpiration(days: number) {
  expiresMode.value = 'preset'
  selectedPresetDays.value = days
  form.setFieldValue('expiresAt', new Date(Date.now() + days * 86_400_000).toISOString())
}

function selectNeverExpires() {
  expiresMode.value = 'preset'
  // `resetForm` restores the 90-day default, so the highlight has to say the same thing.
  selectedPresetDays.value = DEFAULT_EXPIRY_DAYS
  form.setFieldValue('expiresAt', undefined)
}

function selectCustomExpiration() {
  expiresMode.value = 'custom'
  selectedPresetDays.value = null
  // Keep the previous preset value until the user picks a date.
  if (customExpiresDate.value) {
    applyCustomExpiration()
  }
}

function applyCustomExpiration() {
  if (!customExpiresDate.value) return
  // Interpret the picked date as the end of that local day.
  form.setFieldValue('expiresAt', new Date(`${customExpiresDate.value}T23:59:59`).toISOString())
}

/**
 * Open the native date picker when the field itself is clicked.
 *
 * Browsers only open the picker via the calendar indicator; the mm/dd/yyyy
 * text area is otherwise inert. showPicker() is a user-gesture API that opens
 * it programmatically — the click IS the gesture. Guarded so it silently
 * degrades to the default behavior when the picker is already open
 * (InvalidStateError) or the API is unsupported (older browsers).
 */
function handleDateFieldClick(event: MouseEvent) {
  const input = event.currentTarget
  if (!(input instanceof HTMLInputElement)) return
  try {
    input.showPicker()
  } catch {
    // Picker already open or showPicker() unsupported — native behavior applies.
  }
}

/**
 * Suppress the native segment selection (clicking "dd" highlights that part).
 *
 * The whole field should behave as one picker trigger, so mousedown's default
 * text-selection is prevented. Deliberately NOT refocusing the field:
 * focusing a date input makes Chrome auto-select its first segment ("mm"),
 * which is exactly the highlight we want to avoid. Focus styling is faked via
 * dateFieldActive instead (see above). Only applied when showPicker is
 * available — otherwise the native click-to-open path stays untouched.
 */
function handleDateFieldMouseDown(event: MouseEvent) {
  const input = event.currentTarget
  if (!(input instanceof HTMLInputElement) || typeof input.showPicker !== 'function') return
  event.preventDefault()
  dateFieldActive.value = true
}

/**
 * Close the simulated focus feedback when the chosen date is committed.
 * A real change event only fires after the picker confirms a value.
 */
function handleDateFieldChange() {
  applyCustomExpiration()
  dateFieldActive.value = false
}

/**
 * Clear the simulated focus when a click lands outside the date field
 * (e.g. the picker was dismissed by clicking elsewhere).
 */
function handleDocumentMouseDown(event: MouseEvent) {
  const target = event.target
  if (!(target instanceof HTMLElement) || !target.closest('#api-key-expires')) {
    dateFieldActive.value = false
  }
}

// Reset form state every time the dialog opens.
watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      limitError.value = null
      form.resetForm()
      scopeMode.value = 'recommended'
      expiresMode.value = 'preset'
      selectedPresetDays.value = null
      customExpiresDate.value = ''
      dateFieldActive.value = false
      form.setFieldValue('scopes', ['READ', 'SYNC'])
    }
  },
)

// Simulated focus needs a document-level mousedown listener to be cleared;
// registered in the CAPTURE phase because reka-ui DialogContent stops
// propagation of bubble-phase mousedown inside the dialog. Removed on
// unmount so the listener never leaks.
watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      document.addEventListener('mousedown', handleDocumentMouseDown, true)
    } else {
      document.removeEventListener('mousedown', handleDocumentMouseDown, true)
    }
  },
  { immediate: true },
)

// Safety net for unmount while the dialog is still open.
onUnmounted(() => {
  document.removeEventListener('mousedown', handleDocumentMouseDown, true)
})

const onSubmit = form.handleSubmit((values) => {
  limitError.value = null
  codeError.value = null
  const trimmedCode = verificationCode.value.trim()
  if (requiresTwoFactor.value && !trimmedCode) {
    codeError.value = t('settings.apiKeys.createDialog.twoFactor.required')
    return
  }
  if (trimmedCode.length > 64) {
    codeError.value = t('settings.apiKeys.validation.codeMax')
    return
  }
  const payload = trimmedCode ? { ...values, code: trimmedCode } : values
  mutation.mutate(payload, {
    onSuccess: (response) => {
      emit('success', response)
    },
    onError: (error: unknown) => {
      markFailureReported(error)
      const code = extractErrorCode(error)
      if (code === 'AUTH_030') {
        requiresTwoFactor.value = true
        codeError.value = t('settings.apiKeys.createDialog.twoFactor.requiredByServer')
        void nextTick(() => document.getElementById('api-key-code')?.focus())
        return
      }
      if (code === 'AUTH_027') {
        requiresTwoFactor.value = true
        verificationCode.value = ''
        codeError.value = t('settings.apiKeys.createDialog.twoFactor.invalid')
        void nextTick(() => document.getElementById('api-key-code')?.focus())
        return
      }
      if (code === API_KEY_LIMIT_REACHED) {
        limitError.value = t('settings.apiKeys.createDialog.limitReached')
      } else {
        // 429 RATE_LIMIT_001: show a countdown when timing info is available
        // (HTTP Retry-After header OR a retryAfter Instant in the body), else
        // fall back to the static mapped message. The create endpoint sends
        // neither today, so most users see the static text; other endpoints
        // that add timing light up automatically. Form stays open either way.
        if (code === 'RATE_LIMIT_001') {
          const seconds = getRetryAfterSeconds(error)
          if (seconds !== null) {
            toast.error(t('settings.apiKeys.createDialog.failed'), {
              description: t('settings.apiKeys.createDialog.retryIn', { seconds }),
            })
            return
          }
        }
        toast.error(t('settings.apiKeys.createDialog.failed'), {
          description: getErrorMessage(error),
        })
      }
    },
  })
})

function handleClose() {
  limitError.value = null
  clearTwoFactorState()
  form.resetForm()
  scopeMode.value = 'recommended'
  expiresMode.value = 'preset'
  // `resetForm` restores the 90-day default, so the highlight has to say the same thing.
  selectedPresetDays.value = DEFAULT_EXPIRY_DAYS
  customExpiresDate.value = ''
  emit('update:open', false)
}
</script>

<template>
  <Dialog :open="props.open" @update:open="handleClose">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t('settings.apiKeys.createDialog.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('settings.apiKeys.createDialog.description') }}
        </DialogDescription>
      </DialogHeader>

      <form @submit="onSubmit" class="flex flex-col gap-4">
        <!-- Per-user limit banner (409 AUTH_024) -->
        <div
          v-if="limitError"
          role="alert"
          class="flex items-start gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3"
        >
          <AlertTriangle class="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
          <p class="text-sm text-destructive">{{ limitError }}</p>
        </div>

        <!-- Name -->
        <FormField v-slot="{ componentField }" name="name">
          <FormItem>
            <div class="flex items-center justify-between">
              <FormLabel class="text-sm font-emphasis text-muted-foreground [font-feature-settings:'cv01'_'ss03']">
                {{ t('settings.apiKeys.createDialog.name') }}
              </FormLabel>
              <!-- Live counter: maxlength silently truncates pasted text, so the
                   counter makes the 100-char limit visible to the user -->
              <span
                class="text-xs tabular-nums text-muted-foreground"
                :class="{ 'text-destructive': form.values.name.length >= 100 }"
              >
                {{ form.values.name.length }}/100
              </span>
            </div>
            <FormControl>
              <Input
                id="api-key-name"
                type="text"
                maxlength="100"
                :aria-label="t('settings.apiKeys.createDialog.name')"
                :placeholder="t('settings.apiKeys.createDialog.namePlaceholder')"
                :class="
                  cn(
                    'h-10 rounded-md border border-input bg-muted text-foreground',
                    'placeholder:text-muted-foreground transition-[color,box-shadow] duration-200',
                    'focus:border-primary focus:bg-card focus:ring-2 focus:ring-primary/20',
                    'dark:border-border dark:bg-secondary dark:text-foreground dark:placeholder:text-muted-foreground/70',
                    'dark:focus:border-primary dark:focus:bg-card dark:focus:ring-primary/25',
                  )
                "
                v-bind="componentField"
              />
            </FormControl>
            <!-- No v-if here: FormMessage always renders its min-h wrapper so
                 the error line reserves space and the form does not shift when
                 "Name is required" appears. -->
            <FormMessage />
          </FormItem>
        </FormField>

        <!-- Scopes -->
        <fieldset class="flex min-w-0 flex-col gap-2">
          <legend
            class="flex items-center gap-2 text-sm leading-none font-medium font-emphasis text-muted-foreground select-none [font-feature-settings:'cv01'_'ss03']"
          >
            {{ t('settings.apiKeys.createDialog.permissions') }}
          </legend>
          <div class="flex gap-2">
            <Button
              type="button"
              size="sm"
              :variant="scopeMode === 'recommended' ? 'default' : 'outline'"
              @click="selectScopeMode('recommended')"
            >
              {{ t('settings.apiKeys.createDialog.recommended') }}
            </Button>
            <Button
              type="button"
              size="sm"
              :variant="scopeMode === 'custom' ? 'default' : 'outline'"
              @click="selectScopeMode('custom')"
            >
              {{ t('settings.apiKeys.createDialog.custom') }}
            </Button>
          </div>

          <div v-if="scopeMode === 'recommended'" class="flex flex-wrap gap-1.5">
            <span
              v-for="scope in ['READ', 'SYNC']"
              :key="scope"
              class="rounded bg-muted px-2 py-1 text-xs font-medium text-muted-foreground"
            >
              {{ scopeLabel(scope) }}
            </span>
          </div>

          <div v-else class="grid grid-cols-2 gap-2">
            <!-- FormField registers scopes so the submitted values stay in sync
                 with the checkboxes: without registration vee-validate's
                 handleSubmit snapshot falls back to initialValues and the
                 payload ignores unchecked boxes (v0.16.13 regression fix). -->
            <FormField v-slot="{ value, handleChange }" name="scopes">
              <template v-for="scope in ALL_SCOPES" :key="scope">
                <label
                  class="flex cursor-pointer items-start gap-2 rounded-md border px-3 py-2 text-sm"
                  :class="value.includes(scope) ? 'border-primary/50 bg-primary/5' : 'border-input'"
                  :for="`api-key-scope-${scope}`"
                >
                  <Checkbox
                    :id="`api-key-scope-${scope}`"
                    class="mt-0.5"
                    :model-value="value.includes(scope)"
                    @update:model-value="
                      (v: unknown) =>
                        handleChange(v === true ? [...value, scope] : value.filter((s: ApiKeyScope) => s !== scope))
                    "
                  />
                  <span class="flex min-w-0 flex-col">
                    <span>{{ scopeLabel(scope) }}</span>
                    <!-- Always-visible description (GitHub PAT style): the purpose
                         of each scope is decision-critical at checkbox time, and
                         hover-only tooltips vanish on touch devices. -->
                    <span class="text-xs leading-snug text-muted-foreground">{{ scopeDescriptions[scope] }}</span>
                  </span>
                </label>
              </template>
            </FormField>
          </div>
          <p v-if="form.errors.value.scopes" class="text-sm text-destructive">
            {{ form.errors.value.scopes }}
          </p>
        </fieldset>

        <!-- Expiration -->
        <fieldset class="flex min-w-0 flex-col gap-2">
          <legend
            class="flex items-center gap-2 text-sm leading-none font-medium font-emphasis text-muted-foreground select-none [font-feature-settings:'cv01'_'ss03']"
          >
            {{ t('settings.apiKeys.createDialog.expiration') }}
          </legend>
          <div class="flex flex-wrap gap-2">
            <Button
              v-for="preset in presetExpirationDays"
              :key="preset.days"
              type="button"
              size="sm"
              variant="outline"
              :class="
                expiresMode === 'preset' && selectedPresetDays === preset.days ? 'border-primary text-primary' : ''
              "
              @click="selectPresetExpiration(preset.days)"
            >
              {{ preset.label }}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              :class="expiresMode === 'preset' && selectedPresetDays === null ? 'border-primary text-primary' : ''"
              @click="selectNeverExpires()"
            >
              {{ t('settings.apiKeys.createDialog.never') }}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              :class="expiresMode === 'custom' ? 'border-primary text-primary' : ''"
              @click="selectCustomExpiration()"
            >
              {{ t('settings.apiKeys.createDialog.customDate') }}
            </Button>
          </div>

          <Input
            v-if="expiresMode === 'custom'"
            id="api-key-expires"
            type="date"
            :aria-label="t('settings.apiKeys.createDialog.customDate')"
            :class="
              cn(
                'h-10 w-fit rounded-md border border-input bg-muted text-foreground',
                'focus:border-primary focus:bg-card focus:ring-2 focus:ring-primary/20',
                'dark:border-border dark:bg-secondary dark:text-foreground',
                // The field never receives real focus (mousedown preventDefault
                // stops the native segment selection), so the active state is
                // faked with the same visual tokens as a focused input.
                dateFieldActive && 'border-primary bg-card ring-2 ring-primary/20',
              )
            "
            v-model="customExpiresDate"
            @change="handleDateFieldChange"
            @mousedown="handleDateFieldMouseDown"
            @click="handleDateFieldClick"
          />
          <p v-if="form.errors.value.expiresAt" class="text-sm text-destructive">
            {{ form.errors.value.expiresAt }}
          </p>
        </fieldset>

        <!-- Two-factor verification (shown only when the account has 2FA enabled or the server asks) -->
        <div v-if="requiresTwoFactor" class="flex flex-col gap-1.5">
          <Label
            for="api-key-code"
            class="text-sm font-emphasis text-muted-foreground [font-feature-settings:'cv01'_'ss03']"
          >
            {{ t('settings.apiKeys.createDialog.twoFactor.label') }}
          </Label>
          <Input
            id="api-key-code"
            v-model="verificationCode"
            type="text"
            inputmode="text"
            autocomplete="one-time-code"
            maxlength="64"
            :placeholder="t('settings.apiKeys.createDialog.twoFactor.placeholder')"
            :aria-invalid="codeError ? 'true' : undefined"
            aria-describedby="api-key-code-hint"
            :class="
              cn(
                'h-10 rounded-md border border-input bg-muted text-foreground',
                'placeholder:text-muted-foreground transition-[color,box-shadow] duration-200',
                'focus:border-primary focus:bg-card focus:ring-2 focus:ring-primary/20',
                'dark:border-border dark:bg-secondary dark:text-foreground dark:placeholder:text-muted-foreground/70',
                'dark:focus:border-primary dark:focus:bg-card dark:focus:ring-primary/25',
              )
            "
          />
          <p id="api-key-code-hint" class="text-xs text-muted-foreground">
            {{ t('settings.apiKeys.createDialog.twoFactor.hint') }}
          </p>
          <p v-if="codeError" role="alert" class="text-sm text-destructive">{{ codeError }}</p>
        </div>

        <DialogFooter class="gap-2">
          <Button type="button" variant="ghost" :disabled="mutation.isPending.value" @click="handleClose">
            {{ t('settings.common.cancel') }}
          </Button>
          <Button
            type="submit"
            :disabled="mutation.isPending.value || form.values.scopes.length === 0"
            :class="
              cn(
                'bg-primary text-primary-foreground font-emphasis',
                'shadow-lg shadow-primary/15 transition-[box-shadow,transform] duration-200',
                'hover:bg-primary/90 hover:shadow-primary/20',
                'disabled:opacity-70 disabled:cursor-not-allowed',
              )
            "
          >
            <Loader2 v-if="mutation.isPending.value" class="mr-2 h-4 w-4 animate-spin" />
            <Plus v-else class="mr-2 h-4 w-4" />
            {{
              mutation.isPending.value
                ? t('settings.apiKeys.createDialog.creating')
                : t('settings.apiKeys.createDialog.submit')
            }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
