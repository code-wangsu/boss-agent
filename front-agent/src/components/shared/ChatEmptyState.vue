<template>
  <div class="chat-empty">
    <div class="chat-empty__badge" aria-hidden="true">
      <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          d="M24 5.5 38.5 11v11.4c0 9.1-6 15.9-14.5 19.8C15.5 38.3 9.5 31.5 9.5 22.4V11L24 5.5Z"
          fill="currentColor"
          fill-opacity="0.11"
          stroke="currentColor"
          stroke-width="2.1"
          stroke-linejoin="round"
        />
        <path
          d="M17.5 23c0-3.2 2.9-5.6 6.5-5.6s6.5 2.4 6.5 5.6-2.9 5.6-6.5 5.6c-1 0-2-.2-2.8-.6l-3 1.2.8-2.4c-.9-1.1-1.5-2.4-1.5-3.8Z"
          fill="currentColor"
          fill-opacity="0.16"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linejoin="round"
        />
        <path
          d="m21.5 23.1 1.7 1.7 3.5-3.6"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <path
          d="M37.5 5.5 38.4 8.2 41 9 38.4 9.8 37.5 12.5 36.6 9.8 34 9 36.6 8.2Z"
          fill="currentColor"
        />
      </svg>
    </div>
    <h1>{{ $t("advisor.greeting") }}</h1>
    <p>{{ $t("advisor.welcome") }}</p>
  </div>
</template>
