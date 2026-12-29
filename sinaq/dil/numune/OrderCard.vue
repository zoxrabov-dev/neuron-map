<template>
  <div class="order-card" :class="{ paid: order.paid }" @click="open(order.id)">
    <h3 id="title">{{ order.title }} — {{ formatMoney(total) }}</h3>
    <ul>
      <li v-for="(line, i) in lines" :key="i">
        <LineRow :line="line" :max-qty="5" @remove="removeLine" />
        {{ line.name }}
      </li>
    </ul>
    <input v-model="note" name="note">
    <p v-if="hasError">x</p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import LineRow from './LineRow.vue'
import { formatMoney } from '../lib/money'

const props = defineProps<{ order: Order }>()
const note = ref('')
const lines = computed(() => props.order.lines)
const total = computed(() => lines.value.length)
function removeLine(id: number) {
  emit('remove-line', id)
}
function open(id: number) { router.push(`/orders/${id}`) }
</script>

<style scoped>
.order-card { padding: 4px; }
.order-card.paid > h3 { color: green; }
</style>
