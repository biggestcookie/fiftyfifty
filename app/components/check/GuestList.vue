<script setup lang="ts">
import type { GuestBreakdownRow } from "~/utils/guestBreakdown";

const props = defineProps<{
  rows: GuestBreakdownRow[];
  currencySymbol: string;
  activeGuestId?: string | null;
}>();

const emit = defineEmits<{
  select: [guestId: string];
}>();
</script>

<template>
  <div class="list">
    <template v-for="row in props.rows" :key="row.guest.id">
      <button
        type="button"
        class="row"
        data-drawer-trigger
        :class="{ 'drawer-open': props.activeGuestId === row.guest.id }"
        :aria-expanded="props.activeGuestId === row.guest.id"
        @click="emit('select', row.guest.id)"
      >
        <span class="row-main">
          <span class="row-title">{{ row.displayName }}</span>
          <span class="row-sub">
            {{ row.itemCount }} {{ row.itemCount === 1 ? "item" : "items" }}
          </span>
        </span>
        <span class="amount">
          {{ formatCurrency(row.total, props.currencySymbol) }}
        </span>
        <span class="row-chev">
          <UIcon
            :name="
              props.activeGuestId === row.guest.id
                ? 'i-lucide-chevron-down'
                : 'i-lucide-chevron-right'
            "
            class="size-5"
            aria-hidden="true"
          />
        </span>
      </button>
      <slot
        v-if="props.activeGuestId === row.guest.id"
        name="drawer"
        :row="row"
      />
    </template>
  </div>
</template>
