<script setup>
defineProps({
  type: {
    type: String,
    required: true,
    validator: (value) => ['phone', 'email', 'address'].includes(value),
  },
})
</script>

<template>
  <svg
    class="footer-contact-icon"
    :class="`footer-contact-icon--${type}`"
    viewBox="0 0 24 24"
    aria-hidden="true"
    focusable="false"
  >
    <path
      v-if="type === 'phone'"
      d="M7.2 3.8 4.8 5.1c-.8.4-1.1 1.4-.8 2.2 2 5.1 6.1 9.2 11.2 11.2.8.3 1.8 0 2.2-.8l1.3-2.4c.3-.6.1-1.3-.5-1.7l-2.5-1.2c-.5-.2-1.1-.1-1.4.3l-1.1 1.3a14.7 14.7 0 0 1-5-5l1.3-1.1c.4-.4.5-1 .3-1.4L8.9 4.3c-.3-.6-1-.8-1.7-.5Z"
    />
    <g v-else-if="type === 'email'">
      <rect x="3" y="6.5" width="18" height="11" rx=".5" />
      <path d="m4 8 8 6 8-6" />
    </g>
    <g v-else>
      <path d="M12 21s6-5.3 6-10.2a6 6 0 1 0-12 0C6 15.7 12 21 12 21Z" />
      <circle cx="12" cy="11.2" r="2" />
    </g>
  </svg>
</template>
