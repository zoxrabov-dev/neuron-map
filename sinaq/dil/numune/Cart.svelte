<script>
  import Row from './Row.svelte';
  export let items = [];
  let open = false;
  function toggle() { open = !open; }
  $: total = items.length;
</script>

<button id="toggle" class="btn" class:active={open} on:click={toggle}>Aç</button>
{#if open}
  {#each items as item, i (item.id)}
    <Row {item} label={item.title} on:remove={() => drop(item.id)} />
  {/each}
{/if}
<p>{total}</p>
