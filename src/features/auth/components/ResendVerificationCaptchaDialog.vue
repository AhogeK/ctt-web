<script setup lang="ts">
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import ResendVerificationCaptcha from './ResendVerificationCaptcha.vue'

/**
 * Dialog that collects an hCaptcha token before resending a verification email.
 *
 * Used by surfaces where an inline widget does not fit (settings banner and
 * account row). The single-use token is cleared after every attempt so a
 * failed request can be retried from the same dialog.
 */
const props = defineProps<{
  /** Address the verification email will be resent to */
  email: string
  /** hCaptcha site key from public config */
  sitekey: string
  /** Whether the resend request is in flight */
  loading?: boolean
}>()

const open = defineModel<boolean>('open', { default: false })

const emit = defineEmits<{
  /** Emitted with a solved captcha token when the reader confirms */
  confirm: [token: string]
}>()

const { t } = useI18n()
const captchaRef = ref<InstanceType<typeof ResendVerificationCaptcha> | null>(null)
const captchaToken = ref<string | null>(null)
const captchaError = ref(false)

watch(open, (isOpen) => {
  captchaError.value = false
  if (!isOpen) captchaRef.value?.reset()
})

// A finished request consumed (or rejected) the token, so clear the widget for another attempt.
watch(
  () => props.loading,
  (loading, wasLoading) => {
    if (wasLoading && !loading) {
      captchaRef.value?.reset()
      captchaError.value = false
    }
  },
)

function handleConfirm() {
  if (!captchaToken.value) {
    captchaError.value = true
    return
  }
  emit('confirm', captchaToken.value)
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle>{{ t('auth.resendEmail.captchaTitle') }}</DialogTitle>
        <DialogDescription>
          {{ t('auth.resendEmail.captchaDescription', { email }) }}
        </DialogDescription>
      </DialogHeader>
      <ResendVerificationCaptcha
        ref="captchaRef"
        v-if="sitekey"
        v-model="captchaToken"
        :sitekey="sitekey"
        :show-error="captchaError"
      />
      <DialogFooter>
        <Button type="button" variant="outline" :disabled="loading" @click="open = false">
          {{ t('auth.common.close') }}
        </Button>
        <Button type="button" :disabled="loading" @click="handleConfirm">
          {{ loading ? t('auth.resendEmail.sending') : t('auth.resendEmail.send') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
